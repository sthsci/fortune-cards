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
  const by = [3, k.set, k.i, k.sign ?? 255, k.phase ?? 255, k.seed >>> 24, k.seed >>> 16 & 255, k.seed >>> 8 & 255, k.seed & 255, ...new TextEncoder().encode(k.name)];
  let s = '', v = 0, n = 0; for (const b of by) { v = v << 8 | b; n += 8; while (n >= 5) { s += B32[v >> n - 5 & 31]; n -= 5; } v &= (1 << n) - 1; } if (n) s += B32[v << 5 - n & 31]; return 'card-' + s;
}
function decode(h) {
  const one = /^#?([a-z])(\d{1,2})$/.exec(h || ''), at = one ? SETS.findIndex(s => s.id === one[1]) : -1; if (SETS[at]?.deck[one[2] - 1]) return { set: at, i: one[2] - 1, sign: null, phase: null, seed: 2026 + +one[2], name: '' }; // the stick alone, for apps that drop the end of a link
  const m = /^#?card-([a-z2-9]{15,110})$/.exec(h || ''); if (!m) return null;
  const by = []; let v = 0, n = 0; for (const ch of m[1]) { const i = B32.indexOf(ch); if (i < 0) return null; v = v << 5 | i; n += 5; if (n >= 8) { by.push(v >> n - 8 & 255); n -= 8; v &= (1 << n) - 1; } }
  if (by[0] !== 3 || !SETS[by[1]]?.deck[by[2]] || (by[3] > 11 && by[3] < 255) || (by[4] > 7 && by[4] < 255)) return null; const sky = by[3] < 12 && by[4] < 8;
  let name; try { name = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(by.slice(9))); } catch { return null; }
  return { set: by[1], i: by[2], sign: sky ? by[3] : null, phase: sky ? by[4] : null, seed: (by[5] << 24 | by[6] << 16 | by[7] << 8 | by[8]) >>> 0, name: cleanName(name) };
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
  const draw = async q => { if (drawn === q && said === LANG) return; await Card.fonts(q); Card.back(q, back, Math.min(1, Math.max(.5, front.clientWidth * Math.min(2, devicePixelRatio || 1) / CW))); drawn = q; said = LANG; const d = deck(q), e = latin(d), b = BACK[d.set + (d.i + 1)]; back.setAttribute('aria-label', e ? `${b[0]} ${e[1]} ${e[4]}` : `${d.src}。${b.join('')}`); };
  box.addEventListener('click', flip); return { flip, reset() { side(false); }, say() { tell?.(on); if (on) draw(get()); }, get on() { return on; } };
}

/* ---------- views ---------- */
let set = 0, me = null, k = null, live = null, shared = false, stick = 0;
const views = ['v-form', 'v-draw', 'v-card'];
function show(v, focus = true) { views.forEach(i => $(i).hidden = i !== v); document.body.className = v === 'v-draw' && step === 'home' ? 'home' : 'busy seen'; $('book').hidden = true; if (focus) { $(v).querySelector('h2')?.focus({ preventScroll: true }); $('stage').scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); } }

/* ---------- the slip ---------- */
$('ask').innerHTML = ASK.map((o, i) => `<fieldset><legend></legend><div class="opts">${[...o].map((tag, j) => `<label><input type="radio" name="q${i}" id="q${i}${j}" value="${tag}"><span></span></label>`).join('')}</div></fieldset>`).join('');
{ const n = new Date(), p = x => String(x).padStart(2, '0'); $('bday').max = `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`; }
const weigh = (s, tags) => SETS[s].deck.map(d => tags.reduce((w, t) => w * (d.tags.includes(t) ? 3 : 1), 1));
function pick(w, u) { let z = u * w.reduce((a, b) => a + b), i = 0; while ((z -= w[i]) > 0 && i < w.length - 1) i++; return i; }
$('slip').onsubmit = e => {
  e.preventDefault(); const name = cleanName($('name').value), b = $('bday').value, bad = !name ? W().noName : !b ? W().noDay : b < '1920-01-01' || b > $('bday').max ? W().badDay : ''; $('err').textContent = bad; if (bad) return (name ? $('bday') : $('name')).focus();
  const [y, m, d] = b.split('-').map(Number), sky = Astro.sky({ y, m, d, hh: 12, mm: 0, hasTime: false, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }); me = { name, sign: sky.sign, phase: sky.phase }; toTube();
};
$('b-back').onclick = () => home();

