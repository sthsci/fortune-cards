'use strict';
{
const $ = id => document.getElementById(id), HOME = document.querySelector('meta[name="share-home"]').content;
const hosted = !!window.claude?.use, still = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
const chan = new MessageChannel(), queue = []; chan.port1.onmessage = () => queue.shift()?.(); const breathe = () => new Promise(r => { queue.push(r); chan.port2.postMessage(0); });
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0], deck = k => SETS[k.set].deck[k.i];
const cleanName = s => [...String(s).replace(/[\p{C}\u2028\u2029]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 12).join('');

/* ---------- a link carries: version 3, tube, stick, sun sign, moon phase, seed, name ---------- */
const B32 = 'abcdefghijkmnpqrstuvwxyz23456789';
function encode(k) {
  const by = [3, k.set, k.i, k.sign, k.phase, k.seed >>> 24, k.seed >>> 16 & 255, k.seed >>> 8 & 255, k.seed & 255, ...new TextEncoder().encode(k.name)];
  let s = '', v = 0, n = 0; for (const b of by) { v = v << 8 | b; n += 8; while (n >= 5) { s += B32[v >> n - 5 & 31]; n -= 5; } v &= (1 << n) - 1; } if (n) s += B32[v << 5 - n & 31]; return 'card-' + s;
}
function decode(h) {
  const m = /^#?card-([a-z2-9]{15,110})$/.exec(h || ''); if (!m) return null;
  const by = []; let v = 0, n = 0; for (const ch of m[1]) { const i = B32.indexOf(ch); if (i < 0) return null; v = v << 5 | i; n += 5; if (n >= 8) { by.push(v >> n - 8 & 255); n -= 8; v &= (1 << n) - 1; } }
  if (by[0] !== 3 || !SETS[by[1]]?.deck[by[2]] || by[3] > 11 || by[4] > 7) return null;
  let name; try { name = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(by.slice(9))); } catch { return null; }
  return { set: by[1], i: by[2], sign: by[3], phase: by[4], seed: (by[5] << 24 | by[6] << 16 | by[7] << 8 | by[8]) >>> 0, name: cleanName(name) };
}

/* ---------- play a card: paced by the clock, so slow phones finish too ---------- */
function play(c, done, ms = c.d.set === 'u' ? 6400 : 4200) {
  if (still) { c.finish().paint(); return done?.(); } const t0 = performance.now(); let n = 0;
  const run = () => { if (c.dead) return; const goal = (performance.now() - t0) / ms * STEPS + 1, end = performance.now() + 60; let did = 0; while (!c.done && n < goal && performance.now() < end) { c.art.step(); n++; did++; } if (did) c.paint(); c.done ? done?.() : requestAnimationFrame(run); }; run();
}
// a structure can be turned by hand; it swings back to its own view. A press that does not move flips the card.
function turnable(cv, get) {
  let from = null, back = 0, moved = false; cv.addEventListener('click', e => { if (moved) e.stopImmediatePropagation(); moved = false; });
  cv.onpointerdown = e => { const c = get(); moved = false; if (!c?.done || !ROUND[c.d.set]) return; const a = c.art; from = [e.clientX, e.clientY, a.yaw, a.pitch, c]; cancelAnimationFrame(back); cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (!from || (!moved && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 6)) return; moved = true; const a = from[4].art; a.yaw = from[2] + (e.clientX - from[0]) * .011; a.pitch = Math.max(-1.5, Math.min(1.5, from[3] + (e.clientY - from[1]) * .011)); from[4].paint(); };
  cv.onpointerup = cv.onpointercancel = () => { if (!from) return; const c = from[4], a = c.art; from = null; a.yaw = Math.atan2(Math.sin(a.yaw), Math.cos(a.yaw)); const go = () => { if (c.dead || from) return; a.yaw *= .88; a.pitch *= .88; if (Math.abs(a.yaw) + Math.abs(a.pitch) < .003) a.yaw = a.pitch = 0; c.paint(); if (a.yaw || a.pitch) back = requestAnimationFrame(go); }; back = requestAnimationFrame(go); };
}

