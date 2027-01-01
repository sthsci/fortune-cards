// A small MP4 writer. The browser's own encoder makes the H.264 pictures; this puts them in a file with the index first,
// which is what Instagram, WhatsApp, Reddit and the rest expect. No sound track.
'use strict';
class Film {
  // the first H.264 profile this browser can write at this size, or null
  static async find(width, height, framerate, bitrate) {
    if (!window.VideoEncoder) return null;
    for (const codec of ['avc1.42E028', 'avc1.4D0028', 'avc1.640028']) { const c = { codec, width, height, framerate, bitrate, avc: { format: 'avc' } }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) return c; } catch { } }
    return null;
  }
  constructor(c) {
    this.c = c; this.n = 0; this.s = []; const ch = new MessageChannel(); this.rest = () => new Promise(r => { ch.port1.onmessage = r; ch.port2.postMessage(0); });
    this.enc = new VideoEncoder({
      output: (b, m) => { const D = m?.decoderConfig, x = D?.description; if (x) { this.avcC = new Uint8Array(ArrayBuffer.isView(x) ? x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength) : x.slice(0)); this.col = D.colorSpace; } const d = new Uint8Array(b.byteLength); b.copyTo(d); if (this.s.length && b.timestamp <= this.s[this.s.length - 1].t) this.bad = Error('frames out of order'); this.s.push({ d, key: b.type === 'key', t: b.timestamp }); },
      error: e => { this.bad = e; },
    }); this.enc.configure(c);
  }
  async add(cv) { // one frame; every two seconds a whole picture, so the film can be scrubbed
    if (this.bad) throw this.bad; const F = this.c.framerate, f = new VideoFrame(cv, { timestamp: Math.round(this.n * 1e6 / F), duration: Math.round(1e6 / F) });
    this.enc.encode(f, { keyFrame: this.n % (F * 2) === 0 }); f.close(); this.n++; do await this.rest(); while (this.enc.encodeQueueSize > 4 && !this.bad);
  }
  drop() { if (this.enc.state !== 'closed') this.enc.close(); }
  async end() {
    await this.enc.flush(); this.drop(); if (this.bad) throw this.bad; if (!this.avcC || this.s.length !== this.n) throw Error('film incomplete');
    const { width: w, height: h, framerate: F } = this.c, N = this.n, U = 512, T = F * U, L = N * U;
    const u8 = (...a) => new Uint8Array(a), u16 = (...a) => { const b = new DataView(new ArrayBuffer(a.length * 2)); a.forEach((v, i) => b.setUint16(i * 2, v)); return new Uint8Array(b.buffer); }, u32 = (...a) => { const b = new DataView(new ArrayBuffer(a.length * 4)); a.forEach((v, i) => b.setUint32(i * 4, v)); return new Uint8Array(b.buffer); }, str = s => u8(...[...s].map(c => c.charCodeAt(0)));
    const join = p => { const o = new Uint8Array(p.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; }, box = (t, ...p) => { const b = join(p); return join([u32(b.length + 8), str(t), b]); };
    const M = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000), q = this.col, code = { bt709: 1, bt470bg: 5, smpte170m: 6, 'iec61966-2-1': 13, rgb: 0 };
    const colr = q?.matrix && q.matrix !== 'rgb' ? [box('colr', str('nclx'), u16(code[q.primaries] ?? 2, code[q.transfer] ?? 2, code[q.matrix] ?? 2), u8(q.fullRange ? 128 : 0))] : [];
    const keys = this.s.flatMap((x, i) => x.key ? [i + 1] : []), head = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41'));
    const moov = at => box('moov', box('mvhd', u32(0, 0, 0, T, L, 0x10000, 0x1000000, 0, 0), M, u32(0, 0, 0, 0, 0, 0, 2)),
      box('trak', box('tkhd', u32(3, 0, 0, 1, 0, L, 0, 0, 0, 0), M, u32(w * 65536, h * 65536)),
        box('mdia', box('mdhd', u32(0, 0, 0, T, L), u16(0x55C4, 0)), box('hdlr', u32(0, 0), str('vide'), u32(0, 0, 0), str('Video\0')),
          box('minf', box('vmhd', u32(1, 0, 0)), box('dinf', box('dref', u32(0, 1), box('url ', u32(1)))),
            box('stbl', box('stsd', u32(0, 1), box('avc1', u16(0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, w, h), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xFFFF), box('avcC', this.avcC), ...colr)),
              box('stts', u32(0, 1, N, U)), box('stss', u32(0, keys.length, ...keys)), box('stsc', u32(0, 1, 1, N, 1)), box('stsz', u32(0, 0, N, ...this.s.map(x => x.d.length))), box('stco', u32(0, 1, at)))))));
    const size = this.s.reduce((a, x) => a + x.d.length, 0), at = head.length + moov(0).length + 8;
    return new Blob([head, moov(at), u32(size + 8), str('mdat'), ...this.s.map(x => x.d)], { type: 'video/mp4' });
  }
}
