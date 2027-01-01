// Two models that grow a seal-script character: a Gierer-Meinhardt reaction-diffusion field and a vertex
// model of an epithelium. Both start from the character's centre-lines; the rest is the model's own.
'use strict';
const TAU = Math.PI * 2, CPU = { willReadFrequently: true }, STEPS = 96;
function rng32(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r());
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const strokes = (ch, x0, y0, w, h) => { const s = STROKES[ch].map(a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; }), a = s.flat(), X = a.map(p => p[0]), Y = a.map(p => p[1]), l = Math.min(...X), t = Math.min(...Y), W = Math.max(...X) - l, H = Math.max(...Y) - t, k = Math.min(w / W, h / H), ox = x0 + (w - k * W) / 2, oy = y0 + (h - k * H) / 2; return s.map(q => q.map(p => [ox + (p[0] - l) * k, oy + (p[1] - t) * k])); };
function resample(p, step) { const o = [p[0]]; let need = step; for (let i = 1; i < p.length; i++) { let [x, y] = p[i - 1]; const [X, Y] = p[i]; let d = Math.hypot(X - x, Y - y); while (d >= need) { const t = need / d; x += (X - x) * t; y += (Y - y) * t; o.push([x, y]); d -= need; need = step; } need -= d; } o.push(p[p.length - 1]); return o; }

class GrayScott {
  constructor(ch, seed, o = {}) {
    const n = this.n = o.n || 200, N = n * n, r = rng32(seed); this.F = o.F || .062; this.k = o.k || .064; this.Du = .16; this.Dv = .08; this.total = o.steps || 3600; this.t = 0;
    this.u = new Float32Array(N).fill(1); this.v = new Float32Array(N); this.u2 = new Float32Array(N); this.v2 = new Float32Array(N); this.seed = new Uint8Array(N); this.K = new Float32Array(N); const near = new Uint8Array(N), c = n / 2;
    for (let y = 0, q = 0; y < n; y++) for (let x = 0; x < n; x++, q++) { const d = Math.hypot(x - c + .5, y - c + .5) / c; this.K[q] = this.F + this.k + .012 * Math.min(1, Math.max(0, (d - .93) / .05)); } // the dish is round; nothing grows beyond its edge
    const put = (x, y, R, m) => { for (let j = -R | 0; j <= R; j++) for (let i = -R | 0; i <= R; i++) if (i * i + j * j <= R * R) { const X = Math.round(x + i), Y = Math.round(y + j); if (X >= 0 && Y >= 0 && X < n && Y < n) m[Y * n + X] = 1; } };
    const f = o.fit || .66, a = n * (1 - f) / 2; for (const s of strokes(ch, a, a, n * f, n * f)) for (const [X, Y] of resample(s, 1)) { put(X, Y, 2.4, this.seed); put(X, Y, 11, near); }
    const dots = new Uint8Array(N); for (let i = 0, m = 0; i < 9000 && m < 260; i++) { const x = r() * n, y = r() * n, q = (y | 0) * n + (x | 0); if (near[q] || Math.hypot(x - c, y - c) > c * .9) continue; put(x, y, 2, dots); m++; }
    for (let q = 0; q < N; q++) if (this.seed[q] || dots[q]) { this.u[q] = .5; this.v[q] = .28; } this.i = 0;
  }
  step() { if (this.i >= STEPS) return false; this.i++; this.run(Math.round(this.total * (this.i / STEPS) ** 1.25) - this.t); return this.i < STEPS; }
  run(m) {
    const n = this.n, F = this.F, K = this.K, Du = this.Du, Dv = this.Dv; let { u, v, u2, v2 } = this;
    for (let h = 0; h < m; h++) { for (let j = 0; j < n; j++) { const J = j * n, U = (j ? j - 1 : n - 1) * n, B = (j < n - 1 ? j + 1 : 0) * n; for (let i = 0; i < n; i++) { const q = J + i, l = i ? q - 1 : J + n - 1, R = i < n - 1 ? q + 1 : J, a = u[q], b = v[q], w = a * b * b; u2[q] = a + Du * (u[l] + u[R] + u[U + i] + u[B + i] - 4 * a) - w + F * (1 - a); v2[q] = b + Dv * (v[l] + v[R] + v[U + i] + v[B + i] - 4 * b) + w - K[q] * b; } } [u, u2] = [u2, u];[v, v2] = [v2, v]; }
    Object.assign(this, { u, v, u2, v2 }); this.t += m;
  }
  mine() { const n = this.n, N = n * n, m = new Uint8Array(N), q = []; for (let i = 0; i < N; i++) if (this.seed[i] && this.v[i] > .17) { m[i] = 1; q.push(i); } while (q.length) { const i = q.pop(), x = i % n; for (const j of [x ? i - 1 : -1, x < n - 1 ? i + 1 : -1, i - n, i + n]) if (j >= 0 && j < N && !m[j] && this.v[j] > .17) { m[j] = 1; q.push(j); } } return m; }
  paint(g, pal, px) {
    const n = this.n, W = Math.round(px), cv = GrayScott.cv || (GrayScott.cv = document.createElement('canvas')); cv.width = cv.height = W; const k = cv.getContext('2d', CPU), im = k.createImageData(W, W), D = im.data, v = this.v, s = (n - 1) / (W - 1), a = this.mine(), M = new Uint8Array(a.length);
    for (let i = 0; i < a.length; i++) if (a[i]) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) { const j = i + y * n + x; if (j >= 0 && j < a.length) M[j] = 1; } const A = rgb(pal.faint), B = rgb(pal.main), soft = .05;
    for (let y = 0, o = 0; y < W; y++) { const fy = y * s, j = Math.min(n - 2, fy | 0), b = fy - j; for (let x = 0; x < W; x++, o += 4) { const fx = x * s, i = Math.min(n - 2, fx | 0), c = fx - i, q = j * n + i; if (!(v[q] > .05 || v[q + 1] > .05 || v[q + n] > .05 || v[q + n + 1] > .05)) continue; const z = (v[q] * (1 - c) + v[q + 1] * c) * (1 - b) + (v[q + n] * (1 - c) + v[q + n + 1] * c) * b, t = (z - .17) / soft + .5; if (t <= 0) continue; const C = M[q + (c > .5) + (b > .5) * n] ? B : A; D[o] = C[0]; D[o + 1] = C[1]; D[o + 2] = C[2]; D[o + 3] = t >= 1 ? 255 : t * 255; } }
    k.putImageData(im, 0, 0); g.drawImage(cv, 0, 0, 1000, 1000);
  }
}

