{
const FEED = 60, MIN = 3, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const app = $('#app'), audio = $('#player'), demo = window.DEMO, root = document.documentElement;
let APP = 'Mummble', me = null, prompt = '', minAge = 13, giphy = '', store = new Map(), draw = 0;

// ---- look and feel ----
const theme = localStorage.getItem('theme') || 'dark';
const setTheme = t => { localStorage.setItem('theme', t); root.dataset.theme = t === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t; };
setTheme(theme);
document.body.insertAdjacentHTML('afterbegin', '<div class="sky" aria-hidden="true"><i></i><i></i><i></i><i></i></div>');
const tint = c => root.style.setProperty('--tint', c || '#ff7f5c');
const buzz = (ms = 8) => { try { navigator.vibrate?.(ms); } catch {} };
const ICON = {
  home: 'M12 3 3 10.5V21h6v-6h6v6h6V10.5z', all: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m7.7 9h-3a15 15 0 0 0-1.3-5.7A8 8 0 0 1 19.7 11M12 4.2c.9 1.2 2.3 3.5 2.6 6.8H9.4c.3-3.3 1.7-5.6 2.6-6.8M4.3 13h3a15 15 0 0 0 1.3 5.7A8 8 0 0 1 4.3 13m3-2h-3a8 8 0 0 1 4.3-5.7A15 15 0 0 0 7.3 11m4.7 8.8c-.9-1.2-2.3-3.5-2.6-6.8h5.2c-.3 3.3-1.7 5.6-2.6 6.8m3.4-1.1a15 15 0 0 0 1.3-5.7h3a8 8 0 0 1-4.3 5.7',
  mic: 'M12 15a4 4 0 0 0 4-4V6a4 4 0 0 0-8 0v5a4 4 0 0 0 4 4m-7-5v1a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11v-1h-2v1a5 5 0 0 1-10 0v-1z',
  groups: 'M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8m8 0a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M1 20v-2c0-3 3-5 7-5s7 2 7 5v2zm16 0v-2c0-1.7-.7-3.2-1.9-4.4 4.3-.4 7.9 1.4 7.9 4.4v2z',
  you: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10m-9 9c0-4 4-7 9-7s9 3 9 7z',
  play: 'M8 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 8 4.5', pause: 'M6 4h4v16H6zm8 0h4v16h-4z',
  lock: 'M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2m-7-2a2 2 0 0 1 4 0v2h-4z',
  shield: 'M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5zm-1 14-4-4 1.4-1.4 2.6 2.6 5.6-5.6L18 9z',
  search: 'M10 2a8 8 0 0 1 6.3 12.9l5.4 5.4-1.4 1.4-5.4-5.4A8 8 0 1 1 10 2m0 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12',
  wave: 'M3 10h2v4H3zm4-3h2v10H7zm4-4h2v18h-2zm4 4h2v10h-2zm4 3h2v4h-2z',
  moon: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9', spark: 'M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z', send: 'M3 20.5 21 12 3 3.5v6.6l12 1.9-12 1.9z',
};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
const logo = () => `<span class="logo"><span class="orb" aria-hidden="true"><i></i><i></i><i></i></span>${esc(APP)}</span>`;
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const ago = t => { const m = (Date.now() - t) / 6e4; return m < 1 ? 'just now' : m < 60 ? `${Math.floor(m)} min ago` : m < 1440 ? `${Math.floor(m / 60)} hr ago` : m < 2880 ? 'yesterday' : new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };
const many = (n, w, p = w + 's') => `${n} ${n === 1 ? w : p}`;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 3200); }
const swap = fn => document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches ? document.startViewTransition(fn) : fn();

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
const initials = n => esc(n.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase());
const face = (p, link = true) => { const t = p.photo ? `<img src="${esc(p.photo)}" alt="">` : initials(p.name);
  return link ? `<a class="face" style="--c:${p.color}" href="#u-${p.username}" aria-label="${esc(p.name)}">${t}</a>` : `<span class="face" style="--c:${p.color}" aria-hidden="true">${t}</span>`; };
const locked = p => p.private ? `<span class="lock" title="Private account">${icon('lock')}</span>` : '';
const wave = pk => `<div class="wave" data-a="seek">${pk.map((h, i) => `<i style="height:${h}%;--i:${i}"></i>`).join('')}</div>`;
const playBar = (n, clip) => `<div class="play"><button data-a="play" aria-label="Play ${esc(n.by.name)}">${icon('play')}</button>${wave(clip ? n.clipPeaks : n.peaks)}<span class="time">${mmss(clip ? Math.min(FEED, n.seconds) : n.seconds)}</span></div>`;
// In the feed, captions show a few words at a time, like subtitles, so a card never opens on a wall of text.
const CHUNK = 10;
function chunks(w) {
  const out = []; let c = [];
  for (const x of w) { c.push(x); if (c.length >= CHUNK || (c.length >= 4 && /[.?!]$/.test(x[0]))) { out.push(c); c = []; } }
  if (c.length) out.push(c);
  return out;
}
const spans = w => w.map(x => `<span data-t="${+x[1]}">${esc(x[0])}</span>`).join(' ');
function said(n, clip) {
  const w = clip ? n.words.filter(x => x[1] < FEED) : n.words, len = w.reduce((s, x) => s + x[0].length + 1, 0);
  if (clip && w.length) return `<div class="said lines">${chunks(w).map((c, i, a) => `<p class="chunk${i ? '' : ' on'}${i < a.length - 1 && !/[.?!,]$/.test(c.at(-1)[0]) ? ' more' : ''}">${spans(c)}</p>`).join('')}</div>`;
  const text = w.length ? spans(w)
    : `<p class="note">${{ pending: 'Writing the captions…', ready: 'No words in this one. Just listen.' }[n.captions] || (demo ? 'The hosted app writes captions here. The demo can’t.' : 'No captions for this memo.')}</p>`;
  return `<div class="said ${len > 420 ? 'long' : len > 190 ? 'mid' : ''}">${text}</div>`;
}
const where = n => [ago(n.created), n.community && `in <a href="#c-${n.community.slug}">${esc(n.community.name)}</a>`].filter(Boolean).join(' · ');
const followLabel = p => p.following ? 'Following' : p.requested ? 'Requested' : p.private ? 'Ask to follow' : 'Follow';
const followBtn = p => p.you ? '' : `<button data-a="follow" class="${p.following || p.requested ? '' : 'main'}">${followLabel(p)}</button>`;
const acts = (n, clip) => `<div class="acts">
  ${clip && n.seconds > FEED + 1 ? `<a class="btn rest" href="#u-${n.by.username}" data-a="rest">Hear the other ${mmss(n.seconds - FEED)} on ${esc(n.by.name.split(' ')[0])}’s page</a>` : ''}
  <button data-a="laugh" class="${n.laughed ? 'on' : ''}" aria-pressed="${n.laughed}">😂${n.laughs ? ' ' + n.laughs : ''}</button>
  ${n.parent ? (clip ? `<a class="btn" href="#t-${n.parent}">Open thread</a>` : '') : `<a class="btn" href="#t-${n.id}">${n.replies ? many(n.replies, 'reply', 'replies') : 'Reply'}</a>`}
  ${clip && !n.by.you && !n.by.following ? `<button data-a="follow" class="main">${followLabel(n.by)}</button>` : ''}
  ${n.by.you ? '<button data-a="clip">Make a video</button>' : ''}<button data-a="more" aria-label="More options">•••</button></div>`;
