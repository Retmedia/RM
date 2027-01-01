const { execFile } = require('node:child_process');
const path = require('node:path');
const { promisify } = require('node:util');
const { isSafeChannelUrl } = require('./utils');

const execFileP = promisify(execFile);

const YT_DLP = path.resolve(
  __dirname, '..', 'bin',
  process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp'
);

// Supported platforms. yt-dlp's own extractor picks the right one from the
// URL — we don't have to do anything per-platform here beyond widening the
// validator to let them through.

// List every video on a channel / profile. `dateAfter` (YYYYMMDD) caps the
// pull to videos uploaded on or after that date, which powers the
// "last 3 months / 6 months / 1 year / 2 years" selectors.
async function listChannelVideos(channelUrl, { dateAfter } = {}) {
  if (!isSafeChannelUrl(channelUrl)) {
    throw new Error('Refusing to run yt-dlp on an unsupported URL');
  }
  const args = [
    '--flat-playlist',
    '--dump-json',
    '--no-warnings',
    '--ignore-errors',
  ];
  if (dateAfter) args.push('--dateafter', String(dateAfter));
  args.push(channelUrl);

  const { stdout } = await execFileP(YT_DLP, args, {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    timeout: 5 * 60 * 1000,
  });

  const videos = [];
  for (const line of stdout.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const v = JSON.parse(trimmed);
      if (v.id) videos.push(v);
    } catch { /* skip malformed lines */ }
  }
  return videos;
}

async function getChannelMetadata(channelUrl) {
  if (!isSafeChannelUrl(channelUrl)) {
    throw new Error('Refusing to run yt-dlp on an unsupported URL');
  }
  const args = [
    '--playlist-items', '0',
    '--dump-single-json',
    '--no-warnings',
    channelUrl,
  ];
  const { stdout } = await execFileP(YT_DLP, args, {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    timeout: 60 * 1000,
  });
  return JSON.parse(stdout);
}

module.exports = { listChannelVideos, getChannelMetadata, YT_DLP };
