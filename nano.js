// Nanocrystals grown one atom at a time. A kinetic Monte Carlo run on a lattice: an atom with n neighbours joins at
// rate k+ and leaves at rate k+ exp[((z/2 - n) phi - dmu) / kT]. The seed sets the lattice; a capping agent slows one facet.
'use strict';
const LATTICE = (() => {
  const H = Math.hypot, inside = (P, R) => P.filter(p => H(p[0], p[1], p[2]) <= R), uniq = P => { const m = new Map(); for (const p of P) { const k = Math.round(p[0] * 20) + ',' + Math.round(p[1] * 20) + ',' + Math.round(p[2] * 20); if (!m.has(k)) m.set(k, p); } return [...m.values()]; };
  return {
    fcc(R) { const P = [], s = Math.SQRT1_2, m = Math.ceil(R / s); for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) for (let k = -m; k <= m; k++) if (!(i + j + k & 1)) P.push([i * s, j * s, k * s]); return inside(P, R); },
    // close-packed layers stacked A B C A B: one stacking fault, the seed of a plate
    fault(R) { const P = [], h = Math.sqrt(2 / 3), b = Math.sqrt(3) / 2, m = Math.ceil(R) + 2; [0, 1, 2, 0, 1].forEach((c, l) => { for (let i = -m * 2; i <= m * 2; i++) for (let j = -m; j <= m; j++) P.push([i + j / 2 + c * .5, j * b + c * b / 3, (l - 2) * h]); }); return inside(P, R); },
    // five tetrahedral wedges round one shared axis
    five(R) { const P = [], s = TAU / 5, L = Math.sqrt(3) / 2, Z = Math.ceil(R) + 1, m = Math.ceil(R / .8) + 2; for (let w = 0; w < 5; w++) for (let i = 0; i <= m; i++) for (let j = 0; i + j <= m; j++) for (let z = -Z; z <= Z; z++) P.push([L * (i * Math.cos(w * s) + j * Math.cos(w * s + s)), L * (i * Math.sin(w * s) + j * Math.sin(w * s + s)), z + (i + j & 1) / 2]); return uniq(inside(P, R)); },
    // twenty tetrahedra round one point
    twenty(R) { const t = (1 + Math.sqrt(5)) / 2, v = []; for (const a of [1, -1]) for (const b of [t, -t]) v.push([0, a, b], [a, b, 0], [b, 0, a]); const l = H(1, t), u = v.map(p => p.map(x => x / l)), e = 2 / l, near = (p, q) => Math.abs(H(u[p][0] - u[q][0], u[p][1] - u[q][1], u[p][2] - u[q][2]) - e) < .01, P = [[0, 0, 0]], N = Math.ceil(R / .8) + 1; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (near(i, j) && near(j, k) && near(i, k)) for (let n = 1; n <= N; n++) for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) P.push([0, 1, 2].map(q => (a * u[i][q] + b * u[j][q] + (n - a - b) * u[k][q]) * .9755)); return uniq(inside(P, R)); },
    salt(R) { const P = [], m = Math.ceil(R); for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) for (let k = -m; k <= m; k++) P.push([i, j, k, i + j + k & 1]); return inside(P, R); },
    hex(R) { const P = [], m = Math.ceil(R / .8) + 1; for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) for (let k = -m; k <= m; k++) P.push([i + j / 2, j * Math.sqrt(3) / 2, k * 1.02]); return inside(P, R); },
    blende(R) { const P = [], s = 1 / Math.sqrt(3), m = Math.ceil(R / s) + 1; for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) for (let k = -m; k <= m; k++) { const a = i & 1, e = (i + j + k) & 3; if (a === (j & 1) && a === (k & 1) && (a ? ((i + j + k - 3) & 3) === 0 : e === 0)) P.push([i * s, j * s, k * s, a]); } return inside(P, R); },
    // a tetrahedral core with four wurtzite arms; the sides are covered by ligand, so only the sites inside each arm exist
    pod(R) { const P = [], a = Math.sqrt(8 / 3), w = 2.5, seen = new Map(), key = p => p.map(x => Math.floor(x / 1.2)), near = p => { const [x, y, z] = key(p); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const q of seen.get(`${x + i},${y + j},${z + k}`) || []) if (H(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < .8) return true; return false; };
      for (const c of [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]) { const z = c.map(x => x / Math.sqrt(3)), t = [c[0], -c[1], 0], x = t.map(v => v / Math.SQRT2), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; for (let l = 0; l * 4 / 3 < R; l++) for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (const k of [0, 1]) { const u = a * (i + j / 2 + (l & 1 ? .5 : 0)), v = a * Math.sqrt(3) / 2 * (j + (l & 1 ? 1 / 3 : 0)), h = l * 4 / 3 + k; if (H(u, v) > w) continue; const p = [0, 1, 2].map(q => u * x[q] + v * y[q] + h * z[q]); if (near(p)) continue; const n = key(p).join(); (seen.get(n) || seen.set(n, []).get(n)).push(p); P.push([...p, k]); } } return P; },
    // AlB2: large spheres in flat triangular layers, small ones in the prisms between them
    alb2(R) { const P = [], a = 1.16, b = a * Math.sqrt(3) / 2, c = 1.25, m = Math.ceil(R / .9) + 2; for (let k = -m; k <= m; k++) for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const x = (i + j / 2) * a, y = j * b, z = k * c; P.push([x, y, z, 0], [x + a / 2, y + b / 3, z + c / 2, 1], [x + a, y + b * 2 / 3, z + c / 2, 1]); } return inside(P, R); },
  };
})();
class Nano {
  constructor(d, seed) { Object.assign(this, { d, i: 0, yaw: 0, pitch: 0, id: `nano:${d.pdb}:${seed}` }); const o = this.o = NANO[d.pdb]; this.data = o.walk ? Nano.walk(o, seed) : o.twist ? Nano.pine(o, seed) : Nano.grow(o, seed); }
  step() { if (this.i >= STEPS) return false; this.i++; return this.i < STEPS; }
  static graph(P, cut) { const g = new Map(), N = P.map(() => []), K = (a, b, c) => (a + 99) * 40000 + (b + 99) * 200 + c + 99, f = x => Math.floor(x / 1.25); P.forEach((p, i) => { const k = K(f(p[0]), f(p[1]), f(p[2])); g.has(k) ? g.get(k).push(i) : g.set(k, [i]); }); P.forEach((p, i) => { const a = f(p[0]), b = f(p[1]), c = f(p[2]); for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const j of g.get(K(a + x, b + y, c + z)) || []) if (j > i && Math.hypot(p[0] - P[j][0], p[1] - P[j][1], p[2] - P[j][2]) < cut) { N[i].push(j); N[j].push(i); } }); return N; }
  static grow(o, seed) {
    const key = o.lat + o.R, kept = Nano.kept || (Nano.kept = new Map()); if (!kept.has(key)) { const P = LATTICE[o.lat](o.R); let N = Nano.graph(P, o.cut || 1.16); if (o.pair) N = N.map((q, i) => q.filter(j => P[j][3] !== P[i][3])); kept.set(key, { P, N }); }
    const { P, N } = kept.get(key), r = rng32(seed), n = P.length, occ = new Uint8Array(n), c = new Uint8Array(n), at = new Float64Array(n), S3 = new Float32Array(3 * n), side = o.face === 100 ? N.map((q, i) => { const p = P[i], w = (Math.floor(Math.atan2(p[1], p[0]) / (TAU / 5)) + .5) * TAU / 5, x = Math.cos(w), y = Math.sin(w), d = q.filter(j => Math.abs((P[j][0] - p[0]) * x + (P[j][1] - p[1]) * y + .69) < .06); return d.length === 4 ? d : null; }) : null, half = N.map((q, i) => o.pair ? (P[i][3] ? 3 : 6) : o.z / 2);
    const G5 = (1 + Math.sqrt(5)) / 2, ax = [[1, 1, 1], [-1, 1, 1], [1, -1, 1], [1, 1, -1], [0, G5, 1 / G5], [0, G5, -1 / G5], [1 / G5, 0, G5], [-1 / G5, 0, G5], [G5, 1 / G5, 0], [G5, -1 / G5, 0]].map(a => a.map(x => x / Math.sqrt(3))), flank = o.arms ? P.map(p => { const m = Math.max(...ax.map(a => Math.abs(a[0] * p[0] + a[1] * p[1] + a[2] * p[2]))), f = Math.hypot(p[0], p[1], p[2]); return Math.sqrt(Math.max(0, f * f - m * m)) > Math.max(.45, 1.9 - m * .105); }) : null;
    const cap = i => { if (flank) return flank[i] ? o.cap : 1; if (side) return side[i] && side[i].every(j => occ[j]) ? o.cap : 1; if (!o.cap || c[i] !== 3) return 1; const q = S3[3 * i] ** 2 + S3[3 * i + 1] ** 2 + S3[3 * i + 2] ** 2; return c[i] === 3 && q > 5.3 ? o.cap : 1; }, rate = i => occ[i] ? cap(i) * Math.exp(Math.min(20, (half[i] - c[i]) * o.phi - o.mu)) : c[i] ? cap(i) : 0;
    let M = 0, t = 0; const flip = i => { occ[i] ^= 1; const e = occ[i] ? 1 : -1; M += e; at[i] = t++; for (const j of N[i]) { c[j] += e; for (let q = 0; q < 3; q++) S3[3 * j + q] += e * (P[i][q] - P[j][q]); } };
    const far = P.map(p => Math.hypot(p[0], p[1], p[2])), core = [...far.keys()].filter(i => far[i] <= o.r0).sort((a, b) => far[a] - far[b]); core.forEach(flip); const t0 = t;
    let S = 1; while (S < n) S <<= 1; const T = new Float64Array(2 * S), set = (i, v) => { i += S; T[i] = v; for (i >>= 1; i; i >>= 1) T[i] = T[2 * i] + T[2 * i + 1]; }; for (let i = 0; i < n; i++) T[i + S] = rate(i); for (let i = S - 1; i; i--) T[i] = T[2 * i] + T[2 * i + 1];
    for (let g = 0; M < o.N && g < 9e4; g++) { let u = r() * T[1], k = 1; while (k < S) { k <<= 1; if (u >= T[k] && T[k + 1] > 0) { u -= T[k]; k++; } } const i = k - S; if (i >= n || !T[k]) continue; flip(i); set(i, rate(i)); for (const j of N[i]) set(j, rate(j)); }
    if (M < core.length) return Nano.grow(o, seed + 1); // a seed near equilibrium can dissolve; then another one nucleates
    const keep = []; for (let i = 0; i < n; i++) if (occ[i] && c[i] > 1) keep.push(i); keep.sort((a, b) => at[a] - at[b]); const L = keep.map(i => [P[i], at[i] < t0, c[i], o.mix ? o.mix(r()) : P[i][3] | 0]); return Nano.pack(o, o.cell ? L.flatMap(([p, s, c]) => o.cell.map(([x, y, z, k]) => [[p[0] + x, p[1] + y, p[2] + z], s, c, k])) : L);
  }
  static walk(o, seed) { // diffusion-limited: each atom wanders along the lattice and sticks where it first finds a firm enough hold
    const lat = o.lat || 'fcc', key = 'w' + lat + o.R, kept = Nano.kept || (Nano.kept = new Map()); if (!kept.has(key)) { const P = LATTICE[lat](o.R), N = Nano.graph(P, 1.16), far = P.map(p => Math.hypot(p[0], p[1], p[2])); kept.set(key, { P, N, far, by: [...far.keys()].sort((a, b) => far[a] - far[b]) }); }
    const { P, N, far, by } = kept.get(key), r = rng32(seed), n = P.length, occ = new Uint8Array(n), c = new Uint8Array(n), out = []; let rad = 1; const put = i => { occ[i] = 1; out.push(i); rad = Math.max(rad, far[i]); for (const j of N[i]) c[j]++; }, cut = x => { let a = 0, b = n; while (a < b) { const m = a + b >> 1; far[by[m]] < x ? a = m + 1 : b = m; } return a; }, hits = new Uint8Array(n); for (const i of by) if (!out.length || far[i] <= (o.r0 || 0)) put(i); const n0 = out.length;
    for (let g = 0; out.length < o.N && g < 1.5e5; g++) { const a = cut(rad + 2), b = cut(rad + 3.2); if (b <= a) break; let i = by[a + (r() * (b - a) | 0)]; for (let s = 0; s < 3000 && far[i] < rad + 6; s++) { if (c[i]) { if ((c[i] >= (o.hold || 3) || r() < o.p) && ++hits[i] >= (o.calm || 1)) put(i); break; } const j = N[i][r() * N[i].length | 0]; if (!occ[j]) i = j; } }
    return Nano.pack(o, out.map((i, q) => [P[i], q < n0, c[i], 0]));
  }
  static pine(o, seed) { // a wire growing round a screw dislocation; each level throws branches that keep lengthening, and the whole crystal twists by b / (pi R^2)
    const r = rng32(seed), L = [], put = (x, y, z, k, t, c) => { const a = o.twist * z, q = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z, x + y + z & 1]; L.push([q, k, c, q[3], t]); }, B = [];
    for (let z = 0; z < o.H; z++) { for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) if (x && y ? z < o.H * .55 : x || y ? z < o.H - 3 : true) put(x, y, z, true, z + r(), x || y ? 5 : 6); if (z > 3) for (let s = 0; s < 4; s++) if (r() < o.p) B.push([z, s]); }
    for (const [z, s] of B) { const len = (o.H - z) * o.v * (.75 + r() * .5); for (let l = 2; l < len; l++) for (const w of l < len * .5 ? [0, 1] : [0]) put([l, -w, -l, w][s], [w, l, -w, -l][s], z, false, z + l / o.v * .9 + r(), 4); }
    L.sort((a, b) => a[4] - b[4]); return Nano.pack(o, L);
  }
  static pack(o, L) { // centre, turn to the card's view, cut a window if asked; then [x, y, z, radius, colour, when]
    const m = [0, 1, 2].map(q => L.reduce((a, p) => a + p[0][q], 0) / L.length), [ax, ay, az, roll = 0] = o.view, rx = (p, t) => [p[0], p[1] * Math.cos(t) - p[2] * Math.sin(t), p[1] * Math.sin(t) + p[2] * Math.cos(t)], ry = (p, t) => [p[0] * Math.cos(t) + p[2] * Math.sin(t), p[1], p[2] * Math.cos(t) - p[0] * Math.sin(t)], rz = (p, t) => [p[0] * Math.cos(t) - p[1] * Math.sin(t), p[0] * Math.sin(t) + p[1] * Math.cos(t), p[2]], A = []; let R = 0, D = 0;
    L.forEach(([p, seed, c, kind], i) => { const q = [0, 1, 2].map(j => p[j] - m[j]); const v = rz(rx(ry(rz(q, az), ay), ax), roll); if (o.open && !seed && o.open(v)) return; const s = o.size ? o.size[kind] : .53; R = Math.max(R, Math.hypot(v[0], v[1]) + s); D = Math.max(D, Math.hypot(...v) + s); A.push([...v, s, o.tint(seed, c, kind), .02 + .96 * i / L.length]); });
    return { atoms: A, R: R * 1.02, D: D * 1.02, count: L.length, fade: o.fade ?? .3 };
  }
  paint(g, pal, px) { Structure.prototype.paint.call(this, g, pal, px); }
}
// colours: 0 red, 2 ink, 3 pale; atoms on edges and corners (fewer than eight neighbours) are pale
const edge = (s, c) => c < 8 ? 3 : 0;
const NANO = {
  // one site is one CsPbBr3 unit cell: Cs at the corner, Pb at the centre, Br on three faces
  cube: { lat: 'salt', R: 7.6, cut: 1.05, z: 6, N: 343, r0: 3.4, phi: 3, mu: 1.4, view: [.46, .6, 0], cell: [[0, 0, 0, 0], [.5, .5, .5, 1], [.5, .5, 0, 2], [.5, 0, .5, 2], [0, .5, .5, 2]], size: [.36, .2, .29], tint: (s, c, k) => [3, 2, 0][k] },
  octa: { lat: 'fcc', R: 13, z: 12, N: 1400, r0: 2.5, phi: 2.5, mu: 5.5, face: 111, cap: .001, view: [.28, .5, 0], tint: edge },
  deca: { lat: 'five', R: 11, z: 12, N: 1400, r0: 2.6, phi: 3, mu: 6.5, face: 111, cap: .0005, view: [.42, 0, .31], tint: edge },
  wire: { lat: 'five', R: 22, z: 12, N: 1300, r0: 2.6, phi: 3, mu: 5.5, face: 100, cap: .000001, view: [1.2, .25, .5, .7], tint: edge },
  plate: { lat: 'fault', R: 17, z: 12, N: 1300, r0: 2.6, phi: 2, mu: 4, face: 111, cap: .003, view: [.75, 0, .2], tint: edge },
  // one site is one zinc-blende pair: CdSe in the core, ZnS in the coat
  shell: { lat: 'fcc', R: 13, z: 12, N: 1700, r0: 4.6, phi: 2.5, mu: 5.5, face: 111, cap: .001, view: [.28, .5, 0], tint: s => s ? 0 : 3, open: v => v[2] < .3 && v[0] > -.3 && v[1] < .6 },
  alb2: { lat: 'alb2', R: 7.4, cut: 1.2, pair: 1, N: 640, r0: 2.4, phi: 2.6, mu: 2, view: [.42, .3, .1], size: [.6, .34], tint: (s, c, k) => k ? 2 : 0 },
  // alkylamine covers the sides of the arms, which leaves the twenty axes through the seed's faces open
  star: { lat: 'twenty', R: 16, z: 12, N: 1700, r0: 3.1, arms: 1, phi: 2.2, mu: 9.5, cap: .000001, view: [.28, .2, .1], tint: (s, c) => c < 7 ? 3 : 0 },
  ucnp: { lat: 'hex', R: 11, cut: 1.1, z: 8, N: 1150, r0: 3.2, phi: 4, mu: 4.2, view: [.7, .1, .1], mix: u => u < .02 ? 2 : u < .22 ? 1 : 0, size: [.5, .5, .5], tint: (s, c, k) => [3, 0, 2][k] },
  pine: { twist: .05, H: 44, p: .42, v: .42, view: [1.45, 0, .4], tint: (s, c, k) => s ? 2 : k ? 3 : 0 },
  pod: { lat: 'pod', R: 21, cut: 1.1, z: 4, N: 900, r0: 2.2, phi: 3, mu: 2.4, view: [.35, .4, 0], tint: (s, c, k) => k ? 2 : 0 },
  tree: { walk: 1, R: 20, N: 1300, p: .03, view: [.3, .4, 0], tint: (s, c) => c > 4 ? 0 : 3 },
};
