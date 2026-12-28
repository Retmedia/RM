import http from 'node:http';
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { createReadStream, createWriteStream, statSync, rmSync, existsSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import { join, extname } from 'node:path';
import * as C from './lib/config.js';
import { get, all, run } from './lib/db.js';
import { toMp3, toPhoto, transcribe, makeClip, captionsOn, stopWorker } from './lib/media.js';
import { bad } from './lib/filter.js';
import { sendMail, mailOn } from './lib/mail.js';
import { page as legalPage } from './lib/legal.js';

const kdf = promisify(scrypt), now = () => Date.now(), sha = s => createHash('sha256').update(s).digest('hex');
const id = () => randomBytes(8).toString('hex');
const file = (kind, n) => join(C.DATA, kind, n);
class Fail extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const need = (ok, status, msg) => { if (!ok) throw new Fail(status, msg); };

// ---- request helpers ----
async function json(req) {
  let s = ''; for await (const d of req) { s += d; need(s.length < 2e4, 413, 'That is too long.'); }
  try { const v = JSON.parse(s || '{}'); return v && typeof v === 'object' ? v : {}; } catch { throw new Fail(400, 'Bad request.'); }
}
async function save(req, max) {
  const path = file('tmp', id()); let n = 0;
  const cap = new Transform({ transform(d, _, cb) { n += d.length; cb(n > max ? new Fail(413, 'That file is too big.') : null, d); } });
  try { await pipeline(req, cap, createWriteStream(path)); } catch (e) { rmSync(path, { force: true }); throw e; }
  return path;
}
const str = (v, max) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
const ipOf = req => (C.TRUST_PROXY && req.headers['x-forwarded-for']?.split(',').pop().trim()) || req.socket.remoteAddress;
const hits = new Map();
function limit(key, max, ms) {
  const t = now(), a = (hits.get(key) || []).filter(x => x > t - ms);
  need(a.length < max, 429, 'Too many tries. Wait a few minutes.');
  a.push(t); hits.set(key, a);
}
setInterval(() => { const t = now() - 864e5; for (const [k, a] of hits) if (a.at(-1) < t) hits.delete(k); run('DELETE FROM sessions WHERE expires<?', now()); run('DELETE FROM resets WHERE expires<?', now()); }, 36e5).unref();
const clean = (text, what) => need(!bad(text), 400, `That ${what} breaks the community rules. Try another.`);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const cookie = (v, age) => `sid=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${C.PUBLIC_URL.startsWith('https:') ? '; Secure' : ''}`;
function login(res, user) {
  const t = randomBytes(32).toString('hex');
  run('INSERT INTO sessions VALUES(?,?,?)', sha(t), user, now() + 90 * 864e5);
  res.setHeader('Set-Cookie', cookie(t, 90 * 86400));
}
const sid = req => /(?:^|;\s*)sid=([0-9a-f]{64})/.exec(req.headers.cookie || '')?.[1];
const whoami = req => { const t = sid(req); return t && get('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user WHERE s.token=? AND s.expires>? AND u.banned=0', sha(t), now()); };
const hash = async (p, salt = randomBytes(16).toString('hex')) => `${salt}:${(await kdf(p, salt, 64)).toString('hex')}`;
const DUMMY = await hash('x');

// ---- shapes sent to the client ----
const person = (u, me) => ({
  username: u.username, name: u.name, color: C.colorOf(u.username), photo: u.photo ? `/photo/${u.username}.jpg?v=${u.photo}` : null,
  you: u.id === me.id, following: !!get('SELECT 1 FROM follows WHERE a=? AND b=?', me.id, u.id), followsYou: !!get('SELECT 1 FROM follows WHERE a=? AND b=?', u.id, me.id),
  private: !!u.private, requested: !!get('SELECT 1 FROM requests WHERE a=? AND b=?', me.id, u.id),
});
// Private accounts: only approved followers hear them, plus anyone they reply to.
const CAN_HEAR = `au.banned=0 AND (au.private=0 OR au.id=:me OR EXISTS(SELECT 1 FROM follows f WHERE f.a=:me AND f.b=au.id) OR n.parent IN (SELECT id FROM notes WHERE user=:me))`;
const NOTE = `SELECT n.*, c.slug cslug, c.name cname,
 (SELECT count(*) FROM texts x WHERE x.note=n.id AND x.hidden=0) texts,
 (SELECT count(*) FROM laughs WHERE note=n.id) laughs,
 EXISTS(SELECT 1 FROM laughs WHERE note=n.id AND user=:me) laughed,
 EXISTS(SELECT 1 FROM heard WHERE note=n.id AND user=:me) heard,
 (SELECT count(*) FROM notes r WHERE r.parent=n.id) replies
 FROM notes n JOIN users au ON au.id=n.user LEFT JOIN communities c ON c.id=n.community
 WHERE ${CAN_HEAR} AND (n.hidden=0 OR n.user=:me) AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.a=:me AND b.b=n.user) OR (b.a=n.user AND b.b=:me))
 AND NOT EXISTS(SELECT 1 FROM reports p WHERE p.user=:me AND p.note=n.id) `;
const view = (n, me) => ({
  id: n.id, by: person(get('SELECT * FROM users WHERE id=?', n.user), me), parent: n.parent, title: n.title, prompt: n.prompt,
  community: n.cslug ? { slug: n.cslug, name: n.cname } : null, seconds: n.seconds, peaks: JSON.parse(n.peaks), clipPeaks: JSON.parse(n.clip_peaks),
  words: JSON.parse(n.words), captions: n.captions, created: n.created, laughs: n.laughs, laughed: !!n.laughed, heard: !!n.heard, replies: n.replies + (n.texts || 0),
  audio: `/audio/${n.id}.mp3`, ...(n.hidden && { hidden: true }),
});
const notes = (me, rest, p = {}) => all(NOTE + rest, { me: me.id, ...p }).map(n => view(n, me));
const oneNote = (me, nid) => { const [n] = notes(me, 'AND n.id=:nid', { nid }); need(n, 404, 'That memo is gone.'); return n; };
const findUser = (me, username) => {
  const u = get('SELECT * FROM users WHERE username=? AND banned=0', String(username).toLowerCase());
  need(u && !get('SELECT 1 FROM blocks WHERE a=? AND b=?', u.id, me.id), 404, 'Nobody here by that name.'); return u;
};
const community = (c, me) => ({ slug: c.slug, name: c.name, about: c.about, members: get('SELECT count(*) n FROM members WHERE community=?', c.id).n, joined: !!get('SELECT 1 FROM members WHERE community=? AND user=?', c.id, me.id) });
const findCommunity = slug => { const c = get('SELECT * FROM communities WHERE slug=?', slug); need(c, 404, 'No such community.'); return c; };
const isAdmin = u => !!C.ADMIN && u.username === C.ADMIN;
const meView = u => ({ ...person(u, u), podcast: !!u.podcast, email: u.email, admin: isAdmin(u), onboarded: !!u.onboarded, feedUrl: `${C.PUBLIC_URL}/feed/${u.username}.xml`,
  requests: get('SELECT count(*) n FROM requests WHERE b=?', u.id).n });
const toggle = (table, cols, a, b, on) => on ? run(`INSERT OR IGNORE INTO ${table}(${cols}) VALUES(?,?)`, a, b) : run(`DELETE FROM ${table} WHERE ${cols.split(',').map(c => c + '=?').join(' AND ')}`, a, b);
const like = q => '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
const dropFiles = n => { rmSync(file('audio', n + '.mp3'), { force: true }); rmSync(file('clips', n + '.mp4'), { force: true }); };
function dropNote(nid) {
  for (const r of all('WITH RECURSIVE t(id) AS (SELECT ? UNION SELECT n.id FROM notes n JOIN t ON n.parent=t.id) SELECT id FROM t', nid)) dropFiles(r.id);
  run('DELETE FROM notes WHERE id=?', nid);
}

// ---- captions run after posting, so posting never waits ----
async function caption(nid) {
  try {
    const words = await transcribe(nid, file('audio', nid + '.mp3'));
    const text = words.map(w => w[0]).join(' ');
    run("UPDATE notes SET words=?, caption=?, captions='ready', flag=? WHERE id=?", JSON.stringify(words), text, bad(text) ? 'language' : '', nid);
  } catch (e) { console.error('captions failed', nid, e.message); run("UPDATE notes SET captions='failed' WHERE id=?", nid); }
}
const clipping = new Map();

// ---- API ----
const routes = [];
const on = (method, path, fn, open) => routes.push({ method, re: new RegExp('^' + path.replace(/:\w+/g, '([\\w-]+)') + '$'), fn, open });

on('POST', '/api/signup', async ({ req, res }) => {
  limit('auth' + ipOf(req), 20, 6e5); limit('signup' + ipOf(req), 5, 36e5);
  const b = await json(req), username = str(b.username, 40).toLowerCase(), name = str(b.name, 40), email = str(b.email, 120).toLowerCase();
  need(/^[a-z0-9]{2,20}$/.test(username), 400, 'Usernames are 2 to 20 letters and numbers.');
  need(name, 400, 'Add your name so friends recognise you.');
  clean(username, 'username'); clean(name, 'name');
  need(EMAIL.test(email), 400, 'Add your email. It is how you get back in if you forget your password.');
  need(typeof b.password === 'string' && b.password.length >= 8 && b.password.length <= 200, 400, 'Use a password of at least 8 characters.');
  need(b.terms === true, 400, `Confirm you are ${C.MIN_AGE} or older and agree to the terms.`);
  const pass = await hash(b.password);
  need(!get('SELECT 1 FROM users WHERE username=?', username), 409, 'That username is taken.');
  need(!get('SELECT 1 FROM users WHERE email=? COLLATE NOCASE', email), 409, 'That email already has an account. Log in, or reset your password.');
  login(res, run('INSERT INTO users(username,name,pass,email,terms,onboarded,created) VALUES(?,?,?,?,?,0,?)', username, name, pass, email, now(), now()).lastInsertRowid);
  return { me: meView(get('SELECT * FROM users WHERE username=?', username)) };
}, true);
on('POST', '/api/login', async ({ req, res }) => {
  const b = await json(req), who = str(b.username, 120).toLowerCase().replace(/^@/, '');
  const u = get(who.includes('@') ? 'SELECT * FROM users WHERE email=? COLLATE NOCASE' : 'SELECT * FROM users WHERE username=?', who);
  limit('auth' + ipOf(req), 20, 6e5);
  const [salt, want] = (u?.pass || DUMMY).split(':'), got = (await hash(String(b.password || '').slice(0, 200), salt)).split(':')[1];
  need(timingSafeEqual(Buffer.from(want), Buffer.from(got)) && u, 401, 'That username and password do not match.');
  need(!u.banned, 403, 'This account was suspended for breaking the community rules.');
  login(res, u.id); return { me: meView(u) };
}, true);
on('POST', '/api/logout', ({ req, res }) => { const t = sid(req); if (t) run('DELETE FROM sessions WHERE token=?', sha(t)); res.setHeader('Set-Cookie', cookie('', 0)); return {}; }, true);
on('GET', '/api/me', ({ me }) => ({ app: C.APP_NAME, me: me ? meView(me) : null, prompt: C.promptFor(), minAge: C.MIN_AGE, mail: mailOn, giphy: me ? C.GIPHY_KEY : '' }), true);
on('POST', '/api/me', async ({ req, me }) => {
  const b = await json(req), name = b.name === undefined ? me.name : str(b.name, 40), email = b.email === undefined ? me.email : str(b.email, 120).toLowerCase();
  const podcast = b.podcast === undefined ? me.podcast : +!!b.podcast, priv = b.private === undefined ? me.private : +!!b.private;
  const onboarded = b.onboarded === undefined ? me.onboarded : +!!b.onboarded;
  need(name, 400, 'Your name cannot be empty.'); clean(name, 'name');
  need(!email || EMAIL.test(email), 400, 'That email does not look right.');
  need(email || !me.email, 400, 'Keep an email on your account so you can reset your password.');
  need(email === me.email || !get('SELECT 1 FROM users WHERE email=? COLLATE NOCASE AND id<>?', email, me.id), 409, 'That email is on another account.');
  need(!podcast || email, 400, 'Spotify and Apple email you a code to confirm the show, so add an email.');
  need(!(podcast && priv), 400, 'Podcast feeds are public, so turn off the private account first.');
  run('UPDATE users SET name=?, email=?, podcast=?, private=?, onboarded=? WHERE id=?', name, email, podcast, priv, onboarded, me.id);
  if (!priv) { run('INSERT OR IGNORE INTO follows(a,b) SELECT a,b FROM requests WHERE b=?', me.id); run('DELETE FROM requests WHERE b=?', me.id); } // going public lets everyone waiting in
  return { me: meView(get('SELECT * FROM users WHERE id=?', me.id)) };
});
on('POST', '/api/me/photo', async ({ req, me }) => {
  limit('photo' + me.id, 20, 864e5); const src = await save(req, 15e6);
  try { await toPhoto(src, file('photos', me.id + '.jpg')); } catch { throw new Fail(400, 'That photo could not be read. Try a JPG or PNG.'); } finally { rmSync(src, { force: true }); }
  run('UPDATE users SET photo=? WHERE id=?', now(), me.id);
  for (const n of all('SELECT id FROM notes WHERE user=?', me.id)) rmSync(file('clips', n.id + '.mp4'), { force: true });
  return { me: meView(get('SELECT * FROM users WHERE id=?', me.id)) };
});
on('DELETE', '/api/me', async ({ req, res, me }) => {
  const b = await json(req), [salt, want] = me.pass.split(':');
  limit('del' + me.id, 10, 6e5);
  need((await hash(String(b.password || '').slice(0, 200), salt)).split(':')[1] === want, 401, 'That password is not right.');
  for (const n of all('SELECT id FROM notes WHERE user=?', me.id)) dropNote(n.id);
  rmSync(file('photos', me.id + '.jpg'), { force: true });
  run('DELETE FROM users WHERE id=?', me.id); res.setHeader('Set-Cookie', cookie('', 0)); return {};
});

// ---- passwords ----
// Always answers the same way, so nobody can use it to find out who has an account.
on('POST', '/api/password/forgot', async ({ req }) => {
  limit('forgot' + ipOf(req), 5, 9e5);
  const who = str((await json(req)).who, 120).toLowerCase().replace(/^@/, '');
  const u = who && get(who.includes('@') ? 'SELECT * FROM users WHERE email=? COLLATE NOCASE AND banned=0' : 'SELECT * FROM users WHERE username=? AND banned=0', who);
  if (u?.email) {
    limit('forgot-user' + u.id, 3, 36e5);
    const t = randomBytes(32).toString('hex');
    run('DELETE FROM resets WHERE user=?', u.id); run('INSERT INTO resets VALUES(?,?,?)', sha(t), u.id, now() + C.RESET_MINUTES * 6e4);
    sendMail({ to: u.email, subject: `Reset your ${C.APP_NAME} password`, text: `Hi ${u.name},\n\nSomeone asked to reset the password for @${u.username}. If it was you, open this link within ${C.RESET_MINUTES} minutes:\n\n${C.PUBLIC_URL}/#reset-${t}\n\nIf it wasn't you, ignore this email. Your password stays the same.\n\n${C.APP_NAME}` })
      .catch(e => console.error('reset mail failed', e.message));
  }
  return { sent: true };
}, true);
on('POST', '/api/password/reset', async ({ req, res }) => {
  limit('reset' + ipOf(req), 10, 9e5);
  const b = await json(req), t = str(b.token, 80), r = /^[0-9a-f]{64}$/.test(t) && get('SELECT * FROM resets WHERE token=? AND expires>?', sha(t), now());
  need(r, 400, 'That reset link has expired or was already used. Ask for a new one.');
  need(typeof b.password === 'string' && b.password.length >= 8 && b.password.length <= 200, 400, 'Use a password of at least 8 characters.');
  run('UPDATE users SET pass=? WHERE id=?', await hash(b.password), r.user);
  run('DELETE FROM resets WHERE user=?', r.user); run('DELETE FROM sessions WHERE user=?', r.user); // log out every device
  const u = get('SELECT * FROM users WHERE id=?', r.user); need(!u.banned, 403, 'This account was suspended for breaking the community rules.');
  login(res, u.id); return { me: meView(u) };
}, true);
on('POST', '/api/password/change', async ({ req, res, me }) => {
  limit('change' + me.id, 10, 6e5);
  const b = await json(req), [salt, want] = me.pass.split(':');
  need((await hash(String(b.old || '').slice(0, 200), salt)).split(':')[1] === want, 401, 'Your current password is not right.');
  need(typeof b.password === 'string' && b.password.length >= 8 && b.password.length <= 200, 400, 'Use a password of at least 8 characters.');
  run('UPDATE users SET pass=? WHERE id=?', await hash(b.password), me.id); run('DELETE FROM sessions WHERE user=?', me.id);
  login(res, me.id); return {};
});
// Everything we hold about you, in one file (privacy laws give people this right).
on('GET', '/api/me/export', ({ res, me }) => {
  res.setHeader('Content-Disposition', `attachment; filename="${me.username}-data.json"`);
  return { exported: new Date().toISOString(), account: { username: me.username, name: me.name, email: me.email, private: !!me.private, podcast: !!me.podcast, created: new Date(me.created).toISOString() },
    following: all('SELECT u.username FROM follows f JOIN users u ON u.id=f.b WHERE f.a=?', me.id).map(r => r.username),
    followers: all('SELECT u.username FROM follows f JOIN users u ON u.id=f.a WHERE f.b=?', me.id).map(r => r.username),
    blocked: all('SELECT u.username FROM blocks b JOIN users u ON u.id=b.b WHERE b.a=?', me.id).map(r => r.username),
    replies: all('SELECT id, note, body, gif, created FROM texts WHERE user=? ORDER BY created', me.id).map(t => ({ ...t, created: new Date(t.created).toISOString() })),
    memos: all('SELECT id, parent, title, prompt, seconds, caption, created FROM notes WHERE user=? ORDER BY created', me.id).map(n => ({ ...n, created: new Date(n.created).toISOString(), audio: `${C.PUBLIC_URL}/audio/${n.id}.mp3` })) };
});

// ---- follow requests for private accounts ----
on('GET', '/api/requests', ({ me }) => ({ people: all('SELECT u.* FROM requests r JOIN users u ON u.id=r.a WHERE r.b=? AND u.banned=0 ORDER BY r.created DESC LIMIT 200', me.id).map(u => person(u, me)) }));
on('POST', '/api/requests/:name', async ({ req, me, p }) => {
  const u = get('SELECT * FROM users WHERE username=?', p[0]); need(u && get('SELECT 1 FROM requests WHERE a=? AND b=?', u.id, me.id), 404, 'That request is gone.');
  if ((await json(req)).approve) run('INSERT OR IGNORE INTO follows(a,b) VALUES(?,?)', u.id, me.id);
  run('DELETE FROM requests WHERE a=? AND b=?', u.id, me.id); return { requests: get('SELECT count(*) n FROM requests WHERE b=?', me.id).n };
});
// People to follow when you're new: public accounts that posted lately, most followed first.
on('GET', '/api/suggest', ({ me }) => ({ people: all(`SELECT u.*, (SELECT count(*) FROM follows WHERE b=u.id) f FROM users u
  WHERE u.id<>:me AND u.banned=0 AND u.private=0 AND u.id NOT IN (SELECT b FROM follows WHERE a=:me)
  AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.a=:me AND b.b=u.id) OR (b.a=u.id AND b.b=:me))
  AND EXISTS(SELECT 1 FROM notes n WHERE n.user=u.id AND n.hidden=0 AND n.created>:since) ORDER BY f DESC, u.created DESC LIMIT 12`, { me: me.id, since: now() - 30 * 864e5 }).map(u => person(u, me)) }));

// Home: people you follow plus replies to you, unheard, oldest first. Nothing is ever added to fill it.
on('GET', '/api/home', ({ me }) => ({
  following: get('SELECT count(*) n FROM follows WHERE a=?', me.id).n,
  notes: notes(me, `AND n.created>:since AND n.user<>:me AND NOT EXISTS(SELECT 1 FROM heard h WHERE h.user=:me AND h.note=n.id)
   AND ((n.parent IS NULL AND n.user IN (SELECT b FROM follows WHERE a=:me)) OR n.parent IN (SELECT id FROM notes WHERE user=:me)) ORDER BY n.created`, { since: now() - C.HOME_DAYS * 864e5 }),
}));
// Everyone: the last day in time order, capped. No ranking.
on('GET', '/api/everyone', ({ me }) => ({
  notes: notes(me, `AND n.created>:since AND n.parent IS NULL AND n.user<>:me AND au.private=0 AND NOT EXISTS(SELECT 1 FROM heard h WHERE h.user=:me AND h.note=n.id) ORDER BY n.created DESC LIMIT ${C.EVERYONE_LIMIT}`, { since: now() - C.EVERYONE_HOURS * 36e5 }),
}));
on('GET', '/api/search', ({ me, url }) => {
  const q = str(url.searchParams.get('q'), 60); limit('search' + me.id, 120, 6e4);
  const P = 'SELECT * FROM users u WHERE NOT EXISTS(SELECT 1 FROM blocks b WHERE b.a=u.id AND b.b=:me) AND u.id<>:me AND u.banned=0 AND ';
  const people = q ? all(P + "(username LIKE :q ESCAPE '\\' OR name LIKE :q ESCAPE '\\') ORDER BY name LIMIT 30", { me: me.id, q: like(q) })
    : all(P + '(u.id IN (SELECT b FROM follows WHERE a=:me) OR u.id IN (SELECT a FROM follows WHERE b=:me)) ORDER BY name LIMIT 200', { me: me.id });
  return { people: people.map(u => person(u, me)), notes: q.length > 1 ? notes(me, "AND (n.caption LIKE :q ESCAPE '\\' OR n.title LIKE :q ESCAPE '\\') ORDER BY n.created DESC LIMIT 20", { q: like(q) }) : [] };
});
on('GET', '/api/u/:name', ({ me, p }) => {
  const u = findUser(me, p[0]);
  const who = person(u, me), locked = who.private && !who.you && !who.following;
  return { person: { ...who, locked, blocked: !!get('SELECT 1 FROM blocks WHERE a=? AND b=?', me.id, u.id), followers: get('SELECT count(*) n FROM follows WHERE b=?', u.id).n, followingCount: get('SELECT count(*) n FROM follows WHERE a=?', u.id).n, memos: get('SELECT count(*) n FROM notes WHERE user=? AND parent IS NULL AND hidden=0', u.id).n, feedUrl: u.podcast && !u.private ? meView(u).feedUrl : null },
    notes: notes(me, 'AND n.user=:u AND n.parent IS NULL ORDER BY n.created DESC LIMIT 100', { u: u.id }) };
});
on('POST', '/api/u/:name/follow', async ({ req, me, p }) => {
  const u = findUser(me, p[0]), b = await json(req); need(u.id !== me.id, 400, 'That is you.');
  need(!b.on || !get('SELECT 1 FROM blocks WHERE a=? AND b=?', me.id, u.id), 400, 'Unblock them first.');
  limit('follow' + me.id, 300, 864e5);
  if (b.on && u.private && !get('SELECT 1 FROM follows WHERE a=? AND b=?', me.id, u.id)) run('INSERT OR IGNORE INTO requests VALUES(?,?,?)', me.id, u.id, now()); // they decide
  else { toggle('follows', 'a,b', me.id, u.id, b.on); if (!b.on) run('DELETE FROM requests WHERE a=? AND b=?', me.id, u.id); }
  return { person: person(u, me) };
});
on('POST', '/api/u/:name/block', async ({ req, me, p }) => {
  const u = findUser(me, p[0]), b = await json(req); need(u.id !== me.id, 400, 'That is you.');
  toggle('blocks', 'a,b', me.id, u.id, b.on);
  limit('block' + me.id, 200, 864e5);
  if (b.on) for (const t of ['follows', 'requests']) run(`DELETE FROM ${t} WHERE (a=? AND b=?) OR (a=? AND b=?)`, me.id, u.id, u.id, me.id);
  return {};
});
on('GET', '/api/communities', ({ me }) => ({ communities: all('SELECT * FROM communities ORDER BY name LIMIT 500').map(c => community(c, me)) }));
on('POST', '/api/communities', async ({ req, me }) => {
  const b = await json(req), name = str(b.name, 40), about = str(b.about, 140), slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  need(slug.length > 1, 400, 'Give it a name with letters or numbers.'); clean(name + ' ' + about, 'group name or description');
  limit('community' + me.id, 5, 864e5);
  need(!get('SELECT 1 FROM communities WHERE slug=?', slug), 409, 'There is already a community with that name.');
  const c = run('INSERT INTO communities(slug,name,about,owner,created) VALUES(?,?,?,?,?)', slug, name, about, me.id, now()).lastInsertRowid;
  toggle('members', 'community,user', c, me.id, true); return { community: community(findCommunity(slug), me) };
});
on('GET', '/api/c/:slug', ({ me, p }) => { const c = findCommunity(p[0]); return { community: community(c, me), notes: notes(me, 'AND n.community=:c ORDER BY n.created DESC LIMIT 100', { c: c.id }) }; });
on('POST', '/api/c/:slug/join', async ({ req, me, p }) => { const c = findCommunity(p[0]); toggle('members', 'community,user', c.id, me.id, (await json(req)).on); return { community: community(c, me) }; });

on('POST', '/api/notes', async ({ req, me, url }) => {
  const q = url.searchParams, title = str(q.get('title'), 80), parent = q.get('parent') || null, slug = q.get('community');
  limit('post' + me.id, 100, 864e5); limit('burst' + me.id, 20, 6e4);
  clean(title, 'title');
  if (parent) { const n = oneNote(me, parent); need(!n.parent, 400, 'Reply to the first memo in the thread.'); }
  let c = null;
  if (slug) { c = findCommunity(slug); need(get('SELECT 1 FROM members WHERE community=? AND user=?', c.id, me.id), 403, 'Join the community before posting in it.'); }
  const src = await save(req, 80e6), nid = id(), mp3 = file('audio', nid + '.mp3');
  try {
    let a; try { a = await toMp3(src, mp3); } catch (e) { console.error(e.message); throw new Fail(400, 'That audio could not be read.'); }
    need(a.seconds >= C.MIN - 0.25, 400, `Memos start at ${C.MIN} seconds.`);
    need(!parent || a.seconds <= C.FEED + 1.5, 400, `Replies stop at ${C.FEED} seconds.`);
    run('INSERT INTO notes(id,user,parent,community,title,prompt,seconds,bytes,peaks,clip_peaks,captions,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
      nid, me.id, parent, c?.id ?? null, title, !parent && q.get('prompt') === '1' ? C.promptFor() : '', a.seconds, statSync(mp3).size, JSON.stringify(a.peaks), JSON.stringify(a.clipPeaks), captionsOn ? 'pending' : 'off', now());
  } catch (e) { dropFiles(nid); throw e; } finally { rmSync(src, { force: true }); }
  if (captionsOn) caption(nid);
  return { note: oneNote(me, nid) };
});
on('GET', '/api/notes/:id', ({ me, p }) => ({ note: oneNote(me, p[0]), replies: notes(me, 'AND n.parent=:p ORDER BY n.created', { p: p[0] }), texts: texts(me, p[0]) }));

// ---- typed and GIF replies, next to voice replies ----
const gifUrl = g => g ? `https://i.giphy.com/${g}.gif` : null;
const textView = (t, me) => ({ id: t.id, by: person({ id: t.user, username: t.username, name: t.name, photo: t.photo, private: t.private }, me), body: t.body, gif: t.gif ? { id: t.gif, url: gifUrl(t.gif) } : null, created: t.created, mine: t.user === me.id, ...(t.hidden && { hidden: true }) });
const texts = (me, nid) => all(`SELECT t.*, u.username, u.name, u.photo, u.private FROM texts t JOIN users u ON u.id=t.user
  WHERE t.note=:nid AND u.banned=0 AND (t.hidden=0 OR t.user=:me)
  AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.a=:me AND b.b=t.user) OR (b.a=t.user AND b.b=:me))
  AND NOT EXISTS(SELECT 1 FROM text_reports r WHERE r.user=:me AND r.text=t.id)
  AND (u.private=0 OR u.id=:me OR EXISTS(SELECT 1 FROM follows f WHERE f.a=:me AND f.b=u.id) OR (SELECT user FROM notes WHERE id=:nid)=:me)
  ORDER BY t.created LIMIT 500`, { me: me.id, nid }).map(t => textView(t, me));
on('POST', '/api/notes/:id/texts', async ({ req, me, p }) => {
  const n = oneNote(me, p[0]); need(!n.parent, 400, 'Reply to the first memo in the thread.');
  limit('text' + me.id, 300, 864e5); limit('text-burst' + me.id, 20, 6e4);
  const b = await json(req), body = str(b.body, 500), gif = typeof b.gif === 'string' ? b.gif : '';
  need(body || gif, 400, 'Type something or pick a GIF.');
  need(!gif || /^[A-Za-z0-9]{5,40}$/.test(gif), 400, 'That GIF could not be used.');
  clean(body, 'reply');
  const tid = id(); run('INSERT INTO texts(id,user,note,body,gif,created) VALUES(?,?,?,?,?,?)', tid, me.id, n.id, body, gif, now());
  return { text: texts(me, n.id).find(t => t.id === tid) };
});
on('DELETE', '/api/texts/:id', ({ me, p }) => {
  const t = get('SELECT t.*, n.user owner FROM texts t JOIN notes n ON n.id=t.note WHERE t.id=?', p[0]); need(t, 404, 'That reply is gone.');
  need(t.user === me.id || t.owner === me.id || isAdmin(me), 403, 'You can only delete your own replies, or replies on your memo.'); // you control your own thread
  run('DELETE FROM texts WHERE id=?', t.id); return {};
});
on('POST', '/api/texts/:id/report', async ({ req, me, p }) => {
  const t = get('SELECT * FROM texts WHERE id=?', p[0]); need(t, 404, 'That reply is gone.'); need(t.user !== me.id, 400, 'That is your own reply.');
  oneNote(me, t.note); limit('report' + me.id, 30, 864e5);
  run('INSERT OR IGNORE INTO text_reports VALUES(?,?,?,?)', me.id, t.id, str((await json(req)).reason, 200), now());
  if (get('SELECT count(*) n FROM text_reports WHERE text=?', t.id).n >= C.AUTO_HIDE) run('UPDATE texts SET hidden=1 WHERE id=?', t.id);
  return {};
});
on('DELETE', '/api/notes/:id', ({ me, p }) => {
  const n = get('SELECT * FROM notes WHERE id=?', p[0]); need(n, 404, 'That memo is gone.');
  need(n.user === me.id || isAdmin(me), 403, 'You can only delete your own memos.'); dropNote(n.id); return {};
});
on('POST', '/api/notes/:id/heard', ({ me, p }) => { oneNote(me, p[0]); toggle('heard', 'user,note', me.id, p[0], true); return {}; });
on('POST', '/api/notes/:id/laugh', async ({ req, me, p }) => { oneNote(me, p[0]); limit('laugh' + me.id, 1000, 864e5); toggle('laughs', 'note,user', p[0], me.id, (await json(req)).on); const n = oneNote(me, p[0]); return { laughs: n.laughs, laughed: n.laughed }; });
on('POST', '/api/notes/:id/report', async ({ req, me, p }) => {
  const n = oneNote(me, p[0]); need(!n.by.you, 400, 'That is your own memo.'); limit('report' + me.id, 30, 864e5);
  run('INSERT OR IGNORE INTO reports VALUES(?,?,?,?)', me.id, p[0], str((await json(req)).reason, 200), now());
  // Enough different people reporting hides it from everyone until a moderator decides.
  if (get('SELECT count(*) n FROM reports WHERE note=?', p[0]).n >= C.AUTO_HIDE) run('UPDATE notes SET hidden=1 WHERE id=?', p[0]);
  return {};
});

// ---- moderation queue (the ADMIN account) ----
const admin = me => need(isAdmin(me), 403, 'Moderators only.');
on('GET', '/api/admin/queue', ({ me }) => { admin(me);
  return { items: all(`SELECT n.id, n.title, n.caption, n.flag, n.hidden, n.seconds, n.created, u.username, u.name,
    (SELECT count(*) FROM reports r WHERE r.note=n.id) reports, (SELECT group_concat(reason, char(10)) FROM reports r WHERE r.note=n.id) reasons
    FROM notes n JOIN users u ON u.id=n.user WHERE u.banned=0 AND (n.flag<>'' OR n.hidden=1 OR EXISTS(SELECT 1 FROM reports r WHERE r.note=n.id))
    ORDER BY n.hidden DESC, reports DESC, n.created DESC LIMIT 200`).map(r => ({ ...r, hidden: !!r.hidden, audio: `/audio/${r.id}.mp3` })),
    texts: all(`SELECT t.id, t.body, t.gif, t.hidden, t.created, u.username, u.name, (SELECT count(*) FROM text_reports r WHERE r.text=t.id) reports,
      (SELECT group_concat(reason, char(10)) FROM text_reports r WHERE r.text=t.id) reasons FROM texts t JOIN users u ON u.id=t.user
      WHERE u.banned=0 AND (t.hidden=1 OR EXISTS(SELECT 1 FROM text_reports r WHERE r.text=t.id)) ORDER BY t.hidden DESC, reports DESC LIMIT 200`).map(t => ({ ...t, hidden: !!t.hidden, gif: gifUrl(t.gif) })),
    banned: all('SELECT username, name FROM users WHERE banned=1 ORDER BY username LIMIT 200') }; });
on('POST', '/api/admin/texts/:id', async ({ req, me, p }) => { admin(me);
  const t = get('SELECT * FROM texts WHERE id=?', p[0]); need(t, 404, 'That reply is gone.'); const a = (await json(req)).action;
  if (a === 'dismiss') { run('DELETE FROM text_reports WHERE text=?', t.id); run('UPDATE texts SET hidden=0 WHERE id=?', t.id); }
  else if (a === 'remove') run('DELETE FROM texts WHERE id=?', t.id);
  else if (a === 'ban') ban(t.user);
  else throw new Fail(400, 'Pick dismiss, remove or ban.');
  return {};
});
// dismiss: it is fine, clear reports and show it again. remove: delete it. ban: suspend the author.
on('POST', '/api/admin/notes/:id', async ({ req, me, p }) => { admin(me);
  const n = get('SELECT * FROM notes WHERE id=?', p[0]); need(n, 404, 'That memo is gone.'); const a = (await json(req)).action;
  if (a === 'dismiss') { run('DELETE FROM reports WHERE note=?', n.id); run("UPDATE notes SET hidden=0, flag='' WHERE id=?", n.id); }
  else if (a === 'remove') dropNote(n.id);
  else if (a === 'ban') ban(n.user);
  else throw new Fail(400, 'Pick dismiss, remove or ban.');
  return {};
});
on('POST', '/api/admin/users/:name', async ({ req, me, p }) => { admin(me);
  const u = get('SELECT * FROM users WHERE username=?', p[0]); need(u && !isAdmin(u), 404, 'Nobody here by that name.'); const a = (await json(req)).action;
  if (a === 'ban') ban(u.id); else if (a === 'unban') run('UPDATE users SET banned=0 WHERE id=?', u.id); else throw new Fail(400, 'Pick ban or unban.');
  return {};
});
function ban(uid) { need(!isAdmin(get('SELECT * FROM users WHERE id=?', uid)), 400, 'You cannot suspend yourself.'); run('UPDATE users SET banned=1, podcast=0 WHERE id=?', uid); run('DELETE FROM sessions WHERE user=?', uid); }
// Fix a misheard caption. Timings are kept by spreading the new words over the old ones.
on('POST', '/api/notes/:id/caption', async ({ req, me, p }) => {
  const n = get('SELECT * FROM notes WHERE id=? AND user=?', p[0], me.id); need(n, 404, 'You can only edit your own captions.');
  need(n.captions !== 'pending', 409, 'Captions are still being written. Try again in a moment.');
  need(n.bytes < 5e6, 400, 'This memo is too long to edit here.');
  const text = str((await json(req)).text, 18000).split(/\s+/).filter(Boolean), old = JSON.parse(n.words);
  const at = i => old.length ? old[Math.min(old.length - 1, Math.floor(i * old.length / text.length))][1] : +(i * n.seconds / text.length).toFixed(2);
  limit('caption' + me.id, 100, 864e5);
  run("UPDATE notes SET words=?, caption=?, captions='ready', flag=? WHERE id=?", JSON.stringify(text.map((w, i) => [w, at(i)])), text.join(' '), bad(text.join(' ')) ? 'language' : n.flag, n.id);
  rmSync(file('clips', n.id + '.mp4'), { force: true });
  return { note: oneNote(me, n.id) };
});
on('POST', '/api/notes/:id/clip', async ({ me, p }) => {
  const n = get('SELECT * FROM notes WHERE id=? AND user=?', p[0], me.id); need(n, 404, 'You can only make clips of your own memos.');
  need(n.captions !== 'pending', 409, 'Captions are still being written. Try again in a moment.'); limit('clip' + me.id, 30, 864e5);
  const dst = file('clips', n.id + '.mp4'), photo = file('photos', me.id + '.jpg');
  if (!existsSync(dst)) {
    if (!clipping.has(n.id)) clipping.set(n.id, makeClip({ mp3: file('audio', n.id + '.mp3'), dst, username: me.username, name: me.name, words: JSON.parse(n.words), seconds: n.seconds, photo: me.photo && photo }).finally(() => clipping.delete(n.id)));
    await clipping.get(n.id);
  }
  return { url: `/clip/${n.id}.mp4` };
});

// ---- podcast feed: memos over ten minutes, only for people who switched it on ----
const x = s => String(s).replace(/[<>&"']/g, c => `&#${c.charCodeAt(0)};`);
function rss(u) {
  const eps = all('SELECT * FROM notes WHERE user=? AND parent IS NULL AND seconds>=? AND hidden=0 ORDER BY created DESC LIMIT 300', u.id, C.PODCAST), U = C.PUBLIC_URL;
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${x(u.name)}</title><link>${U}/</link><language>en</language><description>${x(`Longer voice memos from ${u.name} on ${C.APP_NAME}.`)}</description>
<atom:link href="${U}/feed/${u.username}.xml" rel="self" type="application/rss+xml"/><itunes:author>${x(u.name)}</itunes:author><itunes:owner><itunes:name>${x(u.name)}</itunes:name><itunes:email>${x(u.email)}</itunes:email></itunes:owner>
<itunes:image href="${U}/cover.png"/><itunes:category text="Society &amp; Culture"><itunes:category text="Personal Journals"/></itunes:category><itunes:explicit>true</itunes:explicit>
${eps.map(n => `<item><title>${x(n.title || 'Memo from ' + new Date(n.created).toUTCString().slice(5, 16))}</title><description>${x(n.caption.slice(0, 3000) || n.title || u.name)}</description><guid isPermaLink="false">${n.id}</guid><pubDate>${new Date(n.created).toUTCString()}</pubDate><enclosure url="${U}/audio/${n.id}.mp3" length="${n.bytes}" type="audio/mpeg"/><itunes:duration>${Math.round(n.seconds)}</itunes:duration></item>`).join('\n')}
</channel></rss>`;
}

// ---- files ----
const TYPES = { '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.txt': 'text/plain' };
const PAGES = { '/': 'index.html', '/app.js': 'app.js', '/app.css': 'app.css', '/cover.png': 'cover.png', '/icon.svg': 'icon.svg', '/manifest.webmanifest': 'manifest.webmanifest', '/fonts/Gabarito.ttf': 'fonts/Gabarito.ttf' };
function send(req, res, path, headers = {}) {
  let s; try { s = statSync(path); } catch { throw new Fail(404, 'Not found.'); }
  const h = { 'Content-Type': TYPES[extname(path)], 'Accept-Ranges': 'bytes', ...headers };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  let a = 0, b = s.size - 1, code = 200;
  if (m && (m[1] || m[2])) {
    if (m[1]) { a = +m[1]; if (m[2]) b = Math.min(b, +m[2]); } else a = Math.max(0, s.size - m[2]);
    if (a > b) { res.writeHead(416, { 'Content-Range': `bytes */${s.size}` }); return res.end(); }
    code = 206; h['Content-Range'] = `bytes ${a}-${b}/${s.size}`;
  }
  h['Content-Length'] = b - a + 1; res.writeHead(code, h);
  if (req.method === 'HEAD') return res.end();
  createReadStream(path, { start: a, end: b }).on('error', () => res.destroy()).pipe(res);
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://x'), path = url.pathname, read = req.method === 'GET' || req.method === 'HEAD';
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'same-origin'); res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.giphy.com; connect-src 'self' https://api.giphy.com; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=()');
  if (C.PUBLIC_URL.startsWith('https:')) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  if (path.startsWith('/api/')) {
    for (const r of routes) {
      const m = r.method === req.method && r.re.exec(path); if (!m) continue;
      if (!read) need(req.headers['x-app'] === '1', 403, 'Bad request.'); // other sites cannot send this header
      const me = whoami(req); need(me || r.open, 401, 'Log in first.');
      const body = JSON.stringify(await r.fn({ req, res, me, url, p: m.slice(1) }));
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(body);
    }
    throw new Fail(404, 'Not found.');
  }
  need(read, 405, 'Not allowed.');
  if (PAGES[path]) return send(req, res, join(C.ROOT, 'public', PAGES[path]), { 'Cache-Control': 'no-cache' });
  if (path === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
  if (['/terms', '/privacy', '/guidelines'].includes(path)) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }); return res.end(req.method === 'HEAD' ? '' : legalPage(path.slice(1))); }
  let m;
  if ((m = /^\/feed\/([a-z0-9]{2,20})\.xml$/.exec(path))) {
    const u = get('SELECT * FROM users WHERE username=? AND podcast=1 AND private=0 AND banned=0', m[1]); need(u, 404, 'No podcast here.');
    res.writeHead(200, { 'Content-Type': 'application/rss+xml; charset=utf-8' }); return res.end(req.method === 'HEAD' ? '' : rss(u));
  }
  if ((m = /^\/audio\/([0-9a-f]{16})\.mp3$/.exec(path))) {
    const open = get('SELECT 1 FROM notes n JOIN users u ON u.id=n.user WHERE n.id=? AND n.parent IS NULL AND n.seconds>=? AND n.hidden=0 AND u.podcast=1 AND u.private=0 AND u.banned=0', m[1], C.PODCAST);
    if (!open) { const me = whoami(req); need(me, 401, 'Log in first.'); if (!isAdmin(me)) oneNote(me, m[1]); } // moderators can hear hidden memos
    return send(req, res, file('audio', m[1] + '.mp3'), { 'Cache-Control': 'private, max-age=86400' });
  }
  const me = whoami(req); need(me, 401, 'Log in first.');
  if ((m = /^\/photo\/([a-z0-9]{2,20})\.jpg$/.exec(path))) return send(req, res, file('photos', findUser(me, m[1]).id + '.jpg'), { 'Cache-Control': 'private, max-age=86400' });
  if ((m = /^\/clip\/([0-9a-f]{16})\.mp4$/.exec(path))) {
    need(get('SELECT 1 FROM notes WHERE id=? AND user=?', m[1], me.id), 404, 'Not found.');
    return send(req, res, file('clips', m[1] + '.mp4'), { 'Cache-Control': 'private, no-cache', ...(url.searchParams.has('save') && { 'Content-Disposition': `attachment; filename="${me.username}-memo.mp4"` }) });
  }
  throw new Fail(404, 'Not found.');
}

const server = http.createServer((req, res) => handle(req, res).catch(e => {
  if (!e.status) console.error(e);
  if (res.headersSent) return res.destroy();
  res.writeHead(e.status || 500, { 'Content-Type': 'application/json', ...(req.complete ? {} : { Connection: 'close' }) });
  res.end(JSON.stringify({ error: e.status ? e.message : 'Something broke on our side.' }));
}));
server.requestTimeout = 6e5;
server.keepAliveTimeout = 65e3; server.headersTimeout = 66e3; // outlast the idle timeout of hosts' load balancers
server.listen(C.PORT, () => console.log(`${C.APP_NAME} is on ${C.PUBLIC_URL} (captions ${captionsOn ? 'on' : 'off: run npm run model'})`));
if (captionsOn) for (const n of all("SELECT id FROM notes WHERE captions='pending'")) caption(n.id);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { stopWorker(); server.close(); server.closeAllConnections(); process.exit(0); });
