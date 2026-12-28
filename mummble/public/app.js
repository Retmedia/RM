{
const FEED = 60, MIN = 3, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const app = $('#app'), audio = $('#player'), demo = window.DEMO;
let APP = 'Mummble', me = null, prompt = '', store = new Map(), draw = 0;

const ICON = {
  home: 'M12 3 3 11h2v9h5v-6h4v6h5v-9h2z', all: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m7.7 9h-3a15 15 0 0 0-1.3-5.700A8 8 0 0 1 19.700 11M12 4.200c.9 1.200 2.300 3.500 2.600 6.800H9.400c.3-3.300 1.700-5.600 2.600-6.800M4.300 13h3a15 15 0 0 0 1.300 5.700A8 8 0 0 1 4.300 13m3-2h-3a8 8 0 0 1 4.300-5.700A15 15 0 0 0 7.300 11m4.700 8.800c-.9-1.200-2.300-3.500-2.600-6.800h5.200c-.3 3.300-1.700 5.600-2.600 6.800m3.400-1.100a15 15 0 0 0 1.300-5.700h3a8 8 0 0 1-4.300 5.700',
  mic: 'M12 15a4 4 0 0 0 4-4V6a4 4 0 0 0-8 0v5a4 4 0 0 0 4 4m-7-5v1a7 7 0 0 0 6 6.900V21h2v-3.100A7 7 0 0 0 19 11v-1h-2v1a5 5 0 0 1-10 0v-1z',
  groups: 'M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8m8 0a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M1 20v-2c0-3 3-5 7-5s7 2 7 5v2zm16 0v-2c0-1.700-.7-3.200-1.900-4.400 4.300-.4 7.900 1.400 7.900 4.400v2z',
  you: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10m-9 9c0-4 4-7 9-7s9 3 9 7z',
  play: 'M7 4v16l13-8z', pause: 'M6 4h4v16H6zm8 0h4v16h-4z',
};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const ago = t => { const m = (Date.now() - t) / 6e4; return m < 1 ? 'just now' : m < 60 ? `${Math.floor(m)} min ago` : m < 1440 ? `${Math.floor(m / 60)} hr ago` : m < 2880 ? 'yesterday' : new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };
const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 3200); }

async function api(method, path, body) {
  if (demo) return demo.api(method, path, body);
  const raw = body instanceof Blob;
  let r; try { r = await fetch(path, { method, headers: { 'x-app': '1', ...(body && !raw && { 'Content-Type': 'application/json' }) }, body: raw ? body : body && JSON.stringify(body) }); }
  catch { throw new Error('No connection. Check your internet and try again.'); }
  const d = await r.json().catch(() => ({ error: 'Something broke on our side.' }));
  if (r.status === 401 && me && path !== '/api/me') { me = null; route(); }
  if (!r.ok) throw new Error(d.error);
  return d;
}
const GET = p => api('GET', p), POST = (p, b) => api('POST', p, b);

// ---- pieces ----
const keep = l => (l.forEach(n => store.set(n.id, n)), l);
const face = (p, link = true) => { const t = p.photo ? `<img src="${esc(p.photo)}" alt="">` : esc(p.name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase());
  return link ? `<a class="face" style="--c:${p.color}" href="#u-${p.username}" aria-label="${esc(p.name)}">${t}</a>` : `<span class="face" style="--c:${p.color}" aria-hidden="true">${t}</span>`; };
const wave = pk => `<div class="wave" data-a="seek">${pk.map(h => `<i style="height:${h}%"></i>`).join('')}</div>`;
const playBar = (n, clip) => `<div class="play"><button data-a="play" aria-label="Play ${esc(n.by.name)}">${icon('play')}</button>${wave(clip ? n.clipPeaks : n.peaks)}<span class="time">${mmss(clip ? Math.min(FEED, n.seconds) : n.seconds)}</span></div>`;
function said(n, clip) {
  const w = clip ? n.words.filter(x => x[1] < FEED) : n.words, len = w.reduce((s, x) => s + x[0].length + 1, 0);
  const text = w.length ? w.map(x => `<span data-t="${+x[1]}">${esc(x[0])}</span>`).join(' ')
    : `<p class="note">${{ pending: 'Captions are being written.', ready: 'No words in this one. Just listen.' }[n.captions] || (demo ? 'The hosted app writes captions here. The demo can’t.' : 'No captions for this memo.')}</p>`;
  return `<div class="said ${len > 420 ? 'long' : len > 190 ? 'mid' : ''}">${text}</div>`;
}
const where = n => [ago(n.created), n.community && `in <a href="#c-${n.community.slug}">${esc(n.community.name)}</a>`].filter(Boolean).join(', ');
const acts = (n, clip) => `<div class="acts">
  ${clip && n.seconds > FEED + 1 ? `<a class="btn rest" href="#u-${n.by.username}" data-a="rest">Hear the other ${mmss(n.seconds - FEED)} on ${esc(n.by.name.split(' ')[0])}’s page</a>` : ''}
  <button data-a="laugh" class="${n.laughed ? 'on' : ''}" aria-pressed="${n.laughed}">Haha${n.laughs ? ' ' + n.laughs : ''}</button>
  ${n.parent ? (clip ? `<a class="btn" href="#t-${n.parent}">Open thread</a>` : '') : `<a class="btn" href="#t-${n.id}">${n.replies ? many(n.replies, 'reply').replace('replys', 'replies') : 'Reply'}</a>`}
  ${clip && !n.by.you && !n.by.following ? `<button data-a="follow">Follow</button>` : ''}
  ${n.by.you ? '<button data-a="clip">Make a video</button>' : ''}<button data-a="more" aria-label="More options">More</button></div>`;