// the two sides of a card. The back is drawn the first time it is asked for
function flipper(box, front, back, get, tell) {
  let on = false, drawn = null, said = ''; const side = f => { on = f; box.classList.toggle('over', f); front.setAttribute('aria-hidden', f); back.setAttribute('aria-hidden', !f); tell?.(f); };
  const flip = async () => { const q = get(); if (!q) return; if (!on) await draw(q); side(!on); };
  const draw = async q => { if (drawn === q && said === LANG) return; await Card.fonts(q); Card.back(q, back, Math.min(1, Math.max(.5, front.clientWidth * Math.min(2, devicePixelRatio || 1) / CW))); drawn = q; said = LANG; const d = deck(q), e = english(d), b = BACK[d.set + (d.i + 1)]; back.setAttribute('aria-label', e ? `${b[0]} ${e[1]} ${e[4]}` : `${d.src}。${b.join('')}`); };
  box.addEventListener('click', flip); return { flip, reset() { side(false); }, say() { tell?.(on); if (on) draw(get()); }, get on() { return on; } };
}

/* ---------- views ---------- */
let set = 0, me = null, k = null, live = null, shared = false, stick = 0;
const views = ['v-pick', 'v-form', 'v-draw', 'v-card'];
function show(v, focus = true) { views.forEach(i => $(i).hidden = i !== v); document.body.className = v === 'v-pick' ? '' : 'busy seen'; if (v !== 'v-pick') slots.forEach(s => s.rest()); else slots.forEach(s => s.wake()); if (focus) { $(v).querySelector('h2')?.focus({ preventScroll: true }); $('stage').scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); } }

// one button to draw, and the seven series to look at: each shows its own sticks in turn while it is on screen. Pressing one only scrolls to its sticks
const slots = [];
$('tubes').innerHTML = `<button type="button" id="b-draw"><span class="zh">求一支籤</span><span class="en">Draw a stick</span></button>` + SHOW.map(i => [SETS[i], i]).map(([s, i]) => `<button type="button" data-i="${i}"><canvas width="540" height="720" aria-hidden="true"></canvas><b>${s.name}</b><small></small></button>`).join('');
const FIRST = { p: [3, 0, 10, 13, 17], n: [2, 0, 7, 3], r: [0, 4, 1, 5], c: [0, 3, 2, 4], g: [8, 4, 10, 6, 2], u: [6, 5, 9, 2, 12, 7], t: [0, 1, 4, 2] };
$('tubes').querySelectorAll('canvas').forEach((cv, q) => {
  const s = SHOW[q], first = FIRST[SETS[s].id]; let n = 0, c = null, t = 0, on = false, seen = false; const next = async () => {
    clearTimeout(t); const i = first[n++ % first.length], pic = { set: s, i, seed: 2027 + i, name: '' }; try { const made = await Card.make(pic, document.createElement('canvas'), Math.min(1, Math.max(.3, (cv.clientWidth || 270) * Math.min(2, devicePixelRatio || 1) / CW))); if (!on) return; if (c) c.dead = true; c = made; cv.width = c.cv.width; cv.height = c.cv.height; const paint = c.paint.bind(c), g = cv.getContext('2d'); c.paint = () => { paint(); g.drawImage(c.cv, 0, 0); }; play(c, () => { if (on && !still) t = setTimeout(next, 4600 + q * 700); }); } catch { if (on) t = setTimeout(next, 4000); }
  };
  const slot = { rest() { on = false; clearTimeout(t); if (c) c.dead = true; }, wake() { if (on || !seen) return; on = true; t = setTimeout(next, n ? 300 : q * 260); }, say() { if (c && !c.dead) c.paint(); } }; slots.push(slot);
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; seen && !document.hidden && !$('v-pick').hidden ? slot.wake() : slot.rest(); }).observe(cv);
});
$('tubes').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'b-draw') return show('v-form'); $('s-' + SETS[b.dataset.i].id).scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); };
document.addEventListener('visibilitychange', () => { if ($('v-pick').hidden) return; slots.forEach(s => document.hidden ? s.rest() : s.wake()); });

/* ---------- the slip ---------- */
$('ask').innerHTML = ASK.map((o, i) => `<fieldset><legend></legend><div class="opts">${[...o].map((tag, j) => `<label><input type="radio" name="q${i}" id="q${i}${j}" value="${tag}"><span></span></label>`).join('')}</div></fieldset>`).join('');
{ const n = new Date(), p = x => String(x).padStart(2, '0'); $('bday').max = `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`; }
const weigh = (s, tags) => SETS[s].deck.map(d => tags.reduce((w, t) => w * (d.tags.includes(t) ? 3 : 1), 1));
function pick(w, u) { let z = u * w.reduce((a, b) => a + b), i = 0; while ((z -= w[i]) > 0 && i < w.length - 1) i++; return i; }
$('slip').onsubmit = e => {
  e.preventDefault(); const name = cleanName($('name').value), b = $('bday').value, bad = !name ? W().noName : !b ? W().noDay : b < '1920-01-01' || b > $('bday').max ? W().badDay : ''; $('err').textContent = bad; if (bad) return (name ? $('bday') : $('name')).focus();
  const [y, m, d] = b.split('-').map(Number), sky = Astro.sky({ y, m, d, hh: 12, mm: 0, hasTime: false, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }); me = { name, sign: sky.sign, phase: sky.phase }; toTube();
};
$('b-back').onclick = () => show('v-pick');