const card = (n, i, all) => `<article class="card" style="--c:${n.by.color}" data-note="${n.id}" data-clip="1">
  <div class="bars" aria-hidden="true">${all.map((_, j) => `<i class="${j < i ? 'done' : j === i ? 'now' : ''}"></i>`).join('')}</div>
  <header class="who">${face(n.by)}<div><h2><a href="#u-${n.by.username}">${esc(n.by.name)}</a> ${locked(n.by)}</h2><p>${n.parent ? 'replied to you · ' : ''}${where(n)}</p></div><span class="count">${i + 1} / ${all.length}</span></header>
  ${playBar(n, true)}<div style="display:grid;grid-template-rows:auto minmax(0,1fr)">${n.prompt || n.title ? `<p class="ask">${esc(n.title || n.prompt)}</p>` : '<span></span>'}${said(n, true)}</div>${acts(n, true)}</article>`;
const row = n => `<article class="row" style="--c:${n.by.color}" data-note="${n.id}">
  <header class="who">${face(n.by)}<div><h3><a href="#u-${n.by.username}">${esc(n.by.name)}</a> ${locked(n.by)}</h3><p>${where(n)}</p></div></header>
  ${n.hidden ? '<p class="flagged">Hidden from others while a moderator reviews it.</p>' : ''}
  ${n.title || n.prompt ? `<p class="ask" style="margin:0">${esc(n.title || n.prompt)}</p>` : ''}${playBar(n)}${said(n)}${n.words.length > 45 ? '<button class="more" data-a="open">Read it all</button>' : ''}${acts(n)}</article>`;
const personLine = p => `<div class="line" data-user="${p.username}">${face(p)}<div><h3><a href="#u-${p.username}">${esc(p.name)}</a> ${locked(p)}</h3><p>@${p.username}${p.followsYou ? ' · follows you' : ''}</p></div>${followBtn(p)}</div>`;
const textLine = (t, note) => `<div class="text${t.gif ? ' has-gif' : ''}" data-text="${t.id}" data-user="${t.by.username}">${face(t.by)}<div class="bubble"><p class="meta"><a href="#u-${t.by.username}">${esc(t.by.name)}</a> · ${ago(t.created)}</p>${t.hidden ? '<p class="flagged">Hidden while a moderator reviews it.</p>' : ''}${t.body ? `<p>${esc(t.body)}</p>` : ''}${t.gif ? `<img class="gif" src="${esc(t.gif.url)}" alt="GIF" loading="lazy">` : ''}</div><button class="quiet ic" data-a="tmore" data-mine="${t.mine ? 1 : ''}" data-owner="${note?.by.you ? 1 : ''}" aria-label="More options">•••</button></div>`;
const empty = (glyph, h, p, b = '') => `<div class="locked">${glyph ? `<div class="glyph">${icon(glyph)}</div>` : ''}<h2>${h}</h2><p class="soft">${p}</p>${b ? `<div class="btns" style="justify-content:center">${b}</div>` : ''}</div>`;

function shell(html, tab) {
  const T = [['home', 'Home'], ['everyone', 'Everyone', 'all'], ['record', 'Record', 'mic'], ['communities', 'Groups', 'groups'], ['you', 'You']];
  const badge = me?.requests ? `<span class="dot">${me.requests}</span>` : '';
  app.innerHTML = `<div class="shell ${demo ? 'd' : ''}">${demo ? `<p class="demo">${esc(demo.note)}</p>` : ''}<a class="brand" href="#home">${logo()}</a><main>${html}</main>
  <nav class="dock" aria-label="Main">${T.map(([h, t, i]) => `<a href="#${h}" class="${h === 'record' ? 'rec' : ''}" ${h === tab ? 'aria-current="page"' : ''} aria-label="${t}">${icon(i || h)}<span>${t}</span>${h === 'you' ? badge : ''}</a>`).join('')}</nav></div>`;
}
const page = (html, tab) => shell(`<div class="page">${html}</div>`, tab);

// ---- player: one audio element, so phones that allowed sound once keep allowing it ----
let cur = null, box = null, started = false;
const paint = () => {
  if (!box?.isConnected) return;
  const n = store.get(cur), clip = box.dataset.clip, len = clip ? Math.min(FEED, n.seconds) : n.seconds, t = audio.currentTime;
  const bars = $$('.wave i', box); bars.forEach((b, i) => b.classList.toggle('on', i / bars.length < t / len));
  $('.time', box).textContent = mmss(t ? Math.max(0, len - t) : len);
  $('.bars .now', box)?.style.setProperty('--p', Math.min(100, t / len * 100) + '%');
  const btn = $('[data-a=play]', box); btn.innerHTML = icon(audio.paused ? 'play' : 'pause'); btn.setAttribute('aria-label', (audio.paused ? 'Play ' : 'Pause ') + n.by.name);
  box.classList.toggle('playing', !audio.paused);
  const w = $$('.said span', box); let k = -1; if (!audio.paused || t) for (let i = 0; i < w.length && +w[i].dataset.t <= t + .05; i++) k = i;
  const old = $('.said .now', box);
  if (old !== w[k]) {
    old?.classList.remove('now'); w.forEach((x, i) => x.classList.toggle('past', i < k));
    if (w[k]) { w[k].style.setProperty('--d', Math.min(.9, Math.max(.12, (w[k + 1] ? +w[k + 1].dataset.t : +w[k].dataset.t + .4) - +w[k].dataset.t)).toFixed(2) + 's'); w[k].classList.add('now'); const s = $('.said', box); if (!s.classList.contains('lines') && s.scrollHeight > s.clientHeight) s.scrollTo({ top: w[k].offsetTop - s.offsetTop - s.clientHeight / 2, behavior: 'smooth' }); }
    const show = (w[Math.max(k, 0)] || w[0])?.closest('.chunk'); // swap to the group of words being said
    if (show && !show.classList.contains('on')) { $$('.chunk', box).forEach(c => c.classList.toggle('on', c === show)); }
  }
};
const heard = id => { const n = store.get(id); if (n && !n.heard && !n.by.you) { n.heard = true; POST(`/api/notes/${id}/heard`).catch(() => { n.heard = false; }); } };
function tick() { paint(); if (box?.dataset.clip && audio.currentTime >= FEED && !audio.paused) { audio.pause(); heard(cur); paint(); } if (!audio.paused) draw = requestAnimationFrame(tick); }
async function play(el, at) {
  const id = el.dataset.note, n = store.get(id);
  if (box && box !== el) { const o = box; audio.pause(); if (o.dataset.clip && el.dataset.clip) heard(cur); /* swiping past counts, or the feed would never end */ box = o; paint(); o.classList.remove('playing'); $$('.now,.past', $('.said', o) || o).forEach(x => x.classList.remove('now', 'past')); $$('.chunk', o).forEach((c, i) => c.classList.toggle('on', !i)); }
  box = el; started = true; tint(n.by.color);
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
  tint(notes[0]?.by.color);
  watch?.disconnect();
  watch = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) {
    if (e.target.dataset.note) { tint(store.get(e.target.dataset.note).by.color); if (started && box !== e.target) play(e.target, cur === e.target.dataset.note ? 0 : undefined); }
    else { tint(); if (box) { audio.pause(); heard(cur); } } } }, { root: $('.feed'), threshold: .7 });
  $$('.card').forEach(c => watch.observe(c));
}
const endCard = (glyph, h, p, b) => `<section class="card end"><div class="glyph">${icon(glyph)}</div><h1>${h}</h1><p>${p}</p><div>${b}</div></section>`;