const card = (n, i, all) => `<article class="card" style="--c:${n.by.color}" data-note="${n.id}" data-clip="1">
  <header class="who">${face(n.by)}<div><h2><a href="#u-${n.by.username}">${esc(n.by.name)}</a></h2><p>${n.parent ? 'replied to you, ' : ''}${where(n)}</p></div><span class="count">${i + 1} of ${all.length}</span></header>
  ${playBar(n, true)}<div class="said-box" style="display:grid;grid-template-rows:auto minmax(0,1fr)">${n.prompt || n.title ? `<p class="ask">${esc(n.title || n.prompt)}</p>` : '<span></span>'}${said(n, true)}</div>${acts(n, true)}</article>`;
const row = n => `<article class="row" style="--c:${n.by.color}" data-note="${n.id}">
  <header class="who">${face(n.by)}<div><h3><a href="#u-${n.by.username}">${esc(n.by.name)}</a></h3><p>${where(n)}</p></div></header>
  ${n.title || n.prompt ? `<p class="ask" style="margin:0">${esc(n.title || n.prompt)}</p>` : ''}${playBar(n)}${said(n)}${n.words.length > 45 ? '<button class="more" data-a="open">Read it all</button>' : ''}${acts(n)}</article>`;
const personLine = p => `<div class="line" data-user="${p.username}">${face(p)}<div><h3><a href="#u-${p.username}">${esc(p.name)}</a></h3><p>@${p.username}${p.followsYou ? ', follows you' : ''}</p></div>${followBtn(p)}</div>`;
const followBtn = p => p.you ? '' : `<button data-a="follow" class="${p.following ? '' : 'main'}">${p.following ? 'Following' : 'Follow'}</button>`;

function shell(html, tab) {
  const T = [['home', 'Home'], ['everyone', 'Everyone', 'all'], ['record', 'Record', 'mic'], ['communities', 'Groups', 'groups'], ['you', 'You']];
  app.innerHTML = `<div class="shell ${demo ? 'd' : ''}">${demo ? `<p class="demo">${esc(demo.note)}</p>` : ''}<main>${html}</main><nav aria-label="Main"><b>${esc(APP)}</b>${T.map(([h, t, i]) => `<a href="#${h}" class="${h === 'record' ? 'rec' : ''}" ${h === tab ? 'aria-current="page"' : ''}>${icon(i || h)}${t}</a>`).join('')}</nav></div>`;
}
const page = (html, tab) => shell(`<div class="page">${html}</div>`, tab);