/* ---------- shake a stick out, then ask the two blocks ---------- */
const HALF = up => `<svg viewBox="0 0 100 60"><path class="${up ? 'round' : 'flat'}" d="M4 16C10 62 90 62 96 16C80 34 20 34 4 16Z"/>${up ? '' : '<path class="in" d="M15 28C30 50 70 50 85 28"/>'}</svg>`;
let act = null, busy = false, step = '';
function stage(key, fn, s) { step = key; act = fn; $('table').dataset.s = s; stageSay(); }
function stageSay() { if (!step) return; const [title, sub, go] = W()[step]; if (title) $('dr-title').textContent = title; else $('dr-title').innerHTML = `<small>${SETS[set].name}</small>${nth(stick)}`; $('dr-sub').textContent = sub; $('dr-go').textContent = go; $('st-n').textContent = nth(stick); }
function toTube() { $('jiao').innerHTML = ''; show('v-draw'); stage('tube', shake, 'tube'); }
async function shake() { // the page picks the series, every one equally likely; the answers then lean towards some of its sticks
  set = pick(SETS.map(() => 1), rand() / 2 ** 32); stick = pick(weigh(set, [...document.querySelectorAll('#ask input:checked')].map(i => i.value)), rand() / 2 ** 32); $('table').dataset.s = 'shaking'; $('dr-sub').textContent = ''; await wait(still ? 0 : 1300); $('jiao').innerHTML = HALF(1) + HALF(0); stage('stick', toss, 'stick'); }
async function toss() {
  const a = rand() & 1, b = rand() & 1; $('table').dataset.s = 'throwing'; $('dr-sub').textContent = ''; await wait(still ? 0 : 950); $('jiao').innerHTML = HALF(a) + HALF(b);
  if (a !== b) return stage('yes', () => open({ set, i: stick, sign: me.sign, phase: me.phase, seed: rand(), name: me.name }, false), 'yes');
  if (!a) return stage('laugh', toss, 'stick');
  return stage('no', () => { $('jiao').innerHTML = ''; return shake(); }, 'no');
}
$('dr-go').onclick = async () => { if (busy || !act) return; busy = true; $('dr-go').disabled = true; try { await act(); } finally { busy = false; $('dr-go').disabled = false; if (!$('v-draw').hidden) $('dr-go').focus({ preventScroll: true }); } };

/* ---------- the card ---------- */
// one line under the buttons: what was drawn and where it comes from
function about(d) {
  const w = W(), e = english(d), turn = ROUND[d.set] ? w.turn : '', file = /^\d/.test(d.pdb) ? `${e ? ', ' : '，'}PDB <a href="https://www.rcsb.org/structure/${d.pdb}">${d.pdb}</a>` : '';
  return `${low2(e ? (d.set === 'u' ? e[5] + ' · ' : '') + (d.en || `「${d.what}」 ${e[5]}`) : d.what + (d.en && ' ' + d.en))}${file}${w.stop}${Card.refs(d).map(([l, u]) => `<a href="${u.startsWith('http') ? u : 'https://doi.org/' + u}">${l}</a>`).join(w.and)}${w.stop}${turn}<a href="${wrong(d)}" target="_blank" rel="noopener">${w.wrong}</a>`;
}
// opens a correction form with the stick filled in; the visitor's name and birthday are never passed on
const wrong = d => 'https://github.com/sthsci/fortune-cards/issues/new?template=correction.yml&stick=' + encodeURIComponent(`${SETS.find(s => s.id === d.set).name} ${WORDS.zh.nth(d.i)}・${d.t}`);
const low2 = t => t.replace(/[₀-₉]/g, c => `<sub>${c.charCodeAt(0) - 0x2080}</sub>`);
function open(c, isShared) {
  k = c; shared = isShared; if (live) live.dead = true; show('v-card', !isShared); const d = deck(k); cardSay(); face.reset(); $('url').hidden = true;
  const cv = $('card'); cv.classList.toggle('turn', !!ROUND[d.set]); try { history.replaceState(null, '', '#' + encode(k)); } catch { location.hash = encode(k); } replay();
}
function cardSay() { if (!k) return; const d = deck(k), e = english(d); $('c-title').textContent = k.name ? W().who(k.name, d.t) : d.t; $('c-pdb').innerHTML = about(d); $('b-again').textContent = shared ? W().mine : W().again; $('msg').textContent = ''; $('card').setAttribute('aria-label', W().alt(d, e)); }
async function replay() { const mine = k, cv = $('card'); if (live) live.dead = true; try { const c = await Card.make(k, cv, Math.min(1, Math.max(.5, cv.clientWidth * Math.min(2, devicePixelRatio || 1) / CW))); if (k !== mine) return; live = c; play(c, () => { c.ready = true; }); } catch { say(W().noPic); } }
turnable($('card'), () => live); const face = flipper($('flip'), $('card'), $('back'), () => k, f => { $('b-flip').textContent = f ? W().front : W().back; $('b-png').textContent = f ? W().pngBack : W().png; $('b-replay').disabled = f; $('b-gif').disabled = f || (hosted && !saver); }); $('b-flip').onclick = face.flip; $('b-replay').onclick = replay;

