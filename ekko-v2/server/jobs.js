const path = require('node:path');
const fs = require('node:fs/promises');
const { EventEmitter } = require('node:events');
const { listChannelVideos, getChannelMetadata } = require('./youtube');
const { pullTranscript, fetchVideoMetadata } = require('./transcripts');
const storage = require('./storage');
const { sleep, writeJSONAtomic, readJSONIfExists, detectPlatform } = require('./utils');
const { wordCount } = require('./format');

// Convert a UI-friendly dateRange token ('3m' / '6m' / '1y' / '2y' / 'all')
// into the YYYYMMDD string that yt-dlp's --dateafter expects. 'all' means
// no filter → return null and the caller omits the flag.
function dateRangeToYmd(range) {
  if (!range || range === 'all') return null;
  const now = new Date();
  const m = { '3m': -3, '6m': -6, '1y': -12, '2y': -24 }[range];
  if (!m) return null;
  const d = new Date(now.getFullYear(), now.getMonth() + m, now.getDate());
  const y = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}${mm}${dd}`;
}

const ACTIVE_STATUSES = new Set([
  'starting', 'fetching-channel', 'listing-videos', 'archiving', 'cancelling',
]);

// YouTube raised the Shorts cap to 180s in late 2024. Detect Shorts via:
//   1) URL pattern (definitive when yt-dlp returns the /shorts/ form)
//   2) Duration < 60s (always-true Shorts heuristic that doesn't false-positive
//      on legitimate sub-3-minute long-form clips). 60–180s entries that don't
//      have a /shorts/ URL are treated as long-form to avoid eating real videos.
const SHORTS_DURATION_HEURISTIC_S = 60;
function isShort(v) {
  if (typeof v.url === 'string' && /\/shorts\//i.test(v.url)) return true;
  if (typeof v.duration === 'number' && v.duration > 0 && v.duration < SHORTS_DURATION_HEURISTIC_S) return true;
  return false;
}

const jobs = new Map();
const events = new EventEmitter();
events.setMaxListeners(0);

const JOBS_DIR = path.join(storage.VAULT_ROOT, '_jobs');

function jobsDir() { return JOBS_DIR; }
function jobFile(id) { return path.join(JOBS_DIR, `${id}.json`); }

function publicView(state) {
  // controller holds the abort flag + a reference to the live yt-dlp child;
  // both are runtime-only. finished_at_persisted is a one-shot bookkeeping
  // flag from loadPersistedJobs that callers don't need to see.
  const { controller, finished_at_persisted, ...rest } = state;
  return rest;
}

function emit() {
  events.emit('jobs', listJobs());
}

async function persist(state) {
  try {
    await fs.mkdir(JOBS_DIR, { recursive: true });
    await writeJSONAtomic(jobFile(state.id), publicView(state));
  } catch (err) {
    console.error('Failed to persist job state:', err.message);
  }
}

function newJobId() {
  return `job_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function getJob(id) {
  const s = jobs.get(id);
  return s ? publicView(s) : null;
}

function listJobs() {
  return [...jobs.values()]
    .map(publicView)
    .sort((a, b) => String(b.started_at || '').localeCompare(String(a.started_at || '')));
}

function cancelJob(id) {
  const state = jobs.get(id);
  if (!state) return false;
  if (state.controller) {
    state.controller.abort = true;
    // Kill the in-flight yt-dlp call so cancel takes ~seconds rather than
    // up to the 3-minute per-video timeout. The job loop catches the kill
    // as a thrown error, sees the abort flag, and breaks.
    const child = state.controller.currentChild;
    if (child && !child.killed) {
      try { child.kill('SIGTERM'); } catch { /* already gone */ }
    }
  }
  if (ACTIVE_STATUSES.has(state.status) && state.status !== 'cancelling') {
    state.status = 'cancelling';
    persist(state);
    emit();
  }
  return true;
}

function setStatus(state, status) {
  state.status = status;
  persist(state);
  emit();
}