/* ---------- the tube on its own, then shake a stick out and ask the two blocks ---------- */
const HALF = up => `<svg viewBox="0 0 100 60"><path class="${up ? 'round' : 'flat'}" d="M4 16C10 62 90 62 96 16C80 34 20 34 4 16Z"/>${up ? '' : '<path class="in" d="M15 28C30 50 70 50 85 28"/>'}</svg>`;
let act = null, busy = false, step = '';
function stage(key, fn, s) { step = key; act = fn; $('table').dataset.s = s; stageSay(); }
function stageSay() { if (!step) return; const [title, sub, go] = W()[step]; if (title != null) $('dr-title').textContent = title; else $('dr-title').innerHTML = `<small>${series(SETS[set])}</small>${nth(stick)}`; $('dr-sub').textContent = sub; $('dr-go').textContent = go; $('st-n').textContent = nth(stick); }
function home(focus = true) { $('jiao').innerHTML = HALF(1) + HALF(0); stage('home', () => show('v-form'), 'home'); show('v-draw', focus); if (focus) $('dr-go').focus({ preventScroll: true }); }
function toTube() { $('jiao').innerHTML = ''; stage('tube', shake, 'tube'); show('v-draw'); }
async function shake() { // the page picks the series, every one equally likely; the answers then lean towards some of its sticks
  set = pick(SETS.map(() => 1), rand() / 2 ** 32); stick = pick(weigh(set, [...document.querySelectorAll('#ask input:checked')].map(i => i.value)), rand() / 2 ** 32); $('table').dataset.s = 'shaking'; $('dr-sub').textContent = ''; await wait(still ? 0 : 1300); $('jiao').innerHTML = HALF(1) + HALF(0); stage('stick', toss, 'stick'); }
async function toss() {
  const a = rand() & 1, b = rand() & 1; $('table').dataset.s = 'throwing'; $('dr-sub').textContent = ''; await wait(still ? 0 : 950); $('jiao').innerHTML = HALF(a) + HALF(b);
  if (a !== b) return stage('yes', () => open({ set, i: stick, sign: me.sign, phase: me.phase, seed: rand(), name: me.name }, false), 'yes');
  if (!a) return stage('laugh', toss, 'stick');
  return stage('no', () => { $('jiao').innerHTML = ''; return shake(); }, 'no');
}
$('dr-go').onclick = async () => { if (busy || !act) return; busy = true; $('dr-go').disabled = true; try { await act(); } finally { busy = false; $('dr-go').disabled = false; if (!$('v-draw').hidden) $('dr-go').focus({ preventScroll: true }); } };
$('table').onclick = () => $('dr-go').click(); // the tube itself can be tapped too