/* ---------- save and share ---------- */
// on its own site every stick has a small page (s/…) that gives chat apps a title and a picture, then opens the card
const link = () => `${hosted || !/^https?:$/.test(location.protocol) ? HOME : location.origin + location.pathname.replace(/[^/]*$/, '')}s/${deck(k).set}${k.i + 1}.html#${encode(k)}`, say = t => { $('msg').textContent = t; };
async function png(rear = face.on) { const cv = document.createElement('canvas'), file = () => new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(Error('no image')), 'image/png')); if (rear) { await Card.fonts(k); Card.back(k, cv, 1); return file(); } const c = await Card.make(k, cv, 1, true); for (let n = 0; c.art.step(); n++) if (n % 12 === 11) await breathe(); c.finish().paint(); return file(); }
const MIX = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
async function gif(tick = () => {}) { // the finished card comes first: chat apps use a GIF's first frame as its preview
  const job = k, cv = document.createElement('canvas'), S = 540 / CW, P = INK, T = Mol.STYLE.tones, g = () => cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, ramps = deck(job).set === 'u' ? [[P.paper, P.main, 14], [P.paper, P.ink, 12], [P.paper, '#8f1d10', 8], [P.paper, P.faint, 7], [P.paper, '#e58a72', 7], [P.main, P.ink, 4], [P.main, P.faint, 4], ['#8f1d10', P.main, 3], ['#e58a72', P.main, 3]] : ROUND[deck(job).set] ? [[P.paper, P.main, 12], [P.paper, P.ink, 8], [P.main, P.ink, 4], [Mol.STYLE.edge, T[0][2], 4], [T[0][2], MIX(T[0][2], P.paper, .5), 7], [T[0][1], MIX(T[0][1], P.paper, .5), 8], [T[0][0], MIX(T[0][0], P.paper, .5), 7], [T[1][1], MIX(T[1][1], P.paper, .5), 5], [T[2][0], MIX(T[2][0], P.paper, .5), 5], [T[2][1], T[2][0], 2]] : [[P.paper, P.main, 24], [P.paper, P.faint, 9], [P.faint, P.main, 9], [P.paper, P.ink, 14], [P.main, P.ink, 5]];
  const out = new Gif(540, 720, ramps), c = await Card.make(job, cv, S, true), E = 2.4, pics = []; let next = 0; c.paint(); pics.push(g());
  const end = document.createElement('canvas'), last = (await Card.make(job, end, S, true)); for (let n = 0; last.art.step(); n++) if (n % 12 === 11) await breathe(); last.finish().paint(); const fin = end.getContext('2d').getImageData(0, 0, 540, 720).data; out.frame(fin, 120); out.frame(pics[0], 300);
  for (let n = 1, go = true; go; n++) { go = c.art.step(); if (n >= next && go) { next += E; c.paint(); out.frame(g(), 90); tick(n / STEPS); await breathe(); } } out.frame(fin, 3200); return out.end();
}
const fname = x => `${W().file}-${deck(k).t}${(k.name && '-' + k.name).replace(/[\\/:*?"<>|.]/g, '')}${x === 'png' && face.on ? '-' + W().fileBack : ''}.${x}`, savers = ['b-gif', 'b-png']; let saver = null;
if (hosted) { savers.forEach(i => $(i).disabled = true); window.claude.use('downloads').then(d => { saver = d; savers.forEach(i => { $(i).disabled = false; $(i).hidden = !d; }); }); }
async function save(make, ext) {
  savers.forEach(i => $(i).disabled = true); await wait(30);
  try { const b = await make(); if (INAPP) { say(''); sheet(b); } else { if (hosted) await saver.save({ filename: fname(ext), data: b }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = fname(ext); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } say(W().saved); } } catch { say(W().notSaved); } savers.forEach(i => $(i).disabled = i === 'b-gif' && face.on);
}
const gifNow = () => gif(f => say(W().gif(Math.round(f * 100))));
$('b-gif').onclick = () => save(gifNow, 'gif'); $('b-png').onclick = () => { say(W().hold); save(() => png(), 'png'); };
$('b-copy').onclick = async () => { const u = link(); try { await navigator.clipboard.writeText(u); say(W().copied); } catch { $('url').hidden = false; $('url').value = u; $('url').select(); say(W().copyHere); } };

