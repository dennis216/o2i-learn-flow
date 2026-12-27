// A small pixel drawing kit for the round-9 crops, trees, icons and tools:
// every shape is drawn with a five-step ramp (dark rim .. highlight), lit
// from the upper left like the buildings, and keeps its own dark rim, so
// overlapping leaves and fruit stay readable at the 2x camera.
export type Ramp = readonly [number, number, number, number, number];
export type Img = { w: number; h: number; ox: number; oy: number; rgba: Uint8ClampedArray };
export const ramp = (...c: number[]) => c as unknown as Ramp;

export const GREEN = ramp(0x173f27, 0x2a6a30, 0x46943a, 0x74bd48, 0xb2e070);
export const DEEP = ramp(0x12352c, 0x1f5a3c, 0x327a44, 0x559e50, 0x8cc868);
export const BLUEGREEN = ramp(0x17403c, 0x2c6a5a, 0x4a9078, 0x7ab898, 0xb8e2bc);
export const OLIVE = ramp(0x34401c, 0x5a6a26, 0x86963a, 0xb2bc50, 0xdce284);
export const RED = ramp(0x5c1018, 0xa81e24, 0xd83a2c, 0xf06a44, 0xffb48c);
export const ORANGE = ramp(0x6a2c0c, 0xb4541a, 0xe07c22, 0xf8a63a, 0xffd884);
export const YELLOW = ramp(0x6e4a0e, 0xb8861c, 0xe6b42a, 0xfad84c, 0xfff2a4);
export const PURPLE = ramp(0x2c1448, 0x522878, 0x7a42a8, 0xa468d0, 0xd8a8f0);
export const BLUE = ramp(0x141c56, 0x2a3c9c, 0x4460d0, 0x7090f0, 0xb8d0ff);
export const PINK = ramp(0x6a1c40, 0xb03c6c, 0xe06a94, 0xf89cb8, 0xffd4e0);
export const CREAM = ramp(0x7a6a50, 0xb8a888, 0xdcd0b0, 0xf4ecd4, 0xffffff);
export const WOOD = ramp(0x3a2012, 0x64381c, 0x8c5528, 0xb47a3c, 0xdcae68);
export const STEEL = ramp(0x2c2e3a, 0x565a6c, 0x868ca0, 0xb8c0d0, 0xf0f6ff);
export const STONE = ramp(0x343440, 0x5c5c68, 0x86868e, 0xb0b0b2, 0xdcdcd8);
export const EARTH = ramp(0x3a2416, 0x5c3a20, 0x805430, 0xa87644, 0xd0a06a);
export const STRAW = ramp(0x5e4418, 0x9a7428, 0xcca03c, 0xecca5e, 0xfff0a8);

