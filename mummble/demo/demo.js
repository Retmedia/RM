// Stands in for the server so the interface can be tried from a link. Everything lives in this tab.
{
const H = 36e5, now = Date.now(), app = 'Mummble', prompt = 'What is something small that made today better?';
const mk = (username, name, color, x = {}) => ({ username, name, color, photo: null, you: false, following: false, followsYou: false, followers: 3, followingCount: 4, private: false, requested: false, ...x });
const D = window.DEMO_DATA || {}; // filled in when the demo is packed into one file
const U = Object.fromEntries([
  mk('you', 'Sample You', '#ffb071', { you: true, followers: 2, email: 'you@example.com', podcast: false, admin: true, onboarded: true, requests: 0 }), mk('dana', 'Dana Whitlock', '#ffcb3d', { following: true, followsYou: true }), mk('marcus', 'Marcus Oyelaran', '#8ed2ff', { following: true }),
  mk('priya', 'Priya Raman', '#ff9fca', { following: true }), mk('theo', 'Theo Lindqvist', '#7bdcb5', { following: true, followsYou: true }), mk('jo', 'Jo Castellano', '#ff7f5c'), mk('sam', 'Sam Pruitt', '#c8b1ff', { private: true }),
].map(p => [p.username, p]));
const C = [{ slug: 'mma', name: 'MMA', about: 'Fight talk, before and after the card', members: 14, joined: true }, { slug: 'podcast-people', name: 'Podcast people', about: 'Talk about the episode you just finished', members: 9, joined: false }, { slug: 'surf-reports', name: 'Surf reports', about: 'What it actually looks like out there', members: 22, joined: false }];
const META = { dana: ['dana', 5], marcus: ['marcus', 3.2], theo: ['theo', 2, { title: 'Something I changed my mind about' }], priya: ['priya', .6], jo: ['jo', 7, { community: C[0] }], sam: ['sam', 9], you: ['you', 20], reply: ['priya', 1, { parent: 'theo' }] };
let notes = [], me = null, loaded;
const load = () => loaded ||= (D.notes ? Promise.resolve(D.notes) : fetch('notes.json').then(r => r.json())).then(d => { notes = d.map(n => ({ id: n.key, by: U[META[n.key][0]], parent: null, title: '', prompt: '', community: null, captions: 'ready', heard: false, laughs: { dana: 4, theo: 6, you: 2 }[n.key] || 0, laughed: false, audio: D.audio?.[n.key] || `audio/${n.key}.mp3`, created: now - META[n.key][1] * H, seconds: n.seconds, peaks: n.peaks, clipPeaks: n.clipPeaks, words: n.words, ...META[n.key][2] })); });
const out = n => ({ ...n, by: { ...n.by }, replies: notes.filter(r => r.parent === n.id).length + texts.filter(t => t.note === n.id).length });
const fail = m => { throw new Error(m); }, get = id => notes.find(n => n.id === id) || fail('That memo is gone.');
const newest = l => [...l].sort((a, b) => b.created - a.created).map(out), oldest = l => [...l].sort((a, b) => a.created - b.created).map(out);
const visible = () => notes.filter(n => !n.by.blocked && !n.reported && !n.removed && (!n.by.private || n.by.following || n.by.you));
const queue = () => notes.filter(n => n.id === 'sam' && !n.cleared && !n.removed).map(n => ({ id: n.id, title: '', caption: n.words.map(w => w[0]).join(' '), flag: '', hidden: true, seconds: n.seconds, created: n.created, username: 'sam', name: 'Sam Pruitt', reports: 3, reasons: 'Spam or a scam\nSpam or a scam\nSomething else', audio: n.audio }));
async function peaks(blob) {
  const x = new AudioContext(), a = await x.decodeAudioData(await blob.arrayBuffer()).finally(() => x.close()), d = a.getChannelData(0);
  const bars = end => { const o = []; for (let i = 0; i < 56; i++) { let s = 0; const f = Math.floor(end * i / 56), t = Math.floor(end * (i + 1) / 56); for (let j = f; j < t; j += 8) s += d[j] ** 2; o.push(Math.sqrt(s / Math.max(1, (t - f) / 8))); } const m = Math.max(...o, .001); return o.map(v => Math.max(6, Math.round(v / m * 100))); };
  return { seconds: a.duration, peaks: bars(d.length), clipPeaks: bars(Math.min(d.length, 60 * a.sampleRate)) };
}
const GIFS = (D.gifs || ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'].map(k => `gifs/${k}.gif`)).map((url, i) => ({ id: 'demo' + (i + 1) + 'gif', url, tags: ['lol funny laugh', 'same mood relatable', 'no way shock wow', 'yes win hype', 'big mood vibe', 'haha funny lol'][i] }));
let texts = [];
window.DEMO = {
  gifs: q => GIFS.filter(g => !q || g.tags.includes(q.toLowerCase()) || q.toLowerCase().split(/\s+/).some(w => g.tags.includes(w))),
  note: 'Demo · sample people with computer voices · nothing leaves this tab',
  async api(method, path, b) {
    await load(); const url = new URL(path, 'http://x'), p = url.pathname.slice(5).split('/'), q = url.searchParams, V = visible();
    if (path === '/api/me' && method === 'GET') return { app, me, prompt, minAge: 13 };
    if (path === '/api/me' && method === 'POST') { if (b.podcast && b.private) fail('Podcast feeds are public, so turn off the private account first.'); Object.assign(me, b, { feedUrl: 'https://your-domain.example/feed/you.xml' }); return { me: { ...me } }; }
    if (path === '/api/me/photo') { me.photo = URL.createObjectURL(b); return { me }; }
    if (p[0] === 'signup') { if (!b.terms) fail('Confirm you are 13 or older and agree to the terms.'); if (!/@/.test(b.email || '')) fail('Add your email. It is how you get back in if you forget your password.'); me = U.you; Object.assign(me, { name: b.name || me.name, onboarded: false }); return { me }; }
    if (p[0] === 'login') { me = U.you; me.onboarded = true; return { me }; }
    if (p[0] === 'password') { if (p[1] === 'forgot') return { sent: true }; if (p[1] === 'reset') fail('In the hosted app, the reset link arrives by email.'); return {}; }
    if (p[0] === 'texts') { texts = texts.filter(t => t.id !== p[1]); return {}; }
    if (p[0] === 'suggest') return { people: Object.values(U).filter(u => !u.you && !u.following && !u.private && !u.blocked).map(u => ({ ...u })) };
    if (p[0] === 'requests') return method === 'GET' ? { people: [] } : { requests: 0 };
    if (p[0] === 'admin') { if (p[1] === 'queue') return { items: queue(), banned: [] }; const n = get(p[2]); if (b.action === 'dismiss') n.cleared = true; else if (b.action === 'remove') n.removed = true; else n.by.blocked = true; return {}; }
    if (p[0] === 'logout' || method === 'DELETE' && p[0] === 'me') { me = null; return {}; }
    if (p[0] === 'home') return { following: Object.values(U).filter(u => u.following).length, notes: oldest(V.filter(n => !n.heard && !n.by.you && (n.parent ? get(n.parent).by.you : n.by.following))) };
    if (p[0] === 'everyone') return { notes: newest(V.filter(n => !n.heard && !n.by.you && !n.parent)) };
    if (p[0] === 'search') { const s = q.get('q').toLowerCase(); return { people: Object.values(U).filter(u => !u.you && !u.blocked && (s ? (u.name + u.username).toLowerCase().includes(s) : u.following || u.followsYou)), notes: s.length > 1 ? newest(V.filter(n => (n.title + ' ' + n.words.map(w => w[0]).join(' ')).toLowerCase().includes(s))) : [] }; }
    if (p[0] === 'u') { const u = U[p[1]] || fail('Nobody here by that name.');
      if (p[2] === 'follow') { if (b.on && u.private && !u.following) { u.requested = true; return { person: { ...u } }; } u.following = b.on; u.requested = false; u.followers += b.on ? 1 : -1; return { person: { ...u } }; }
      if (p[2] === 'block') { u.blocked = b.on; if (b.on) u.following = false; return {}; }
      const mine = V.filter(n => n.by === u && !n.parent); return { person: { ...u, locked: u.private && !u.following && !u.you, memos: notes.filter(n => n.by === u && !n.parent).length }, notes: newest(mine) }; }
    if (p[0] === 'communities') { if (method === 'GET') return { communities: C.map(c => ({ ...c })) }; const slug = b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); if (C.some(c => c.slug === slug)) fail('There is already a community with that name.'); const c = { slug, name: b.name, about: b.about, members: 1, joined: true }; C.push(c); return { community: c }; }
    if (p[0] === 'c') { const c = C.find(c => c.slug === p[1]) || fail('No such community.'); if (p[2]) { c.joined = b.on; c.members += b.on ? 1 : -1; } return { community: { ...c }, notes: newest(V.filter(n => n.community === c)) }; }
    if (p[0] === 'notes' && !p[1]) { let a; try { a = await peaks(b); } catch { fail('That audio could not be read.'); } if (a.seconds < 2.75) fail('Memos start at 3 seconds.');
      const n = { id: 'n' + notes.length + Date.now().toString(36), by: U.you, parent: q.get('parent') || null, title: q.get('title'), prompt: q.get('prompt') ? prompt : '', community: C.find(c => c.slug === q.get('community')) || null, captions: 'demo', words: [], heard: false, laughs: 0, laughed: false, audio: URL.createObjectURL(b), created: Date.now(), ...a }; notes.push(n); return { note: out(n) }; }
    const n = get(p[1]);
    if (method === 'DELETE') { notes = notes.filter(x => x !== n && x.parent !== n.id); return {}; }
    if (!p[2]) return { note: out(n), replies: oldest(V.filter(r => r.parent === n.id)), texts: texts.filter(t => t.note === n.id) };
    if (p[2] === 'texts') { if (!b.body && !b.gif) fail('Type something or pick a GIF.'); const g = GIFS.find(x => x.id === b.gif); const t = { id: 't' + texts.length, note: n.id, by: { ...me }, body: b.body || '', gif: g ? { id: g.id, url: g.url } : null, created: Date.now(), mine: true }; texts.push(t); return { text: t }; }
    if (p[2] === 'heard') { n.heard = true; return {}; }
    if (p[2] === 'report') { n.reported = true; return {}; }
    if (p[2] === 'laugh') { n.laughed = b.on; n.laughs += b.on ? 1 : -1; return { laughs: n.laughs, laughed: n.laughed }; }
    if (p[2] === 'caption') { const t = b.text.split(/\s+/).filter(Boolean); n.words = t.map((w, i) => [w, n.words.length ? n.words[Math.min(n.words.length - 1, Math.floor(i * n.words.length / t.length))][1] : i * n.seconds / t.length]); return { note: out(n) }; }
    if (p[2] === 'clip') { if (n.id !== 'you') fail('The hosted app makes these. The demo has one, on the sample memo.'); return { url: D.clip || 'clip.mp4' }; }
  },
};
}