// Gierer-Meinhardt (1972): a slow activator a that makes more of itself and of a fast inhibitor h. Alone in a beaker the
// two settle to one even state; let them diffuse and that state breaks up into stripes - Turing's instability.
class Turing {
  constructor(ch, seed, o = {}) {
    const n = this.n = o.n || 200, N = n * n, r = rng32(seed), c = n / 2; Object.assign(this, { Da: .6, Dh: 12, kappa: .25, sigma: .01, dt: .018, total: 3400, t: 0, i: 0, seed: new Uint8Array(N) });
    let a = 1, h = 1; for (let i = 0; i < 4000; i++) { const x = a + .05 * (a * a / (h * (1 + this.kappa * a * a)) - a + this.sigma); h += .05 * (a * a - h); a = x; } this.rest = a; // the uniform state: stable without diffusion, unstable with it
    this.a = new Float32Array(N); this.h = new Float32Array(N).fill(h); this.a2 = this.a.slice(); this.h2 = this.h.slice();
    const f = o.fit || .66, m = n * (1 - f) / 2; for (const s of strokes(ch, m, m, n * f, n * f)) for (const [X, Y] of resample(s, 1)) for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) if (i * i + j * j < 5) this.seed[Math.round(Y + j) * n + Math.round(X + i)] = 1;
    const q = [], at = new Int32Array(N).fill(-1); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (Math.hypot(x - c + .5, y - c + .5) < c * .96) { at[y * n + x] = q.length; q.push(y * n + x); } const L = this.L = new Int32Array(q.length * 5); q.forEach((p, i) => { L[i * 5] = p; [p - 1, p + 1, p - n, p + n].forEach((k, e) => { L[i * 5 + e + 1] = k >= 0 && k < N && at[k] >= 0 ? k : p; }); }); // no flux through the wall of the dish
    for (const p of q) this.a[p] = a + (this.seed[p] ? 1 : (r() - .5) * .02 * a); this.a2.set(this.a);
  }
  step() { if (this.i >= STEPS) return false; this.i++; this.run(Math.round(this.total * (this.i / STEPS) ** 1.15) - this.t); return this.i < STEPS; }
  run(m) {
    const { L, Da, Dh, kappa, sigma, dt } = this, K = L.length; let { a, h, a2, h2 } = this;
    for (let s = 0; s < m; s++) { for (let i = 0; i < K; i += 5) { const p = L[i], w = L[i + 1], e = L[i + 2], u = L[i + 3], d = L[i + 4], A = a[p], H = h[p], A2 = A * A; a2[p] = A + dt * (Da * (a[w] + a[e] + a[u] + a[d] - 4 * A) + A2 / (H * (1 + kappa * A2)) - A + sigma); h2[p] = H + dt * (Dh * (h[w] + h[e] + h[u] + h[d] - 4 * H) + A2 - H); } [a, a2] = [a2, a];[h, h2] = [h2, h]; }
    Object.assign(this, { a, h, a2, h2 }); this.t += m;
  }
  // the stripes that grew out of the character: everything within a few pixels of its strokes, without leaving the stripe
  mine() { const n = this.n, a = this.a, m = new Uint8Array(n * n); let q = []; for (let i = 0; i < m.length; i++) if (this.seed[i] && a[i] > .8) { m[i] = 1; q.push(i); } for (let s = 0; s < 4; s++) { const z = []; for (const i of q) for (const j of [i - 1, i + 1, i - n, i + n]) if (!m[j] && a[j] > .8) { m[j] = 1; z.push(j); } q = z; } return m; }
  paint(g, pal, px) {
    const n = this.n, W = Math.round(px), cv = Turing.cv || (Turing.cv = document.createElement('canvas')); cv.width = cv.height = W; const k = cv.getContext('2d', CPU), im = k.createImageData(W, W), D = im.data, v = this.a, s = (n - 1) / (W - 1), a = this.mine(), M = new Uint8Array(a.length), lo = .6;
    for (let i = 0; i < a.length; i++) if (a[i]) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) { const j = i + y * n + x; if (j >= 0 && j < a.length) M[j] = 1; } const A = rgb(pal.faint), B = rgb(pal.main);
    for (let y = 0, o = 0; y < W; y++) { const fy = y * s, j = Math.min(n - 2, fy | 0), b = fy - j; for (let x = 0; x < W; x++, o += 4) { const fx = x * s, i = Math.min(n - 2, fx | 0), c = fx - i, q = j * n + i; if (!(v[q] > lo || v[q + 1] > lo || v[q + n] > lo || v[q + n + 1] > lo)) continue; const z = (v[q] * (1 - c) + v[q + 1] * c) * (1 - b) + (v[q + n] * (1 - c) + v[q + n + 1] * c) * b, on = M[q + (c > .5) + (b > .5) * n], t = (z - (on ? .62 : .84)) / .1; if (t <= 0) continue; const C = on ? B : A; D[o] = C[0]; D[o + 1] = C[1]; D[o + 2] = C[2]; D[o + 3] = t >= 1 ? 255 : t * 255; } }
    k.putImageData(im, 0, 0); g.drawImage(cv, 0, 0, 1000, 1000);
  }
}