/* ---------- the card ---------- */
// one line under the buttons: what was drawn and where it comes from
function about(d) {
  const w = W(), e = latin(d), turn = ROUND[d.set] ? w.turn : '', file = /^\d/.test(d.pdb) ? `${e ? ', ' : '，'}PDB <a href="https://www.rcsb.org/structure/${d.pdb}">${d.pdb}</a>` : '';
  return `${low2(e ? (d.set === 'u' ? e[5] + ' · ' : '') + (d.set in w.how ? `「${d.what}」 ${e[5]}` : called(d)) : d.what + (d.en && ' ' + d.en))}${file}${w.stop}${Card.refs(d).map(([l, u]) => `<a href="${u.startsWith('http') ? u : 'https://doi.org/' + u}">${l}</a>`).join(w.and)}${w.stop}${turn}<a href="${wrong(d)}" target="_blank" rel="noopener">${w.wrong}</a>`;
}
// opens a correction form with the stick filled in; the visitor's name and birthday are never passed on
const wrong = d => 'https://github.com/sthsci/fortune-cards/issues/new?template=correction.yml&stick=' + encodeURIComponent(`${SETS.find(s => s.id === d.set).name} ${WORDS.zh.nth(d.i)}・${d.t}`);
const low2 = t => t.replace(/[₀-₉]/g, c => `<sub>${c.charCodeAt(0) - 0x2080}</sub>`);
function open(c, isShared) {
  k = c; shared = isShared; if (live) live.dead = true; show('v-card', !isShared); const d = deck(k); cardSay(); face.reset(); $('url').hidden = true;
  const cv = $('card'); cv.classList.toggle('turn', !!ROUND[d.set]); try { history.replaceState(null, '', '#' + encode(k)); } catch { location.hash = encode(k); } replay();
}
function cardSay() { if (!k) return; const d = deck(k), e = latin(d); const t = e ? e[0] : d.t; $('c-title').textContent = k.name ? W().who(k.name, t) : t; $('c-why').hidden = !e; if (e) { $('c-why').firstElementChild.textContent = e[1]; $('c-why').lastElementChild.textContent = e[4] || W().zi(d.what, e[5], W().how[d.set]); } $('c-pdb').innerHTML = about(d); $('b-again').textContent = shared ? W().mine : W().again; $('b-book').hidden = shared; $('msg').textContent = ''; $('card').setAttribute('aria-label', W().alt(d, e)); }
async function replay() { const mine = k, cv = $('card'); if (live) live.dead = true; try { const c = await Card.make(k, cv, Math.min(1, Math.max(.5, cv.clientWidth * Math.min(2, devicePixelRatio || 1) / CW))); if (k !== mine) return; live = c; play(c, () => { c.ready = true; }); } catch { say(W().noPic); } }
turnable($('card'), () => live); const face = flipper($('flip'), $('card'), $('back'), () => k, f => { $('b-flip').textContent = f ? W().front : W().back; $('b-png').textContent = f ? W().pngBack : W().png; $('b-replay').disabled = f; $('b-gif').disabled = f || (hosted && !saver); }); $('b-flip').onclick = face.flip; $('b-replay').onclick = replay;