// ---- screens ----
const screens = {
  async home() {
    const d = await GET('/api/home'), names = [...new Map(d.notes.map(n => [n.by.username, n.by])).values()];
    const faces = names.length ? `<div class="faces">${names.slice(0, 6).map(p => face(p, false)).join('')}</div>` : '';
    return () => feed(d.notes, d.notes.length ? endCard('spark', 'That’s everyone.', `${faces ? '' : ''}You heard from ${names.length === 1 ? 'one person' : names.length + ' people'}. Nothing else is coming until somebody you follow talks, so go live a little.`, '<a class="btn hot" href="#record">Say something back</a><a class="btn" href="#everyone">Hear who else is talking</a>')
      : d.following ? endCard('moon', 'You’re all caught up.', 'Nobody you follow has said anything new. We won’t fill the gap with strangers.', '<a class="btn hot" href="#record">Go first</a><a class="btn" href="#people">Find more people</a>')
      : endCard('search', 'It’s quiet in here.', 'Home only plays people you follow, and you don’t follow anyone yet. Find a friend by name, or hear who’s talking today.', '<a class="btn main" href="#people">Find people</a><a class="btn" href="#everyone">Hear who’s talking</a>'), 'home');
  },
  async everyone() {
    const d = await GET('/api/everyone');
    return () => feed(d.notes, endCard(d.notes.length ? 'spark' : 'all', d.notes.length ? 'That’s today.' : 'No new voices today.', d.notes.length ? 'Everyone’s public memos from the last day, newest first. Nothing is ranked, and it stops here.' : 'Be the first voice people hear today.', d.notes.length ? '<a class="btn main" href="#home">Back to your people</a><a class="btn" href="#people">Search</a>' : '<a class="btn hot" href="#record">Record something</a>'), 'everyone');
  },
  async people() {
    const d = await GET('/api/search?q=');
    return () => { page(`<div class="head"><span class="eyebrow">Search</span><h1>Find people</h1></div><label>Search by name, or by something they said<input id="q" type="search" autocomplete="off" placeholder="Try a name or a word" enterkeyhint="search"></label><div id="hits" class="list"></div>`, 'home'); hits(d, ''); };
  },
  async communities() {
    const d = await GET('/api/communities');
    const L = c => `<div class="line" data-slug="${c.slug}"><div><h3><a href="#c-${c.slug}">${esc(c.name)}</a></h3><p>${esc(c.about)}${c.about ? ' · ' : ''}${many(c.members, 'member')}</p></div><button data-a="join" class="${c.joined ? '' : 'main'}">${c.joined ? 'Joined' : 'Join'}</button></div>`;
    return () => page(`<div class="head"><span class="eyebrow">Groups</span><h1>Talk about one thing</h1><p class="soft">Groups stay out of Home unless someone you follow posted it.</p></div><div class="list">${d.communities.map(L).join('') || empty('groups', 'No groups yet', 'Start the first one below.')}</div>
      <form id="newgroup" class="glass" style="padding:20px"><h2>Start a group</h2><label>Name<input id="g-name" maxlength="40" required placeholder="Surf reports"></label><label>What it’s about<input id="g-about" maxlength="140" placeholder="What it actually looks like out there"></label><button class="main">Start group</button><p class="err"></p></form>`, 'communities');
  },
  async c(slug) {
    const d = await GET('/api/c/' + slug), c = d.community; keep(d.notes);
    return () => page(`<div data-slug="${c.slug}" class="head"><span class="eyebrow">Group · ${many(c.members, 'member')}</span><h1>${esc(c.name)}</h1><p class="soft">${esc(c.about)}</p><div class="btns" style="margin-top:8px">${c.joined ? `<a class="btn hot" href="#record" data-a="post-in">${icon('mic')}Record for this group</a>` : ''}<button data-a="join" class="${c.joined ? '' : 'main'}">${c.joined ? 'Joined' : 'Join'}</button></div></div><div class="list">${d.notes.map(row).join('') || empty('wave', 'No memos here yet', c.joined ? 'Get it started.' : 'Join to post the first one.')}</div>`, 'communities');
  },
  async u(name) {
    const d = await GET('/api/u/' + name), p = d.person; keep(d.notes);
    return () => {
      page(`<section class="hero" style="--c:${p.color}" data-user="${p.username}"><div class="top">${face(p, false)}<div><h1 style="font-size:clamp(30px,6vw,44px)">${esc(p.name)}</h1><p class="soft">@${p.username} ${locked(p)}${p.followsYou ? ' · follows you' : ''}</p></div></div>
        <div class="stats"><div><b>${p.memos ?? '–'}</b><span>memos</span></div><div><b>${p.followers}</b><span>followers</span></div><div><b>${p.followingCount ?? '–'}</b><span>following</span></div></div>
        <div class="btns">${p.you ? '<a class="btn main" href="#you">Edit your page</a>' : p.blocked ? '<button data-a="unblock">Unblock</button>' : followBtn(p) + '<button data-a="block" class="quiet">Block</button>'}</div>${p.feedUrl ? `<p class="soft" style="font-size:14px;overflow-wrap:anywhere">Podcast feed: <a href="${esc(p.feedUrl)}">${esc(p.feedUrl)}</a></p>` : ''}</section>
        <div class="list">${p.locked ? empty('lock', 'This account is private', `Follow ${esc(p.name.split(' ')[0])} to hear their memos. They decide who gets in.`) : d.notes.map(row).join('') || empty('wave', 'No memos yet', `${esc(p.name.split(' ')[0])} hasn’t said anything yet.`)}</div>`, p.you ? 'you' : 'home');
      tint(p.color);
      if (resume) { const el = $(`[data-note="${resume.id}"]`), at = resume.at; resume = null; if (el) { el.scrollIntoView({ block: 'center' }); play(el, at); } }
    };
  },
  async t(id) {
    const d = await GET('/api/notes/' + id); keep([d.note, ...d.replies]);
    const all = [...d.replies.map(n => [n.created, row(n)]), ...(d.texts || []).map(t => [t.created, textLine(t, d.note)])].sort((a, b) => a[0] - b[0]).map(x => x[1]);
    return () => { page(`<div class="head"><span class="eyebrow">Thread</span><h1>${d.note.by.you ? 'Your memo' : esc(d.note.by.name.split(' ')[0]) + '’s memo'}</h1></div>${row(d.note)}
      <div class="list" id="replies" data-note="${d.note.id}">${all.join('') || '<p class="soft" id="noreplies">No replies yet. Say something back with your voice, words or a GIF.</p>'}</div>
      <form id="say" class="composer" data-note="${d.note.id}"><button type="button" class="ic hot" data-a="reply" data-id="${d.note.id}" aria-label="Reply with your voice">${icon('mic')}</button><input id="say-text" maxlength="500" autocomplete="off" placeholder="Reply…" enterkeyhint="send" aria-label="Type a reply"><button type="button" class="ic gifbtn" data-a="gifs" aria-label="Reply with a GIF">GIF</button><button class="ic main" aria-label="Send">${icon('send')}</button><p class="err" role="alert"></p></form>`, 'home'); tint(d.note.by.color); };
  },
  async you() {
    const d = await GET('/api/u/' + me.username); keep(d.notes); me = { ...me, ...d.person, requests: me.requests };
    return () => { page(`<section class="hero" style="--c:${me.color}"><div class="top">${face(me, false)}<div><h1 style="font-size:clamp(30px,6vw,44px)">${esc(me.name)}</h1><p class="soft">@${me.username} ${locked(me)}</p></div></div>
      <div class="stats"><div><b>${d.person.memos}</b><span>memos</span></div><div><b>${d.person.followers}</b><span>followers</span></div><div><b>${d.person.followingCount}</b><span>following</span></div></div>
      <div class="btns"><a class="btn main" href="#people">Find people</a><button data-a="photo">${me.photo ? 'Change photo' : 'Add your face'}</button><button data-a="settings">Settings</button>${me.requests ? `<a class="btn hot" href="#requests">${many(me.requests, 'request')}</a>` : ''}${me.admin ? `<a class="btn" href="#mod">${icon('shield')}Moderation</a>` : ''}</div><input type="file" id="photo" accept="image/*" hidden></section>
      <div class="list">${d.notes.map(row).join('') || empty('mic', 'Your first memo', 'Say what happened today. Three seconds is enough.', '<a class="btn hot" href="#record">Record it</a>')}</div>`, 'you'); tint(me.color); };
  },
  async requests() {
    const d = await GET('/api/requests');
    return () => page(`<div class="head"><span class="eyebrow">Private account</span><h1>Follow requests</h1><p class="soft">Only people you approve can hear your memos.</p></div><div class="list">${d.people.map(p => `<div class="line" data-user="${p.username}">${face(p)}<div><h3><a href="#u-${p.username}">${esc(p.name)}</a></h3><p>@${p.username}</p></div><div class="btns"><button class="main" data-a="approve">Approve</button><button data-a="deny" class="quiet">Decline</button></div></div>`).join('') || empty('lock', 'No requests', 'When someone asks to follow you, they’ll show up here.')}</div>`, 'you');
  },
  async mod() {
    const d = await GET('/api/admin/queue');
    const item = r => `<div class="row" style="--c:#ff7a7a" data-id="${r.id}" data-user="${esc(r.username)}"><div class="btns" style="gap:6px">${r.hidden ? '<span class="badge bad">Hidden</span>' : ''}${r.flag ? `<span class="badge warn">Filter: ${esc(r.flag)}</span>` : ''}${r.reports ? `<span class="badge">${many(r.reports, 'report')}</span>` : ''}</div>
      <h3>@${esc(r.username)} · ${ago(r.created)}${r.title ? ` · “${esc(r.title)}”` : ''}</h3>${r.reasons ? `<p class="soft">${esc(r.reasons).replace(/\n/g, ', ')}</p>` : ''}<p>${esc(r.caption || 'No captions')}</p><audio controls preload="none" src="${esc(r.audio)}" style="width:100%"></audio>
      <div class="btns"><button data-a="mod" data-do="dismiss">It’s fine</button><button data-a="mod" data-do="remove" class="danger">Remove memo</button><button data-a="mod" data-do="ban" class="danger">Suspend @${esc(r.username)}</button></div></div>`;
    return () => page(`<div class="head"><span class="eyebrow">${icon('shield')} Moderation</span><h1>Review queue</h1><p class="soft">Reported memos, memos the word filter caught, and memos hidden after ${3} reports.</p></div><div class="list">${d.items.map(item).join('') || empty('shield', 'Nothing to review', 'Reports and filter catches land here.')}</div>
      ${d.banned.length ? `<h2>Suspended</h2><div class="list">${d.banned.map(u => `<div class="line" data-user="${esc(u.username)}"><div><h3>${esc(u.name)}</h3><p>@${esc(u.username)}</p></div><button data-a="unban">Restore</button></div>`).join('')}</div>` : ''}`, 'you');
  },
  async record() {
    const groups = (await GET('/api/communities')).communities.filter(c => c.joined);
    return () => recorder(groups);
  },
};
let resume = null, seq = 0;
async function route(e) {
  const my = ++seq; stopRec(); hush(); watch?.disconnect(); $('dialog')?.remove();
  const hash = location.hash.slice(1);
  if (hash.startsWith('reset-')) return welcome('reset', hash.slice(6));
  const fx = e?.type === 'hashchange' ? swap : f => f(); // cross-fade between screens the person moves to, not on first load
  if (!me) return fx(() => welcome());
  if (!me.onboarded && !demo?.skipOnboarding) return onboarding();
  const [k, ...r] = (hash || 'home').split('-'), s = Object.hasOwn(screens, k) ? k : 'home';
  if (s !== 'record') target = {};
  if (s !== 'u') resume = null;
  try { const show = await screens[s](r.join('-')); if (my === seq) fx(show); }
  catch (e) { if (my === seq && me) page(empty('', 'That didn’t load', esc(e.message), '<button class="main" data-a="retry">Try again</button>')); }
}
function hits(d, q) {
  keep(d.notes); const el = $('#hits'); if (!el) return;
  el.innerHTML = `${d.people.length ? `<span class="eyebrow">${q ? 'People' : 'Your people'}</span>${d.people.map(personLine).join('')}` : ''}${d.notes.length ? `<span class="eyebrow" style="margin-top:10px">They said it</span>${d.notes.map(row).join('')}` : ''}${!d.people.length && !d.notes.length ? empty('search', q ? 'Nothing matches that' : 'Nobody here yet', q ? 'Try another name, or a word someone said.' : 'People you follow, and people who follow you, show up here.') : ''}`;
}

