// One canvas per card, so what is on screen is what gets saved.
'use strict';
const CW = 1080, CH = 1440, SONG = '"FC Song","Noto Serif TC","Songti TC","PMingLiU",serif', MATH = '"FC Stix","STIX Two Text","STIX Two Math","Times New Roman",serif', KAI = '"FC Kai","LXGW WenKai TC","Kaiti TC","BiauKai","DFKai-SB",serif';
const LATIN = '"FC Latin",' + SONG; // English and French text: the same face with narrow quote marks
const ease = t => 1 - (1 - t) ** 3;

class Structure { // a PDB entry: drawn from its first residue to its last while it turns into place
  constructor(d, data) { this.id = d.pdb; this.data = data; this.i = 0; this.yaw = this.pitch = 0; }
  step() { if (this.i >= STEPS) return false; this.i++; return this.i < STEPS; }
  paint(g, pal, px) { const t = this.i / STEPS, d = this.data, yaw = this.yaw - (1 - ease(t)) * 3.4, off = Math.min(1, (Math.abs(yaw) + Math.abs(this.pitch)) * 1.3), fit = 1 - off * (1 - Math.min(1, d.R / (d.D + 3))), cv = Mol.draw(this.id, d, px, { grow: t >= 1 ? 1 : Math.min(.97, t / .72), yaw, pitch: this.pitch, fit }) /* pulls back while it turns, so nothing is cut off */; if (cv) g.drawImage(cv, 0, 0, 1000, 1000); }
}