/* ---------- save and share ---------- */
// on its own site every stick has a small page (s/…) that gives chat apps a title and a picture, then opens the card
const link = (q = k) => `${hosted || !/^https?:$/.test(location.protocol) ? HOME : location.origin + location.pathname.replace(/[^/]*$/, '')}s/${LANG === 'zh' ? '' : LANG + '/'}${deck(q).set}${q.i + 1}.html#${encode(q)}`, say = t => { $('msg').textContent = t; };
const asPng = cv => new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(Error('no image')), 'image/png'));
async function png(rear = face.on) { if (!rear) return asPng(await front(k)); const cv = document.createElement('canvas'); await Card.fonts(k); Card.back(k, cv, 1); return asPng(cv); }
async function front(q) { // the finished card at full size. The drawing already on screen is reused when it can be
  const c = live, cv = document.createElement('canvas'); if (c?.done && !c.dead && ['set', 'i', 'seed'].every(x => c.k[x] === q[x])) { const o = Object.create(c); o.k = q; o.cv = cv; cv.width = CW; cv.height = CH; o.g = cv.getContext('2d'); o.px = 1; o.paint(); return cv; }
  const n = await Card.make(q, cv, 1, true); for (let i = 0; n.art.step(); i++) if (i % 12 === 11) await breathe(); n.finish().paint(); return cv;
}
const MIX = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
async function gif(tick = () => {}) { // the finished card comes first: chat apps use a GIF's first frame as its preview
  const job = k, cv = document.createElement('canvas'), S = 540 / CW, P = INK, T = Mol.STYLE.tones, g = () => cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, ramps = deck(job).set === 'u' ? [[P.paper, P.main, 14], [P.paper, P.ink, 12], [P.paper, '#8f1d10', 8], [P.paper, P.faint, 7], [P.paper, '#e58a72', 7], [P.main, P.ink, 4], [P.main, P.faint, 4], ['#8f1d10', P.main, 3], ['#e58a72', P.main, 3]] : ROUND[deck(job).set] ? [[P.paper, P.main, 12], [P.paper, P.ink, 8], [P.main, P.ink, 4], [Mol.STYLE.edge, T[0][2], 4], [T[0][2], MIX(T[0][2], P.paper, .5), 7], [T[0][1], MIX(T[0][1], P.paper, .5), 8], [T[0][0], MIX(T[0][0], P.paper, .5), 7], [T[1][1], MIX(T[1][1], P.paper, .5), 5], [T[2][0], MIX(T[2][0], P.paper, .5), 5], [T[2][1], T[2][0], 2]] : [[P.paper, P.main, 24], [P.paper, P.faint, 9], [P.faint, P.main, 9], [P.paper, P.ink, 14], [P.main, P.ink, 5]];
  const out = new Gif(540, 720, ramps), c = await Card.make(job, cv, S, true), E = 2.4, pics = []; let next = 0; c.paint(); pics.push(g());
  const end = document.createElement('canvas'), last = (await Card.make(job, end, S, true)); for (let n = 0; last.art.step(); n++) if (n % 12 === 11) await breathe(); last.finish().paint(); const fin = end.getContext('2d').getImageData(0, 0, 540, 720).data; out.frame(fin, 120); out.frame(pics[0], 300);
  for (let n = 1, go = true; go; n++) { go = c.art.step(); if (n >= next && go) { next += E; c.paint(); out.frame(g(), 90); tick(n / STEPS); await breathe(); } } out.frame(fin, 3200); return out.end();
}
const fname = (x, q = k) => `${W().file}-${deck(q).t}${(q.name && '-' + q.name).replace(/[\\/:*?"<>|.]/g, '')}${x === 'png' && face.on ? '-' + W().fileBack : ''}.${x}`, savers = ['b-gif', 'b-png']; let saver = null;
if (hosted) { savers.forEach(i => $(i).disabled = true); window.claude.use('downloads').then(d => { saver = d; savers.forEach(i => { $(i).disabled = false; $(i).hidden = !d; }); }); }
async function save(make, ext) {
  savers.forEach(i => $(i).disabled = true); await wait(30);
  try { const b = await make(); if (INAPP) { say(''); await hold(b); } else { if (hosted) await saver.save({ filename: fname(ext), data: b }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = fname(ext); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } say(W().saved); } } catch { say(W().notSaved); } savers.forEach(i => $(i).disabled = i === 'b-gif' && face.on);
}
const gifNow = () => gif(f => say(W().gif(Math.round(f * 100))));
$('b-gif').onclick = () => save(gifNow, 'gif'); $('b-png').onclick = () => { say(W().hold); save(() => png(), 'png'); };
$('b-copy').onclick = async () => { const u = link(); try { await navigator.clipboard.writeText(u); say(W().copied); } catch { $('url').hidden = false; $('url').value = u; $('url').select(); say(W().copyHere); } };

/* ---------- one button to share: the card, a tall picture for stories or a short film; then an app, or the phone's own share menu ---------- */
// browsers inside chat apps (WeChat and the like) cannot save files, so there the picture is shown to be pressed and held
const INAPP = /MicroMessenger|Weibo|QQ\/|Instagram|Barcelona|FBA[NV]|Line\/|XiaoHongShu|xhs|TikTok|musical_ly|Snapchat/i.test(navigator.userAgent), TOUCH = matchMedia('(pointer: coarse)').matches;
const TO = [ // plain links, nothing loaded from any of them. Instagram takes no links, so it gets the file
  ['Instagram', () => 'https://www.instagram.com/'], ['WhatsApp', (t, u) => `https://wa.me/?text=${t}%0A${u}`], ['Reddit', (t, u, r) => `https://www.reddit.com/submit?url=${u}&title=${r}`],
  ['X', (t, u) => `https://x.com/intent/post?text=${t}&url=${u}`], ['Threads', (t, u) => `https://www.threads.com/intent/post?text=${t}&url=${u}`], ['Facebook', (t, u) => `https://www.facebook.com/sharer/sharer.php?u=${u}`],
  ['Telegram', (t, u) => `https://t.me/share/url?url=${u}&text=${t}`], ['LINE', (t, u) => `https://social-plugins.line.me/lineit/share?url=${u}&text=${t}`], ['', (t, u) => `https://service.weibo.com/share/share.php?url=${u}&title=${t}`]];