// ---- player: one audio element, so phones that allowed sound once keep allowing it ----
let cur = null, box = null, started = false;
const paint = () => {
  if (!box?.isConnected) return;
  const n = store.get(cur), clip = box.dataset.clip, len = clip ? Math.min(FEED, n.seconds) : n.seconds, t = audio.currentTime;
  const bars = $$('.wave i', box); bars.forEach((b, i) => b.classList.toggle('on', i / bars.length < t / len));
  $('.time', box).textContent = mmss(t ? Math.max(0, len - t) : len);
  $('[data-a=play]', box).innerHTML = icon(audio.paused ? 'play' : 'pause'); $('[data-a=play]', box).setAttribute('aria-label', (audio.paused ? 'Play ' : 'Pause ') + n.by.name);
  const w = $$('.said span', box); let k = -1; if (!audio.paused) for (let i = 0; i < w.length && +w[i].dataset.t <= t + .05; i++) k = i;
  const old = $('.said .now', box); if (old !== w[k]) { old?.classList.remove('now'); if (w[k]) { w[k].classList.add('now'); const s = $('.said', box); if (s.scrollHeight > s.clientHeight) s.scrollTop = w[k].offsetTop - s.offsetTop - s.clientHeight / 2; } }
};
const heard = id => { const n = store.get(id); if (n && !n.heard && !n.by.you) { n.heard = true; POST(`/api/notes/${id}/heard`).catch(() => { n.heard = false; }); } };
function tick() { paint(); if (box?.dataset.clip && audio.currentTime >= FEED && !audio.paused) { audio.pause(); heard(cur); paint(); } if (!audio.paused) draw = requestAnimationFrame(tick); }
async function play(el, at) {
  const id = el.dataset.note, n = store.get(id); if (box && box !== el) { const o = box; audio.pause(); if (o.dataset.clip && el.dataset.clip) heard(cur); /* swiping past counts, or the feed would never end */ box = o; paint(); $$('.now', o).forEach(x => x.classList.remove('now')); }
  box = el; started = true;
  if (cur !== id) { cur = id; audio.src = n.audio; }
  if (at !== undefined) { if (audio.readyState < 1) await new Promise(r => audio.addEventListener('loadedmetadata', r, { once: true })); audio.currentTime = at; }
  else if (audio.ended || (el.dataset.clip && audio.currentTime >= FEED)) audio.currentTime = 0;
  try { await audio.play(); } catch (e) { if (e.name === 'NotAllowedError') toast('Tap play to turn the sound on.'); else if (e.name !== 'AbortError') toast('That memo would not play.'); }
}
audio.addEventListener('play', () => { cancelAnimationFrame(draw); tick(); });
audio.addEventListener('pause', paint);
audio.addEventListener('timeupdate', () => { if (document.hidden && box?.dataset.clip && audio.currentTime >= FEED) { audio.pause(); heard(cur); } });
audio.addEventListener('ended', () => { heard(cur); paint(); const nx = box?.dataset.clip && box.nextElementSibling; if (nx) nx.scrollIntoView({ behavior: 'smooth' }); });
const hush = () => { audio.pause(); box = null; };

// ---- feeds that end ----
let watch;
function feed(notes, end, tab) {
  keep(notes); shell(`<div class="feed" tabindex="0" aria-label="Memos">${notes.map(card).join('')}${end}</div>`, tab);
  watch?.disconnect();
  watch = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { if (e.target.dataset.note) { if (started && box !== e.target) play(e.target, cur === e.target.dataset.note ? 0 : undefined); } else if (box) { audio.pause(); heard(cur); } } }, { root: $('.feed'), threshold: .7 });
  $$('.card').forEach(c => watch.observe(c));
}
const endCard = (h, p, b) => `<section class="card end"><h1>${h}</h1><p>${p}</p><div>${b}</div></section>`;

