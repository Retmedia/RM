import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, existsSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'app-test-')), PORT = 3900 + process.pid % 90, U = `http://localhost:${PORT}`;
let srv;
const tone = (s, name = `t${s}.webm`) => { const f = join(dir, name); if (!existsSync(f)) execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `sine=300:duration=${s}`, '-c:a', 'libopus', '-b:a', '24k', f]); return readFileSync(f); };
const call = async (who, method, path, body, headers = { 'x-app': '1' }) => {
  const r = await fetch(U + path, { method, headers: { ...headers, ...(who && { cookie: who }) }, body: body instanceof Uint8Array ? body : body && JSON.stringify(body) });
  return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], headers: r.headers, d: await r.json().catch(() => null) };
};
let ip = 1;
const join_ = async n => (await call('', 'POST', '/api/signup', { username: n, name: n, email: n + '@example.com', password: 'password1', terms: true }, { 'x-app': '1', 'x-forwarded-for': '10.0.0.' + ip++ })).cookie;
const post = async (who, s = 4, q = '') => { const r = await call(who, 'POST', '/api/notes?' + q, tone(s)); assert.equal(r.status, 200, JSON.stringify(r.d)); return r.d.note; };
const home = async w => (await call(w, 'GET', '/api/home')).d.notes.map(n => n.id);
let ann, bob, cat;
before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, DATA_DIR: join(dir, 'data'), MAIL_DIR: join(dir, 'mail'), TRUST_PROXY: '1', PORT, PUBLIC_URL: U, ADMIN: 'cat' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise(r => srv.stdout.once('data', r));
  [ann, bob, cat] = [await join_('ann'), await join_('bob'), await join_('cat')];
});
after(() => { srv.kill(); rmSync(dir, { recursive: true, force: true }); });

