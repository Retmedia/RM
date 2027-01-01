const path = require('node:path');
const fs = require('node:fs/promises');

// Supported platforms. yt-dlp handles extraction for all three natively —
// the validator just gates which URLs Ekko will accept.
const PLATFORM_HOSTS = {
  youtube: [/(^|\.)youtube\.com$/i, /^youtu\.be$/i, /(^|\.)youtube-nocookie\.com$/i],
  instagram: [/(^|\.)instagram\.com$/i],
  tiktok: [/(^|\.)tiktok\.com$/i],
};

function detectPlatform(input) {
  if (typeof input !== 'string') return null;
  let u;
  try { u = new URL(input); } catch { return null; }
  const host = u.hostname.toLowerCase();
  for (const [name, patterns] of Object.entries(PLATFORM_HOSTS)) {
    if (patterns.some((re) => re.test(host))) return name;
  }
  return null;
}

function isSafeChannelUrl(input) {
  if (typeof input !== 'string' || input.length > 2048) return false;
  let u;
  try { u = new URL(input); } catch { return false; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
  return detectPlatform(input) !== null;
}

function isVideoId(id) {
  // YouTube: 11 chars alphanumeric+_-. TikTok: long digit string (typically
  // 17-19 digits). Instagram: 11-char alphanumeric shortcode. We just check
  // that it's a reasonable-looking identifier, since yt-dlp validates for real.
  return typeof id === 'string' && /^[A-Za-z0-9_-]{5,32}$/.test(id);
}

function slugify(input) {
  return String(input || '')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'untitled';
}

// Atomic write via tmp + rename. Tmp filename includes pid + timestamp + a
// per-call counter so concurrent calls within the same millisecond (e.g.
// rapid jobs.persist + storage.patchChannelMeta from the same SSE tick)
// can't collide on the temp file.
let _atomicCounter = 0;
async function writeJSONAtomic(filepath, data) {
  const tmp = `${filepath}.${process.pid}.${Date.now()}.${_atomicCounter++}.tmp`;
  await fs.mkdir(path.dirname(filepath), { recursive: true });
  await fs.writeFile(tmp, JSON.stringify(data, null, 2));
  await fs.rename(tmp, filepath);
}

async function readJSONIfExists(filepath, fallback = null) {
  try {
    const raw = await fs.readFile(filepath, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    if (e.code === 'ENOENT') return fallback;
    throw e;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = {
  isSafeChannelUrl,
  isVideoId,
  slugify,
  writeJSONAtomic,
  readJSONIfExists,
  sleep,
  detectPlatform,
};