// ---- screens ----
const screens = {
  async home() {
    const d = await GET('/api/home'), names = new Set(d.notes.map(n => n.by.username));
    return () => feed(d.notes, d.notes.length ? endCard('That’s everyone.', `You heard from ${names.size === 1 ? 'one person' : names.size + ' people'}. Nothing else is coming until somebody you follow talks, so go do something else.`, '<a class="btn hot" href="#record">Say something back</a>')
      : d.following ? endCard('You’re caught up.', 'Nobody you follow has said anything new. We won’t fill the gap with strangers.', '<a class="btn hot" href="#record">Go first</a><a class="btn" href="#people">Find people</a>')
      : endCard('It’s quiet in here.', 'Home only plays people you follow, and you don’t follow anyone yet. Search for a friend by name.', '<a class="btn main" href="#people">Find people</a><a class="btn" href="#everyone">Hear who’s talking</a>'), 'home');
  },
  async everyone() {
    const d = await GET('/api/everyone');
    return () => feed(d.notes, endCard(d.notes.length ? 'That’s today.' : 'No new voices today.', 'This is everyone’s memos from the last day, newest first. Nothing is ranked, and it stops here.', '<a class="btn main" href="#home">Back to your people</a><a class="btn" href="#people">Search</a>'), 'everyone');
  },
  async people() {
    const d = await GET('/api/search?q=');
    return () => { page(`<h1>Find people</h1><label>Search by name, or by something they said<input id="q" type="search" autocomplete="off" placeholder="Try a name or a word"></label><div id="hits" class="list"></div>`, 'home'); hits(d, ''); };
  },
  async communities() {
    const d = await GET('/api/communities');
    const L = c => `<div class="line" data-slug="${c.slug}"><div><h3><a href="#c-${c.slug}">${esc(c.name)}</a></h3><p>${esc(c.about)}${c.about ? '. ' : ''}${many(c.members, 'member')}</p></div><button data-a="join" class="${c.joined ? '' : 'main'}">${c.joined ? 'Joined' : 'Join'}</button></div>`;
    return () => page(`<h1>Groups</h1><p class="soft">Follow a topic here. It stays out of Home unless someone you follow posted it.</p><div class="list">${d.communities.map(L).join('') || '<p>No groups yet. Start the first one.</p>'}</div>
      <form id="newgroup"><h2>Start a group</h2><label>Name<input id="g-name" maxlength="40" required></label><label>What it’s about<input id="g-about" maxlength="140"></label><button class="main">Start group</button><p class="err"></p></form>`, 'communities');
  },
  async c(slug) {
    const d = await GET('/api/c/' + slug), c = d.community; keep(d.notes);
    return () => page(`<div data-slug="${c.slug}" style="display:grid;gap:14px"><h1>${esc(c.name)}</h1><p class="soft">${esc(c.about)}${c.about ? '. ' : ''}${many(c.members, 'member')}</p><div class="btns">${c.joined ? `<a class="btn hot" href="#record" data-a="post-in">Record for this group</a>` : ''}<button data-a="join" class="${c.joined ? '' : 'main'}">${c.joined ? 'Joined' : 'Join'}</button></div></div><div class="list">${d.notes.map(row).join('') || '<p>No memos here yet.</p>'}</div>`, 'communities');
  },
  async u(name) {
    const d = await GET('/api/u/' + name), p = d.person; keep(d.notes);
    return () => {
      page(`<section class="hero" style="--c:${p.color}" data-user="${p.username}">${face(p, false)}<div><h1>${esc(p.name)}</h1><p>@${p.username}, ${many(p.followers, 'follower')}${p.followsYou ? ', follows you' : ''}</p></div><div class="btns">${p.you ? '<a class="btn main" href="#you">Edit your page</a>' : p.blocked ? '<button data-a="unblock">Unblock</button>' : followBtn(p) + '<button data-a="block">Block</button>'}</div>${p.feedUrl ? `<p>Podcast feed: <a href="${esc(p.feedUrl)}">${esc(p.feedUrl)}</a></p>` : ''}</section><div class="list">${d.notes.map(row).join('') || '<p>No memos yet.</p>'}</div>`, p.you ? 'you' : 'home');
      if (resume) { const el = $(`[data-note="${resume.id}"]`), at = resume.at; resume = null; if (el) { el.scrollIntoView({ block: 'center' }); play(el, at); } }
    };
  },
  async t(id) {
    const d = await GET('/api/notes/' + id); keep([d.note, ...d.replies]);
    return () => page(`<h1>${d.note.by.you ? 'Your memo' : esc(d.note.by.name.split(' ')[0]) + '’s memo'}</h1>${row(d.note)}<div class="btns"><button class="hot" data-a="reply" data-id="${d.note.id}">${icon('mic')}Reply with your voice</button></div><div class="list">${d.replies.map(row).join('') || '<p class="soft">No replies yet.</p>'}</div>`, 'home');
  },
  async you() {
    const d = await GET('/api/u/' + me.username); keep(d.notes);
    return () => page(`<section class="hero" style="--c:${me.color}">${face(me, false)}<div><h1>${esc(me.name)}</h1><p>@${me.username}, ${many(d.person.followers, 'follower')}</p></div><div class="btns"><a class="btn main" href="#people">Find people</a><button data-a="photo">${me.photo ? 'Change photo' : 'Add your face'}</button><button data-a="settings">Settings</button>${me.admin ? '<a class="btn" href="#reports">Reports</a>' : ''}</div><input type="file" id="photo" accept="image/*" hidden></section><div class="list">${d.notes.map(row).join('') || '<p>You haven’t said anything yet. <a href="#record">Record your first memo</a>.</p>'}</div>`, 'you');
  },
  async reports() {
    const d = await GET('/api/reports');
    return () => page(`<h1>Reports</h1><div class="list">${d.reports.map(r => `<div class="line" data-id="${r.id}"><div><h3>@${esc(r.username)}, ${many(r.n, 'report')}</h3><p>${esc(r.reasons)}</p><p>${esc(r.caption || 'No captions')}</p><audio controls preload="none" src="/audio/${r.id}.mp3"></audio></div><button data-a="remove">Remove</button></div>`).join('') || '<p>Nothing reported.</p>'}</div>`, 'you');
  },
  async record() {
    const groups = (await GET('/api/communities')).communities.filter(c => c.joined);
    return () => recorder(groups);
  },
};
let resume = null, seq = 0;
async function route() {
  const my = ++seq; stopRec(); hush(); watch?.disconnect(); $('dialog')?.remove();
  if (!me) return welcome();
  const [k, ...r] = (location.hash.slice(1) || 'home').split('-'), s = Object.hasOwn(screens, k) ? k : 'home';
  if (s !== 'record') target = {};
  if (s !== 'u') resume = null;
  try { const show = await screens[s](r.join('-')); if (my === seq) show(); }
  catch (e) { if (my === seq && me) page(`<h1>That didn’t load</h1><p>${esc(e.message)}</p><div class="btns"><button class="main" data-a="retry">Try again</button></div>`); }
}
function hits(d, q) {
  keep(d.notes); const el = $('#hits'); if (!el) return;
  el.innerHTML = `${d.people.length ? `<h2>${q ? 'People' : 'Your people'}</h2>${d.people.map(personLine).join('')}` : ''}${d.notes.length ? `<h2>They said it</h2>${d.notes.map(row).join('')}` : ''}${!d.people.length && !d.notes.length ? `<p class="soft">${q ? 'Nothing matches that.' : 'People you follow will be listed here.'}</p>` : ''}`;
}