class Card {
  // k: {set, i, sign, phase, seed, name}; out: the picture will be read back for a file
  static async make(k, cv, scale, out) { const d = SETS[k.set].deck[k.i], data = ROUND[d.set] && d.set !== 'g' ? await Mol.load(d.pdb) : d.set === 'u' ? await Umap.load(d.pdb) : null; await Card.fonts(k); return new Card(k, cv, scale, out, d, data); }
  // the site ships only the characters it uses. A name with a rarer one fetches the whole typeface from Google Fonts, if that can be reached
  static async rare(name) {
    const o = []; for (const c of new Set(name.replace(/\s/g, ''))) if (!(await document.fonts.load('400 40px "FC Kai"', c).catch(() => [1])).length) o.push(c);
    if (o.length) await (Card.more ||= new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.onload = l.onerror = r; l.href = 'https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC&family=Noto+Serif+TC:wght@900&display=swap'; document.head.append(l); setTimeout(r, 3000); }));
  }
  static async fonts(k) {
    if (k.name) await Card.rare(k.name);
    const d = SETS[k.set].deck[k.i], t = SETS.map(s => s.name).join('') + Object.values(d).join('') + BACK[d.set + (d.i + 1)].join('') + k.name + Object.values(TEXTS).map(x => x[d.set + (d.i + 1)].join('')).join('') + Object.values(FRNAME).flat().join('') + 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,’·第一二三四五六七八九十籤宜忌日在月近細胞基因篆書反應擴散圖靈斑頂點模型PDB' + Astro.SIGNS.join('') + Astro.PHASES.join(''), m = '∂∇∑√′−·()[]{}=+0123456789.,/kexplnabcdhnpqrstuvyzABCDEFGIKLNPRSTΓΛΔαφχκμσℓ∥≠∝₀';
    return Promise.race([Promise.all([...[`900 80px ${SONG}`, `600 30px ${SONG}`, `600 30px "FC Latin"`, `900 30px "FC Latin"`, `400 40px ${KAI}`, `700 40px ${KAI}`].map(f => document.fonts.load(f, t)), ...[`500 30px ${MATH}`, ...(d.set in EQ ? [`italic 500 30px ${MATH}`] : [])].map(f => document.fonts.load(f, m + Card.refs(d).flat().join('')))]), new Promise(r => setTimeout(r, 6000))]).catch(() => 0);
  }
  constructor(k, cv, scale, out, d, data) { this.k = k; this.d = d; this.cv = cv; this.px = scale; cv.width = Math.round(CW * scale); cv.height = Math.round(CH * scale); this.g = cv.getContext('2d', out ? CPU : undefined); this.art = MAKE[d.set](d, k.seed, data); }
  get done() { return this.art.i >= STEPS; }
  finish() { while (this.art.step()); return this; }
  paint() {
    const { g, k, d } = this, s = this.cv.width / CW, P = INK; g.setTransform(s, 0, 0, s, 0, 0); g.fillStyle = P.paper; g.fillRect(0, 0, CW, CH); FRAME[d.set](g, P);
    const e = latin(d), eq = EQ[d.set], [S, ax, ay] = e ? { u: [540, 270, 462], g: [590, 245, 430] }[d.set] || (eq ? [592, 244, 432] : [676, 202, 436]) : { u: [572, 134, 398], g: [652, 92, 362] }[d.set] || (eq ? [684, 84, 336] : [744, 84, 368]); g.save(); g.translate(ax, ay); g.scale(S / 1000, S / 1000); this.art.paint(g, P, S * s); g.restore();
    g.textBaseline = 'middle'; g.textAlign = 'center'; const col = (t, x, y, gap) => [...t].forEach((c, i) => g.fillText(c, x, y + (i + .5) * gap)), fit = (t, f, px, max) => { do g.font = f.replace('$', px); while (g.measureText(t).width > max && --px > 18); };
    // the title and the couplet: down the right-hand side in Chinese. In other languages they lead from the left, and the Chinese keeps a narrow column
    const tl = [...d.t].length, tp = (e ? [, , 92, 86, 74] : [, , 208, 184, 150])[tl], vp = e ? 34 : 54, vg = e ? 38 : 61, vx = 992 - tp - (e ? 30 : 56); g.fillStyle = P.ink; g.font = `900 ${tp}px ${SONG}`; col(d.t, 992 - tp / 2, 96, tp * 1.05);
    g.font = `400 ${vp}px ${KAI}`; col(d.a, vx, 104, vg); col(d.b, vx - (e ? 46 : 74), 104 + vg, vg); g.fillStyle = P.main; g.font = `600 ${e ? 19 : 25}px ${SONG}`; col(d.src, vx - (e ? 84 : 130), 108, e ? 22 : 29);
    if (e) {
      const top = k.name ? 236 : 164, w = vx - 84 - 24 - 96, h = 440 - top; let px = 104, A, B, q; do { px -= 2; q = Math.max(31, Math.min(36, px * .44)); g.font = `900 ${px}px ${LATIN}`; A = even(g, e[0], w); const wide = Math.max(...A.map(t => g.measureText(t).width)); g.font = `600 ${q}px ${LATIN}`; B = even(g, e[1], w); if (wide <= w && A.length < 3 && A.length * px * 1.04 + 16 + B.length * q * 1.3 <= h) break; } while (px > 40);
      g.textAlign = 'left'; g.fillStyle = P.ink; g.font = `900 ${px}px ${LATIN}`; A.forEach((t, i) => g.fillText(t, 94, top + px * 1.04 * (i + .5))); g.font = `600 ${q}px ${LATIN}`; B.forEach((t, i) => g.fillText(t, 96, top + A.length * px * 1.04 + 16 + q * 1.3 * (i + .5))); g.fillStyle = P.main;
    }
    g.textAlign = 'left'; g.font = `600 30px ${SONG}`; g.fillText(`${series(SETS[k.set])}　${nth(d.i)}`, 96, 124); if (k.name) { g.fillStyle = P.ink; fit(k.name, `400 $px ${KAI}`, e ? 60 : 66, 450); g.fillText(k.name, 94, 192); }
    if (eq) { // the model's equations, then its parameters as the picture uses them
      g.fillStyle = P.ink; const { eq: [a, b], p } = eq(this.art, d), m = this.art; let z = 33; while (z > 24 && math(g, a, 0, 0, z, 1) + (b ? math(g, b, 0, 0, z, 1) + 30 : 0) > 884) z--; math(g, a, 98, 1053, z); if (b) math(g, b, 982 - math(g, b, 0, 0, z, 1), 1053, z);
      let y = 27, w; do w = p.map(([r, , w]) => math(g, w || r, 0, 0, y, 1)); while (w.reduce((a, b) => a + b) > 884 - 22 * (p.length - 1) && --y > 19); let x = 98; const gap = (884 - w.reduce((a, b) => a + b)) / (p.length - 1); p.forEach(([r], q) => { math(g, r, x, 1112, y); x += w[q] + gap; });
    }
    g.fillStyle = P.main; g.fillRect(74, 1138, CW - 148, 2);
    [[W().dos[0], e ? e[2] : d.yi, 1190], [W().dos[1], e ? e[3] : d.ji, 1264]].map(([w, t, y]) => [w, t, y, e ? w.length > 4 ? 21 : w.length > 2 ? 26 : 30 : 38]).forEach(([w, t, y, z], i) => { g.fillStyle = i ? P.ink : P.main; g.beginPath(); g.arc(130, y, 32, 0, TAU); g.fill(); g.fillStyle = P.paper; g.textAlign = 'center'; g.font = `900 ${z}px ${e ? LATIN : SONG}`; g.fillText(w, 130, y); g.textAlign = 'left'; g.fillStyle = P.ink; fit(t, `600 $px ${e ? LATIN : SONG}`, 46, 640); g.fillText(t, 184, y); });
    seal(g, d, 912, 1226, 68);
    // the last line: what was drawn on the left, the sky at birth on the right. Long names make both a little smaller
    const what = Card.what(d, true), sky = k.sign != null ? W().sky(k.sign, k.phase) : ''; g.textAlign = 'left'; g.fillStyle = P.ink; let px = e ? 25 : 27, sp = px; const over = () => low(g, what, 0, 0, px, 1) + (sky && low(g, sky, 0, 0, sp, 1) + 36) > 892; while (over() && px > 18) { px--; if (e) sp--; } low(g, what, 98, 1334, px); if (sky) low(g, sky, 990 - low(g, sky, 0, 0, sp, 1), 1334, sp);
  }
  static refs(d) { return [...(REF[d.set] || []), ...(REF[d.set + (d.i + 1)] || [])]; }
  static what(d, front) { const e = latin(d), name = e ? `${e[5] && d.set === 'u' && !front ? e[5] + '　' : ''}${called(d)}` : d.what + (d.en && '　' + d.en), zi = e && front ? `「${d.what}」 ${e[5]}` : e ? LANG === 'fr' ? `「${d.what}」, ${e[5]}, écriture sigillaire` : `Seal script 「${d.what}」, ${e[5]}` : `篆書「${d.what}」`; return { p: () => `${name}　${d.pdb}`, n: () => `${name}　${/^\d/.test(d.pdb) ? d.pdb : 'DAEDALUS'}`, r: () => `${zi}　Gray–Scott`, t: () => `${zi}　Gierer–Meinhardt`, c: () => `${zi}　${W().sets?.c || 'Vertex model'}`, g: () => name, u: () => `${name}　${d.pdb === 'yu' ? 'ForceAtlas2' : 'UMAP'}` }[d.set](); }
  // the back: the whole stanza in columns from the right with the card's own couplet in red, then plain background if there is any, then the papers
  static back(k, cv, scale) {
    const d = SETS[k.set].deck[k.i], P = INK, e = latin(d), [poem, zh] = BACK[d.set + (d.i + 1)], why = e ? 1 : zh; cv.width = Math.round(CW * scale); cv.height = Math.round(CH * scale); const g = cv.getContext('2d'), s = cv.width / CW; g.setTransform(s, 0, 0, s, 0, 0); g.fillStyle = P.paper; g.fillRect(0, 0, CW, CH); FRAME[d.set](g, P);
    g.textBaseline = 'middle'; g.textAlign = 'center'; const col = (t, x, y, h) => [...t].forEach((c, i) => g.fillText(c === '・' ? '·' : c, x, y + (i + .5) * h));
    const cols = poem.split(/(?<=[。！？])/).flatMap(q => { const c = q.split(/[，。！？]/).filter(Boolean), o = []; for (let i = 0; i < c.length; i += 2) { const q = c.slice(i, i + 2); q.join('').length > 10 ? o.push(...q.map(t => [t])) : o.push(q); } return o; }), long = Math.max(...cols.map(c => c.reduce((a, t) => a + [...t].length, 0) + (c.length - 1) * .8)), top = 196, H = why ? 642 : 900, wd = 740, z = Math.min(why ? 74 : 88, H / long / 1.12, wd / cols.length / 1.34), h = z * 1.12, step = Math.min(z * 1.9, (wd - z) / Math.max(1, cols.length - 1)), wide = step * (cols.length - 1) + z;
    g.fillStyle = P.main; g.font = `900 48px ${SONG}`; col(d.src, 946, 100, 54); seal(g, d, 946, 100 + [...d.src].length * 54 + 66, 40);
    const x0 = 96 + (wd + wide) / 2 - z / 2; cols.forEach((c, i) => { let y = top + (H - long * h) / 2; for (const t of c) { const on = t === d.a || t === d.b; g.fillStyle = on ? P.main : P.ink; g.font = `${on ? 700 : 400} ${z}px ${KAI}`; col(t, x0 - i * step, y, h); y += ([...t].length + .8) * h; } });
    g.textAlign = 'left'; g.fillStyle = P.main; g.font = `600 30px ${SONG}`; g.fillText(`${series(SETS[k.set])}　${nth(d.i)}`, 96, 124);
    const refs = Card.refs(d).map(([l, u]) => `${l}.  ${u.replace(/^https?:\/\/(www\.)?/, '')}`), y1 = 1290 - refs.length * 34;
    g.fillRect(74, why ? 880 : y1 - 24, CW - 148, 2); g.fillStyle = P.ink;
    if (e) { const H = y1 - 20 - 906; let px = 37, A, B; do { g.font = `600 ${px}px ${LATIN}`; A = even(g, e[1], 870); B = words(g, e[4] || W().zi(d.what, e[5], W().how[d.set]), 870); } while ((A.length + B.length + .4) * px * 1.42 > H && --px > 22); [...A, ...B].forEach((t, i) => { g.fillStyle = i < A.length ? P.main : P.ink; g.fillText(t, 98, 908 + px * 1.42 * (i + .5 + (i < A.length ? 0 : .4))); }); }
    else if (why) { const H = y1 - 20 - 906; let px = 42, L; do { g.font = `600 ${px}px ${SONG}`; L = wrap(g, why, 852); } while (L.length * px * 1.62 > H && --px > 26); L.forEach((t, i) => low(g, t, 98, 908 + px * 1.62 * (i + .5), px)); }
    refs.forEach((t, i) => { let z = 25; do g.font = `500 ${z}px ${MATH}`; while (g.measureText(t).width > 884 && --z > 15); g.fillStyle = P.main; g.fillText(t, 98, y1 + 34 * (i + .5)); }); g.fillStyle = P.ink;
    let q = 27; const what = Card.what(d); while (low(g, what, 0, 0, q, 1) > 884 && --q > 18); low(g, what, 98, 1334, q);
  }
}
// which pictures can be turned by hand, and who draws each series
const ROUND = { p: 1, n: 1, g: 1 }, MAKE = {
  p: (d, s, x) => new Structure(d, x), n: (d, s, x) => new Structure(d, x), g: (d, s) => new Nano(d, s), u: (d, s, x) => x.xy ? new Atlas(x, s) : new Umap(x, s), c: (d, s) => new Tissue(d.what, s),
  r: (d, s) => new GrayScott(d.what, s, { 壽: { n: 250, fit: .78 }, 喜: { fit: .68 } }[d.what]),
  t: (d, s) => new Turing(d.what, s, { 羽: { n: 260, fit: .84 }, 虎: { n: 240, fit: .78 } }[d.what]),
};
// one line of text in the book face; subscript digits are missing from the font, so they are set small and low
function low(g, t, x0, y, px, dry) { let x = x0; for (const q of t.split(/([₀-₉]+)/)) { if (!q) continue; const s = q[0] >= '₀' && q[0] <= '₉', u = s ? [...q].map(c => c.charCodeAt(0) - 0x2080).join('') : q; g.font = `600 ${s ? px * .66 : px}px ${LANG === 'zh' ? SONG : LATIN}`; if (!dry) g.fillText(u, x, s ? y + px * .24 : y); x += g.measureText(u).width; } return x - x0; }
// break English text into lines
function words(g, t, w) { const L = []; for (const u of t.split(' ').filter(Boolean)) { const l = L.length ? L[L.length - 1] + ' ' + u : u; if (L.length && g.measureText(l).width <= w) L[L.length - 1] = l; else L.push(u); } return L; }
// the same number of lines, but of about the same length, so no word is left alone on the last one
function even(g, t, w) { const L = words(g, t, w); if (L.length < 2) return L; let a = w * .4, b = w; while (b - a > 2) { const m = (a + b) / 2, q = words(g, t, m); if (q.length > L.length || q.some(l => g.measureText(l).width > m)) a = m; else b = m; } return words(g, t, b); }
// break Chinese text into lines; Latin words stay whole and no line starts with a closing mark
function wrap(g, t, w) { const U = t.match(/[A-Za-z0-9α-ωΑ-Ω₀-₉.,%–{}×°-]+|./gu), L = ['']; for (const u of U) { const l = L[L.length - 1]; if (g.measureText(l + u).width <= w || /^[，。、；：！？」）]$/.test(u)) L[L.length - 1] += u; else if (/^[「（]$/.test(u)) L.push(u); else if (/[「（]$/.test(l)) { L[L.length - 1] = l.slice(0, -1); L.push(l.slice(-1) + u); } else L.push(u.trimStart()); } return L; }