async function startArchiveJob({ channelUrl, includeShorts = false, language = 'en', dateRange = 'all' }) {
  const id = newJobId();
  const state = {
    id,
    type: 'archive',
    channelUrl,
    status: 'starting',
    started_at: new Date().toISOString(),
    finished_at: null,
    progress: { total: 0, done: 0, skipped: 0, failed: 0, current: null, currentTitle: null },
    error: null,
    channelKey: null,
    options: { includeShorts: !!includeShorts, language, dateRange },
    controller: { abort: false, currentChild: null },
  };
  jobs.set(id, state);
  await persist(state);
  emit();

  run(state).catch((err) => {
    state.status = 'error';
    state.error = err.message;
    state.finished_at = new Date().toISOString();
    persist(state);
    emit();
  });

  return id;
}

// Backfill upload_date / view_count / description for every video on a
// channel by running yt-dlp --skip-download --write-info-json against each
// one. Cheap (no captions cross the wire) and idempotent — used by operators
// who archived a channel before --write-info-json was wired in and now have
// blank columns in INDEX.csv.
async function startRefreshMetadataJob({ channelKey }) {
  const id = newJobId();
  const state = {
    id,
    type: 'refresh-metadata',
    channelUrl: null,
    channelKey,
    status: 'starting',
    started_at: new Date().toISOString(),
    finished_at: null,
    progress: { total: 0, done: 0, skipped: 0, failed: 0, current: null, currentTitle: null },
    error: null,
    options: {},
    controller: { abort: false, currentChild: null },
  };
  jobs.set(id, state);
  await persist(state);
  emit();

  runRefreshMetadata(state).catch((err) => {
    state.status = 'error';
    state.error = err.message;
    state.finished_at = new Date().toISOString();
    persist(state);
    emit();
  });

  return id;
}

// Bulk-retry every video on a channel whose transcript_status isn't 'ok'.
// Reuses the same pullTranscript pipeline (rate-limit-aware backoff,
// permanent-error short-circuit, SIGTERM-on-cancel, SSE progress) but skips
// the channel-listing step because we already have the video list on disk.
async function startRetryUnavailableJob({ channelKey, language = 'en' }) {
  const id = newJobId();
  const state = {
    id,
    type: 'retry-unavailable',
    channelUrl: null,
    channelKey,
    status: 'starting',
    started_at: new Date().toISOString(),
    finished_at: null,
    progress: { total: 0, done: 0, skipped: 0, failed: 0, current: null, currentTitle: null },
    error: null,
    options: { language },
    controller: { abort: false, currentChild: null },
  };
  jobs.set(id, state);
  await persist(state);
  emit();

  runRetryUnavailable(state).catch((err) => {
    state.status = 'error';
    state.error = err.message;
    state.finished_at = new Date().toISOString();
    persist(state);
    emit();
  });

  return id;
}