function welcome(mode = 'signup') {
  const up = mode === 'signup', bars = [18, 30, 52, 38, 70, 95, 64, 82, 46, 60, 34, 74, 100, 58, 40, 66, 28, 48, 20, 12];
  app.innerHTML = `<main class="welcome"><section class="pitch"><b style="font-size:26px">${esc(APP)}</b><div style="display:grid;gap:18px"><h1>Hear what your friends did today.</h1><p>Voice memos, a minute or less, from people you follow. When you’ve heard them all, it stops.</p></div><div class="wave" aria-hidden="true">${bars.map(h => `<i style="height:${h}%"></i>`).join('')}</div></section>
  <section class="join"><h2>${up ? 'Make your account' : 'Welcome back'}</h2><form id="auth" data-mode="${mode}">${up ? '<label>Your name<input id="a-name" autocomplete="name" maxlength="40" required></label>' : ''}<label>Username<input id="a-user" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required></label><label>Password<input id="a-pass" type="password" autocomplete="${up ? 'new' : 'current'}-password" minlength="${up ? 8 : 1}" required></label><button class="main">${up ? 'Create account' : 'Log in'}</button><p class="err" role="alert"></p></form><button class="quiet" data-a="mode" data-to="${up ? 'login' : 'signup'}">${up ? 'I already have an account' : 'I need an account'}</button></section></main>`;
}