// The equations each model integrates, with the values its run uses. Runs: i italic, r upright, b subscript, B upright
// subscript, p superscript, f fraction (each part a string or runs), n Chinese. Parameters: [runs, , runs at full width].
const EQ = (() => {
  const d = (a, b) => ['f', '∂' + a, '∂' + b], par = (s, v, sub, unit) => [[['i', s], ...(sub ? [['b', sub]] : []), ['r', ` = ${v}`], ...(unit || [])]], run = (s, v, max) => [[['i', s], ['r', ` = ${v}`]], , [['i', s], ['r', ` = ${max}`]]], lap = (D, s, x) => [['i', D], ['b', s], ['r', '∇'], ['p', '2'], ['i', x]], kT = [['r', ' '], ['i', 'k'], ['B', 'B'], ['i', 'T']], count = (t, v, max) => [[['n', t], ['r', ` ${v}`]], , [['n', t], ['r', ` ${max}`]]], atlas = m => [count(W().cells, `${m.shown} / ${m.d.all}`, `${m.d.n} / ${m.d.all}`)], grown = a => Math.round(a.data.count * Math.min(1, a.i / STEPS / .72));
  return {
    r: m => ({ eq: [[d('u', 't'), ['r', ' = '], ...lap('D', 'u', 'u'), ['r', ' − '], ['i', 'uv'], ['p', '2'], ['r', ' + '], ['i', 'F'], ['r', '(1 − '], ['i', 'u'], ['r', ')']], [d('v', 't'), ['r', ' = '], ...lap('D', 'v', 'v'), ['r', ' + '], ['i', 'uv'], ['p', '2'], ['r', ' − ('], ['i', 'F'], ['r', ' + '], ['i', 'k'], ['r', ')'], ['i', 'v']]], p: [par('D', m.Du, 'u'), par('D', m.Dv, 'v'), par('F', m.F), par('k', m.k), run('t', m.t, m.total)] }),
    t: m => ({ eq: [[d('a', 't'), ['r', ' = '], ...lap('D', 'a', 'a'), ['r', ' + '], ['f', [['i', 'a'], ['p', '2']], [['i', 'h'], ['r', '(1 + '], ['i', 'κa'], ['p', '2'], ['r', ')']]], ['r', ' − '], ['i', 'a'], ['r', ' + '], ['i', 'σ']], [d('h', 't'), ['r', ' = '], ...lap('D', 'h', 'h'), ['r', ' + '], ['i', 'a'], ['p', '2'], ['r', ' − '], ['i', 'h']]], p: [par('D', m.Da, 'a'), par('D', m.Dh, 'h'), par('κ', m.kappa), par('σ', m.sigma), run('t', (m.t * m.dt).toFixed(1), (m.total * m.dt).toFixed(1))] }),
    c: m => ({ eq: [[['i', 'E'], ['r', ' = ∑ [ '], ['f', '1', '2'], ['r', '('], ['i', 'A'], ['r', ' − '], ['i', 'A'], ['B', '0'], ['r', ')'], ['p', '2'], ['r', ' + '], ['f', 'Γ', '2'], ['r', '('], ['i', 'P'], ['r', ' − '], ['i', 'P'], ['B', '0'], ['r', ')'], ['p', '2'], ['r', ' ] + Λ ∑ '], ['i', 'ℓ']], [['f', 'dr', 'dt'], ['r', ' = − '], d('E', 'r')]], p: [[[['r', 'Γ = 0.14']]], [[['i', 'P'], ['B', '0'], ['r', ' = 3.6 √'], ['i', 'A'], ['B', '0']]], [[['r', `Λ = ${m.w}`]]], count(W().cells, m.cells.filter(q => q.t).length, 999), run('t', (m.i * 16 * .09).toFixed(0), (STEPS * 16 * .09).toFixed(0))] }),
    g: (m, D) => { const o = m.o, N = count(W().atoms, grown(m), m.data.count);
      if (o.walk) return { eq: [[['r', '∇'], ['p', '2'], ['i', 'c'], ['r', ' = 0']], [['i', 'v'], ['r', ' = '], ['i', 'D'], ['r', ' '], d('c', 'n')]], p: [[[['i', 'p'], ['r', '('], ['i', 'n'], ['r', ' ≥ 3) = 1']]], [[['i', 'p'], ['r', '('], ['i', 'n'], ['r', ` < 3) = ${o.p}`]]], N] };
      if (o.twist) return { eq: [[['i', 'α'], ['r', ' = '], ['f', 'b', [['i', 'πR'], ['p', '2']]]], [['i', 'ℓ'], ['r', ' = '], ['i', 'v'], ['b', 'b'], ['r', ' ('], ['i', 't'], ['r', ' − '], ['f', 'z', [['i', 'v'], ['b', 'c']]], ['r', ')']]], p: [par('α', o.twist), [[['i', 'v'], ['b', 'b'], ['r', '/'], ['i', 'v'], ['b', 'c'], ['r', ` = ${o.v}`]]], par('p', o.p), N] };
      return { eq: [[['i', 'k'], ['B', '−'], ['r', ' = '], ['i', 'k'], ['B', '+'], ['r', ' exp { [ ( '], ['f', 'z', '2'], ['r', ' − '], ['i', 'n'], ['r', ' ) '], ['i', 'φ'], ['r', ' − Δ'], ['i', 'μ'], ['r', ' ] / '], ...kT.slice(1), ['r', ' }']], [['i', 'k'], ['B', '+'], ...(o.cap ? [['r', o.face ? `{${o.face}}` : ''], ...(o.face ? [] : [['r', '('], ['n', W().side], ['r', ')']]), ['r', ' = '], ['i', 'χ']] : [['r', ' = 1']])]], p: [par('z', o.z || '6, 12'), par('φ', o.phi, '', kT), [[['r', 'Δ'], ['i', 'μ'], ['r', ` = ${o.mu}`], ...kT]], ...(o.cap ? [[[['i', 'χ'], ['r', ' = 10'], ['p', String(Math.round(Math.log10(o.cap))).replace('-', '−')]]]] : []), N] }; },
    u: m => m.d.how === 'fa' ? { eq: [[['i', 'F'], ['b', 'a'], ['r', ' = '], ['i', 'w'], ['b', 'ij'], ['r', ' ∥'], ['i', 'y'], ['b', 'i'], ['r', ' − '], ['i', 'y'], ['b', 'j'], ['r', '∥']], [['i', 'F'], ['b', 'r'], ['r', ' = '], ['i', 's'], ['r', ' '], ['f', [['r', '('], ['i', 'k'], ['b', 'i'], ['r', ' + 1)('], ['i', 'k'], ['b', 'j'], ['r', ' + 1)']], [['r', '∥'], ['i', 'y'], ['b', 'i'], ['r', ' − '], ['i', 'y'], ['b', 'j'], ['r', '∥']]]]], p: atlas(m) } : ({ eq: [[['i', 'C'], ['r', ' = ∑ [ '], ['i', 'p'], ['r', ' ln '], ['f', 'p', 'q'], ['r', ' + (1 − '], ['i', 'p'], ['r', ') ln '], ['f', '1 − p', '1 − q'], ['r', ' ]']], [['i', 'q'], ['r', ' = (1 + '], ['i', 'a'], ['r', '∥'], ['i', 'y'], ['b', 'i'], ['r', ' − '], ['i', 'y'], ['b', 'j'], ['r', '∥'], ['p', '2b'], ['r', ')'], ['p', '−1']]], p: m.d.xy ? atlas(m) : [count(W().cells, m.d.n, m.d.n), count(W().genes, m.d.genes, m.d.genes), par('k', 15), [[['i', 'd'], ['B', 'min'], ['r', ' = 0.35']]], run('t', m.t, m.total)] }),
  };
})();
function math(g, runs, x0, y, px, dry) { // returns the width
  let x = x0; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const by = y + px * .32, put = (t, f, yy) => { g.font = f; if (!dry) g.fillText(t, x, yy); return g.measureText(t).width; }, I = `italic 500 ${px}px ${MATH}`, R = `500 ${px}px ${MATH}`;
  for (const [k, t, u] of runs) {
    if (k === 'i') x += put(t, I, by) + px * .03; else if (k === 'r') x += put(t, R, by); else if (k === 'n') x += put(t, `600 ${px * .9}px ${SONG}`, by); else if (k === 'b') x += put(t, `italic 500 ${px * .68}px ${MATH}`, by + px * .18) + px * .05; else if (k === 'B') x += put(t, `500 ${px * .66}px ${MATH}`, by + px * .18) + px * .05; else if (k === 'p') x += put(t, `500 ${px * .66}px ${MATH}`, by - px * .38) + px * .04;
    else { const part = q => typeof q === 'string' ? [[/^[\d\s]*$|Γ/.test(q) ? 'r' : 'i', q]] : q, A = part(t), B = part(u), a = math(g, A, 0, 0, px, 1), b = math(g, B, 0, 0, px, 1), w = Math.max(a, b) + px * .16; math(g, A, x + (w - a) / 2, y - px * .58, px, dry); math(g, B, x + (w - b) / 2, y + px * .6, px, dry); g.textBaseline = 'alphabetic'; if (!dry) g.fillRect(x, y - px * .035, w, px * .06); x += w; }
  }
  g.textBaseline = 'middle'; return x - x0;
}
// each series has its own border: a helix, a scaffold running back and forth, labyrinth strokes, a honeycomb, packed
// spheres, drifting points, ridges
const FRAME = (() => {
  const box = (g, a, w) => { g.lineWidth = w; g.strokeRect(a, a, CW - a * 2, CH - a * 2); };
  // walk the rectangle at inset a in n steps per side, calling f(x, y, angle, i)
  const walk = (a, step, f) => { const W = CW - a * 2, H = CH - a * 2, nx = Math.round(W / step), ny = Math.round(H / step); let i = 0; for (const [x, y, dx, dy, n, L] of [[a, a, 1, 0, nx, W], [CW - a, a, 0, 1, ny, H], [CW - a, CH - a, -1, 0, nx, W], [a, CH - a, 0, -1, ny, H]]) for (let q = 0; q < n; q++) f(x + dx * L * (q + .5) / n, y + dy * L * (q + .5) / n, Math.atan2(dy, dx), i++, L / n); };
  const at = (g, x, y, r, f) => { g.save(); g.translate(x, y); g.rotate(r); f(); g.restore(); };
  return {
    p(g, P) { g.strokeStyle = P.main; g.lineCap = 'round'; g.lineJoin = 'round'; box(g, 70, 2); walk(46, 34, (x, y, r, i, w) => at(g, x, y, r, () => { g.lineWidth = 3; g.beginPath(); g.moveTo(-w / 2, 11); g.bezierCurveTo(-w * .1, 11, -w * .3, -11, w * .06, -11); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(w * .06, -11); g.bezierCurveTo(w * .42, -11, w * .1, 11, w / 2, 11); g.stroke(); })); },
    n(g, P) { g.strokeStyle = P.main; g.lineCap = 'butt'; g.lineJoin = 'miter'; box(g, 70, 2); box(g, 29, 5); walk(49, 40, (x, y, r, i, w) => at(g, x, y, r, () => { g.lineWidth = 5; const h = 9; g.beginPath(); g.moveTo(-w / 2, h); g.lineTo(-w * .25, h); g.lineTo(-w * .25, -h); g.lineTo(w * .25, -h); g.lineTo(w * .25, h); g.lineTo(w / 2, h); g.stroke(); g.beginPath(); g.moveTo(-w * .0, -h + 9); g.lineTo(0, h + 2); g.stroke(); })); },
    r(g, P) { const R = rng32(77); g.strokeStyle = P.main; g.lineCap = 'round'; box(g, 70, 2); for (const a of [32, 50]) { let x = 0; const W = CW - a * 2, H = CH - a * 2, T = 2 * (W + H), pos = u => u < W ? [a + u, a] : u < W + H ? [CW - a, a + u - W] : u < 2 * W + H ? [CW - a - (u - W - H), CH - a] : [a, CH - a - (u - 2 * W - H)]; g.lineWidth = 9; while (x < T - 30) { const L = R() < .3 ? .1 : 14 + R() * 62, e = Math.min(T - 20, x + L); g.beginPath(); for (let u = x; u < e; u += 4) g.lineTo(...pos(u)); g.lineTo(...pos(e)); g.stroke(); x = e + 19; } } },
    t(g, P) { const R = rng32(5); g.strokeStyle = P.main; g.lineCap = 'round'; g.lineJoin = 'round'; box(g, 70, 2); g.lineWidth = 7; let a = 0; walk(46, 15.6, (x, y, r, i) => at(g, x, y, r, () => { a = a * .8 + (R() - .5) * 2.4; g.beginPath(); if (i % 9 === 4) { g.moveTo(a, 13); g.lineTo(0, 1); g.lineTo(0, -13); } else if (R() < .12) { g.moveTo(a, 13); g.lineTo(0, 6); g.moveTo(0, -7); g.lineTo(-a, -13); } else { g.moveTo(a, 13); g.quadraticCurveTo(0, 0, -a, -13); } g.stroke(); })); },
    g(g, P) { g.strokeStyle = P.main; box(g, 70, 2); g.lineWidth = 2.6; const q = (x, y, r, f) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (f) { g.fillStyle = P.main; g.fill(); } g.stroke(); }; walk(34, 23.6, (x, y, r, i) => at(g, x, y, r, () => q(0, 0, 9.6, i % 3))); walk(55, 22.8, (x, y, r, i) => at(g, x, y, r, () => q(0, 0, 6.4, !(i % 4)))); },
    u(g, P) { const R = rng32(21); g.strokeStyle = P.main; box(g, 70, 2); walk(47, 9, (x, y, r, i) => at(g, x, y, r, () => { const c = .5 + .5 * Math.sin(i * .17) * Math.sin(i * .061 + 1), n = 1 + c * 4 | 0; for (let q = 0; q < n; q++) { g.fillStyle = R() < .12 ? P.ink : P.main; g.beginPath(); g.arc((R() - .5) * 11, (R() + R() + R() - 1.5) * 15, 2.4 + R() * 1.9, 0, TAU); g.fill(); } })); },
    c(g, P) { const r = 15.2, h = r * 1.5; g.strokeStyle = P.main; g.lineJoin = 'round'; box(g, 70, 2); const hex = (x, y, fill) => { g.beginPath(); for (let q = 0; q < 6; q++) g.lineTo(x + r * .84 * Math.sin(q * Math.PI / 3), y + r * .84 * Math.cos(q * Math.PI / 3)); g.closePath(); if (fill) { g.fillStyle = P.main; g.fill(); } g.lineWidth = 2.6; g.stroke(); }; const dx = r * Math.sqrt(3), nx = Math.floor((CW - 62) / dx), x0 = (CW - (nx - 1) * dx) / 2, ny = Math.floor((CH - 62) / h) | 1, sy = (CH - 64) / (ny - 1); for (let j = 0; j < ny; j++) for (let i = 0; i < nx - (j % 2); i++) if (j < 2 || j > ny - 3 || i < 1 || i >= nx - 1 - (j % 2)) hex(x0 + (i + (j % 2) / 2) * dx, 32 + j * sy, (i * 7 + j * 5) % 4 === 0); },
  };
})();
// a name-chop with one character out of the verse; its outline goes by series
function seal(g, d, x, y, r) {
  const [w, h, ...C] = SEALS[d.z], z = { p: 1.3, n: 1.22, r: 1.24, c: 1.2, t: 1.26, g: 1.24, u: 1.2 }[d.set] * r / Math.max(w, h, 82); g.save(); g.translate(x, y); g.fillStyle = INK.main; g.beginPath();
  if (d.set === 'p') g.roundRect(-r, -r, r * 2, r * 2, r * .16); else if (d.set === 'r') g.arc(0, 0, r * 1.08, 0, TAU); else if (d.set === 't') g.roundRect(-r, -r, r * 2, r * 2, r * .62); else if (d.set === 'g') for (let q = 0; q < 8; q++) g.lineTo(r * 1.12 * Math.sin((q + .5) * Math.PI / 4), r * 1.12 * Math.cos((q + .5) * Math.PI / 4)); else if (d.set === 'u') for (let q = 0; q < 14; q++) { const A = q * TAU / 14, B = A + TAU / 14; if (!q) g.moveTo(r * 1.05, 0); g.quadraticCurveTo(r * 1.26 * Math.cos((A + B) / 2), r * 1.26 * Math.sin((A + B) / 2), r * 1.05 * Math.cos(B), r * 1.05 * Math.sin(B)); } else if (d.set === 'c') for (let q = 0; q < 6; q++) g.lineTo(r * 1.17 * Math.sin(q * Math.PI / 3), r * 1.17 * Math.cos(q * Math.PI / 3)); else { const e = r * .34; for (const [a, b] of [[-r + e, -r], [r - e, -r], [r - e, -r + e], [r, -r + e], [r, r - e], [r - e, r - e], [r - e, r], [-r + e, r], [-r + e, r - e], [-r, r - e], [-r, -r + e], [-r + e, -r + e]]) g.lineTo(a, b); }
  g.closePath(); g.fill(); g.strokeStyle = g.fillStyle = INK.paper; g.translate(-w * z / 2, -h * z / 2); g.scale(z / 10, z / 10); g.beginPath(); for (const c of C) { for (let i = 0; i < c.length; i += 2) i ? g.lineTo(c[i], c[i + 1]) : g.moveTo(c[i], c[i + 1]); g.closePath(); } g.fill('evenodd'); g.lineWidth = 12; g.lineJoin = 'round'; g.stroke(); g.restore();
}
