// Packs the demo into one self-contained HTML file (fonts, sounds and video inside), for sharing a clickable preview.
// Usage: node scripts/build-preview.mjs out.html
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), out = process.argv[2] || join(R, 'preview.html');
const b64 = (f, type) => `data:${type};base64,${readFileSync(f).toString('base64')}`;
const css = readFileSync(join(R, 'public/app.css'), 'utf8').replace('url(fonts/Gabarito.ttf)', `url(${b64(join(R, 'public/fonts/Gabarito.ttf'), 'font/ttf')})`);
const audio = Object.fromEntries(readdirSync(join(R, 'demo/audio')).filter(f => f.endsWith('.mp3')).map(f => [f.slice(0, -4), b64(join(R, 'demo/audio', f), 'audio/mpeg')]));
const data = { notes: JSON.parse(readFileSync(join(R, 'demo/notes.json'), 'utf8')), audio, clip: b64(join(R, 'demo/clip.mp4'), 'video/mp4'), gifs: readdirSync(join(R, 'demo/gifs')).sort().map(f => b64(join(R, 'demo/gifs', f), 'image/gif')) };
const js = s => s.replace(/<\/script/gi, '<\\/script');
writeFileSync(out, `<!DOCTYPE html>
<html lang="en" data-theme="dark"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#06050a">
<title>Mummble preview</title>
<meta name="claude:search" content="Clickable preview of Mummble, a voice memo social app with a dark animated design. Sign up, follow people, swipe full-screen memos with captions that light up word by word, record with a glowing mic button, and try private accounts and the moderation queue.">
<link rel="icon" href="${b64(join(R, 'public/icon.svg'), 'image/svg+xml')}">
<style>${css}</style>
</head><body>
<div id="app"></div>
<div id="toast" role="status" aria-live="polite"></div>
<audio id="player" preload="auto" playsinline></audio>
<script>window.DEMO_DATA=${js(JSON.stringify(data))};</script>
<script>${js(readFileSync(join(R, 'demo/demo.js'), 'utf8'))}</script>
<script>${js(readFileSync(join(R, 'public/app.js'), 'utf8'))}</script>
</body></html>`);
console.log('wrote', out, (readFileSync(out).length / 1e6).toFixed(1) + ' MB');