const EXT = { 'image/png': 'png', 'image/gif': 'gif', 'video/mp4': 'mp4' }, TW = 1080, TH = 1920, WIDE = 960, FPS = 30, about2 = f => f(deck(k), latin(deck(k))), line = () => about2(W().share), asFile = b => new File([b], fname(EXT[b.type], who()), { type: b.type });
let kind = 'card', bare = false, held = null, turn = 0, url = null, film = null; const kept = new Map(), who = () => bare ? { ...k, name: '' } : k;
if (!hosted && !INAPP) Film.find(TW, TH, FPS, 6e6).then(c => { film = c; });
const menu = b => { try { return !hosted && !INAPP && !!navigator.canShare?.({ files: [asFile(b)] }); } catch { return false; } };
// 9:16 for stories and short films: the card, then where it came from. The top and bottom stay empty, since apps put their own buttons there
function tall(g, card) {
  const w = WIDE, h = w * CH / CW, x = (TW - w) / 2, y = 240; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = INK.main; g.fillRect(0, 0, TW, TH); g.drawImage(card, x, y, w, h); g.fillStyle = INK.paper; g.textBaseline = 'middle'; g.textAlign = 'left';
  const a = WORDS.zh.title, b = LANG === 'fr' ? 'La survie du plus chanceux' : 'Survival of the Luckiest', A = `900 52px ${SONG}`, B = `600 36px ${LATIN}`; g.font = A; const wa = g.measureText(a).width; g.fillText(a, x, y + h + 62); g.font = B; g.fillText(b, x + wa + 24, y + h + 65); g.font = `600 32px ${LATIN}`; g.fillText(HOME.replace(/^https?:\/\/|\/$/g, ''), x, y + h + 122);
}
const story = async q => { const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const c = await front(q); tall(cv.getContext('2d'), c); return asPng(cv); };
async function movie(q, tick, on) { // finished card, then the growing, then the finished card again: apps take the first frame as the cover, and the loop closes
  const cv = document.createElement('canvas'), g = (cv.width = TW, cv.height = TH, cv.getContext('2d')), small = document.createElement('canvas'), whole = await front(q), c = await Card.make(q, small, WIDE / CW), a = c.art, G = c.d.set === 'u' ? 6.5 * FPS : 5 * FPS, all = G + 4 * FPS, f = new Film(film), smooth = a instanceof Structure;
  try {
    const put = async () => { await f.add(cv); if (f.n % 6 === 0) tick(f.n / all); return on(); };
    tall(g, whole); for (let n = 0; n < .6 * FPS; n++) if (!await put()) return null;
    for (let n = 0, was = -1; n < G; n++) { const goal = (n + 1) / G * STEPS; if (smooth) a.i = goal; else while (a.i < Math.floor(goal) && a.step()); if (a.i !== was) { was = a.i; if (n === G - 1) tall(g, whole); else { c.paint(); tall(g, small); } } if (!await put()) return null; }
    tall(g, whole); while (f.n < all) if (!await put()) return null; return await f.end();
  } finally { f.drop(); }
}
// files only for Instagram: it ignores the words, and on some phones refuses the lot when they come along
async function send(b, words = true) { try { await navigator.share({ files: [asFile(b)], title: '', ...(words && { text: `${line()}\n${link(who())}` }) }); return true; } catch (e) { return e.name === 'AbortError'; } }
async function hold(b) { // a picture to press and hold, nothing else
  turn++; sheetSay(); ['sh-kind', 'sh-who', 'sh-go', 'sh-save', 'sh-vid'].forEach(i => $(i).hidden = true); $('sh-save').parentNode.classList.add('one'); tell(''); $('sh-img').alt = line(); $('sh-img').src = await dataUrl(b); $('sh-img').hidden = false; if (!$('share').open) $('share').showModal();
}
const tell = t => { $('sh-msg').textContent = t; }, dataUrl = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
function sheetSay() { // everything but the picture
  const q = who(), u = encodeURIComponent(link(q)), t = encodeURIComponent(line()), r = encodeURIComponent(about2(W().reddit)); $('sh-t').textContent = INAPP ? W().press : W().pick; $('sh-to').hidden = INAPP;
  $('sh-kind').innerHTML = ['card', 'story', ...(film ? ['film'] : [])].map(i => `<button type="button" data-i="${i}" aria-pressed="${i === kind}">${W().kinds[i]}</button>`).join(''); $('sh-who').hidden = !k.name; $('sh-name').checked = !bare; $('sh-who').lastElementChild.textContent = W().named;
  $('sh-to').innerHTML = TO.map(([n, f]) => `<a class="btn" data-n="${n}" href="${f(t, u, r)}" target="_blank" rel="noopener noreferrer">${n || W().weibo}</a>`).join('');
}
async function ready() { // make the file for what is chosen, and show it
  const q = who(), key = [encode(q), LANG, kind].join(), at = ++turn, on = () => at === turn && $('share').open, im = $('sh-img'), v = $('sh-vid'); held = null; sheetSay(); tell(kept.has(key) ? '' : W().hold); $('sh-go').disabled = $('sh-save').disabled = true;
  try {
    let b = kept.get(key); if (!b && kind === 'film') { const s = await story(q); if (!on()) return; im.src = await dataUrl(s); im.hidden = false; v.hidden = true; v.removeAttribute('src'); }
    b ||= kind === 'film' ? await movie(q, p => on() && tell(W().film(Math.round(p * 100))), on) : kind === 'story' ? await story(q) : await asPng(await front(q)); if (!b || !on()) return; kept.set(key, b);
    if (url) URL.revokeObjectURL(url); url = null; if (kind === 'film') { v.src = url = URL.createObjectURL(b); v.setAttribute('aria-label', line()); v.play().catch(() => { }); } else { im.alt = line(); im.src = await dataUrl(b); if (!on()) return; } im.hidden = kind === 'film'; v.hidden = !im.hidden;
    held = b; const m = menu(b); $('sh-go').hidden = !m; $('sh-save').hidden = INAPP; $('sh-save').classList.toggle('main', !m); $('sh-save').parentNode.classList.toggle('one', INAPP); $('sh-go').disabled = $('sh-save').disabled = false; tell('');
  } catch { if (on()) tell(W().notMade); }
}
function keep(b) { if (hosted) return saver.save({ filename: fname(EXT[b.type], who()), data: b }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = fname(EXT[b.type], who()); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
$('b-share').onclick = () => { say(''); $('sh-kind').hidden = false; kept.clear(); kind = 'card'; bare = false; $('sh-img').hidden = $('sh-vid').hidden = true; $('sh-go').hidden = true; if (!$('share').open) $('share').showModal(); ready(); };
$('sh-kind').onclick = e => { const i = e.target.dataset.i; if (i && i !== kind) { kind = i; ready(); $('sh-kind').querySelector('[aria-pressed=true]').focus(); } }; $('sh-name').onchange = e => { bare = !e.target.checked; ready(); };
$('sh-to').onclick = async e => { // Instagram: a phone hands the file over in its share menu, a computer saves it and opens the site. The words go on the clipboard
  if (e.target.dataset.n !== 'Instagram') return; if (!held) return e.preventDefault(); const b = held, phone = TOUCH && menu(b), copy = navigator.clipboard?.writeText(`${line()}\n${link(who())}`).then(() => true, () => false) ?? false; if (phone) { e.preventDefault(); send(b, false); } else keep(b);
  const c = await copy; tell(phone ? c ? W().igPhone : '' : c ? W().igDesk : W().saved);
};
$('sh-go').onclick = async () => { if (held && !await send(held)) tell(W().notSent); }; $('sh-x').onclick = () => $('share').close(); $('share').onclick = e => { if (e.target === $('share')) $('share').close(); };
$('share').addEventListener('close', () => { turn++; $('sh-vid').pause(); });
$('sh-copy').onclick = async () => { const u = link(who()); try { await navigator.clipboard.writeText(u); tell(W().copied); } catch { $('share').close(); $('url').hidden = false; $('url').value = u; $('url').select(); say(W().copyHere); } };
$('sh-save').onclick = async () => { if (!held) return; try { await keep(held); tell(W().saved); } catch { tell(W().notSaved); } };
$('b-again').onclick = () => { if (live) live.dead = true; face.reset(); k = null; try { history.replaceState(null, '', location.pathname + location.search); } catch { } show('v-form'); };
addEventListener('hashchange', () => { if (location.hash === '#all') return leaf(); const c = decode(location.hash); if (c && (!k || encode(c) !== encode(k))) open(c, true); });

/* ---------- every stick: kept shut until someone has drawn their own. …/#all opens it straight away, for checking ---------- */
const thumb = (s, i) => `cards/${LANG === 'zh' ? '' : LANG + '/'}${s.id}${i + 1}.webp`;
function leaf(now) { const b = $('book'); if (!b.firstChild) b.innerHTML = SHOW.map(a => [SETS[a], a]).map(([s, a]) => `<div id="s-${s.id}"><h3>${s.name}</h3><div class="grid">${s.deck.map((d, i) => `<button type="button" data-k="${a}.${i}"><img src="${thumb(s, i)}" width="360" height="480" loading="lazy" alt=""></button>`).join('')}</div></div>`).join(''); labels(); b.hidden = false; b.scrollIntoView({ behavior: still || now === true ? 'instant' : 'smooth' }); }
$('b-book').onclick = leaf;
function labels() { $('book').querySelectorAll('button').forEach(b => { const [s, i] = b.dataset.k.split('.').map(Number), im = b.firstChild, d = SETS[s].deck[i], e = latin(d), src = thumb(SETS[s], i); im.alt = e ? `${d.t}, ${e[0]}` : d.t; if (im.getAttribute('src') !== src) im.src = src; }); }
let peek = null, looking = null; const shut = () => { if (peek) peek.dead = true; peek = null; };
$('book').onclick = async e => { const b = e.target.closest('button'); if (!b) return; const [s, i] = b.dataset.k.split('.').map(Number), cv = $('d-card'), q = { set: s, i, seed: 2027 + i, name: '' }; shut(); looking = q; face2.reset(); cv.width = cv.width; cv.setAttribute('aria-label', SETS[s].deck[i].t); cv.classList.toggle('turn', !!ROUND[SETS[s].id]); $('peek').showModal(); const c = await Card.make(q, cv, .8); if (!$('peek').open || looking !== q) return; shut(); peek = c; play(c); };
turnable($('d-card'), () => peek); const face2 = flipper($('d-flip'), $('d-card'), $('d-back'), () => looking, f => { $('d-side').textContent = f ? W().front : W().back; }); $('d-side').onclick = face2.flip; $('d-close').onclick = () => $('peek').close(); $('peek').onclick = e => { if (e.target === $('peek')) $('peek').close(); }; $('peek').addEventListener('close', shut);

/* ---------- three languages ---------- */
function speak() {
  const w = W(); document.documentElement.lang = LANG === 'zh' ? 'zh-Hant' : LANG; document.title = w.title; document.querySelectorAll('#lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === LANG));
  $('ask').querySelectorAll('fieldset').forEach((f, i) => { f.querySelector('legend').textContent = w.ask[i][0]; f.querySelectorAll('span').forEach((s, j) => { s.textContent = w.ask[i][1][j]; }); });
  labels();
  $('err').textContent = ''; stageSay(); cardSay(); face.say(); face2.say(); if (live && !live.dead) live.paint();
}
$('lang').onclick = e => { const l = e.target.dataset.l; if (!l || l === LANG) return; LANG = l; try { localStorage.setItem('lang', l); } catch { } try { const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(null, '', u); } } catch { } speak(); };
speak();

/* ---------- start ---------- */
window.claude?.hot?.snapshot?.(() => ({ f: [$('name').value, $('bday').value], form: !$('v-form').hidden }));
const start = s => { document.documentElement.className = ''; if (s?.f) { $('name').value = s.f[0]; $('bday').value = s.f[1]; } const c = decode(location.hash); if (c) return open(c, true); if (s?.form) return show('v-form', false); home(false); if (location.hash === '#all') leaf(true); };
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
window.__test = { encode, decode, weigh, pick, gif, png, story, movie, link, get held() { return held; }, get k() { return k; }, set k(v) { k = v; } };
}
