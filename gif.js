// A small GIF89a writer: one shared palette, only changed pixels stored in each frame.
'use strict';
class Gif {
  constructor(w, h, ramps) { // ramps: [[from, to, steps], ...] as #rrggbb; covers every anti-aliased blend on a card
    this.w = w; this.h = h; const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), P = [[0, 0, 0]], has = new Set(); for (const [a, b, n] of ramps) { const A = hex(a), B = hex(b); for (let i = 0; i < n; i++) { const c = A.map((v, j) => Math.round(v + (B[j] - v) * i / (n - 1))), k = c.join(); if (!has.has(k)) { has.add(k); P.push(c); } } } while (P.length < 64) P.push([0, 0, 0]); this.P = P.slice(0, 64); this.used = has.size + 1;
    this.lut = new Uint8Array(32768); for (let i = 0; i < 32768; i++) { const r = (i >> 10) * 8.226, g = (i >> 5 & 31) * 8.226, b = (i & 31) * 8.226; let d = 1e9; for (let j = 1; j < Math.min(64, this.used); j++) { const p = this.P[j], e = (p[0] - r) ** 2 * 2 + (p[1] - g) ** 2 * 3 + (p[2] - b) ** 2; if (e < d) { d = e; this.lut[i] = j; } } }
    for (const q of ramps) for (const c of q.slice(0, 2).map(hex)) this.lut[c[0] >> 3 << 10 | c[1] >> 3 << 5 | c[2] >> 3] = this.P.findIndex((p, i) => i && p.join() === c.join()); // plain colours stay exact
    this.b = new Uint8Array(1 << 20); this.n = 0; this.tab = new Int16Array(4096 * 64); this.str('GIF89a'); this.u16(w); this.u16(h); this.put(0xF5, 1, 0); this.P.forEach(p => this.put(...p)); this.put(0x21, 0xFF, 11); this.str('NETSCAPE2.0'); this.put(3, 1, 0, 0, 0);
  }
  put(...a) { if (this.n + a.length > this.b.length) { const b = new Uint8Array(this.b.length * 2); b.set(this.b); this.b = b; } for (const v of a) this.b[this.n++] = v; }
  u16(v) { this.put(v & 255, v >> 8); } str(s) { for (const c of s) this.put(c.charCodeAt(0)); }
  frame(data, ms) { // data: RGBA of the whole picture
    const { w, h, lut } = this, N = w * h, cur = new Uint8Array(N); for (let i = 0, o = 0; i < N; i++, o += 4) cur[i] = lut[data[o] >> 3 << 10 | data[o + 1] >> 3 << 5 | data[o + 2] >> 3];
    let x0 = 0, y0 = 0, x1 = w - 1, y1 = h - 1; const old = this.prev; if (old) { x0 = w; y0 = h; x1 = y1 = -1; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (cur[i] !== old[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } if (x1 < 0) x0 = y0 = x1 = y1 = 0; }
    const W = x1 - x0 + 1, H = y1 - y0 + 1, px = new Uint8Array(W * H); for (let y = 0, o = 0; y < H; y++) for (let x = 0, i = (y + y0) * w + x0; x < W; x++, i++, o++) px[o] = old && cur[i] === old[i] ? 0 : cur[i];
    this.put(0x21, 0xF9, 4, old ? 5 : 4); this.u16(Math.round(ms / 10)); this.put(0, 0, 0x2C); this.u16(x0); this.u16(y0); this.u16(W); this.u16(H); this.put(0); this.lzw(px); this.prev = cur;
  }
  lzw(px) {
    const T = this.tab, C = 64, E = 65, blk = new Uint8Array(255); let bn = 0, acc = 0, nb = 0, size = 7, next = 66; this.put(6); T.fill(0);
    const out = c => { acc |= c << nb; nb += size; while (nb >= 8) { blk[bn++] = acc & 255; acc >>>= 8; nb -= 8; if (bn === 255) { this.put(255, ...blk); bn = 0; } } };
    out(C); let p = px[0]; for (let i = 1; i < px.length; i++) { const c = px[i], k = p * 64 + c, t = T[k]; if (t) { p = t; continue; } out(p); if (next < 4096) { T[k] = next++; if (next > 1 << size && size < 12) size++; } else { out(C); T.fill(0); size = 7; next = 66; } p = c; }
    out(p); out(E); if (nb) blk[bn++] = acc & 255; if (bn) this.put(bn, ...blk.subarray(0, bn)); this.put(0);
  }
  end() { this.put(0x3B); return new Blob([this.b.subarray(0, this.n)], { type: 'image/gif' }); }
}
if (typeof module !== 'undefined') module.exports = { Gif };