class Tissue { // founder cells sit along the strokes, divide, and push their neighbours aside
  constructor(ch, seed, o = {}) {
    const r = this.r = rng32(seed), l = o.l || 27, s3 = Math.sqrt(3), hw = l * .537 * s3, hh = l * .537 * 1.5, nc = Math.ceil(1000 / hw) + 1, nr = Math.ceil(1000 / hh) + 1, V = this.V = [], cells = this.cells = [], id = new Map(), vid = (x, y) => { const k = Math.round(x * 2) + ',' + Math.round(y * 2); if (!id.has(k)) { id.set(k, V.length); V.push([x, y]); } return id.get(k); };
    for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) { const X = i * hw + (j & 1 ? hw / 2 : 0), Y = j * hh, v = []; for (let k = 0; k < 6; k++) { const t = Math.PI / 3 * k + Math.PI / 6; v.push(vid(X + hw / s3 * Math.cos(t), Y + hw / s3 * Math.sin(t))); } cells.push({ v, t: 0, a0: 1, x: X, y: Y, age: r(), gen: 0 }); }
    const U = this.U = Math.sqrt(hw * hw * s3 / 2), f = o.fit || .7, a = 500 * (1 - f); for (const s of strokes(ch, a, a, 1000 * f, 1000 * f)) for (const [x, y] of resample(s, 5)) { let b = 1e9, w; for (const q of cells) { const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < b) { b = d; w = q; } } w.t = 1; }
    for (const v of V) { v[0] /= U; v[1] /= U; } const own = this.own = V.map(() => []); cells.forEach((q, i) => q.v.forEach(v => own[v].push(i))); this.fixed = own.map(o => o.length < 3); V.forEach((v, i) => { if (!this.fixed[i]) { v[0] += gauss(r) * .07; v[1] += gauss(r) * .07; } }); this.FX = []; this.FY = []; this.w = o.w || .12; this.g = o.g || 2; this.a = o.a || 1.5; cells.forEach(q => { if (q.t) q.age = r() * .6; }); for (let i = 0; i < 60; i++) this.force(); this.i = 0;
  }
  geo(q) { const V = this.V; let A = 0, P = 0, X = 0, Y = 0; const n = q.v.length; for (let i = 0; i < n; i++) { const a = V[q.v[i]], b = V[q.v[(i + 1) % n]], z = a[0] * b[1] - b[0] * a[1]; A += z; X += (a[0] + b[0]) * z; Y += (a[1] + b[1]) * z; P += Math.hypot(b[0] - a[0], b[1] - a[1]); } q.A = A / 2; q.P = P; q.X = X / 3 / A; q.Y = Y / 3 / A; }
  other(a, b, me) { return this.own[a].find(q => q !== me && this.own[b].includes(q)); }
  force() {
    const { V, FX, FY, cells, fixed } = this; for (let i = 0; i < V.length; i++) FX[i] = FY[i] = 0; cells.forEach(q => this.geo(q));
    cells.forEach((q, me) => { const n = q.v.length, ka = q.A - q.a0, kp = .14 * (q.P - 3.6 * Math.sqrt(q.a0)); for (let i = 0; i < n; i++) { const ia = q.v[i], ib = q.v[(i + 1) % n], a = V[ia], b = V[ib], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) + 1e-6; let T = kp; if (q.t) { const o = this.other(ia, ib, me); if (o !== undefined && !cells[o].t) T += this.w; } FX[ia] += T * dx / d; FY[ia] += T * dy / d; FX[ib] -= T * dx / d; FY[ib] -= T * dy / d; const h = ka * .5; FX[ia] -= h * b[1]; FY[ia] += h * b[0]; FX[ib] += h * a[1]; FY[ib] -= h * a[0]; } });
    for (let i = 0; i < V.length; i++) if (!fixed[i]) { V[i][0] += .09 * FX[i]; V[i][1] += .09 * FY[i]; }
  }
  swap() { // neighbours exchange where an edge has shrunk to almost nothing (T1)
    const { V, cells, own, fixed } = this, has = (q, a) => q.v.indexOf(a), drop = (q, a) => q.v.splice(has(q, a), 1);
    for (let m = 0; m < cells.length; m++) { const q = cells[m]; for (let i = 0; i < q.v.length; i++) { const a = q.v[i], b = q.v[(i + 1) % q.v.length]; if (a > b || fixed[a] || fixed[b] || own[a].length !== 3 || own[b].length !== 3) continue; const A = V[a], B = V[b]; if (Math.hypot(A[0] - B[0], A[1] - B[1]) > .06) continue; const o = this.other(a, b, m); if (o === undefined) continue; const q2 = cells[o], c3 = own[a].find(x => x !== m && x !== o), c4 = own[b].find(x => x !== m && x !== o); if (c3 === undefined || c4 === undefined || c3 === c4 || q.v.length < 5 || q2.v.length < 5 || has(cells[c3], b) >= 0 || has(cells[c4], a) >= 0) continue;
      drop(q, b); drop(q2, a); const Q3 = cells[c3], Q4 = cells[c4]; Q3.v.splice(has(Q3, a), 0, b); Q4.v.splice(has(Q4, b), 0, a); own[a] = [m, c3, c4]; own[b] = [o, c3, c4]; const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2; let ux = q.X - q2.X, uy = q.Y - q2.Y; const l = Math.hypot(ux, uy) || 1; ux *= .085 / l; uy *= .085 / l; A[0] = mx + ux; A[1] = my + uy; B[0] = mx - ux; B[1] = my - uy; break; } }
  }
  split(m) {
    const { V, cells, own, fixed, r } = this, q = cells[m], at = i => q.v[(i + q.v.length) % q.v.length]; this.geo(q); let xx = 0, yy = 0, xy = 0; for (const v of q.v) { const x = V[v][0] - q.X, y = V[v][1] - q.Y; xx += x * x; yy += y * y; xy += x * y; } const t = .5 * Math.atan2(2 * xy, xx - yy) + Math.PI / 2, nx = -Math.sin(t), ny = Math.cos(t), cut = [];
    for (let i = 0; i < q.v.length; i++) { const a = V[q.v[i]], b = V[at(i + 1)], da = (a[0] - q.X) * nx + (a[1] - q.Y) * ny, db = (b[0] - q.X) * nx + (b[1] - q.Y) * ny; if (da * db < 0) { const f = Math.min(.8, Math.max(.2, da / (da - db))); cut.push([i, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } } if (cut.length !== 2) return;
    const id2 = cut.map(([i, x, y]) => { const a = q.v[i], b = at(i + 1), o = this.other(a, b, m), k = V.length; V.push([x, y]); fixed.push(false); own.push([m]); if (o !== undefined) { const c = cells[o].v; c.splice(c.indexOf(a), 0, k); own[k].push(o); } return k; }), [i, j] = cut.map(z => z[0]), one = [...q.v.slice(i + 1, j + 1), id2[1], id2[0]], two = [...q.v.slice(j + 1), ...q.v.slice(0, i + 1), id2[0], id2[1]], k = cells.length;
    q.v = one; cells.push({ v: two, t: 1, a0: q.a0 / 2, age: r() * .3, gen: q.gen + 1 }); q.a0 /= 2; q.gen++; q.age = r() * .3; two.forEach(v => { if (v === id2[0] || v === id2[1]) own[v].push(k); else own[v][own[v].indexOf(m)] = k; });
  }
  step() {
    if (this.i >= STEPS) return false; this.i++; const c = this.cells; for (let h = 0; h < 16; h++) { this.force(); if (h % 2) this.swap(); const n = c.length; for (let m = 0; m < n; m++) { const q = c[m]; if (!q.t || q.gen >= this.g || this.i > STEPS * .84) continue; q.age += .0028; if (q.age > .6) { q.a0 += .0075; if (q.a0 > this.a && q.A > this.a * .72) this.split(m); } } } return this.i < STEPS;
  }
  paint(g, pal) {
    const { V, U, cells } = this; g.lineJoin = 'round';
    for (const t of [0, 1]) for (const q of cells) { if (q.t !== t) continue; const a = V[q.v[0]]; if (!t && Math.hypot(a[0] * U - 500, a[1] * U - 500) > 470) continue; g.beginPath(); for (const v of q.v) g.lineTo(V[v][0] * U, V[v][1] * U); g.closePath(); if (t) { g.fillStyle = pal.main; g.fill(); } g.strokeStyle = t ? pal.paper : pal.faint; g.lineWidth = 3.2; g.stroke(); this.geo(q); g.fillStyle = t ? pal.paper : pal.faint; g.beginPath(); g.arc(q.X * U, q.Y * U, t ? 2.6 : 3, 0, TAU); g.fill(); }
  }
}