// ---- logged out ----
const legal = () => `<p class="legal"><a href="/terms" target="_blank">Terms</a><a href="/privacy" target="_blank">Privacy</a><a href="/guidelines" target="_blank">Community rules</a></p>`;
function welcome(mode = 'signup', token = '') {
  const bars = Array.from({ length: 34 }, (_, i) => `<i style="--i:${i};height:${30 + Math.round(Math.abs(Math.sin(i * 1.7)) * 70)}%"></i>`).join('');
  const F = {
    signup: ['Make your account', `<label>Your name<input id="a-name" autocomplete="name" maxlength="40" required placeholder="Dana Whitlock"></label><label>Username<input id="a-user" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required placeholder="dana" pattern="[A-Za-z0-9]{2,20}" title="2 to 20 letters and numbers"></label><label>Email<input id="a-email" type="email" autocomplete="email" required placeholder="you@example.com"></label><label>Password<input id="a-pass" type="password" autocomplete="new-password" minlength="8" required placeholder="8 characters or more"></label><label class="check"><input type="checkbox" id="a-terms" required><span>I’m ${minAge} or older and agree to the <a href="/terms" target="_blank">Terms</a>, <a href="/privacy" target="_blank">Privacy Policy</a> and <a href="/guidelines" target="_blank">community rules</a>.</span></label>`, 'Create account', [['login', 'I already have an account']]],
    login: ['Welcome back', `<label>Username or email<input id="a-user" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="120" required></label><label>Password<input id="a-pass" type="password" autocomplete="current-password" required></label>`, 'Log in', [['forgot', 'Forgot your password?'], ['signup', 'I need an account']]],
    forgot: ['Reset your password', `<p class="soft">Enter your username or email. If there’s an account, we’ll email a link that works for ${60} minutes.</p><label>Username or email<input id="a-who" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="120" required></label>`, 'Email me a link', [['login', 'Back to log in']]],
    reset: ['Pick a new password', `<input type="hidden" id="a-token" value="${esc(token)}"><label>New password<input id="a-pass" type="password" autocomplete="new-password" minlength="8" required placeholder="8 characters or more"></label><p class="soft">This logs you out everywhere else.</p>`, 'Save and log in', [['login', 'Back to log in']]],
  }[mode];
  app.innerHTML = `<main class="welcome"><section class="pitch">${logo()}<h1>Hear what your <em>people</em> did today.</h1><p>Voice memos, a minute or less, from people you follow. Captions light up as they talk. When you’ve heard everyone, it stops.</p>
    <div class="live-wave" aria-hidden="true">${bars}</div><div class="pills"><span>No algorithm</span><span>Ends when you’re caught up</span><span>Auto captions</span><span>Private accounts</span></div></section>
    <section class="join glass"><h2>${F[0]}</h2><form id="auth" data-mode="${mode}">${F[1]}<button class="hot">${F[2]}</button><p class="err" role="alert"></p><p class="ok" role="status"></p></form><div class="btns" style="gap:4px">${F[3].map(([to, t]) => `<button class="quiet" data-a="mode" data-to="${to}">${t}</button>`).join('')}</div>${legal()}</section></main>`;
  tint();
}

