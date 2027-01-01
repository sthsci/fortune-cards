// Ribbon drawings of real structures. Each file in mol/ holds the chain trace of one PDB entry,
// already turned to the view used on the card. WebGL draws it as a flat woodblock-style cartoon.
'use strict';
const Mol = (() => {
  const V = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]), unit: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  };
  const unpack = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); };

  class Mesh {
    constructor() { this.v = []; this.i = []; this.n = 0; }
    put(p, n, c, g) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c, g); return this.n++; }
    // sweep an ellipse (half-widths a along w, b along h) through a list of frames
    sweep(F, sides, col, cap = col) {
      let prev = null;
      F.forEach((f, k) => {
        const ring = []; for (let s = 0; s < sides; s++) { const t = Math.PI * 2 * (s + .5) / sides, c = Math.cos(t), q = Math.sin(t), p = V.add(f.p, V.add(V.mul(f.w, c * f.a), V.mul(f.h, q * f.b))), n = V.unit(V.add(V.mul(f.w, c / f.a), V.mul(f.h, q / f.b))); ring.push(this.put(p, n, col + (f.flat && q < 0 ? .5 : 0), f.g)); }
        if (prev) for (let s = 0; s < sides; s++) { const t = (s + 1) % sides; this.i.push(prev[s], ring[s], prev[t], prev[t], ring[s], ring[t]); }
        if (!k || k === F.length - 1) { const d = V.unit(V.sub(f.p, F[k ? k - 1 : 1].p)), c = this.put(f.p, d, cap, f.g), e = ring.map((q, s) => this.put(this.v.slice(q * 8, q * 8 + 3), d, cap, f.g)); for (let s = 0; s < sides; s++) this.i.push(c, e[s], e[(s + 1) % sides]); }
        prev = ring;
      });
    }
    ball(p, r, col, g, n) { const rows = []; for (let j = 0; j <= n; j++) { const a = Math.PI * j / n, R = []; for (let i = 0; i < n * 2; i++) { const b = Math.PI * i / n, d = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; R.push(this.put(V.add(p, V.mul(d, r)), d, col, g)); } rows.push(R); } for (let j = 0; j < n; j++) for (let i = 0; i < n * 2; i++) { const k = (i + 1) % (n * 2); this.i.push(rows[j][i], rows[j + 1][i], rows[j][k], rows[j][k], rows[j + 1][i], rows[j + 1][k]); } }
    rod(a, b, r, sides, col, g) { const d = V.unit(V.sub(b, a)), w = V.unit(V.cross(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), h = V.cross(d, w); this.sweep([a, b].map(p => ({ p, w, h, a: r, b: r, g })), sides, col); }
  }

  function spheres(A) { // one small globe, stamped once per atom
    const n = A.length > 900 ? 7 : 10, B = new Mesh(); B.ball([0, 0, 0], 1, 0, 0, n); const k = B.n, L = B.i.length, v = new Float32Array(A.length * k * 8), ix = new Uint32Array(A.length * L); let o = 0, w = 0;
    A.forEach(([x, y, z, r, c, g], a) => { for (let i = 0; i < k * 8; i += 8) { const b = B.v; v[o++] = x + b[i] * r; v[o++] = y + b[i + 1] * r; v[o++] = z + b[i + 2] * r; v[o++] = b[i + 3]; v[o++] = b[i + 4]; v[o++] = b[i + 5]; v[o++] = c; v[o++] = g; } for (let i = 0; i < L; i++) ix[w++] = B.i[i] + a * k; }); return { v, i: ix };
  }
  function build(d) { if (d.atoms) return spheres(d.atoms); // d = {k: angstrom per unit, chains: [{n, c, s, x}], lig: [[c, r, x, y, z]...]}
    const m = new Mesh(), total = d.chains.reduce((a, c) => a + c.s.length, 0), fat = d.fat || 1, sub = total > 9000 ? 2 : total > 5000 ? 3 : total > 2200 ? 5 : total > 900 ? 6 : 9, sides = total > 9000 ? 5 : total > 5000 ? 6 : total > 2200 ? 8 : 12;
    for (const ch of d.chains) {
      const x = unpack(ch.x), N = ch.s.length, at = (i, o) => [x[i * 9 + o] / 100, x[i * 9 + o + 1] / 100, x[i * 9 + o + 2] / 100]; if (N < 2) continue;
      const A = [], B = [], C = []; for (let i = 0; i < N; i++) { A.push(at(i, 0)); B.push(at(i, 3)); C.push(at(i, 6)); }
      const gap = ch.n ? 9.5 : ch.ca ? 9 : 4.6; let s0 = 0;
      for (let i = 1; i <= N; i++) if (i === N || V.len(V.sub(A[i], A[i - 1])) > gap) { if (i - s0 > 1) (ch.n ? strand : chain)(s0, i); s0 = i; }

      function chain(a, b) {
        const n = b - a, ss = i => ch.s[a + i], P = []; for (let i = 0; i < n; i++) P.push(A[a + i]);
        const flat = (i, k) => i >= 0 && i < n && ss(i) === k;
        for (let h = 0; h < 2; h++) { const Q = P.slice(); for (let i = 1; i < n - 1; i++) if (flat(i, 'E')) Q[i] = V.add(V.mul(P[i], .5), V.mul(V.add(P[i - 1], P[i + 1]), .25)); else if (flat(i, '-')) Q[i] = V.add(V.mul(P[i], .7), V.mul(V.add(P[i - 1], P[i + 1]), .15)); for (let i = 0; i < n; i++) P[i] = Q[i]; }
        const T = P.map((p, i) => V.mul(V.sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]), i && i < n - 1 ? .5 : 1)); let W = []; let last = null;
        for (let i = 0; i < n; i++) { let w = V.sub(B[a + i], A[a + i]); const t = V.unit(T[i]); w = V.unit(V.sub(w, V.mul(t, V.dot(w, t)))); if (last && V.dot(w, last) < 0) w = V.mul(w, -1); W.push(w); last = w; }
        W = W.map((w, i) => flat(i, 'E') || flat(i, '-') ? V.unit(V.add(V.mul(w, 2), V.add(W[Math.max(0, i - 1)], W[Math.min(n - 1, i + 1)]))) : w);
        const kind = i => i < 0 || i >= n - 1 ? '-' : ss(i) === ss(i + 1) ? ss(i) : '-', F = [], c0 = .34 * fat, hw = 1.35 * Math.sqrt(fat), th = .27 * fat, sw = 1.05 * Math.sqrt(fat);
        for (let i = 0; i < n - 1; i++) {
          const k = kind(i), arrow = k === 'E' && kind(i + 1) !== 'E';
          for (let j = 0; j < sub || (i === n - 2 && j === sub); j++) {
            const t = j / sub, t2 = t * t, t3 = t2 * t, p = [0, 1, 2].map(q => (2 * t3 - 3 * t2 + 1) * P[i][q] + (t3 - 2 * t2 + t) * T[i][q] + (3 * t2 - 2 * t3) * P[i + 1][q] + (t3 - t2) * T[i + 1][q]), g = [0, 1, 2].map(q => (6 * t2 - 6 * t) * P[i][q] + (3 * t2 - 4 * t + 1) * T[i][q] + (6 * t - 6 * t2) * P[i + 1][q] + (3 * t2 - 2 * t) * T[i + 1][q]), d0 = V.unit(g);
            let w = V.mix(W[i], W[i + 1], t); w = V.unit(V.sub(w, V.mul(d0, V.dot(w, d0)))); const h = V.cross(d0, w), on = kind(i - 1) === k ? 1 : Math.min(1, t * 2), off = kind(i + 1) === k ? 1 : Math.min(1, (1 - t) * 2), e = Math.min(on, off);
            let wa = c0, hb = c0; if (k === 'H') { wa = c0 + (hw - c0) * e; hb = c0 + (th - c0) * e; } else if (k === 'E') { wa = arrow ? Math.max(.1, (hw * 1.35) * (1 - t)) + .04 : c0 + (sw - c0) * on; hb = th; }
            F.push({ p, w, h, a: wa, b: hb, flat: k !== '-', g: (a + i + t) / N });
          }
        }
        m.sweep(F, sides, ch.c);
      }
      function strand(a, b) { // nucleic acid: a tube through the phosphates and one rung per base
        const n = b - a, P = []; for (let i = 0; i < n; i++) P.push(A[a + i]); const T = P.map((p, i) => V.mul(V.sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]), i && i < n - 1 ? .5 : 1)), F = [], r = .95 * fat; let w = null;
        for (let i = 0; i < n - 1; i++) for (let j = 0; j < sub || (i === n - 2 && j === sub); j++) {
          const t = j / sub, t2 = t * t, t3 = t2 * t, p = [0, 1, 2].map(q => (2 * t3 - 3 * t2 + 1) * P[i][q] + (t3 - 2 * t2 + t) * T[i][q] + (3 * t2 - 2 * t3) * P[i + 1][q] + (t3 - t2) * T[i + 1][q]), d0 = V.unit([0, 1, 2].map(q => (6 * t2 - 6 * t) * P[i][q] + (3 * t2 - 4 * t + 1) * T[i][q] + (6 * t - 6 * t2) * P[i + 1][q] + (3 * t2 - 2 * t) * T[i + 1][q]));
          if (!w) w = V.cross(d0, Math.abs(d0[1]) < .9 ? [0, 1, 0] : [1, 0, 0]); w = V.unit(V.sub(w, V.mul(d0, V.dot(w, d0)))); F.push({ p, w, h: V.cross(d0, w), a: r, b: r, g: (a + i + t) / N });
          if (ch.b !== 0 && j === (sub >> 1)) m.rod(p, C[a + i], .5 * fat, Math.min(8, sides), (ch.b || ch.c + 1) - .0, (a + i + .5) / N);
        }
        m.sweep(F, sides, ch.c);
      }
    }
    for (const [g0, x] of d.tubes || []) { // origami: every duplex is one cylinder, laid down in the order the scaffold runs
      const q = unpack(x), F = []; let w = null; const P = []; for (let i = 0; i < q.length; i += 3) P.push([q[i] / 10, q[i + 1] / 10, q[i + 2] / 10]);
      P.forEach((p, i) => { const t = V.unit(V.sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])); if (!w) w = V.cross(t, Math.abs(t[1]) < .9 ? [0, 1, 0] : [1, 0, 0]); w = V.unit(V.sub(w, V.mul(t, V.dot(w, t)))); F.push({ p, w, h: V.cross(t, w), a: d.r, b: d.r, g: g0 + d.g * i / P.length }); });
      m.sweep(F, 16, 0, 1);
    }
    for (const [c, r, a, b, e] of d.lig || []) m.ball([a / 100, b / 100, e / 100], r, c, .98, (d.lig.length > 900 ? 5 : d.lig.length > 250 ? 6 : 9));
    return m;
  }

  /* ---------- drawing ---------- */
  let gl, cv, P1, P2, fb, tex = [], size = 0;
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 c; uniform mat3 R; uniform float Z; out vec3 vn; out vec2 vc; out float vz;
  void main(){ vec3 q=R*p*Z; vn=R*n; vc=c; vz=q.z; gl_Position=vec4(q.x,-q.y,q.z*.45,1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vn; in vec2 vc; in float vz; uniform float G; uniform vec3 K[12]; layout(location=0) out vec4 o; layout(location=1) out vec4 o2;
  void main(){ if(vc.y>G) discard; vec3 n=normalize(vn); if(n.z>0.) n=-n; int id=int(floor(vc.x+.01))*3; float l=dot(n,normalize(vec3(-.45,-.62,-.64)));
    vec3 a=K[id],b=K[id+1],d=K[id+2]; if(fract(vc.x+.01)>.4){ } vec3 k=l>.80?a:l>.34?b:d; float f=clamp(vz*.5+.5,0.,1.); o=vec4(k,1.); o2=vec4(n*.5+.5,f); }`;
  const VS2 = `#version 300 es
  void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`;
  const FS2 = `#version 300 es
  precision highp float; uniform sampler2D A,B,D; uniform vec3 paper,edge; uniform float w,fade,halo; out vec4 o;
  void main(){ ivec2 p=ivec2(gl_FragCoord.xy),s=textureSize(A,0); vec4 c=texelFetch(A,p,0); float z=texelFetch(D,p,0).r; vec3 n=texelFetch(B,p,0).xyz*2.-1.; float near=0.,rim=0.,cr=0.; int r=int(ceil(w));
    for(int j=-r;j<=r;j++)for(int i=-r;i<=r;i++){ float q=length(vec2(i,j)); if(q>w||q==0.)continue; ivec2 k=clamp(p+ivec2(i,j),ivec2(0),s-1); float e=texelFetch(D,k,0).r; if(z-e>halo) near=max(near,1.-smoothstep(w-1.,w,q)); if(e-z>halo&&q<=w*.6) rim=1.; if(abs(e-z)<halo&&q<=w*.45&&dot(n,texelFetch(B,k,0).xyz*2.-1.)<.35) cr=1.; }
    vec3 k=c.rgb; if(c.a>0.){ float f=texelFetch(B,p,0).a; k=mix(k,edge,max(rim,cr*.0)); k=mix(k,paper,clamp(f,0.,1.)*fade); }
    if(c.a==0.) o=vec4(0.); else o=mix(vec4(k,1.),vec4(paper,1.),near); }`;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  function init() {
    if (gl && !gl.isContextLost()) return gl; cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null; size = 0; cache.clear();
    const prog = (a, b) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); return p; };
    P1 = prog(VS, FS); P2 = prog(VS2, FS2); return gl;
  }
  function target(S) {
    if (size === S) return; size = S; cv.width = cv.height = S; tex.forEach(t => gl.deleteTexture(t)); if (fb) gl.deleteFramebuffer(fb); fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    tex = [[gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.COLOR_ATTACHMENT0], [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.COLOR_ATTACHMENT1], [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.DEPTH_ATTACHMENT]].map(([a, b, c, d]) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, a, S, S, 0, b, c, null); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, d, gl.TEXTURE_2D, t, 0); return t; });
  }
  const cache = new Map();
  const load = id => load[id] || (load[id] = fetch(`mol/${id.split(":")[0]}.json`).then(r => { if (!r.ok) throw Error(id + ' ' + r.status); return r.json(); }).catch(e => { delete load[id]; throw e; }));
  function mesh(id, d) {
    if (cache.has(id)) return cache.get(id); const m = build(d), vao = gl.createVertexArray(); gl.bindVertexArray(vao); const a = gl.createBuffer(), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.i), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); }); gl.bindVertexArray(null);
    const o = { vao, n: m.i.length, a, b }; cache.set(id, o); if (cache.size > 6) { const k = cache.keys().next().value, c = cache.get(k); gl.deleteVertexArray(c.vao); gl.deleteBuffer(c.a); gl.deleteBuffer(c.b); cache.delete(k); } return o;
  }
  // returns a square canvas; yaw and pitch in radians, grow 0..1
  function draw(id, d, px, o = {}) {
    if (!init()) return null; const S = Math.min(2800, Math.round(px * 2)), k = STYLE, m = mesh(id, d); target(S);
    const cy = Math.cos(o.yaw || 0), sy = Math.sin(o.yaw || 0), cp = Math.cos(o.pitch || 0), sp = Math.sin(o.pitch || 0), R = [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy];
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.viewport(0, 0, S, S); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.useProgram(P1); const u = (p, n) => gl.getUniformLocation(p, n); gl.uniformMatrix3fv(u(P1, 'R'), false, R); gl.uniform1f(u(P1, 'Z'), (o.fit || 1) / d.R); gl.uniform1f(u(P1, 'G'), o.grow ?? 1); gl.uniform3fv(u(P1, 'K'), k.tones.flat().flatMap(rgb)); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, S, S); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.useProgram(P2); ['A', 'B', 'D'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.uniform1i(u(P2, n), i); });
    gl.uniform3fv(u(P2, 'paper'), rgb(k.paper)); gl.uniform3fv(u(P2, 'edge'), rgb(k.edge)); gl.uniform1f(u(P2, 'w'), Math.max(1.5, S * k.w)); gl.uniform1f(u(P2, 'fade'), d.fade || k.fade); gl.uniform1f(u(P2, 'halo'), k.halo * .225 * 2 / d.R); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
  }
  // colours: 0 chain, 1 its bases, 2 ink, 3 pale partner; three tones each
  const STYLE = { paper: '#fbf6ec', edge: '#7c1510', w: .0036, fade: .36, halo: 2.2, tones: [['#e2452c', '#cf2e1b', '#a31f12'], ['#ee8b72', '#e57258', '#c9503a'], ['#3b332f', '#221d1a', '#120f0d'], ['#f0c2b0', '#e6ab96', '#d08d77']] };
  return { load, draw, STYLE, build, cache };
})();
