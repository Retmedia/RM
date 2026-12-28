import { spawn, fork } from 'node:child_process';
import { existsSync, writeFileSync, mkdtempSync, rmSync, copyFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, DATA, MODEL, MAX, FEED, APP_NAME, colorOf } from './config.js';

// At most two ffmpeg jobs at once; the rest wait their turn.
let active = 0; const waiting = [];
async function slot(fn) {
  if (active >= 2) await new Promise(r => waiting.push(r)); else active++;
  try { return await fn(); } finally { const n = waiting.shift(); if (n) n(); else active--; }
}
function ffmpeg(args, { cwd, timeout = 600e3 } = {}) {
  return slot(() => new Promise((ok, no) => {
    const p = spawn('ffmpeg', ['-hide_banner', '-nostdin', '-v', 'error', '-y', ...args], { cwd, timeout });
    const out = []; let err = '';
    p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => { err = (err + d).slice(-2000); });
    p.on('error', no); p.on('close', c => c === 0 ? ok(Buffer.concat(out)) : no(new Error('ffmpeg: ' + err.trim())));
  }));
}
// Uploads are untrusted: only local files, only ordinary audio containers.
const SAFE_AUDIO = ['-protocol_whitelist', 'file', '-format_whitelist', 'matroska,webm,mov,mp4,m4a,3gp,3g2,mj2,mp3,wav,ogg,aac,flac'];
const SAFE_IMAGE = ['-protocol_whitelist', 'file', '-format_whitelist', 'jpeg_pipe,png_pipe,webp_pipe,image2'];

// Any browser's recording becomes one MP3 that plays everywhere (and that podcast apps accept).
export async function toMp3(src, dst) {
  await ffmpeg([...SAFE_AUDIO, '-i', src, '-map', '0:a:0', '-vn', '-t', String(MAX), '-ac', '1', '-ar', '44100', '-b:a', '64k', '-map_metadata', '-1', dst]);
  const pcm = await ffmpeg(['-i', dst, '-ac', '1', '-ar', '4000', '-f', 's16le', '-']);
  const n = pcm.length >> 1, seconds = n / 4000;
  const bars = (from, to) => {
    const P = 56, out = [];
    for (let i = 0; i < P; i++) {
      const a = Math.floor(from + (to - from) * i / P), b = Math.max(a + 1, Math.floor(from + (to - from) * (i + 1) / P));
      let s = 0; for (let j = a; j < b && j < n; j++) s += pcm.readInt16LE(j * 2) ** 2;
      out.push(Math.sqrt(s / (b - a)));
    }
    const top = Math.max(...out, 1);
    return out.map(v => Math.max(6, Math.round(v / top * 100)));
  };
  return { seconds, peaks: bars(0, n), clipPeaks: bars(0, Math.min(n, FEED * 4000)) };
}
export const toPhoto = (src, dst) => ffmpeg([...SAFE_IMAGE, '-i', src, '-frames:v', '1', '-vf', "scale=512:512:force_original_aspect_ratio=increase,crop=512:512", '-map_metadata', '-1', '-q:v', '4', dst], { timeout: 30e3 });

// ---- captions ----
export const captionsOn = process.env.CAPTIONS !== 'off' && existsSync(join(MODEL, 'tokens.txt'));
let worker, ready; const jobs = new Map();
function getWorker() {
  if (worker) return ready;
  const w = worker = fork(join(ROOT, 'lib/caption-worker.js'), [MODEL], { serialization: 'json' });
  ready = new Promise((ok, no) => {
    w.on('message', m => { if (m.ready) return ok(w); const j = jobs.get(m.id); jobs.delete(m.id); m.error ? j?.no(new Error(m.error)) : j?.ok(m.words); });
    w.on('exit', c => { const e = new Error('caption worker stopped: ' + c); if (worker === w) worker = null; no(e); for (const j of jobs.values()) j.no(e); jobs.clear(); });
  });
  ready.catch(() => {});
  return ready;
}
export async function transcribe(id, mp3) {
  const pcm = join(DATA, 'tmp', id + '.f32');
  try {
    await ffmpeg(['-i', mp3, '-ac', '1', '-ar', '16000', '-f', 'f32le', pcm]);
    const w = await getWorker();
    return await new Promise((ok, no) => { jobs.set(id, { ok, no }); w.send({ id, pcm }); });
  } finally { rmSync(pcm, { force: true }); }
}
export const stopWorker = () => worker?.kill();

// ---- captioned vertical video for TikTok, Reels and Shorts ----
const assTime = s => { const c = Math.round(s * 100); return `${Math.floor(c / 360000)}:${String(Math.floor(c / 6000) % 60).padStart(2, '0')}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`; };
const assText = s => s.replace(/[{}\\\r\n]/g, ' ');
export async function makeClip({ mp3, dst, username, name, words, seconds, photo }) {
  const dir = mkdtempSync(join(DATA, 'tmp', 'clip-')), len = Math.min(seconds, FEED), bg = colorOf(username);
  try {
    copyFileSync(join(ROOT, 'public/fonts/Gabarito.ttf'), join(dir, 'f.ttf'));
    const lines = [], w = words.filter(x => x[1] < len);
    for (let i = 0; i < w.length;) {
      let j = i, chars = 0;
      while (j < w.length && j - i < 7 && chars < 34) { chars += w[j][0].length + 1; j++; if (/[.?!]$/.test(w[j - 1][0])) break; }
      lines.push([w[i][1], j < w.length ? w[j][1] : len, w.slice(i, j).map(x => x[0]).join(' ')]); i = j;
    }
    const ev = (a, b, style, t) => `Dialogue: 0,${assTime(a)},${assTime(b)},${style},,0,0,0,,${t}`;
    const style = (n, size, color, al, mv) => `Style: ${n},Gabarito,${size},${color},&H00000000,&H00000000,&H00000000,1,1,0,0,${al},90,90,${mv}`;
    const INK = '&H0020141A';
    writeFileSync(join(dir, 's.ass'), `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV
${style('Name', 68, INK, 8, 640)}
${style('Cap', 104, INK, 8, 1110)}
${style('App', 46, INK, 2, 150)}
${style('Face', 170, INK, 5, 0)}
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
${photo ? '' : ev(0, len, 'Face', `{\\pos(540,430)}${assText(name.split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase())}`)}
${ev(0, len, 'Name', assText(name))}
${lines.map(l => ev(l[0], l[1], 'Cap', assText(l[2]))).join('\n')}
${ev(0, len, 'App', `@${username} on ${assText(APP_NAME)}`)}
`);
    const circle = "format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(lte(hypot(X-180,Y-180),178),255,0)'";
    const face = photo ? `[2:v]scale=360:360,${circle}[p]` : `color=c=white:s=360x360:d=0.04,${circle}[p]`;
    await ffmpeg(['-f', 'lavfi', '-i', `color=c=0x${bg.slice(1)}:s=1080x1920:r=30:d=${len}`, '-t', String(len), '-i', mp3, ...(photo ? ['-i', photo] : []),
      '-filter_complex', `${face};[1:a]asplit[a][b];[b]showwaves=s=900x240:mode=cline:rate=30:draw=full:scale=sqrt:colors=0x1a1420[w];[0:v][p]overlay=360:250:eof_action=repeat[x];[x][w]overlay=90:790[y];[y]ass=s.ass:fontsdir=.[v]`,
      '-map', '[v]', '-map', '[a]', '-t', String(len), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', 'out.mp4'], { cwd: dir });
    renameSync(join(dir, 'out.mp4'), dst);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