export class Px {
  buf: Int32Array;
  w: number; h: number; ox: number; oy: number;
  constructor(w: number, h: number, ox = 0, oy = 0) {
    this.w = w; this.h = h; this.ox = ox; this.oy = oy;
    this.buf = new Int32Array(w * h).fill(-1);
  }
  set(x: number, y: number, c: number) {
    x = Math.round(x + this.ox);
    y = Math.round(y + this.oy);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.buf[y * this.w + x] = c;
    return this;
  }
  get(x: number, y: number) {
    x = Math.round(x + this.ox);
    y = Math.round(y + this.oy);
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.buf[y * this.w + x] : -1;
  }
  rect(x: number, y: number, w: number, h: number, c: number) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    return this;
  }
  /** A box with a lit top/left edge and a dark rim. */
  box(x: number, y: number, w: number, h: number, r: Ramp) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const rim = i === 0 || j === 0 || i === w - 1 || j === h - 1;
        this.set(x + i, y + j, rim ? r[0] : j === 1 ? r[4] : i === 1 ? r[3] : j === h - 2 || i === w - 2 ? r[1] : r[2]);
      }
    return this;
  }
  /** An egg or ball: lit upper left, dark rim. */
  ball(cx: number, cy: number, rx: number, ry: number, r: Ramp, rim = true) {
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++)
      for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const u = (x - cx) / rx, v = (y - cy) / ry, d = u * u + v * v;
        if (d > 1) continue;
        const e = ((Math.abs(x - cx) + 0.9) / rx) ** 2 * Math.sign(1) + ((Math.abs(y - cy)) / ry) ** 2 > 1 || (Math.abs(u)) ** 2 + ((Math.abs(y - cy) + 0.9) / ry) ** 2 > 1;
        const l = -u * 0.62 - v * 0.78;
        this.set(x, y, rim && e ? r[0] : l > 0.62 && d < 0.75 ? r[4] : l > 0.18 ? r[3] : l > -0.38 ? r[2] : r[1]);
      }
    return this;
  }
  /** A pointed leaf from (x, y), `ang` radians (0 right, -pi/2 up). */
  leaf(x: number, y: number, ang: number, len: number, wid: number, r: Ramp, rim = true) {
    const c = Math.cos(ang), s = Math.sin(ang), R = Math.ceil(len + 2);
    const at = (px: number, py: number) => {
      const u = (px * c + py * s) / len, v = -px * s + py * c;
      if (u < -0.02 || u > 1.02) return null;
      return [u, v, (wid / 2) * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u)) ** 0.75), 0.8) + 0.35];
    };
    if (rim)
      for (let j = -R; j <= R; j++)
        for (let i = -R; i <= R; i++) {
          const a = at(i, j);
          if (a && Math.abs(a[1]) > a[2]) continue;
          if (!a) continue;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const n = at(i + dx, j + dy);
            if (!n || Math.abs(n[1]) > n[2]) this.set(x + i + dx, y + j + dy, r[0]);
          }
        }
    for (let j = -R; j <= R; j++)
      for (let i = -R; i <= R; i++) {
        const a = at(i, j);
        if (!a || Math.abs(a[1]) > a[2]) continue;
        const [u, v] = a;
        // the half facing the upper left is lit; a mid rib; a bright tip
        const lit = v * s * 0.8 - v * c * 0.6 > 0;
        const k = u > 0.78 ? 4 : Math.abs(v) < 0.5 && wid > 3 ? 1 : lit ? 3 : 2;
        this.set(x + i, y + j, r[k]);
      }
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number, w = 1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
      for (let k = 0; k < w; k++) this.set(x + k, y, c);
    }
    return this;
  }
  /** A round bar (a handle, a stalk): dark, mid, light across. */
  bar(x0: number, y0: number, x1: number, y1: number, w: number, r: Ramp) {
    const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l;
    const sg = nx * -0.6 + ny * -0.8 > 0 ? 1 : -1;
    for (let t = 0; t <= l; t += 0.4)
      for (let s = -w / 2 - 0.9; s <= w / 2 + 0.9; s += 0.4) {
        const e = Math.abs(s) > w / 2;
        const X = x0 + ((x1 - x0) * t) / l + nx * s, Y = y0 + ((y1 - y0) * t) / l + ny * s;
        if (e) { if (this.get(X, Y) < 0) this.set(X, Y, r[0]); }
        else this.set(X, Y, s * sg > w * 0.15 ? r[4] : s * sg > -w * 0.2 ? r[3] : r[1]);
      }
    return this;
  }
  /** A filled polygon with flat shade and rim. */
  poly(pts: [number, number][], r: Ramp, k = 2) {
    const inside = (x: number, y: number) => {
      let c = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++)
      for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
        if (!inside(x + 0.5, y + 0.5)) continue;
        const o = [[-1, 0], [0, -1], [1, 0], [0, 1]].map(([a, b]) => !inside(x + a + 0.5, y + b + 0.5));
        this.set(x, y, o[0] || o[1] || o[2] || o[3] ? r[0] : !inside(x - 1.5, y + 0.5) || !inside(x + 0.5, y - 1.5) ? r[Math.min(4, k + 2)] : r[k]);
      }
    return this;
  }
  /** A dark line round the whole silhouette. */
  outline(c: number) {
    const src = this.buf.slice();
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (src[y * this.w + x] >= 0) continue;
        if ((x > 0 && src[y * this.w + x - 1] >= 0) || (x < this.w - 1 && src[y * this.w + x + 1] >= 0) || (y > 0 && src[(y - 1) * this.w + x] >= 0) || (y < this.h - 1 && src[(y + 1) * this.w + x] >= 0)) this.buf[y * this.w + x] = c;
      }
    return this;
  }
  /** Bend the upper part sideways: rows above `from` shift, the top most. */
  sway(d: number, from = -4) {
    if (!d) return this;
    const src = this.buf.slice();
    this.buf.fill(-1);
    for (let y = 0; y < this.h; y++) {
      const up = from - (y - this.oy), s = up <= 0 ? 0 : Math.round(d * Math.min(1.5, up / 14 + 0.45));
      for (let x = 0; x < this.w; x++) {
        const v = src[y * this.w + x];
        if (v >= 0 && x + s >= 0 && x + s < this.w) this.buf[y * this.w + x + s] = v;
      }
    }
    return this;
  }
  img(): Img {
    const rgba = new Uint8ClampedArray(this.w * this.h * 4);
    this.buf.forEach((v, i) => {
      if (v < 0) return;
      rgba[i * 4] = v >> 16; rgba[i * 4 + 1] = (v >> 8) & 255; rgba[i * 4 + 2] = v & 255; rgba[i * 4 + 3] = 255;
    });
    return { w: this.w, h: this.h, ox: this.ox, oy: this.oy, rgba };
  }
}
export function toCanvas(a: Img) {
  const c = document.createElement('canvas');
  c.width = a.w;
  c.height = a.h;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(a.rgba), a.w, a.h), 0, 0);
  return c;
}
export const rnd = (seed: number) => {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
};