async function run(state) {
  const { includeShorts, language, dateRange } = state.options;
  const platform = detectPlatform(state.channelUrl);
  const dateAfter = dateRangeToYmd(dateRange);

  setStatus(state, 'fetching-channel');
  const meta = await getChannelMetadata(state.channelUrl);

  const channelKey = storage.makeChannelKey(meta);
  state.channelKey = channelKey;

  // Preserve user-set fields (customer_name, notes, delivered, etc.) on re-pull.
  await storage.patchChannelMeta(channelKey, {
    id: meta.channel_id || meta.id,
    title: meta.channel || meta.uploader || meta.title,
    uploader: meta.uploader,
    description: meta.description,
    url: state.channelUrl,
    platform: platform || 'youtube',
    fetched_at: new Date().toISOString(),
    last_date_range: dateRange || 'all',
  });

  if (state.controller.abort) return finalize(state, 'cancelled');

  setStatus(state, 'listing-videos');
  const all = await listChannelVideos(state.channelUrl, { dateAfter });
  const filtered = all.filter((v) => {
    if (!v.id) return false;
    if (v.is_live || v.live_status === 'is_live' || v.live_status === 'is_upcoming') return false;
    // Shorts heuristic only applies to YouTube — TikTok and Instagram are
    // inherently short-form and the creator didn't ask for them to be excluded.
    if (platform === 'youtube' && !includeShorts && isShort(v)) return false;
    return true;
  });

  state.progress.total = filtered.length;
  setStatus(state, 'archiving');

  const tDir = storage.transcriptDir(channelKey);
  await fs.mkdir(tDir, { recursive: true });

  for (const v of filtered) {
    if (state.controller.abort) break;
    state.progress.current = v.id;
    state.progress.currentTitle = v.title || null;

    const existing = await storage.getVideo(channelKey, v.id);
    if (existing && existing.transcript_status === 'ok') {
      // Backfill missing metadata cheaply so operators don't have to run the
      // separate "Refresh metadata" job for channels pulled before
      // --write-info-json was wired in. Only fires when a field is actually
      // missing; subsequent re-pulls skip this branch entirely.
      const missingMetadata = !existing.upload_date || !Number.isFinite(existing.view_count);
      if (missingMetadata) {
        try {
          const info = await fetchVideoMetadata(v.id, tDir, state.controller);
          if (info) {
            await storage.saveVideo(channelKey, {
              ...existing,
              title: info.title || existing.title,
              duration: info.duration ?? existing.duration ?? null,
              upload_date: info.upload_date || existing.upload_date || null,
              view_count: info.view_count ?? existing.view_count ?? null,
              thumbnail: info.thumbnail || existing.thumbnail || null,
              description: info.description ?? existing.description ?? null,
            });
          }
        } catch {
          // Metadata refresh is best-effort; a failure here shouldn't stop the pull.
        }
      }
      state.progress.skipped++;
      state.progress.done++;
      emit();
      continue;
    }

    const result = await pullTranscript(v.id, tDir, language, state.controller);
    // If a cancel landed mid-pull, exit cleanly without persisting a bogus
    // "unavailable" record for the killed video.
    if (state.controller.abort) break;
    const segText = result.ok ? result.segments.map((s) => s.text).join(' ') : '';
    // Prefer full metadata from --write-info-json (upload_date / view_count
    // are missing from --flat-playlist results); fall back to the listing
    // values when the info JSON wasn't available.
    const info = result.info || {};
    const record = {
      id: v.id,
      title: info.title || v.title || existing?.title || null,
      url: v.url || `https://www.youtube.com/watch?v=${v.id}`,
      duration: info.duration ?? v.duration ?? null,
      upload_date: info.upload_date ?? v.upload_date ?? null,
      view_count: info.view_count ?? v.view_count ?? null,
      thumbnail: info.thumbnail ?? v.thumbnail ?? null,
      description: info.description ?? v.description ?? null,
      transcript_status: result.ok ? 'ok' : 'unavailable',
      transcript_reason: result.ok ? null : result.reason,
      transcript_segments: result.ok ? result.segments.length : 0,
      transcript_file: result.ok ? result.file : null,
      transcript_source: result.ok ? 'yt-dlp' : null,
      available_languages: result.available_languages || null,
      word_count: result.ok ? wordCount(segText) : 0,
      archived_at: new Date().toISOString(),
    };
    await storage.saveVideo(channelKey, record);

    if (!result.ok) state.progress.failed++;
    state.progress.done++;
    emit();
    persist(state);

    // Pause between videos to stay below YouTube's per-IP rate limit.
    // Real-world testing on a 100-video channel hit 429s with 750ms; 1500ms
    // is comfortably below the threshold while only adding ~1 minute to a
    // 100-video pull.
    await sleep(1500);
  }

  state.progress.current = null;
  state.progress.currentTitle = null;

  // Roll up totals onto the channel record for fast Home-view stats.
  try {
    await storage.recomputeChannelTotals(channelKey);
  } catch (err) {
    console.error('Failed to recompute channel totals:', err.message);
  }

  finalize(state, state.controller.abort ? 'cancelled' : 'done');
}

function finalize(state, status) {
  state.status = status;
  state.finished_at = new Date().toISOString();
  persist(state);
  emit();
}

async function runRefreshMetadata(state) {
  const { channelKey } = state;
  setStatus(state, 'listing-videos');
  const all = await storage.listVideos(channelKey);
  state.progress.total = all.length;
  setStatus(state, 'archiving');

  const tDir = storage.transcriptDir(channelKey);
  await fs.mkdir(tDir, { recursive: true });

  for (const v of all) {
    if (state.controller.abort) break;
    state.progress.current = v.id;
    state.progress.currentTitle = v.title || null;
    try {
      const info = await fetchVideoMetadata(v.id, tDir, state.controller);
      if (state.controller.abort) break;
      if (info) {
        const updated = {
          ...v,
          title: info.title || v.title,
          duration: info.duration ?? v.duration ?? null,
          upload_date: info.upload_date || v.upload_date || null,
          view_count: info.view_count ?? v.view_count ?? null,
          thumbnail: info.thumbnail || v.thumbnail || null,
          description: info.description ?? v.description ?? null,
        };
        await storage.saveVideo(channelKey, updated);
      } else {
        state.progress.failed++;
      }
    } catch (err) {
      if (state.controller.abort) break;
      state.progress.failed++;
      console.warn(`refresh-metadata: ${v.id} failed:`, err.message?.slice(0, 200));
    }
    state.progress.done++;
    emit();
    persist(state);
    await sleep(750); // metadata-only is lighter than caption pull, can go faster
  }

  state.progress.current = null;
  state.progress.currentTitle = null;
  finalize(state, state.controller.abort ? 'cancelled' : 'done');
}