// ---- recording ----
let rec = null, take = null, target = {};
function stopRec() { if (rec) { rec.dead = true; rec.stop(); rec = null; } if (take) { URL.revokeObjectURL(take.url); take = null; } }
function recorder(groups) {
  const r = target.reply;
  shell(`<div class="page recorder" id="rec"><h1>${r ? `Reply to ${esc(r.by.you ? 'yourself' : r.by.name.split(' ')[0])}` : 'What happened?'}</h1><p id="hint" class="soft">${r ? 'Up to 60 seconds.' : `Talk for 3 to 60 seconds. Today’s question, if you’re stuck: <b style="color:var(--ink)">${esc(prompt)}</b>`}</p>
  <div class="dial"><svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="none" stroke="var(--line)" stroke-width="4"/><circle id="ring" cx="50" cy="50" r="47" fill="none" stroke="var(--hot)" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100"/></svg><button class="hot" data-a="rec">${icon('mic')}Record</button></div>
  <div class="meter" aria-hidden="true">${'<i></i>'.repeat(24)}</div><label class="btn quiet" for="file">Or pick an audio file</label><input type="file" id="file" accept="audio/*" hidden><p class="err" id="recerr" role="alert"></p></div>`, 'record');
  $('#rec').groups = groups;
}
async function startRec() {
  const err = $('#recerr'); err.textContent = '';
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return err.textContent = 'This browser can’t record here. You can still pick an audio file.';
  const btn = $('[data-a=rec]'); btn.disabled = true;
  let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch (e) { btn.disabled = false; return err.textContent = e.name === 'NotFoundError' ? 'No microphone found. You can pick an audio file instead.' : 'The microphone is blocked here. Allow it for this site, or pick an audio file.'; }
  if (!btn.isConnected) return s.getTracks().forEach(t => t.stop());
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t));
  const m = new MediaRecorder(s, { ...(type && { mimeType: type }), audioBitsPerSecond: 64000 }), parts = [], t0 = performance.now(), ctx = new AudioContext(), an = ctx.createAnalyser(), buf = new Uint8Array(an.fftSize = 512);
  ctx.createMediaStreamSource(s).connect(an);
  const max = target.reply ? 60 : 3600, me_ = rec = { stop() { if (m.state !== 'inactive') m.stop(); } };
  m.ondataavailable = e => e.data.size && parts.push(e.data);
  m.onstop = () => { s.getTracks().forEach(t => t.stop()); ctx.close(); if (rec === me_) rec = null; if (!me_.dead) review(new Blob(parts, { type: m.mimeType || type }), (performance.now() - t0) / 1000); };
  m.start(1000); btn.disabled = false; btn.dataset.a = 'stop';
  const lv = Array(24).fill(0); let last = 0;
  (function loop(now) {
    if (m.state === 'inactive' || !btn.isConnected) return; const t = (performance.now() - t0) / 1000;
    if (t >= max) return m.stop();
    if (now - last > 60) { last = now;
      an.getByteTimeDomainData(buf); let q = 0; for (const v of buf) q = Math.max(q, Math.abs(v - 128)); lv.push(q / 128); lv.shift(); $$('.meter i').forEach((b, i) => b.style.height = 10 + lv[i] * 90 + '%');
      btn.innerHTML = `<span class="n">${mmss(t)}</span>${t < MIN ? 'Keep going' : 'Stop'}`; btn.disabled = t < MIN;
      $('#ring').setAttribute('stroke-dasharray', `${Math.min(100, t / FEED * 100)} 100`);
      $('#hint').textContent = t < FEED ? (t > 50 && !target.reply ? 'Ten seconds left in the feed.' : 'Recording.') : t < 600 ? 'Past a minute. The feed plays the first 60 seconds and your page has the rest.' : 'Past ten minutes. This one can go to your podcast feed.'; }
    requestAnimationFrame(loop);
  })(performance.now());
}
function review(blob, seconds) {
  take = { blob, seconds, url: URL.createObjectURL(blob) }; const g = $('#rec').groups, r = target.reply;
  $('#rec').innerHTML = `<h1>Good to go?</h1><audio controls src="${take.url}" style="width:100%"></audio><form id="post">${r ? '' : `<label>Title, if it needs one<input id="p-title" maxlength="80"></label>${g.length ? `<label>Post in<select id="p-group"><option value="">Just my followers and Everyone</option>${g.map(c => `<option value="${c.slug}" ${c.slug === target.group ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>` : ''}<label style="display:flex;align-items:center;gap:12px;min-height:44px"><input type="checkbox" id="p-prompt" style="width:22px;min-height:22px;flex:none">This answers: ${esc(prompt)}</label>`}<div class="btns"><button class="hot">${r ? 'Send reply' : 'Post it'}</button><button type="button" data-a="again">Do it over</button></div><p class="err" role="alert"></p></form>`;
}

function dialog(html) { $('dialog')?.remove(); const d = document.createElement('dialog'); d.innerHTML = `<div class="stack">${html}</div>`; document.body.append(d); d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.showModal(); return d; }

// ---- taps ----
const act = {
  play(el) { const b = el.closest('[data-note]'); if (box === b && !audio.paused) audio.pause(); else play(b); },
  seek(el, e) { const b = el.closest('[data-note]'), n = store.get(b.dataset.note), r = el.getBoundingClientRect(); play(b, (e.clientX - r.left) / r.width * (b.dataset.clip ? Math.min(FEED, n.seconds) : n.seconds)); },
  rest(el) { const id = el.closest('[data-note]').dataset.note; heard(id); resume = { id, at: FEED }; },
  open(el) { const o = el.closest('.row').classList.toggle('open'); el.textContent = o ? 'Show less' : 'Read it all'; },
  async laugh(el) { const n = store.get(el.closest('[data-note]').dataset.note), d = await POST(`/api/notes/${n.id}/laugh`, { on: !n.laughed }); Object.assign(n, d); el.classList.toggle('on', d.laughed); el.setAttribute('aria-pressed', d.laughed); el.textContent = 'Haha' + (d.laughs ? ' ' + d.laughs : ''); },
  async follow(el) {
    const c = el.closest('[data-note]'), u = c ? store.get(c.dataset.note).by.username : el.closest('[data-user]').dataset.user, on = !!c || el.textContent === 'Follow';
    const { person } = await POST(`/api/u/${u}/follow`, { on }); for (const n of store.values()) if (n.by.username === u) n.by = person;
    if (c) { $$('.card').forEach(x => { if (x.dataset.note && store.get(x.dataset.note).by.username === u) $('[data-a=follow]', x)?.remove(); }); toast(`You’ll hear ${person.name.split(' ')[0]} on Home.`); } else { el.textContent = on ? 'Following' : 'Follow'; el.classList.toggle('main', !on); }
  },
  async join(el) { const b = el.closest('[data-slug]'); await POST(`/api/c/${b.dataset.slug}/join`, { on: el.textContent === 'Join' }); route(); },
  'post-in'(el) { target = { group: el.closest('[data-slug]').dataset.slug }; },
  reply(el) { target = { reply: store.get(el.dataset.id) }; location.hash = 'record'; },
  more(el) { const n = store.get(el.closest('[data-note]').dataset.note), d = dialog(n.by.you ? '<h2>Your memo</h2><button data-a="fix">Fix the captions</button><button data-a="delete">Delete it</button><button data-a="close">Never mind</button>' : `<h2>${esc(n.by.name)}’s memo</h2><button data-a="report">Report it</button><button data-a="block">Block ${esc(n.by.name)}</button><button data-a="close">Never mind</button>`); d.dataset.note = n.id; d.dataset.user = n.by.username; },
  fix(el) { const n = store.get(el.closest('dialog').dataset.note), d = dialog(`<h2>Fix the captions</h2><form id="caption"><label>What you said<textarea id="cap-text" rows="7">${esc(n.words.map(w => w[0]).join(' '))}</textarea></label><button class="main">Save captions</button><p class="err" role="alert"></p></form>`); d.dataset.note = n.id; },
  close() { $('dialog')?.close(); },
  async delete(el) { const id = el.closest('dialog').dataset.note; if (el.dataset.sure) { await api('DELETE', '/api/notes/' + id); toast('Deleted.'); if (location.hash === '#t-' + id) location.hash = 'you'; else route(); } else { el.dataset.sure = 1; el.textContent = 'Yes, delete it for good'; } },
  async report(el) { const id = el.closest('dialog').dataset.note, d = dialog(`<h2>What’s wrong with it?</h2>${['Harassment or hate', 'Threats or violence', 'Sexual content', 'Spam', 'Someone’s private information', 'Something else'].map(r => `<button data-a="reason">${r}</button>`).join('')}`); d.dataset.note = id; },
  async reason(el) { await POST(`/api/notes/${el.closest('dialog').dataset.note}/report`, { reason: el.textContent }); toast('Reported. You won’t hear it again.'); if (location.hash.startsWith('#t-')) location.hash = 'home'; else route(); },
  async block(el) { const u = el.closest('[data-user]').dataset.user; if (!el.dataset.sure) { el.dataset.sure = 1; return el.textContent = 'Tap again to block'; } await POST(`/api/u/${u}/block`, { on: true }); toast('Blocked. Neither of you will hear the other.'); if (location.hash.startsWith('#t-')) location.hash = 'home'; else route(); },
  async unblock(el) { await POST(`/api/u/${el.closest('[data-user]').dataset.user}/block`, { on: false }); route(); },
  async clip(el) {
    const n = store.get(el.closest('[data-note]').dataset.note); el.disabled = true; el.textContent = 'Making it…';
    try {
      const { url } = await POST(`/api/notes/${n.id}/clip`); hush();
      const d = dialog(`<h2>Ready for TikTok, Reels and Shorts</h2><video src="${esc(url)}" controls playsinline></video>${demo ? '<p class="soft">In the hosted app you can save or share this file.</p>' : `<div class="btns"><a class="btn main" href="${esc(url)}?save" download>Save video</a><button data-a="share">Share</button></div>`}<button data-a="close">Done</button>`);
      if (!demo) try { const f = new File([await (await fetch(url)).blob()], 'memo.mp4', { type: 'video/mp4' }); if (navigator.canShare?.({ files: [f] })) d.file = f; } catch {}
      if (!d.file) $('[data-a=share]', d)?.remove();
    } finally { el.disabled = false; el.textContent = 'Make a video'; }
  },
  async share(el) { try { await navigator.share({ files: [el.closest('dialog').file] }); } catch (e) { if (e.name !== 'AbortError') toast('Sharing didn’t work. Save the video instead.'); } },
  rec: startRec, stop() { rec?.stop(); }, again() { route(); }, retry() { route(); }, mode(el) { welcome(el.dataset.to); },
  photo() { $('#photo').click(); },
  settings() { dialog(`<h2>Settings</h2><form id="settings"><label>Your name<input id="s-name" maxlength="40" value="${esc(me.name)}" required></label><label style="display:flex;gap:12px;align-items:center"><input type="checkbox" id="s-pod" style="width:22px;min-height:22px;flex:none" ${me.podcast ? 'checked' : ''}>Put memos over 10 minutes in my podcast feed</label><label>Podcast contact email (public in the feed)<input id="s-email" type="email" value="${esc(me.email)}"></label>${me.podcast ? `<p class="soft" style="overflow-wrap:anywhere">Submit this once to Spotify for Creators and Apple Podcasts Connect. New episodes then show up on their own:<br><b style="color:var(--ink)">${esc(me.feedUrl)}</b></p>` : '<p class="soft">Turning this on makes those memos public to anyone, without an account.</p>'}<button class="main">Save</button><p class="err" role="alert"></p></form><button data-a="logout">Log out</button><button data-a="bye" class="quiet">Delete my account</button>`); },
  async logout() { await POST('/api/logout'); me = null; location.hash = ''; route(); },
  bye() { dialog('<h2>Delete your account?</h2><p>Every memo, reply and follow goes with it. This can’t be undone.</p><form id="bye"><label>Your password<input id="b-pass" type="password" autocomplete="current-password" required></label><button class="hot">Delete everything</button><p class="err" role="alert"></p></form><button data-a="close">Keep my account</button>'); },
  async remove(el) { await api('DELETE', '/api/notes/' + el.closest('[data-id]').dataset.id); route(); },
};
document.addEventListener('click', async e => { const el = e.target.closest('[data-a]'); if (!el) return; try { await act[el.dataset.a](el, e); } catch (x) { toast(x.message); } });
const forms = {
  async auth(f) { const up = f.dataset.mode === 'signup'; const d = await POST(up ? '/api/signup' : '/api/login', { username: $('#a-user').value, password: $('#a-pass').value, name: $('#a-name')?.value }); me = d.me; location.hash = ''; route(); },
  async newgroup() { const d = await POST('/api/communities', { name: $('#g-name').value, about: $('#g-about').value.replace(/\.$/, '') }); location.hash = 'c-' + d.community.slug; },
  async post() {
    const q = new URLSearchParams({ title: $('#p-title')?.value || '', community: $('#p-group')?.value || '', parent: target.reply?.id || '', prompt: $('#p-prompt')?.checked ? '1' : '' });
    const { note } = await POST('/api/notes?' + q, take.blob); const back = target.reply; target = {}; toast(back ? 'Reply sent.' : 'Posted.'); location.hash = back ? 't-' + back.id : 'you';
    if (note.captions === 'pending') waitCaptions(note.id);
  },
  async settings() { me = (await POST('/api/me', { name: $('#s-name').value, podcast: $('#s-pod').checked, email: $('#s-email').value })).me; toast('Saved.'); if (me.podcast) act.settings(); else { $('dialog').close(); route(); } },
  async caption(f) { await POST(`/api/notes/${f.closest('dialog').dataset.note}/caption`, { text: $('#cap-text').value }); toast('Captions saved.'); route(); },
  async bye() { await api('DELETE', '/api/me', { password: $('#b-pass').value }); me = null; location.hash = ''; route(); },
};
document.addEventListener('submit', async e => { e.preventDefault(); const f = e.target, b = $('button:not([type=button])', f), err = $('.err', f), t = b.textContent; b.disabled = true; b.textContent = 'One moment…'; err.textContent = ''; try { await forms[f.id](f); } catch (x) { err.textContent = x.message; } b.disabled = false; b.textContent = t; });
async function waitCaptions(id) {
  for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 1500)); let n; try { n = (await GET('/api/notes/' + id)).note; } catch { return; }
    if (n.captions !== 'pending') { store.set(id, n); const el = $(`.row[data-note="${id}"]`); if (el && box !== el) el.outerHTML = row(n); return; } }
}
let typing;
document.addEventListener('input', e => { if (e.target.id === 'q') { clearTimeout(typing); const q = e.target.value.trim(); typing = setTimeout(async () => { try { const d = await GET('/api/search?q=' + encodeURIComponent(q)); if ($('#q')?.value.trim() === q) hits(d, q); } catch (x) { toast(x.message); } }, 200); } });
document.addEventListener('change', async e => {
  const f = e.target.files?.[0]; if (!f) return;
  if (e.target.id === 'file') { const a = new Audio(URL.createObjectURL(f)); a.onloadedmetadata = () => { if (a.duration < MIN) $('#recerr').textContent = 'Memos start at 3 seconds.'; else if (target.reply && a.duration > 61) $('#recerr').textContent = 'Replies stop at 60 seconds.'; else review(f, a.duration); }; a.onerror = () => $('#recerr').textContent = 'That file isn’t audio this browser can read.'; }
  if (e.target.id === 'photo') try { me = (await POST('/api/me/photo', f)).me; route(); } catch (x) { toast(x.message); }
});
document.addEventListener('keydown', e => { if (!$('.feed') || $('dialog') || e.target.closest('input,textarea,select,button,a')) return; const c = $$('.card'), i = Math.round($('.feed').scrollTop / $('.feed').clientHeight);
  if (e.key === ' ' && c[i].dataset.note) { e.preventDefault(); $('[data-a=play]', c[i]).click(); } if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); c[i + (e.key === 'ArrowDown' ? 1 : -1)]?.scrollIntoView({ behavior: 'smooth' }); } });
addEventListener('hashchange', route);
(async () => { try { const d = await GET('/api/me'); APP = d.app; me = d.me; prompt = d.prompt; if (!demo) document.title = APP; route(); } catch (e) { app.innerHTML = `<p class="boot">${esc(e.message)}</p>`; } })();
}
