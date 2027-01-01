const { test } = require('node:test');
const assert = require('node:assert/strict');
const { isSafeChannelUrl, detectPlatform, isVideoId } = require('../server/utils');

test('detectPlatform — recognises YouTube variants', () => {
  assert.equal(detectPlatform('https://www.youtube.com/@channel'), 'youtube');
  assert.equal(detectPlatform('https://youtube.com/@channel'), 'youtube');
  assert.equal(detectPlatform('https://m.youtube.com/@channel'), 'youtube');
  assert.equal(detectPlatform('https://youtu.be/abc123'), 'youtube');
  assert.equal(detectPlatform('https://www.youtube-nocookie.com/embed/x'), 'youtube');
});

test('detectPlatform — recognises Instagram', () => {
  assert.equal(detectPlatform('https://www.instagram.com/handle'), 'instagram');
  assert.equal(detectPlatform('https://instagram.com/handle'), 'instagram');
  assert.equal(detectPlatform('https://instagram.com/reel/abc'), 'instagram');
});

test('detectPlatform — recognises TikTok', () => {
  assert.equal(detectPlatform('https://www.tiktok.com/@handle'), 'tiktok');
  assert.equal(detectPlatform('https://tiktok.com/@handle'), 'tiktok');
  assert.equal(detectPlatform('https://www.tiktok.com/@handle/video/12345'), 'tiktok');
});

test('detectPlatform — rejects look-alikes + garbage', () => {
  // Important: reject hosts that only CONTAIN youtube.com, to foil
  // https://www.youtube.com.evil.example spoofing.
  assert.equal(detectPlatform('https://www.youtube.com.evil.example/x'), null);
  assert.equal(detectPlatform('https://notyoutube.com/@x'), null);
  assert.equal(detectPlatform('https://evil.example/@x'), null);
  assert.equal(detectPlatform('not a url'), null);
  assert.equal(detectPlatform(null), null);
  assert.equal(detectPlatform(''), null);
});

test('isSafeChannelUrl — accepts http and https for supported platforms', () => {
  assert.equal(isSafeChannelUrl('https://www.youtube.com/@x'), true);
  assert.equal(isSafeChannelUrl('http://instagram.com/x'), true);
  assert.equal(isSafeChannelUrl('https://tiktok.com/@x'), true);
});

test('isSafeChannelUrl — rejects non-http protocols and oversized URLs', () => {
  assert.equal(isSafeChannelUrl('javascript:alert(1)'), false);
  assert.equal(isSafeChannelUrl('file:///etc/passwd'), false);
  assert.equal(isSafeChannelUrl('ftp://youtube.com/x'), false);
  assert.equal(isSafeChannelUrl('https://youtube.com/' + 'a'.repeat(3000)), false);
});

test('isVideoId — accepts YouTube + TikTok + Instagram ID shapes', () => {
  assert.equal(isVideoId('dQw4w9WgXcQ'), true);        // 11-char YouTube
  assert.equal(isVideoId('7234567890123456789'), true); // 19-digit TikTok
  assert.equal(isVideoId('Cxy-_abcDEF'), true);         // 11-char IG shortcode
});

test('isVideoId — rejects obvious garbage', () => {
  assert.equal(isVideoId(''), false);
  assert.equal(isVideoId('a'), false);
  assert.equal(isVideoId('../etc/passwd'), false);
  assert.equal(isVideoId('a'.repeat(50)), false);
  assert.equal(isVideoId(null), false);
  assert.equal(isVideoId(123), false);
});

// dateRangeToYmd is not exported from jobs.js — re-implement the same mapping
// here to spot-check the contract the UI and server rely on.
test('dateRange UI tokens map to the expected yt-dlp --dateafter shape', () => {
  // Contract: any of the accepted tokens yields either null (all time) or
  // an 8-digit YYYYMMDD string roughly matching months-ago from today.
  const toYmd = (r) => {
    if (!r || r === 'all') return null;
    const now = new Date();
    const m = { '3m': -3, '6m': -6, '1y': -12, '2y': -24 }[r];
    if (!m) return null;
    const d = new Date(now.getFullYear(), now.getMonth() + m, now.getDate());
    const y = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${y}${mm}${dd}`;
  };
  assert.equal(toYmd('all'), null);
  assert.equal(toYmd(null), null);
  assert.equal(toYmd('unknown'), null);
  for (const r of ['3m', '6m', '1y', '2y']) {
    const v = toYmd(r);
    assert.match(v, /^\d{8}$/, `${r} should be YYYYMMDD, got ${v}`);
  }
});