async function runRetryUnavailable(state) {
  const { language } = state.options;
  const { channelKey } = state;

  setStatus(state, 'listing-videos');
  const all = await storage.listVideos(channelKey);
  const targets = all.filter((v) => v.transcript_status !== 'ok');
  state.progress.total = targets.length;
  setStatus(state, 'archiving');

  const tDir = storage.transcriptDir(channelKey);
  await fs.mkdir(tDir, { recursive: true });

  for (const v of targets) {
    if (state.controller.abort) break;
    state.progress.current = v.id;
    state.progress.currentTitle = v.title || null;

    const result = await pullTranscript(v.id, tDir, language, state.controller);
    if (state.controller.abort) break;

    const segText = result.ok ? result.segments.map((s) => s.text).join(' ') : '';
    const info = result.info || {};
    const updated = {
      ...v,
      // Backfill metadata fields that the original --flat-playlist listing
      // didn't capture. Existing values win only when the info JSON didn't
      // come back this time.
      title: info.title || v.title,
      duration: info.duration ?? v.duration ?? null,
      upload_date: info.upload_date || v.upload_date || null,
      view_count: info.view_count ?? v.view_count ?? null,
      thumbnail: info.thumbnail || v.thumbnail || null,
      description: info.description ?? v.description ?? null,
      transcript_status: result.ok ? 'ok' : 'unavailable',
      transcript_reason: result.ok ? null : result.reason,
      transcript_segments: result.ok ? result.segments.length : (v.transcript_segments || 0),
      transcript_file: result.ok ? result.file : v.transcript_file,
      transcript_source: result.ok ? 'yt-dlp' : (v.transcript_source || null),
      available_languages: result.available_languages || v.available_languages || null,
      word_count: result.ok ? wordCount(segText) : (v.word_count || 0),
      archived_at: new Date().toISOString(),
    };
    await storage.saveVideo(channelKey, updated);

    if (!result.ok) state.progress.failed++;
    state.progress.done++;
    emit();
    persist(state);

    await sleep(1500);
  }

  state.progress.current = null;
  state.progress.currentTitle = null;

  try {
    await storage.recomputeChannelTotals(channelKey);
  } catch (err) {
    console.error('Failed to recompute channel totals:', err.message);
  }

  finalize(state, state.controller.abort ? 'cancelled' : 'done');
}

async function loadPersistedJobs() {
  try {
    await fs.mkdir(JOBS_DIR, { recursive: true });
    const entries = await fs.readdir(JOBS_DIR);
    for (const f of entries) {
      if (!f.endsWith('.json')) continue;
      const data = await readJSONIfExists(path.join(JOBS_DIR, f));
      if (!data || !data.id) continue;
      // Anything that was active when the process died is now interrupted.
      if (ACTIVE_STATUSES.has(data.status)) {
        data.status = 'interrupted';
        data.finished_at = data.finished_at || new Date().toISOString();
      }
      jobs.set(data.id, { ...data, controller: { abort: false } });
    }
    // Persist the corrected statuses back to disk.
    for (const s of jobs.values()) {
      if (s.status === 'interrupted' && !s.finished_at_persisted) {
        await persist(s);
        s.finished_at_persisted = true;
      }
    }
  } catch (err) {
    console.error('Failed to load persisted jobs:', err.message);
  }
}

function subscribe(handler) {
  events.on('jobs', handler);
  return () => events.off('jobs', handler);
}

module.exports = {
  startArchiveJob,
  startRetryUnavailableJob,
  startRefreshMetadataJob,
  getJob,
  listJobs,
  cancelJob,
  loadPersistedJobs,
  subscribe,
  jobsDir,
};