/* ---------- one button to share: the phone's own share menu where there is one, otherwise a sheet with the picture and the apps ---------- */
// browsers inside chat apps (WeChat and the like) cannot save files, so there the picture is shown to be pressed and held
const INAPP = /MicroMessenger|Weibo|QQ\/|Instagram|FBA[NV]|Line\/|XiaoHongShu|xhs/i.test(navigator.userAgent), TOUCH = matchMedia('(pointer: coarse)').matches;
const TO = [['X', (t, u) => `https://x.com/intent/post?text=${t}&url=${u}`], ['WhatsApp', (t, u) => `https://wa.me/?text=${t}%0A${u}`], ['Telegram', (t, u) => `https://t.me/share/url?url=${u}&text=${t}`], ['LINE', (t, u) => `https://social-plugins.line.me/lineit/share?url=${u}&text=${t}`], ['', (t, u) => `https://service.weibo.com/share/share.php?url=${u}&title=${t}`]];
const line = () => { const d = deck(k); return W().share(d, EN[d.set + (d.i + 1)]); }, asFile = b => new File([b], fname(b.type === 'image/gif' ? 'gif' : 'png'), { type: b.type });
const menu = b => { try { return !hosted && !INAPP && !!navigator.canShare?.({ files: [asFile(b)] }); } catch { return false; } };
async function front() { // the finished card at full size; the drawing on screen is reused, so this is quick enough to keep the tap alive
  const c = live; if (!c?.done || c.dead || c.k !== k) return png(false); const o = Object.create(c); o.cv = document.createElement('canvas'); o.cv.width = CW; o.cv.height = CH; o.g = o.cv.getContext('2d'); o.px = 1; o.paint(); return new Promise((ok, no) => o.cv.toBlob(b => b ? ok(b) : no(Error('no image')), 'image/png'));
}
async function send(b) { try { await navigator.share({ files: [asFile(b)], text: `${line()}\n${link()}` }); return true; } catch (e) { return e.name === 'AbortError'; } }
let held = null;
async function sheet(b) {
  held = b; const u = encodeURIComponent(link()), t = encodeURIComponent(line()); $('sh-t').textContent = W().pick; $('sh-p').textContent = W().press; $('sh-p').hidden = !INAPP && !TOUCH; $('sh-go').hidden = !menu(b); $('sh-save').hidden = $('sh-to').hidden = INAPP; $('sh-save').parentNode.classList.toggle('one', INAPP); $('sh-msg').textContent = '';
  $('sh-to').innerHTML = TO.map(([n, f]) => `<a class="btn" href="${f(t, u)}" target="_blank" rel="noopener noreferrer">${n || W().weibo}</a>`).join(''); $('sh-img').alt = line();
  $('sh-img').src = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); if (!$('share').open) $('share').showModal();
}
$('b-share').onclick = async () => { const q = k; $('b-share').disabled = true; if (!live?.done) say(W().hold); try { const b = await front(); if (k !== q) return; say(''); if (!(menu(b) && await send(b))) await sheet(b); } catch { say(W().notSaved); } finally { $('b-share').disabled = false; } };
$('sh-go').onclick = () => held && send(held); $('sh-x').onclick = () => $('share').close(); $('share').onclick = e => { if (e.target === $('share')) $('share').close(); };
$('sh-copy').onclick = async () => { try { await navigator.clipboard.writeText(link()); $('sh-msg').textContent = W().copied; } catch { $('share').close(); $('b-copy').click(); } };
$('sh-save').onclick = async () => { const b = held; $('share').close(); await save(async () => b, b.type === 'image/gif' ? 'gif' : 'png'); };
$('b-again').onclick = () => { if (live) live.dead = true; try { history.replaceState(null, '', location.pathname + location.search); } catch { } show('v-form'); };
addEventListener('hashchange', () => { const c = decode(location.hash); if (c && (!k || encode(c) !== encode(k))) open(c, true); });