test('accounts: wrong password, duplicate, no session, cross-site post', async () => {
  assert.equal((await call('', 'POST', '/api/login', { username: 'ann', password: 'nope' })).status, 401);
  assert.equal((await call('', 'POST', '/api/login', { username: 'ghost', password: 'nope' })).status, 401);
  assert.equal((await call('', 'POST', '/api/login', { username: 'ANN', password: 'password1' })).status, 200);
  assert.equal((await call('', 'POST', '/api/signup', { username: 'ann', name: 'x', email: 'new@example.com', password: 'password1', terms: true })).status, 409);
  assert.equal((await call('', 'POST', '/api/signup', { username: 'zed', name: 'x', email: 'ann@example.com', password: 'password1', terms: true })).status, 409);
  assert.equal((await call('', 'POST', '/api/signup', { username: 'zed', name: 'x', password: 'password1', terms: true })).status, 400);
  assert.equal((await call('', 'POST', '/api/signup', { username: 'zed', name: 'x', email: 'zed@example.com', password: 'password1' })).status, 400);
  assert.equal((await call('', 'POST', '/api/login', { username: 'Ann@Example.com', password: 'password1' })).status, 200);
  assert.equal((await call('', 'GET', '/api/home')).status, 401);
  assert.equal((await call(ann, 'POST', '/api/logout', {}, {})).status, 403);
});
test('home plays only people you follow, oldest first, then ends', async () => {
  const a = await post(bob), b = await post(bob), c = await post(cat);
  assert.deepEqual(await home(ann), []);
  await call(ann, 'POST', '/api/u/bob/follow', { on: true });
  assert.deepEqual(await home(ann), [a.id, b.id]);
  await call(ann, 'POST', `/api/notes/${a.id}/heard`, {}); await call(ann, 'POST', `/api/notes/${b.id}/heard`, {});
  assert.deepEqual(await home(ann), []);
  assert.deepEqual((await call(ann, 'GET', '/api/everyone')).d.notes.map(n => n.id), [c.id]);
});
test('3 second floor, 60 second reply cap, junk refused, no leftovers', async () => {
  assert.equal((await call(ann, 'POST', '/api/notes', tone(2))).status, 400);
  assert.equal((await call(ann, 'POST', '/api/notes', Buffer.from('not audio'))).status, 400);
  const n = await post(bob);
  assert.equal((await call(ann, 'POST', '/api/notes?parent=' + n.id, tone(70))).status, 400);
  assert.deepEqual(readdirSync(join(dir, 'data/tmp')).filter(f => !f.endsWith('.f32')), []);
});
test('a reply reaches the person it answers even if they do not follow back', async () => {
  const n = await post(bob), r = await post(ann, 4, 'parent=' + n.id);
  assert.ok((await home(bob)).includes(r.id));
  assert.equal((await call(bob, 'GET', '/api/notes/' + n.id)).d.replies.length, 1);
  assert.ok(!(await call(cat, 'GET', '/api/everyone')).d.notes.some(x => x.id === r.id));
});
test('groups need joining before posting', async () => {
  assert.equal((await call(bob, 'POST', '/api/communities', { name: 'MMA', about: 'Fights' })).status, 200);
  assert.equal((await call(ann, 'POST', '/api/notes?community=mma', tone(4))).status, 403);
  await call(ann, 'POST', '/api/c/mma/join', { on: true });
  const n = await post(ann, 4, 'community=mma');
  assert.equal((await call(cat, 'GET', '/api/c/mma')).d.notes[0].id, n.id);
});
test('blocking hides both ways, including the audio file; reports reach the admin', async () => {
  const n = await post(ann);
  assert.equal((await call(cat, 'POST', `/api/notes/${n.id}/report`, { reason: 'Spam' })).status, 200);
  assert.ok((await call(cat, 'GET', '/api/admin/queue')).d.items.some(i => i.id === n.id));
  assert.equal((await call(bob, 'GET', '/api/admin/queue')).status, 403);
  await call(ann, 'POST', '/api/u/bob/block', { on: true });
  assert.equal((await fetch(U + n.audio, { headers: { cookie: bob } })).status, 404);
  assert.equal((await call(bob, 'GET', '/api/u/ann')).status, 404);
  await call(ann, 'POST', '/api/u/bob/block', { on: false });
});
test('delete is owner only', async () => {
  const n = await post(ann);
  assert.equal((await call(bob, 'DELETE', '/api/notes/' + n.id)).status, 403);
  assert.equal((await call(ann, 'DELETE', '/api/notes/' + n.id)).status, 200);
  assert.ok(!existsSync(join(dir, 'data/audio', n.id + '.mp3')));
});
test('audio supports ranges and needs a login', async () => {
  const n = await post(ann);
  assert.equal((await fetch(U + n.audio)).status, 401);
  const r = await fetch(U + n.audio, { headers: { cookie: ann, range: 'bytes=0-99' } });
  assert.equal(r.status, 206); assert.equal((await r.arrayBuffer()).byteLength, 100);
});
test('only 10+ minute memos go to the podcast feed, and only once switched on', async () => {
  const short = await post(cat, 5), long = await post(cat, 605, 'title=Long%20%26%20loud');
  assert.equal((await fetch(U + '/feed/cat.xml')).status, 404);
  assert.equal((await fetch(U + long.audio)).status, 401);
  assert.equal((await call(cat, 'POST', '/api/me', { email: '' })).status, 400); // an account keeps its email
  await call(cat, 'POST', '/api/me', { podcast: true, email: 'cat@example.com' });
  const xml = await (await fetch(U + '/feed/cat.xml')).text();
  assert.ok(xml.includes(long.id) && !xml.includes(short.id) && xml.includes('Long &#38; loud'));
  writeFileSync(join(dir, 'f.xml'), xml); execFileSync('python3', ['-c', 'import sys,xml.dom.minidom as m;m.parse(sys.argv[1])', join(dir, 'f.xml')]);
  assert.equal((await fetch(U + long.audio)).status, 200);
  assert.equal((await fetch(U + short.audio)).status, 401);
});
test('clips render as vertical video, for the owner only', async () => {
  const n = await post(ann);
  for (let i = 0; i < 100 && (await call(ann, 'GET', '/api/notes/' + n.id)).d.note.captions === 'pending'; i++) await new Promise(r => setTimeout(r, 200));
  assert.equal((await call(bob, 'POST', `/api/notes/${n.id}/clip`)).status, 404);
  const r = await call(ann, 'POST', `/api/notes/${n.id}/clip`); assert.equal(r.status, 200, JSON.stringify(r.d));
  const f = join(dir, 'c.mp4'); writeFileSync(f, Buffer.from(await (await fetch(U + r.d.url, { headers: { cookie: ann } })).arrayBuffer()));
  assert.match(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height,codec_name', '-of', 'csv=p=0', f]).toString(), /h264,1080,1920[\s\S]*aac/);
});
test('captions can be fixed by the owner', async () => {
  const n = await post(ann);
  for (let i = 0; i < 100 && (await call(ann, 'GET', '/api/notes/' + n.id)).d.note.captions === 'pending'; i++) await new Promise(r => setTimeout(r, 200));
  assert.equal((await call(bob, 'POST', `/api/notes/${n.id}/caption`, { text: 'hi' })).status, 404);
  const r = await call(ann, 'POST', `/api/notes/${n.id}/caption`, { text: 'New shoes. Day one.' });
  assert.deepEqual(r.d.note.words.map(w => w[0]), ['New', 'shoes.', 'Day', 'one.']);
  assert.equal((await call(cat, 'GET', '/api/search?q=day%20one')).d.notes[0].id, n.id);
});
test('deleting an account removes its memos', async () => {
  const dan = await join_('dan'), n = await post(dan);
  assert.equal((await call(dan, 'DELETE', '/api/me', { password: 'wrong' })).status, 401);
  assert.equal((await call(dan, 'DELETE', '/api/me', { password: 'password1' })).status, 200);
  assert.equal((await call(ann, 'GET', '/api/notes/' + n.id)).status, 404);
  assert.ok(!existsSync(join(dir, 'data/audio', n.id + '.mp3')));
});

const mails = () => readdirSync(join(dir, 'mail')).sort().map(f => JSON.parse(readFileSync(join(dir, 'mail', f))));
const wait = ms => new Promise(r => setTimeout(r, ms));
test('password reset by email: one use, logs out other devices, same answer for strangers', async () => {
  const eve = await join_('eve');
  assert.deepEqual((await call('', 'POST', '/api/password/forgot', { who: 'nobody' })).d, { sent: true });
  assert.deepEqual((await call('', 'POST', '/api/password/forgot', { who: 'EVE@example.com' })).d, { sent: true });
  await wait(100);
  const m = mails().at(-1); assert.equal(m.to, 'eve@example.com');
  const token = /#reset-([0-9a-f]{64})/.exec(m.text)[1];
  assert.equal((await call('', 'POST', '/api/password/reset', { token, password: 'short' })).status, 400);
  const r = await call('', 'POST', '/api/password/reset', { token, password: 'brandnew99' }); assert.equal(r.status, 200);
  assert.equal((await call('', 'POST', '/api/password/reset', { token, password: 'again12345' })).status, 400);
  assert.equal((await call(eve, 'GET', '/api/home')).status, 401); // old session is gone
  assert.equal((await call('', 'POST', '/api/login', { username: 'eve', password: 'password1' })).status, 401);
  assert.equal((await call('', 'POST', '/api/login', { username: 'eve', password: 'brandnew99' })).status, 200);
  assert.equal((await call(r.cookie, 'POST', '/api/password/change', { old: 'wrong', password: 'another123' })).status, 401);
  assert.equal((await call(r.cookie, 'POST', '/api/password/change', { old: 'brandnew99', password: 'another123' })).status, 200);
});
test('private accounts: followers ask first, strangers hear nothing, going public lets them in', async () => {
  const pia = await join_('pia'), ray = await join_('ray'), sue = await join_('sue');
  await call(pia, 'POST', '/api/me', { private: true });
  const n = await post(pia);
  assert.equal((await call(ray, 'GET', '/api/u/pia')).d.person.locked, true);
  assert.deepEqual((await call(ray, 'GET', '/api/u/pia')).d.notes, []);
  assert.ok(!(await call(ray, 'GET', '/api/everyone')).d.notes.some(x => x.id === n.id));
  assert.equal((await fetch(U + n.audio, { headers: { cookie: ray } })).status, 404);
  const f = await call(ray, 'POST', '/api/u/pia/follow', { on: true });
  assert.equal(f.d.person.requested, true); assert.equal(f.d.person.following, false);
  assert.deepEqual(await home(ray), []);
  assert.equal((await call(pia, 'GET', '/api/me')).d.me.requests, 1);
  assert.equal((await call(pia, 'GET', '/api/requests')).d.people[0].username, 'ray');
  await call(pia, 'POST', '/api/requests/ray', { approve: true });
  assert.deepEqual(await home(ray), [n.id]);
  assert.ok(!(await call(ray, 'GET', '/api/everyone')).d.notes.some(x => x.id === n.id)); // still not public
  await call(sue, 'POST', '/api/u/pia/follow', { on: true });
  assert.equal((await call(pia, 'POST', '/api/me', { podcast: true })).status, 400);
  await call(pia, 'POST', '/api/me', { private: false });
  assert.deepEqual(await home(sue), [n.id]);
});
test('moderation: slurs refused, three reports hide a memo, moderator dismisses, removes and bans', async () => {
  assert.equal((await call('', 'POST', '/api/signup', { username: 'n1gg3r', name: 'x', email: 'x@example.com', password: 'password1', terms: true }, { 'x-app': '1', 'x-forwarded-for': '10.0.1.1' })).status, 400);
  const tom = await join_('tom'), uma = await join_('uma'), vic = await join_('vic');
  assert.equal((await call(tom, 'POST', '/api/notes?title=' + encodeURIComponent('k y s'), tone(4))).status, 400);
  const n = await post(tom);
  for (const w of [uma, vic]) await call(w, 'POST', `/api/notes/${n.id}/report`, { reason: 'Spam' });
  assert.ok((await call(ann, 'GET', '/api/everyone')).d.notes.some(x => x.id === n.id));
  assert.equal((await call(tom, 'POST', `/api/notes/${n.id}/report`, { reason: 'Spam' })).status, 400); // not your own
  await call(bob, 'POST', `/api/notes/${n.id}/report`, { reason: 'Spam' });
  assert.ok(!(await call(ann, 'GET', '/api/everyone')).d.notes.some(x => x.id === n.id)); // hidden after 3
  assert.equal((await call(tom, 'GET', '/api/notes/' + n.id)).d.note.hidden, true); // the author still sees it, marked
  const q = (await call(cat, 'GET', '/api/admin/queue')).d.items.find(i => i.id === n.id);
  assert.equal(q.hidden, true); assert.equal(q.reports, 3);
  assert.equal((await fetch(U + n.audio, { headers: { cookie: cat } })).status, 200); // moderator can listen
  await call(cat, 'POST', `/api/admin/notes/${n.id}`, { action: 'dismiss' });
  assert.ok((await call(ann, 'GET', '/api/everyone')).d.notes.some(x => x.id === n.id));
  const m = await post(tom);
  await call(cat, 'POST', `/api/admin/notes/${m.id}`, { action: 'remove' });
  assert.equal((await call(tom, 'GET', '/api/notes/' + m.id)).status, 404);
  assert.equal((await call(cat, 'POST', '/api/admin/users/cat', { action: 'ban' })).status, 404);
  await call(cat, 'POST', `/api/admin/notes/${n.id}`, { action: 'ban' });
  assert.equal((await call(tom, 'GET', '/api/home')).status, 401);
  assert.equal((await call('', 'POST', '/api/login', { username: 'tom', password: 'password1' })).status, 403);
  assert.equal((await call(ann, 'GET', '/api/notes/' + n.id)).status, 404);
  assert.equal((await call(ann, 'GET', '/api/u/tom')).status, 404);
  await call(cat, 'POST', '/api/admin/users/tom', { action: 'unban' });
  assert.equal((await call('', 'POST', '/api/login', { username: 'tom', password: 'password1' })).status, 200);
});
test('rate limits stop floods', async () => {
  const wes = await join_('wes');
  let last; for (let i = 0; i < 31; i++) last = await call(wes, 'POST', '/api/u/ann/follow', { on: i % 2 === 0 });
  assert.equal(last.status, 200);
  for (let i = 0; i < 6; i++) last = await call('', 'POST', '/api/password/forgot', { who: 'nobody' + i }, { 'x-app': '1', 'x-forwarded-for': '10.9.9.9' });
  assert.equal(last.status, 429);
});
test('new people get suggestions, onboarding flag, data export, legal pages and health check', async () => {
  const yan = await join_('yan');
  const me = (await call(yan, 'GET', '/api/me')).d.me; assert.equal(me.onboarded, false);
  assert.ok((await call(yan, 'GET', '/api/suggest')).d.people.length > 0);
  assert.ok(!(await call(yan, 'GET', '/api/suggest')).d.people.some(p => p.private));
  assert.equal((await call(yan, 'POST', '/api/me', { onboarded: true })).d.me.onboarded, true);
  const n = await post(yan), ex = await call(yan, 'GET', '/api/me/export');
  assert.equal(ex.d.account.email, 'yan@example.com'); assert.equal(ex.d.memos[0].id, n.id);
  for (const p of ['/terms', '/privacy', '/guidelines']) assert.match(await (await fetch(U + p)).text(), /Mummble/);
  assert.equal(await (await fetch(U + '/healthz')).text(), 'ok');
});
test('typed and GIF replies: filtered, counted, owner can clear their thread, reports hide them', async () => {
  const zoe = await join_('zoe'), n = await post(zoe);
  assert.equal((await call(ann, 'POST', `/api/notes/${n.id}/texts`, {})).status, 400);
  assert.equal((await call(ann, 'POST', `/api/notes/${n.id}/texts`, { body: 'kys' })).status, 400);
  assert.equal((await call(ann, 'POST', `/api/notes/${n.id}/texts`, { gif: '../evil' })).status, 400);
  const t = (await call(ann, 'POST', `/api/notes/${n.id}/texts`, { body: 'Ha, same thing happened to me' })).d.text;
  const g = (await call(bob, 'POST', `/api/notes/${n.id}/texts`, { gif: 'abc123XYZ' })).d.text;
  assert.equal(t.body, 'Ha, same thing happened to me'); assert.equal(g.gif.url, 'https://i.giphy.com/abc123XYZ.gif');
  const d = (await call(cat, 'GET', '/api/notes/' + n.id)).d;
  assert.deepEqual(d.texts.map(x => x.id), [t.id, g.id]); assert.equal(d.note.replies, 2);
  assert.equal((await call(bob, 'DELETE', '/api/texts/' + t.id)).status, 403);
  assert.equal((await call(zoe, 'DELETE', '/api/texts/' + g.id)).status, 200); // the memo's owner can clear their thread
  for (const w of [bob, cat, zoe]) await call(w, 'POST', `/api/texts/${t.id}/report`, { reason: 'Spam' });
  assert.deepEqual((await call(bob, 'GET', '/api/notes/' + n.id)).d.texts, []);
  assert.ok((await call(cat, 'GET', '/api/admin/queue')).d.texts.some(x => x.id === t.id && x.hidden));
  await call(cat, 'POST', `/api/admin/texts/${t.id}`, { action: 'dismiss' });
  assert.equal((await call(bob, 'GET', '/api/notes/' + n.id)).d.texts.length, 1);
});