// ---- first run: follow a few people, then say something ----
async function onboarding(step = 1) {
  if (step === 1) {
    let d = { people: [] }; try { d = await GET('/api/suggest'); } catch {}
    page(`<div class="steps" aria-label="Step 1 of 2"><i class="on"></i><i></i></div><div class="head"><span class="eyebrow">Welcome, ${esc(me.name.split(' ')[0])}</span><h1>Follow a few voices</h1><p class="soft">Home only plays people you follow. Search for friends by name, or start with people talking lately.</p></div>
      <a class="btn" href="#people" data-a="ob-search">${icon('search')}Search for a friend</a><div class="list">${d.people.map(personLine).join('') || empty('groups', 'It’s early here', 'Nobody to suggest yet. Invite your friends, or search for them.')}</div>
      <div class="btns"><button class="main" data-a="ob-next">Next</button></div>`, 'home');
    $('.dock').hidden = true;
  } else {
    page(`<div class="steps" aria-label="Step 2 of 2"><i class="on"></i><i class="on"></i></div><div class="head"><span class="eyebrow">Last step</span><h1>Say hi</h1><p class="soft">Your first memo tells people you’re here. If you’re stuck, here’s today’s question:</p></div>
      <div class="prompt"><span class="eyebrow">Today’s question</span>${esc(prompt)}</div><div class="btns"><button class="hot" data-a="ob-done" data-go="record">${icon('mic')}Record my first memo</button><button data-a="ob-done" data-go="home">Later</button></div>`, 'home');
    $('.dock').hidden = true;
  }
}