/* ---------- every stick ---------- */
const thumb = (s, i) => `cards/${LANG === 'en' ? 'en/' : ''}${s.id}${i + 1}.webp`;
$('book').innerHTML = SHOW.map(a => [SETS[a], a]).map(([s, a]) => `<div id="s-${s.id}"><h3>${s.name}</h3><div class="grid">${s.deck.map((d, i) => `<button type="button" data-k="${a}.${i}"><img src="${thumb(s, i)}" width="360" height="480" loading="lazy" alt="${d.t}"></button>`).join('')}</div></div>`).join('');
let peek = null, looking = null; const shut = () => { if (peek) peek.dead = true; peek = null; };
$('book').onclick = async e => { const b = e.target.closest('button'); if (!b) return; const [s, i] = b.dataset.k.split('.').map(Number), cv = $('d-card'), q = { set: s, i, seed: 2027 + i, name: '' }; shut(); looking = q; face2.reset(); cv.width = cv.width; cv.setAttribute('aria-label', SETS[s].deck[i].t); cv.classList.toggle('turn', !!ROUND[SETS[s].id]); $('peek').showModal(); const c = await Card.make(q, cv, .8); if (!$('peek').open || looking !== q) return; shut(); peek = c; play(c); };
turnable($('d-card'), () => peek); const face2 = flipper($('d-flip'), $('d-card'), $('d-back'), () => looking, f => { $('d-side').textContent = f ? W().front : W().back; }); $('d-side').onclick = face2.flip; $('d-close').onclick = () => $('peek').close(); $('peek').onclick = e => { if (e.target === $('peek')) $('peek').close(); }; $('peek').addEventListener('close', shut);

/* ---------- two languages ---------- */
function speak() {
  const w = W(); document.documentElement.lang = LANG === 'en' ? 'en' : 'zh-Hant'; document.title = w.title; document.querySelectorAll('#lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === LANG));
  $('tubes').querySelectorAll('canvas').forEach((cv, q) => { const s = SETS[SHOW[q]]; cv.style.backgroundImage = `url(${thumb(s, FIRST[s.id][0])})`; }); // the finished picture, until the drawing starts
  $('tubes').querySelectorAll('small').forEach((s, i) => { s.textContent = w.sticks(SETS[SHOW[i]].deck.length); });
  $('ask').querySelectorAll('fieldset').forEach((f, i) => { f.querySelector('legend').textContent = w.ask[i][0]; f.querySelectorAll('span').forEach((s, j) => { s.textContent = w.ask[i][1][j]; }); });
  $('book').querySelectorAll('button').forEach(b => { const [s, i] = b.dataset.k.split('.').map(Number), im = b.firstChild, d = SETS[s].deck[i], e = english(d), src = thumb(SETS[s], i); im.alt = e ? `${d.t}, ${e[0]}` : d.t; if (im.getAttribute('src') !== src) im.src = src; });
  $('err').textContent = ''; stageSay(); cardSay(); face.say(); face2.say(); slots.forEach(s => s.say()); if (live && !live.dead) live.paint();
}
$('lang').onclick = e => { const l = e.target.dataset.l; if (!l || l === LANG) return; LANG = l; try { localStorage.setItem('lang', l); } catch { } try { const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(null, '', u); } } catch { } speak(); };
speak();

/* ---------- start ---------- */
window.claude?.hot?.snapshot?.(() => ({ f: [$('name').value, $('bday').value], form: !$('v-form').hidden }));
const start = s => { if (s?.f) { $('name').value = s.f[0]; $('bday').value = s.f[1]; } const c = decode(location.hash); if (c) return open(c, true); if (s?.form) return show('v-form', false); show('v-pick', false); };
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
window.__test = { encode, decode, weigh, pick, gif, png, get k() { return k; }, set k(v) { k = v; } };
}