// ---- recording ----
let rec = null, take = null, target = {};
function stopRec() { if (rec) { rec.dead = true; rec.stop(); rec = null; } if (take) { URL.revokeObjectURL(take.url); take = null; } }
function recorder(groups) {
  const r = target.reply;
  shell(`<div class="page recorder" id="rec"><div class="head"><span class="eyebrow">${r ? 'Voice reply' : 'New memo'}</span><h1>${r ? `Reply to ${esc(r.by.you ? 'yourself' : r.by.name.split(' ')[0])}` : 'What happened?'}</h1></div>
  ${r ? '<p class="soft">Up to 60 seconds.</p>' : `<div class="prompt"><span class="eyebrow">If you’re stuck</span>${esc(prompt)}</div>`}
  <div class="dial"><div class="halo"></div><div class="ripple"></div><div class="ripple"></div><svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6a3d"/><stop offset=".5" stop-color="#ff2e93"/><stop offset="1" stop-color="#8b5cff"/></linearGradient></defs><circle cx="50" cy="50" r="48" fill="none" stroke="var(--glass3)" stroke-width="1.5"/><circle id="ring" cx="50" cy="50" r="48" fill="none" stroke="url(#rg)" stroke-width="3" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100"/></svg><button data-a="rec" aria-label="Start recording">${icon('mic')}<span>Tap to talk</span></button></div>
  <p class="state" id="hint">${r ? '' : 'Talk for 3 to 60 seconds. Longer is fine: the feed plays the first minute.'}</p>
  <div class="meter" aria-hidden="true">${'<i></i>'.repeat(28)}</div><label class="btn quiet" for="file">Or pick an audio file</label><input type="file" id="file" accept="audio/*" hidden><p class="err" id="recerr" role="alert"></p></div>`, 'record');
  $('#rec').groups = groups; tint('#ff2e93');
}
async function startRec() {
  const err = $('#recerr'); err.textContent = '';
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return err.textContent = 'This browser can’t record here. You can still pick an audio file.';
  const btn = $('[data-a=rec]'); btn.disabled = true;
  let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch (e) { btn.disabled = false; return err.textContent = e.name === 'NotFoundError' ? 'No microphone found. You can pick an audio file instead.' : 'The microphone is blocked here. Allow it for this site, or pick an audio file.'; }
  if (!btn.isConnected) return s.getTracks().forEach(t => t.stop());
  buzz(15);
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t));
  const m = new MediaRecorder(s, { ...(type && { mimeType: type }), audioBitsPerSecond: 64000 }), parts = [], t0 = performance.now(), ctx = new AudioContext(), an = ctx.createAnalyser(), buf = new Uint8Array(an.fftSize = 512);
  ctx.createMediaStreamSource(s).connect(an);
  const max = target.reply ? 60 : 3600, me_ = rec = { stop() { if (m.state !== 'inactive') m.stop(); } }, dial = $('.dial');
  m.ondataavailable = e => e.data.size && parts.push(e.data);
  m.onstop = () => { s.getTracks().forEach(t => t.stop()); ctx.close(); buzz([10, 40, 10]); if (rec === me_) rec = null; if (!me_.dead) review(new Blob(parts, { type: m.mimeType || type }), (performance.now() - t0) / 1000); };
  m.start(1000); btn.disabled = false; btn.dataset.a = 'stop'; dial.classList.add('live');
  const lv = Array(28).fill(0); let last = 0, passed = false;
  (function loop(now) {
    if (m.state === 'inactive' || !btn.isConnected) return; const t = (performance.now() - t0) / 1000;
    if (t >= max) return m.stop();
    if (now - last > 50) { last = now;
      an.getByteTimeDomainData(buf); let q = 0; for (const v of buf) q = Math.max(q, Math.abs(v - 128)); const l = Math.min(1, q / 90); lv.push(l); lv.shift();
      dial.style.setProperty('--lv', l.toFixed(3)); $$('.meter i').forEach((b, i) => b.style.height = 6 + lv[i] * 50 + 'px');
      btn.innerHTML = `<span class="n">${mmss(t)}</span><span>${t < MIN ? 'Keep going' : 'Tap to stop'}</span>`; btn.disabled = t < MIN; btn.setAttribute('aria-label', t < MIN ? 'Recording' : 'Stop recording');
      if (t >= MIN && !passed) { passed = true; buzz(8); }
      $('#ring').setAttribute('stroke-dasharray', `${Math.min(100, t / FEED * 100)} 100`);
      $('#hint').textContent = t < FEED ? (t > 50 && !target.reply ? 'Ten seconds left in the feed.' : 'Listening…') : t < 600 ? 'Past a minute. The feed plays the first 60 seconds and your page has the rest.' : 'Past ten minutes. This one can go to your podcast feed.'; }
    requestAnimationFrame(loop);
  })(performance.now());
}
function review(blob, seconds) {
  take = { blob, seconds, url: URL.createObjectURL(blob) }; const g = $('#rec').groups, r = target.reply;
  $('#rec').innerHTML = `<div class="head"><span class="eyebrow">${mmss(seconds)} recorded</span><h1>Good to go?</h1></div><audio controls src="${take.url}" style="width:100%"></audio><form id="post" class="glass" style="padding:20px">${r ? '' : `<label>Title, if it needs one<input id="p-title" maxlength="80" placeholder="Optional"></label>${g.length ? `<label>Post in<select id="p-group"><option value="">Just my followers and Everyone</option>${g.map(c => `<option value="${c.slug}" ${c.slug === target.group ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>` : ''}<label class="check"><input type="checkbox" id="p-prompt"><span>This answers today’s question: ${esc(prompt)}</span></label>`}${me.private ? '<p class="soft" style="font-size:14px">Your account is private, so only approved followers will hear this.</p>' : ''}<div class="btns"><button class="hot">${r ? 'Send reply' : 'Post it'}</button><button type="button" data-a="again">Do it over</button></div><p class="err" role="alert"></p></form>`;
}

function dialog(html) { $('dialog')?.remove(); const d = document.createElement('dialog'); d.innerHTML = `<div class="stack">${html}</div>`; document.body.append(d); d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.showModal(); return d; }
function burst(el) { const r = el.getBoundingClientRect(); for (let i = 0; i < 6; i++) { const s = document.createElement('span'); s.className = 'burst'; s.textContent = '😂'; s.style.cssText = `left:${r.left + r.width / 2 - 11}px;top:${r.top}px;--x:${(Math.random() - .5) * 120}px;--y:${-40 - Math.random() * 80}px`; document.body.append(s); setTimeout(() => s.remove(), 900); } }

// ---- taps ----
const act = {
  play(el) { const b = el.closest('[data-note]'); if (box === b && !audio.paused) audio.pause(); else play(b); },
  seek(el, e) { const b = el.closest('[data-note]'), n = store.get(b.dataset.note), r = el.getBoundingClientRect(); play(b, Math.max(0, (e.clientX - r.left) / r.width) * (b.dataset.clip ? Math.min(FEED, n.seconds) : n.seconds)); },
  rest(el) { const id = el.closest('[data-note]').dataset.note; heard(id); resume = { id, at: FEED }; },
  open(el) { const o = el.closest('.row').classList.toggle('open'); el.textContent = o ? 'Show less' : 'Read it all'; },
  async laugh(el) { const n = store.get(el.closest('[data-note]').dataset.note), d = await POST(`/api/notes/${n.id}/laugh`, { on: !n.laughed }); Object.assign(n, d); el.classList.toggle('on', d.laughed); el.setAttribute('aria-pressed', d.laughed); el.textContent = '😂' + (d.laughs ? ' ' + d.laughs : ''); if (d.laughed) { buzz(); burst(el); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } },
  async follow(el) {
    const c = el.closest('[data-note]'), u = c ? store.get(c.dataset.note).by.username : el.closest('[data-user]').dataset.user, on = !!c || el.textContent.trim() !== 'Following' && el.textContent.trim() !== 'Requested';
    const { person } = await POST(`/api/u/${u}/follow`, { on }); for (const n of store.values()) if (n.by.username === u) n.by = person; buzz();
    if (c) { $$('.card').forEach(x => { if (x.dataset.note && store.get(x.dataset.note).by.username === u) $('[data-a=follow]', x)?.remove(); }); toast(person.requested ? `Asked ${person.name.split(' ')[0]}. You’ll hear them once they say yes.` : `You’ll hear ${person.name.split(' ')[0]} on Home.`); }
    else { el.textContent = followLabel(person); el.classList.toggle('main', !person.following && !person.requested); if (person.requested) toast('Request sent.'); }
  },
  async join(el) { const b = el.closest('[data-slug]'); await POST(`/api/c/${b.dataset.slug}/join`, { on: el.textContent === 'Join' }); buzz(); route(); },
  'post-in'(el) { target = { group: el.closest('[data-slug]').dataset.slug }; },
  reply(el) { target = { reply: store.get(el.dataset.id) }; location.hash = 'record'; },
  more(el) { const n = store.get(el.closest('[data-note]').dataset.note), d = dialog(n.by.you ? '<h2>Your memo</h2><button data-a="fix">Fix the captions</button><button data-a="delete" class="danger">Delete it</button><button data-a="close" class="quiet">Never mind</button>' : `<h2>${esc(n.by.name)}’s memo</h2><button data-a="report">Report it</button><button data-a="block" class="danger">Block ${esc(n.by.name)}</button><button data-a="close" class="quiet">Never mind</button>`); d.dataset.note = n.id; d.dataset.user = n.by.username; },
  fix(el) { const n = store.get(el.closest('dialog').dataset.note), d = dialog(`<h2>Fix the captions</h2><form id="caption"><label>What you said<textarea id="cap-text" rows="7">${esc(n.words.map(w => w[0]).join(' '))}</textarea></label><button class="main">Save captions</button><p class="err" role="alert"></p></form>`); d.dataset.note = n.id; },
  close() { $('dialog')?.close(); },
  async delete(el) { const id = el.closest('dialog').dataset.note; if (el.dataset.sure) { await api('DELETE', '/api/notes/' + id); toast('Deleted.'); if (location.hash === '#t-' + id) location.hash = 'you'; else route(); } else { el.dataset.sure = 1; el.textContent = 'Yes, delete it for good'; } },
  async report(el) { const id = el.closest('dialog').dataset.note, d = dialog(`<h2>What’s wrong with it?</h2><p class="soft">The person won’t know it was you.</p>${['Harassment or hate', 'Threats or violence', 'Sexual content', 'Spam or a scam', 'Someone’s private information', 'Self-harm', 'Something else'].map(r => `<button data-a="reason">${r}</button>`).join('')}`); d.dataset.note = id; },
  async reason(el) { await POST(`/api/notes/${el.closest('dialog').dataset.note}/report`, { reason: el.textContent }); toast(el.textContent === 'Self-harm' ? 'Reported. If someone is in danger, call your local emergency number (988 in the US).' : 'Reported. You won’t hear it again.'); if (location.hash.startsWith('#t-')) location.hash = 'home'; else route(); },
  async block(el) { const u = el.closest('[data-user]').dataset.user; if (!el.dataset.sure) { el.dataset.sure = 1; return el.textContent = 'Tap again to block'; } await POST(`/api/u/${u}/block`, { on: true }); toast('Blocked. Neither of you will hear the other.'); if (location.hash.startsWith('#t-')) location.hash = 'home'; else route(); },
  async unblock(el) { await POST(`/api/u/${el.closest('[data-user]').dataset.user}/block`, { on: false }); route(); },
  async approve(el) { const l = el.closest('[data-user]'); me.requests = (await POST(`/api/requests/${l.dataset.user}`, { approve: true })).requests; buzz(); l.remove(); toast('Approved.'); if (!me.requests) route(); },
  async deny(el) { const l = el.closest('[data-user]'); me.requests = (await POST(`/api/requests/${l.dataset.user}`, { approve: false })).requests; l.remove(); if (!me.requests) route(); },
  async mod(el) { const r = el.closest('[data-id]'), a = el.dataset.do; if (a !== 'dismiss' && !el.dataset.sure) { el.dataset.sure = 1; return el.textContent = 'Tap again to confirm'; } await POST(`/api/admin/notes/${r.dataset.id}`, { action: a }); toast({ dismiss: 'Cleared and visible again.', remove: 'Memo removed.', ban: 'Account suspended.' }[a]); route(); },
  async unban(el) { await POST(`/api/admin/users/${el.closest('[data-user]').dataset.user}`, { action: 'unban' }); route(); },
  async clip(el) {
    const n = store.get(el.closest('[data-note]').dataset.note); el.disabled = true; el.innerHTML = '<span class="spin" style="width:18px;height:18px"></span>Making it…';
    try {
      const { url } = await POST(`/api/notes/${n.id}/clip`); hush();
      const d = dialog(`<h2>Ready for TikTok, Reels and Shorts</h2><video src="${esc(url)}" controls playsinline></video>${demo ? '<p class="soft">In the hosted app you can save or share this file.</p>' : `<div class="btns"><a class="btn main" href="${esc(url)}?save" download>Save video</a><button data-a="share">Share</button></div>`}<button data-a="close" class="quiet">Done</button>`);
      if (!demo) try { const f = new File([await (await fetch(url)).blob()], 'memo.mp4', { type: 'video/mp4' }); if (navigator.canShare?.({ files: [f] })) d.file = f; } catch {}
      if (!d.file) $('[data-a=share]', d)?.remove();
    } finally { el.disabled = false; el.textContent = 'Make a video'; }
  },
  async share(el) { try { await navigator.share({ files: [el.closest('dialog').file] }); } catch (e) { if (e.name !== 'AbortError') toast('Sharing didn’t work. Save the video instead.'); } },
  async gifs(el) {
    const d = dialog(`<h2>Pick a GIF</h2><input id="gif-q" type="search" placeholder="Search GIFs" autocomplete="off" enterkeyhint="search"><div class="gifgrid" id="gif-grid"><div class="spin"></div></div><p class="mute" style="font-size:12px;text-align:center">${demo ? 'Sample GIFs for the demo' : 'Powered by GIPHY'}</p>`);
    d.dataset.note = el.closest('form').dataset.note; findGifs('');
  },
  async pickgif(el) { const nid = $('dialog').dataset.note; $('dialog').close(); await sendText(nid, { gif: el.dataset.id }, el.dataset.url); },
  tmore(el) { const l = el.closest('[data-text]'), d = dialog(`<h2>Reply</h2>${el.dataset.mine || el.dataset.owner || me.admin ? '<button data-a="tdelete" class="danger">Delete reply</button>' : ''}${el.dataset.mine ? '' : '<button data-a="treport">Report it</button>'}<button data-a="close" class="quiet">Never mind</button>`); d.dataset.text = l.dataset.text; },
  async tdelete(el) { const id = el.closest('dialog').dataset.text; await api('DELETE', '/api/texts/' + id); $('dialog').close(); $(`[data-text="${id}"]`)?.remove(); toast('Reply deleted.'); },
  async treport(el) { const id = el.closest('dialog').dataset.text; await POST(`/api/texts/${id}/report`, { reason: 'Reported from a thread' }); $('dialog').close(); $(`[data-text="${id}"]`)?.remove(); toast('Reported. You won’t see it again.'); },
  rec: startRec, stop() { rec?.stop(); }, again() { route(); }, retry() { route(); }, mode(el) { location.hash = ''; welcome(el.dataset.to); },
  photo() { $('#photo').click(); },
  'ob-next'() { onboarding(2); },
  'ob-search'() { POST('/api/me', { onboarded: true }).then(d => { me = d.me; }).catch(() => {}); },
  async 'ob-done'(el) { me = (await POST('/api/me', { onboarded: true })).me; location.hash = el.dataset.go; route(); },
  settings() {
    const t = localStorage.getItem('theme') || 'dark';
    dialog(`<h2>Settings</h2><form id="settings"><label>Your name<input id="s-name" maxlength="40" value="${esc(me.name)}" required></label><label>Email (for password resets, never shown)<input id="s-email" type="email" value="${esc(me.email)}" required></label>
      <label class="switch"><span>Private account<small>Only people you approve hear you. Your memos leave Everyone.</small></span><input type="checkbox" id="s-private" ${me.private ? 'checked' : ''}></label>
      <label class="switch"><span>Podcast feed<small>Memos over 10 minutes go to a public feed for Spotify and Apple.</small></span><input type="checkbox" id="s-pod" ${me.podcast ? 'checked' : ''}></label>
      ${me.podcast ? `<p class="soft" style="overflow-wrap:anywhere;font-size:14px">Submit this once to Spotify for Creators and Apple Podcasts Connect. Your email above is shown in the feed:<br><b style="color:var(--ink)">${esc(me.feedUrl)}</b></p>` : ''}
      <button class="main">Save</button><p class="err" role="alert"></p></form><hr>
      <div><span class="eyebrow">Look</span><div class="seg" style="margin-top:8px">${['dark', 'light', 'system'].map(x => `<button type="button" data-a="theme" data-t="${x}" aria-pressed="${t === x}">${x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</div></div><hr>
      <button data-a="password">Change password</button><button data-a="export">Download my data</button>${legal()}<hr><button data-a="logout">Log out</button><button data-a="bye" class="quiet danger">Delete my account</button>`);
  },
  theme(el) { setTheme(el.dataset.t); $$('[data-a=theme]').forEach(b => b.setAttribute('aria-pressed', b === el)); },
  password() { dialog('<h2>Change password</h2><form id="password"><label>Current password<input id="pw-old" type="password" autocomplete="current-password" required></label><label>New password<input id="pw-new" type="password" autocomplete="new-password" minlength="8" required></label><p class="soft" style="font-size:14px">Other devices get logged out.</p><button class="main">Change it</button><p class="err" role="alert"></p></form>'); },
  async export() { if (demo) return toast('The hosted app downloads a file with everything we hold about you.'); const d = await GET('/api/me/export'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })); a.download = `${me.username}-data.json`; a.click(); },
  async logout() { await POST('/api/logout'); me = null; location.hash = ''; route(); },
  bye() { dialog('<h2>Delete your account?</h2><p class="soft">Every memo, reply and follow goes with it. This can’t be undone.</p><form id="bye"><label>Your password<input id="b-pass" type="password" autocomplete="current-password" required></label><button class="hot">Delete everything</button><p class="err" role="alert"></p></form><button data-a="close" class="quiet">Keep my account</button>'); },
};
document.addEventListener('click', async e => {
  if (demo && e.target.closest('a[href^="/"]')) { e.preventDefault(); return toast('The terms, privacy and rules pages are drafts in the hosted app.'); }
  const el = e.target.closest('[data-a]'); if (!el) return; try { await act[el.dataset.a](el, e); } catch (x) { toast(x.message); } });
const forms = {
  async auth(f) {
    const mode = f.dataset.mode, ok = $('.ok', f);
    if (mode === 'forgot') { await POST('/api/password/forgot', { who: $('#a-who').value }); ok.textContent = 'If that account exists, a link is on its way. Check your email.'; return; }
    const d = mode === 'reset' ? await POST('/api/password/reset', { token: $('#a-token').value, password: $('#a-pass').value })
      : await POST(mode === 'signup' ? '/api/signup' : '/api/login', { username: $('#a-user').value, password: $('#a-pass').value, name: $('#a-name')?.value, email: $('#a-email')?.value, terms: $('#a-terms')?.checked });
    me = d.me; buzz(12); history.replaceState(null, '', location.pathname); route();
  },
  async say(f) { const i = $('#say-text'), body = i.value.trim(); if (!body) return; await sendText(f.dataset.note, { body }); i.value = ''; },
  async newgroup() { const d = await POST('/api/communities', { name: $('#g-name').value, about: $('#g-about').value.replace(/\.$/, '') }); location.hash = 'c-' + d.community.slug; },
  async post() {
    const q = new URLSearchParams({ title: $('#p-title')?.value || '', community: $('#p-group')?.value || '', parent: target.reply?.id || '', prompt: $('#p-prompt')?.checked ? '1' : '' });
    const { note } = await POST('/api/notes?' + q, take.blob); const back = target.reply; target = {}; buzz(20); toast(back ? 'Reply sent.' : 'Posted. Your people will hear it.'); location.hash = back ? 't-' + back.id : 'you';
    if (note.captions === 'pending') waitCaptions(note.id);
  },
  async settings() { me = (await POST('/api/me', { name: $('#s-name').value, email: $('#s-email').value, private: $('#s-private').checked, podcast: $('#s-pod').checked })).me; toast('Saved.'); if (me.podcast) act.settings(); else { $('dialog').close(); route(); } },
  async password() { await POST('/api/password/change', { old: $('#pw-old').value, password: $('#pw-new').value }); $('dialog').close(); toast('Password changed.'); },
  async caption(f) { await POST(`/api/notes/${f.closest('dialog').dataset.note}/caption`, { text: $('#cap-text').value }); toast('Captions saved.'); route(); },
  async bye() { await api('DELETE', '/api/me', { password: $('#b-pass').value }); me = null; location.hash = ''; route(); },
};
document.addEventListener('submit', async e => { e.preventDefault(); const f = e.target, b = $('button:not([type=button])', f), err = $('.err', f), t = b.innerHTML; b.disabled = true; b.textContent = 'One moment…'; err.textContent = ''; try { await forms[f.id](f); } catch (x) { err.textContent = x.message; } b.disabled = false; b.innerHTML = t; });
async function sendText(nid, body, url) {
  const { text } = await POST(`/api/notes/${nid}/texts`, body); buzz();
  if (url && !text.gif?.url) text.gif = { url };
  $('#noreplies')?.remove(); const L = $('#replies'); if (!L) return;
  L.insertAdjacentHTML('beforeend', textLine(text)); L.lastElementChild.classList.add('fresh'); L.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
let gifSeq = 0;
async function findGifs(q) {
  const my = ++gifSeq, grid = $('#gif-grid'); if (!grid) return;
  let list = [];
  try {
    if (demo) list = demo.gifs(q);
    else if (giphy) { const r = await fetch(`https://api.giphy.com/v1/gifs/${q ? 'search' : 'trending'}?api_key=${encodeURIComponent(giphy)}&limit=24&rating=pg-13${q ? '&q=' + encodeURIComponent(q.slice(0, 50)) : ''}`); const j = await r.json(); list = (j.data || []).map(g => ({ id: g.id, url: g.images?.fixed_width?.url || g.images?.downsized?.url })).filter(g => g.url); }
    else { grid.innerHTML = '<p class="soft">GIFs need a GIPHY key on the server (GIPHY_API_KEY).</p>'; return; }
  } catch { if (my === gifSeq) grid.innerHTML = '<p class="soft">GIFs didn’t load. Try again.</p>'; return; }
  if (my !== gifSeq || !$('#gif-grid')) return;
  grid.innerHTML = list.map(g => `<button class="gifpick" data-a="pickgif" data-id="${esc(g.id)}" data-url="${esc(g.url)}" aria-label="Send this GIF"><img src="${esc(g.url)}" alt="" loading="lazy"></button>`).join('') || '<p class="soft">No GIFs match that.</p>';
}
async function waitCaptions(id) {
  for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 1500)); let n; try { n = (await GET('/api/notes/' + id)).note; } catch { return; }
    if (n.captions !== 'pending') { store.set(id, n); const el = $(`.row[data-note="${id}"]`); if (el && box !== el) el.outerHTML = row(n); return; } }
}
let typing;
document.addEventListener('input', e => { if (e.target.id === 'gif-q') { clearTimeout(typing); const q = e.target.value.trim(); typing = setTimeout(() => findGifs(q), 300); return; } if (e.target.id === 'q') { clearTimeout(typing); const q = e.target.value.trim(); typing = setTimeout(async () => { try { const d = await GET('/api/search?q=' + encodeURIComponent(q)); if ($('#q')?.value.trim() === q) hits(d, q); } catch (x) { toast(x.message); } }, 200); } });
document.addEventListener('change', async e => {
  const f = e.target.files?.[0]; if (!f) return;
  if (e.target.id === 'file') { const a = new Audio(URL.createObjectURL(f)); a.onloadedmetadata = () => { if (a.duration < MIN) $('#recerr').textContent = 'Memos start at 3 seconds.'; else if (target.reply && a.duration > 61) $('#recerr').textContent = 'Replies stop at 60 seconds.'; else review(f, a.duration); }; a.onerror = () => $('#recerr').textContent = 'That file isn’t audio this browser can read.'; }
  if (e.target.id === 'photo') try { me = (await POST('/api/me/photo', f)).me; route(); } catch (x) { toast(x.message); }
});
document.addEventListener('keydown', e => { if (!$('.feed') || $('dialog') || e.target.closest('input,textarea,select,button,a')) return; const c = $$('.card'), i = Math.round($('.feed').scrollTop / $('.feed').clientHeight);
  if (e.key === ' ' && c[i].dataset.note) { e.preventDefault(); $('[data-a=play]', c[i]).click(); } if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); c[i + (e.key === 'ArrowDown' ? 1 : -1)]?.scrollIntoView({ behavior: 'smooth' }); } });
addEventListener('hashchange', route);
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', () => { if ((localStorage.getItem('theme') || 'dark') === 'system') setTheme('system'); });
app.innerHTML = '<div class="boot"><span class="logo" style="font-size:28px"><span class="orb" style="width:44px;height:44px"><i></i><i></i><i></i></span></span></div>';
(async () => { try { const d = await GET('/api/me'); APP = d.app; me = d.me; prompt = d.prompt; minAge = d.minAge || 13; giphy = d.giphy || ''; if (!demo) document.title = APP; route(); } catch (e) { app.innerHTML = `<p class="boot">${esc(e.message)}</p>`; } })();
}
