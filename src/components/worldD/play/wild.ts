// Round 9: the plants of the wild and the things that stand about the
// island, redrawn to the farm's standard. Every crown is made of clumps, every
// clump of separate leaves (cells, each its own shade), lit from the upper
// left with a dark rim, so a wood no longer looks like flat green discs.
import { rock } from './marks.ts';
import { QUAY } from './quayside.ts';
import { bluff, drape, SLATE, stones } from './bluff.ts';
import { Px, ramp, WOOD, STEEL, STONE, STRAW, RED, CREAM, BLUE, toCanvas, type Ramp } from './pixel';

const rnd = (a: number, b: number, s = 0) => { let h = (a * 374761393 + b * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export type Spr = { img: HTMLCanvasElement; ox: number; oy: number };
export const sprOf = (p: Px): Spr => {
  const rgba = new Uint8ClampedArray(p.w * p.h * 4);
  p.buf.forEach((v, i) => { if (v >= 0) { rgba[i * 4] = v >> 16; rgba[i * 4 + 1] = (v >> 8) & 255; rgba[i * 4 + 2] = v & 255; rgba[i * 4 + 3] = 255; } });
  return { img: toCanvas({ w: p.w, h: p.h, ox: p.ox, oy: p.oy, rgba }), ox: p.ox, oy: p.oy };
};
type Clump = [number, number, number, number];
/** A crown: clumps back to front, each leaf a cell with its own light. */
export function crown(p: Px, cl: Clump[], R: Ramp, seed: number, cell = 4, flat = 0.75) {
  for (const [ci, [cx, cy, rx, ry]] of cl.entries())
    for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
      // which leaf
      const gx = Math.floor(x / cell), gy = Math.floor(y / (cell * flat)); let b = 1e9, b2 = 1e9, lx = 0, ly = 0, id = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const px = (gx + i + 0.2 + rnd(gx + i, gy + j, seed + ci) * 0.6) * cell, py = (gy + j + 0.2 + rnd(gy + j, gx + i, seed + ci + 5) * 0.6) * cell * flat, d = Math.hypot(x - px, (y - py) / flat); if (d < b) { b2 = b; b = d; lx = px; ly = py; id = rnd(gx + i, gy + j, seed + 9); } else if (d < b2) b2 = d; }
      const u = (lx - cx) / rx, v = (ly - cy) / ry, e = u * u + v * v; if (e > 1) continue;
      const px = (x - cx) / rx, py = (y - cy) / ry, l = -u * 0.55 - v * 0.85 + (id - 0.5) * 0.5 + (y < ly ? 0.14 : -0.1);
      const rim = px * px + py * py > 0.98 || e > 0.86 && py > 0.35;
      p.set(x, y, R[rim ? 0 : b2 - b < 0.7 && l < 0.55 ? (l > 0 ? 1 : 0) : l > 0.62 ? 4 : l > 0.18 ? 3 : l > -0.42 ? 2 : 1]);
    }
}
const BARK = ramp(0x2c1c12, 0x4e3420, 0x755132, 0x9c7248, 0xc89c68), PALE = ramp(0x3a342a, 0x5c5442, 0x857a62, 0xaca084, 0xd6ccac);
function trunk(p: Px, h: number, w: number, R: Ramp, flare: number, lean = 0) {
  for (let y = 0; y <= h; y++) { const t = y / h, f = w * (1 - t * 0.35) + Math.max(0, flare - y) * 0.9, cx = lean * t * t; for (let i = -f / 2; i <= f / 2; i++) { const u = i / (f / 2); p.set(cx + i, -y, Math.abs(u) > 0.86 ? R[0] : (Math.round(i + y * 0.12) % 3 === 0 && rnd(Math.round(i), y >> 2, h) > 0.4) ? R[1] : u < -0.35 ? R[4] : u < 0.2 ? R[3] : R[2]); } }
  for (let x = -w; x <= w; x++) if (rnd(x, 3, h) > 0.4) p.set(x, 1, R[0]);
}
const JG = [ramp(0x0a2620, 0x14463a, 0x1f6b48, 0x3a9656, 0x7cc868), ramp(0x0c2a1c, 0x1a4e30, 0x2c7440, 0x54a04c, 0x9cd468)];

export const WILD: Record<string, (v: number) => Spr> = {
  /** A rainforest giant: grey trunk on buttresses, a crown in storeys. */
  jbig: (v) => {
    const p = new Px(108, 122, 54, 114), R = JG[v % 2];
    trunk(p, 62, 9, PALE, 11, v % 2 ? 3 : -3);
    for (const k of [-1, 1]) { p.leaf(k * 5, 0, k > 0 ? -1.9 : -1.24, 16, 6, PALE); p.line(k * 4, -46, k * 18, -62, PALE[1], 2); }
    for (let k = 0; k < 6; k++) { const x = -28 + k * 11 + rnd(v, k) * 5, n = 10 + rnd(k, v) * 20; for (let y = 0; y < n; y++) { const X = x + Math.sin(y * 0.35 + k) * 1.2; p.set(X, -58 + y, R[1]); if (y % 4 === 1) p.set(X + (y % 8 > 3 ? 1 : -1), -58 + y, R[3]); } }
    const s = v % 2 ? -1 : 1;
    crown(p, [[s * 30, -66, 20, 12], [s * -30, -62, 21, 13], [0, -66, 26, 13], [s * -16, -78, 24, 14], [s * 18, -82, 22, 13], [s * -2, -93, 19, 12]], R, v * 13 + 3, 5);
    for (let k = 0; k < 6; k++) { const a = rnd(v, k + 40) * 46 - 23, b = -94 + rnd(k, v + 3) * 28; p.ball(a, b, 1.6, 1.4, k % 2 ? RED : STRAW, false); }
    return sprOf(p);
  },
  vine: (v) => {
    const p = new Px(82, 98, 41, 92), R = JG[(v + 1) % 2]; trunk(p, 46, 8, BARK, 6, v % 2 ? 4 : -4);
    for (let k = 0; k < 9; k++) { const x = -24 + k * 6 + rnd(k, v) * 3, n = 16 + rnd(k, v, 3) * 24; for (let y = 0; y < n; y++) { const X = x + Math.sin(y * 0.3 + k) * 1.4; p.set(X, -46 + y, R[1]); if (y % 5 === 2) p.leaf(X, -46 + y, k % 2 ? 0.7 : 2.4, 3, 2, R, false); } }
    crown(p, [[-16, -52, 19, 12], [16, -54, 19, 12], [0, -62, 22, 13], [v % 2 ? 6 : -8, -73, 14, 10]], R, v * 7 + 50, 5);
    return sprOf(p);
  },
  /** A coconut palm: ringed, leaning trunk, long split fronds. */
  palm: (v) => {
    const p = new Px(92, 100, 46, 94), s = v % 2 ? 1 : -1, h = 50 + (v % 3) * 5, tx = s * 12, G = ramp(0x173f27, 0x2a6a30, 0x46943a, 0x74bd48, 0xb8e070);
    for (let y = 0; y <= h; y++) { const t = y / h, cx = tx * t * t, w = 5 - t * 1.6 + (y < 5 ? (5 - y) * 0.6 : 0); for (let i = -w / 2; i <= w / 2; i++) { const u = i / (w / 2); p.set(cx + i, -y, Math.abs(u) > 0.8 ? 0x3a2616 : y % 5 === 0 ? 0x6a4a2c : u < -0.2 ? 0xc89c68 : u < 0.3 ? 0xa67c4c : 0x7c5836); } }
    const fr = (a0: number, len: number, back: boolean) => { let x = tx, y = -h, a = a0; const C = back ? [G[0], G[1], G[1], G[2]] : [G[0], G[1], G[2], G[3]]; for (let i = 0; i < len; i++) { x += Math.cos(a); y += Math.sin(a) * 0.9; a += (Math.cos(a) >= 0 ? 1 : -1) * 0.058; const t = i / len, l = 8 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12)); if (i % 2 === 0) for (const d of [-1, 1]) for (let q = 0; q <= l; q++) { const X = x + Math.cos(a + d * 1.05) * q, Y = y + Math.sin(a + d * 1.05) * q + q * q * 0.045; p.set(X, Y + 1, C[0]); p.set(X, Y, C[d < 0 ? 3 : q > l - 2 ? 3 : 2]); } p.set(x, y, back ? G[2] : G[4]); } };
    for (const k of [-3, 3, -1, 1]) fr(-1.57 + k * 0.33, 26, true);
    for (const [a, l] of [[-3, 28], [-0.14, 28], [-2.55, 27], [-0.6, 27], [2.9, 22], [0.25, 22], [-1.75, 20], [-1.2, 20]]) fr(a + (rnd(v, Math.round(l + a * 9)) - 0.5) * 0.2, l, false);
    for (const [a, b] of [[-3, 3], [2, 4], [0, 1]]) p.ball(tx + a, -h + b, 2.8, 2.8, ramp(0x2c1810, 0x54321a, 0x7a4c28, 0xa8743c, 0xd8a868));
    return sprOf(p);
  },
  banana: (v) => {
    const p = new Px(66, 62, 33, 57), G = ramp(0x1a4a24, 0x2c742e, 0x4c9c38, 0x80c448, 0xc4ec78); trunk(p, 18, 6, ramp(0x2c4a1c, 0x4c702c, 0x74983e, 0x9cbe58, 0xc8e088), 3);
    for (const [a, l, w] of [[-2.8, 21, 9], [-0.34, 21, 9], [-2.25, 25, 10], [-0.9, 25, 10], [-1.75, 26, 10], [-1.35, 24, 9], [2.75, 15, 7], [0.38, 15, 7]]) { p.leaf(0, -17, a + (rnd(v, l) - 0.5) * 0.18, l, w, G); for (let q = 5; q < l - 2; q += 5) if (rnd(q, v + l) > 0.4) p.set(Math.cos(a) * q - Math.sin(a) * w * 0.35, -17 + Math.sin(a) * q + Math.cos(a) * w * 0.35, G[0]); }
    if (v % 2) for (let k = 0; k < 7; k++) p.ball(5 + (k % 3) * 2.4, -13 + Math.floor(k / 3) * 3, 1.5, 2.3, STRAW);
    return sprOf(p);
  },
  fern: (v) => {
    const p = new Px(40, 26, 20, 22), G = ramp(0x173f27, 0x245a30, 0x3a8040, 0x62a84c, 0xa4d468);
    for (let k = 0; k < 9; k++) { let a = -1.57 + (k - 4) * 0.36 + (rnd(v, k) - 0.5) * 0.16, x = 0, y = 0; const n = 15 - Math.abs(k - 4); for (let i = 0; i < n; i++) { x += Math.cos(a); y += Math.sin(a) * 0.85; a += (Math.cos(a) >= 0 ? 1 : -1) * 0.07; const l = 3.2 * Math.sin(Math.PI * Math.min(1, i / n + 0.12)); for (let q = 0; q <= l; q++) { p.set(x - Math.sin(a) * q, y + Math.cos(a) * q + 0.4 * q, G[q > l - 1 ? 1 : 2]); p.set(x + Math.sin(a) * q, y - Math.cos(a) * q + 0.4 * q, G[q > l - 1 ? 3 : 2]); } p.set(x, y, G[4]); } }
    return sprOf(p);
  },
  /** Birch: a white, scored trunk and a light, airy crown. */
  birch: (v) => {
    const p = new Px(66, 88, 33, 82), h = 46 + (v % 3) * 4, G = ramp(0x2e5426, 0x4e8030, 0x74a83c, 0xa8d050, 0xdcf08c);
    trunk(p, h, 5, ramp(0x5a564e, 0x9a968a, 0xcac6b8, 0xece8dc, 0xffffff), 3, v % 2 ? 2 : -2);
    for (let y = 3; y < h; y += 4) if (rnd(y, v) > 0.35) p.rect(-2 + rnd(y, v, 2) * 2, -y, 2 + rnd(y, v, 4) * 2, 1, 0x2e2a28);
    for (const k of [-1, 1]) p.line(0, -h + 14, k * 11, -h - 1, 0xb8b4a6, 2);
    crown(p, [[-12, -h + 6, 12, 9], [12, -h + 4, 12, 9], [0, -h, 14, 11], [v % 2 ? 4 : -5, -h - 13, 12, 10]], G, v * 11 + 90, 3);
    return sprOf(p);
  },
  /** Willow: a broad crown letting its withes fall to the water. */
  willow: (v) => {
    const p = new Px(98, 92, 49, 85), G = ramp(0x2c4e2a, 0x4a7636, 0x729e46, 0x9cc45c, 0xd0ec90); trunk(p, 38, 10, BARK, 7, v % 2 ? 4 : -4);
    for (const k of [-1, 1]) p.line(0, -28, k * 18, -46, BARK[2], 3);
    const fall = (n: number, off: number, deep: number) => { for (let k = 0; k < n; k++) { const x0 = -38 + (k * 76) / n + off, l = deep + rnd(k, v, off) * 20 - Math.abs(x0) * 0.1; for (let y = 0; y < l; y++) { const X = x0 * (1 + y * 0.003) + Math.sin(y * 0.18 + k) * 1.1, Y = -52 + Math.abs(x0) * 0.3 + y; p.set(X, Y, G[off ? 2 : 1]); if (y % 3 === 0) p.set(X + (y % 2 ? 1 : -1), Y + 1, G[off ? 3 : 2]); if (y % 7 === 0 && off) p.set(X, Y, G[4]); } } };
    fall(44, 0, 34); crown(p, [[-24, -52, 17, 11], [24, -52, 17, 11], [0, -56, 24, 13], [v % 2 ? 7 : -8, -66, 18, 11]], G, v * 5 + 130, 4); fall(30, 2, 24);
    return sprOf(p);
  },
  shrub: (v) => {
    const p = new Px(34, 26, 17, 22), G = [ramp(0x173f27, 0x2a6a30, 0x46943a, 0x74bd48, 0xb2e070), ramp(0x24461c, 0x426e28, 0x689a38, 0x98c450, 0xd0ec84), ramp(0x12352c, 0x1f5a3c, 0x327a44, 0x559e50, 0x8cc868)][v % 3];
    crown(p, v % 2 ? [[-6, -7, 8, 7], [6, -7, 8, 7], [0, -11, 9, 7]] : [[4, -6, 9, 6], [-5, -9, 9, 8]], G, v * 17 + 7, 3);
    if (v !== 1) for (let k = 0; k < 7; k++) p.ball(-9 + rnd(k, v) * 18, -15 + rnd(v, k) * 11, 1.4, 1.4, v === 0 ? RED : v === 2 ? CREAM : BLUE, false);
    return sprOf(p);
  },
  mushroom: (v) => {
    const p = new Px(28, 22, 14, 18), R = v % 2 ? ramp(0x4a2c18, 0x7c4c28, 0xa87040, 0xd09c60, 0xf4d090) : RED;
    for (const [x, y, s] of [[-6, 0, 1], [5, 1, 0.72], [0, -3, 0.56]]) { p.box(x - 1.5 * s, y - 6 * s, 3 * s + 1, 7 * s, CREAM); p.ball(x, y - 7.5 * s, 5.6 * s, 3.8 * s, R); if (!(v % 2)) for (const [a, b] of [[-2, -9], [2, -8], [0, -7]]) p.set(x + a * s, y + b * s, 0xffffff); }
    return sprOf(p);
  },
};

/** Things that stand about: drawn once each. */
const THING: Record<string, () => Spr> = {
  beehive: () => { const p = new Px(28, 34, 14, 30); for (const x of [-9, 7]) p.box(x, -5, 3, 6, WOOD); p.box(-11, -8, 22, 4, WOOD); for (let i = 0; i < 6; i++) p.ball(0, -10 - i * 3, 9.5 - i * i * 0.2, 2.8, STRAW); p.ball(0, -11, 2.6, 2.2, ramp(0x2a1a0c, 0x2a1a0c, 0x3a2410, 0x3a2410, 0x3a2410)); p.rect(-4, -8, 8, 1, 0xdcae68); return sprOf(p); },
  parasol: () => { const p = new Px(52, 52, 26, 47); p.bar(0, 0, 0, -36, 1.6, CREAM); for (let x = -23; x <= 23; x++) { const h = 15 * Math.sqrt(Math.max(0, 1 - (x / 23.5) ** 2)); for (let y = 0; y <= h; y++) { const s = Math.floor((x + 23) / 7.7) % 2, R = s ? CREAM : RED; p.set(x, -30 - y + Math.abs(Math.sin((x + 23) / 7.7 * Math.PI)) * -2, y > h - 1 ? R[0] : x < -8 ? R[3] : x < 8 ? R[4 - (y < 4 ? 1 : 0)] : R[2]); } } p.ball(0, -46, 1.8, 1.8, STRAW); return sprOf(p); },
  deckchair: () => { const p = new Px(34, 28, 17, 23); p.bar(-10, 0, 10, -8, 1.6, WOOD).bar(10, 0, -8, -10, 1.6, WOOD); for (let i = 0; i < 26; i++) { const t = i / 26, x = 11 - t * 24, y = -7 - (t > 0.45 ? (t - 0.45) * 22 : 0); for (let k = 0; k < 6; k++) p.set(x, y - k, k === 0 || k === 5 ? 0x2a4c9c : i % 6 < 3 ? 0xf4ecd4 : 0x4474d0); } return sprOf(p); },
  playground: () => { const p = new Px(84, 58, 42, 50); /* swing, slide */ p.bar(-38, 0, -30, -36, 2, RED).bar(-22, 0, -30, -36, 2, RED).bar(2, 0, -6, -36, 2, RED).bar(-14, 0, -6, -36, 2, RED).bar(-32, -36, -4, -36, 2.4, STEEL); for (const x of [-25, -15]) p.line(x, -35, x, -10, 0x565a6c).line(x + 6, -35, x + 6, -10, 0x565a6c).box(x - 2, -11, 11, 4, WOOD); for (const x of [12, 22]) p.bar(x, 0, x, -32, 2, WOOD); for (let y = -4; y > -26; y -= 5) p.rect(13, y, 9, 1, 0xdcae68); p.box(9, -28, 17, 5, WOOD); for (let i = 0; i < 18; i++) { const y = -26 + i * 1.42; p.rect(23 + i, y, 3, 1, 0x7a98d8).rect(23 + i, y - 4, 2, 4, 0x4474d0).rect(23 + i, y + 1, 5, 2, 0xc8dcff).set(27 + i, y + 3, 0x141c56); } p.poly([[7, -32], [17, -42], [28, -32]], RED, 2); return sprOf(p); },
  bandstand: () => { const p = new Px(92, 90, 46, 78); for (let y = -22; y <= 4; y++) for (let x = -38; x <= 38; x++) { const e = (x / 38) ** 2 + ((y + 9) / 13) ** 2; if (e <= 1) p.set(x, y - 5, e > 0.94 ? WOOD[0] : (y + 40) % 4 === 0 ? WOOD[1] : WOOD[3]); } for (let x = -38; x <= 38; x++) { const y = -9 + 13 * Math.sqrt(1 - (x / 38.4) ** 2); for (let j = 0; j < 6; j++) p.set(x, y - 5 + j, j === 5 ? STONE[0] : x % 6 === 0 ? STONE[1] : STONE[x < 0 ? 3 : 2]); } p.box(-9, 6, 18, 4, STONE); for (const [x, y] of [[-24, -21], [24, -21], [-34, -8], [33, -8], [-15, 0], [15, 0]]) p.box(x - 1, y - 38, 4, 36, CREAM); for (let x = -33; x < 34; x++) { if (Math.abs(x) < 14) continue; const y = -9 + 11 * Math.sqrt(1 - (x / 36) ** 2); p.set(x, y - 14, CREAM[3]).set(x, y - 13, CREAM[1]); if (x % 4 === 0) for (let j = 0; j < 8; j++) p.set(x, y - 12 + j, CREAM[2]); } for (let j = 0; j < 30; j += 0.4) { const w = 42 * (1 - (j / 30) ** 1.5); for (let x = -w; x <= w; x++) { const s = Math.floor((x / w + 1) * 4), R = s % 2 ? ramp(0x1c4a50, 0x2c6e74, 0x3c8c90, 0x5caaa8, 0x94d4c8) : CREAM; const yy = -38 - j + (1 - (x / w) ** 2) * 6 * (1 - j / 30); p.set(x, yy, Math.abs(x) > w - 1 ? R[0] : j < 2 ? R[1] : x < 0 ? R[3] : R[2]); } } p.ball(0, -70, 2.4, 2.4, STRAW); return sprOf(p); },
  statue: () => { const p = new Px(34, 62, 17, 56); p.box(-13, -7, 26, 8, STONE).box(-10, -18, 20, 12, STONE); p.rect(-6, -14, 12, 5, 0xc89a48).rect(-6, -14, 12, 1, 0xf4d488); const B = ramp(0x243c3c, 0x3c6460, 0x5a8c84, 0x84b4a4, 0xbce0c8); /* a scholar with compasses */ p.poly([[-7, -18], [-5, -34], [5, -34], [7, -18]], B, 2); p.ball(0, -39, 4.4, 5, B); p.rect(-4, -44, 8, 2, B[1]); p.bar(4, -32, 11, -42, 2, B); p.line(11, -42, 8, -52, B[3], 1).line(11, -42, 14, -52, B[1], 1); p.box(-10, -31, 7, 9, B); p.line(-8, -28, -5, -28, B[4]); for (let k = 0; k < 4; k++) p.line(-4 + k * 3, -30, -5 + k * 3.4, -19, B[1]); return sprOf(p); },
  beacon: () => { const p = new Px(26, 58, 13, 52); for (let i = 0; i < 6; i++) p.box(-9 + i * 0.6, -6 - i * 5, 18 - i * 1.2, 6, i % 2 ? CREAM : RED); p.box(-8, -35, 16, 4, STEEL); p.box(-4, -43, 9, 9, STRAW); p.rect(-2, -41, 5, 5, 0xfff6c8); p.poly([[-7, -42], [0, -50], [7, -42]], RED, 2); return sprOf(p); },
  timber: () => { const p = new Px(52, 32, 26, 27); const log = (x: number, y: number) => { p.bar(x - 14, y, x + 14, y, 6, BARK); p.ball(x + 15, y, 3.4, 4, ramp(0x4e3420, 0x9c7248, 0xd0a468, 0xecca90, 0xfff0c8)); p.set(x + 15, y, 0x9c7248); }; for (const x of [-5, 3]) log(x, -4); log(-2, -4); log(-1, -11); log(-3, -18); for (const x of [-20, 21]) p.bar(x, 0, x, -14, 2, WOOD); return sprOf(p); },
  anvil: () => { const p = new Px(30, 26, 15, 22); p.box(-6, -8, 13, 9, BARK); p.poly([[-12, -15], [10, -15], [10, -12], [4, -11], [4, -8], [-4, -8], [-4, -11], [-8, -12]], STEEL, 2); p.line(-11, -15, 9, -15, 0xf0f6ff); p.bar(2, -17, 9, -20, 1.4, WOOD).box(-2, -19, 6, 4, STEEL); return sprOf(p); },
  campfire: () => { const p = new Px(34, 22, 17, 17); for (let a = 0; a < 6.2; a += 0.7) p.ball(Math.cos(a) * 11, -3 + Math.sin(a) * 5, 3, 2.4, STONE); p.bar(-7, -2, 6, -6, 2.6, BARK).bar(7, -2, -6, -6, 2.6, BARK); return sprOf(p); },
  dock: () => { const p = new Px(40, 60, 20, 24); for (let y = -18; y < 28; y++) for (let x = -12; x <= 12; x++) p.set(x, y, Math.abs(x) === 12 ? WOOD[0] : (y + 20) % 5 === 0 ? WOOD[1] : rnd(Math.floor((y + 20) / 5), 1) > 0.5 ? WOOD[3] : x < 0 ? WOOD[3] : WOOD[2]); for (const [x, y] of [[-13, -8], [12, -8], [-13, 22], [12, 22]]) p.box(x - 2, y - 8, 5, 14, WOOD); return sprOf(p); },
  turtle: () => { const p = new Px(32, 20, 16, 16), G = ramp(0x1c3c28, 0x2e6040, 0x4c8c54, 0x7cb86c, 0xbce894), S = ramp(0x3a2c14, 0x6a5424, 0x94783a, 0xbca050, 0xe4d088); for (const [x, y] of [[-8, 0], [8, 0], [-8, -6], [7, -7]]) p.ball(x, y - 1, 3.4, 2, G); p.ball(13, -4, 3.2, 2.8, G); p.set(14, -5, 0x141c14); p.ball(0, -5, 10, 7, S); for (const [x, y] of [[0, -6], [-5, -4], [5, -4], [-3, -9], [3, -9]]) p.ball(x, y, 2.2, 1.7, ramp(S[1], S[1], S[2], S[3], S[4])); return sprOf(p); },
...Object.fromEntries(Object.entries(QUAY).map(([k, f]) => [k, () => sprOf(f())])),
  ...Object.fromEntries([0, 1, 2].map((v) => ['seastack' + (v || ''), () => {
    // a stack left by the sea: leaning slabs in slanting beds, birds' lime and
    // a cap of turf, the swell white about its foot (three of them, none alike)
    const p = new Px(92, 104, 46, 88), T = [
      [{ x: -4, y: -5, w: 30, h: 60, d: 10, green: 0.8, lean: 3 }, { x: 17, y: -3, w: 26, h: 33, d: 9, green: 0.4, lean: -2 }, { x: -20, y: 0, w: 22, h: 20, d: 8 }, { x: 5, y: 4, w: 30, h: 13, d: 9 }],
      [{ x: 9, y: -6, w: 34, h: 45, d: 13, green: 0.9, lean: -3 }, { x: -15, y: -2, w: 26, h: 26, d: 9, green: 0.4 }, { x: 25, y: 2, w: 18, h: 13, d: 7 }, { x: -3, y: 4, w: 22, h: 10, d: 7 }],
      [{ x: -12, y: -4, w: 24, h: 68, d: 8, green: 0.5, lean: 5 }, { x: 14, y: -5, w: 22, h: 48, d: 8, green: 0.6, lean: -3 }, { x: 3, y: 2, w: 40, h: 16, d: 11 }, { x: -27, y: 2, w: 14, h: 9, d: 6 }],
    ][v];
    for (let k = 0; k < 90; k++) { const a = (k / 90) * 6.28, r = 1 + Math.sin(k * 1.7 + v) * 0.05; for (const [q, c] of [[1.06, 0x9cd4e4], [0.98, 0xe8f8ff]] as const) if (Math.sin(k * 0.9 + v * 2) > -0.6) p.set(Math.cos(a) * 38 * r * q, -2 + Math.sin(a) * 11 * r * q, c).set(Math.cos(a) * 38 * r * q + 1, -2 + Math.sin(a) * 11 * r * q, c); }
    bluff(p, T, SLATE, 12 + v * 50, true);
    for (const b of T) for (let x = -b.w / 2 + 2; x < b.w / 2 - 1; x++) { const y = b.y + 1 + Math.round(Math.sin(x / 3 + v)); if (y < -1) continue; p.set(b.x + x, y, 0xe8f8ff); if (rnd(x, v, 3) > 0.4) p.set(b.x + x, y + 1, 0x9cd4e4); }
    return sprOf(p);
  }])),
  ruinpillar: () => { const p = new Px(26, 46, 13, 41), S = ramp(0x3e4438, 0x6a6e5c, 0x969a80, 0xbec0a2, 0xe6e6c8); p.box(-9, -5, 18, 6, S); for (let y = 5; y < 34; y++) for (let x = -6; x <= 5; x++) { if (y > 28 && rnd(x, y) > 0.55) continue; p.set(x, -y, x === -6 || x === 5 ? S[0] : (x + 6) % 3 === 0 ? S[1] : x < -1 ? S[4] : x < 2 ? S[3] : S[2]); if (y % 11 === 0) p.set(x, -y, S[1]); } for (let k = 0; k < 12; k++) p.leaf(4 + Math.sin(k) * 2, -6 - k * 2, k % 2 ? 0.4 : 2.6, 4, 3, ramp(0x1f4a2a, 0x336e38, 0x56944a, 0x86b85c, 0xb8dc80), false); return sprOf(p); },
  // what lies about on the ground, by region (strewn, not on the map)
  stump: () => { const p = new Px(28, 20, 14, 16); for (const k of [-1, 1]) p.leaf(k * 5, -1, k > 0 ? 0.2 : 2.95, 8, 4, BARK); p.box(-7, -9, 15, 10, BARK); p.ball(0, -9, 7.6, 3.6, ramp(0x4e3420, 0xa87848, 0xd8ac70, 0xf0d098, 0xfff2cc)); p.ball(0, -9, 3.6, 1.6, ramp(0xa87848, 0xa87848, 0xd8ac70, 0xd8ac70, 0xf0d098)); return sprOf(p); },
  log: () => { const p = new Px(50, 22, 25, 17); p.bar(-19, -5, 17, -4, 9, BARK); p.ball(18, -4, 4, 5, ramp(0x4e3420, 0xa87848, 0xd8ac70, 0xf0d098, 0xfff2cc)); for (let k = 0; k < 16; k++) { const x = -17 + rnd(k, 2) * 26; p.ball(x, -9 + rnd(k, 3) * 2, 3, 1.6, ramp(0x24572c, 0x37803a, 0x5aa648, 0x8cc85a, 0xc0e47c), false); } return sprOf(p); },
  shells: () => { const p = new Px(26, 14, 13, 10); for (let i = -4; i <= 4; i++) p.line(-5, 0, -5 + i * 1.2, -6 + Math.abs(i) * 0.5, i % 2 ? 0xf8b8a0 : 0xfff0e0); p.ball(6, -2, 3, 2, ramp(0x8a5a4a, 0xc89080, 0xe8b8a0, 0xf8dcc8, 0xffffff)); p.set(6, -2, 0x8a5a4a).set(1, 1, 0xf0e8d8).set(10, 1, 0xe8a890); return sprOf(p); },
  star: () => { const p = new Px(16, 14, 8, 8); for (let k = 0; k < 5; k++) p.leaf(0, 0, -1.57 + k * 1.257, 6, 3.4, ramp(0x7a2c14, 0xc05428, 0xe88040, 0xf8a868, 0xffd8a8)); return sprOf(p); },
  drift: () => { const p = new Px(44, 18, 22, 13), R = ramp(0x4a423a, 0x766c60, 0xa09484, 0xc8bca8, 0xece4d0); p.bar(-17, -1, 14, -4, 4, R).bar(4, -3, 11, -10, 2, R).bar(-8, -2, -13, -8, 1.6, R); return sprOf(p); },
  bones: () => { const p = new Px(40, 26, 20, 22), S = ramp(0x3e4438, 0x6a6e5c, 0x969a80, 0xbec0a2, 0xe6e6c8); p.box(-15, -8, 16, 9, S).box(2, -5, 12, 6, S).box(-9, -14, 11, 7, S); for (let k = 0; k < 9; k++) p.leaf(-12 + k * 3, -7 + (k % 3) * 2, -1 + k * 0.3, 4, 3, ramp(0x1f4a2a, 0x336e38, 0x56944a, 0x86b85c, 0xb8dc80), false); return sprOf(p); },
  ...Object.fromEntries([0, 1, 2].map((v) => ['crag' + (v || ''), () => { const p = new Px(46, 34, 23, 28), R = [ramp(0x33302e, 0x55504a, 0x7c7468, 0xa49a88, 0xcec2a8), ramp(0x33302e, 0x55504a, 0x7c7468, 0xa49a88, 0xcec2a8), ramp(0x2a2a34, 0x4a4a56, 0x6c6a72, 0x928e8e, 0xbcb6ac)][v], b = [[[-3, 13, 19], [10, 7, 9]], [[5, 11, 12], [-9, 8, 8], [0, 5, 4]], [[0, 16, 14]]][v]; for (const [i, [cx, w, h]] of b.entries()) rock(p, cx - w, cx + w, (x) => -h * Math.sqrt(Math.max(0, 1 - ((x - cx) / (w + 0.6)) ** 2)) - 1 + Math.sin(x * 0.9 + i) * 0.8, () => 1, R, 40 + v * 7 + i, 9); if (v !== 1) for (let k = 0; k < 6; k++) p.ball(-9 + rnd(k, v) * 18, -4 - rnd(v, k) * 6, 2.6, 1.3, ramp(0x24572c, 0x37803a, 0x5aa648, 0x8cc85a, 0xc0e47c), false); return sprOf(p); }])),
  // low cushions: a dark round foot, sprigs leaning outwards, the bloom thick on top and lit from the upper left
  heather: () => { const p = new Px(30, 20, 15, 15); for (const [cx, cy, rx, ry, sd] of [[-6, -1, 6, 3, 1], [6, -1, 6.5, 3, 2], [0, 1, 7.5, 3.4, 3]] as const) { for (let y = -9; y <= 4; y++) for (let x = -9; x <= 9; x++) { const u = x / rx, low = y > 0 ? y / ry : y / (ry * 2.1), d = u * u + low * low, n = rnd(x + sd * 31 + 40, y + 40); if (d > 1 - n * 0.22) continue; const top = -low + 0.35 * -u + (n - 0.5) * 0.9; p.set(cx + x, cy + y, low > 0.45 ? (n > 0.5 ? 0x33502c : 0x3f6034) : top > 0.75 ? (n > 0.6 ? 0xe8b4e2 : 0xcf8ccb) : top > 0.05 ? (n > 0.82 ? 0x5a7a40 : 0xa75fae) : n > 0.62 ? 0x7c4288 : 0x4c6a34); } } return sprOf(p); },
  ...Object.fromEntries((['poppy', 'daisy', 'bell', 'gold'] as const).map((n, i) => [n, () => { const p = new Px(30, 20, 15, 17), C = [[0xf06a44, 0xd83a2c, 0x5c1018], [0xffffff, 0xe8e4f0, 0xfad84c], [0xa8c0ff, 0x6a80e0, 0x3a4cb0], [0xffe870, 0xf0b428, 0xb06a10]][i]; for (let k = 0; k < 9; k++) { const x = -11 + k * 2.6 + rnd(k, i) * 2, h = 5 + rnd(k, i, 2) * 7; p.line(x, 1, x, -h, 0x37803a); p.set(x - 1, -h * 0.4, 0x5aa648).set(x + 1, -h * 0.55, 0x74bd48); if (k % 3 === 2) continue; p.rect(x - 1, -h - 1, 3, 2, C[1]).rect(x - 1, -h - 2, 2, 1, C[0]).set(x, -h, C[2]); } return sprOf(p); }])),
  reeds: () => { const p = new Px(30, 34, 15, 30), G = ramp(0x1f4a2a, 0x2e6a34, 0x4a8e3c, 0x7cb850, 0xb8dc80); for (let k = 0; k < 9; k++) { const x = -9 + k * 2.2, h = 14 + rnd(k, 5) * 12; p.leaf(x, 0, -1.57 + (k - 4) * 0.07, h, 3, G); if (k % 3 === 1) { p.line(x, -h + 4, x, -h - 4, G[2]); p.bar(x, -h - 1, x, -h - 6, 2, BARK); } } return sprOf(p); },
};
const made = new Map<string, Spr>();
export function thing(k: string): Spr | null {
  if (!THING[k]) return null;
  if (!made.has(k)) made.set(k, THING[k]());
  return made.get(k)!;
}

/** A cascade: rock shoulders either side and water in moving threads. Twelve
 * frames, drawn once. */
export function cascade(w: number, h: number, seed: number): { img: HTMLCanvasElement; ox: number; oy: number }[] {
  const out: Spr[] = [], hw = w / 2, S = 34;
  const base = new Px(w + S * 2 + 8, h + 34, w / 2 + S + 4, h + 16);
  // the shoulders: tall broken blocks that lean in on the water and step down
  // and away from it into the cliff, turf on their tops, boulders in the spray
  for (const s of [-1, 1]) {
    const e = s * hw, q = rnd(seed, s + 3), sd = seed * 17 + s * 5;
    bluff(base, [
      { x: e + s * 9, y: -h * 0.42, w: 26, h: h * 0.62 + 5, d: 8, green: 0.95 }, { x: e + s * 23, y: -h * (0.2 + q * 0.12), w: 24, h: h * (0.62 + q * 0.12), d: 8, green: 0.9 },
      { x: e + s * 7, y: 0, w: 18, h: h * (0.55 + q * 0.16), d: 7, green: 0.35, lean: -s * 2 }, { x: e + s * 21, y: 2, w: 20, h: h * (0.3 + q * 0.14) + 4, d: 7, green: 0.7 }, { x: e + s * 34, y: 1, w: 13, h: h * 0.2 + 4, d: 5, green: 0.8 },
    ], SLATE, sd);
    drape(base, Math.round(Math.min(e + s * 2, e + s * 32)), Math.round(Math.max(e + s * 2, e + s * 32)), (x) => -h - 5 + Math.max(0, Math.abs(x) - hw) * (0.2 + q * 0.2), sd, 6);
    stones(base, [[e + s * 3, 6, 5], [e + s * 14, 8, 4], [e - s * 3, 9, 3], [e + s * 26, 6, 3]], SLATE, sd);
  }
  const W = [0xe8f8ff, 0xbfe6f2, 0x86c8e0, 0x4f9cc4, 0x3a80ac];
  for (let f = 0; f < 12; f++) {
    const p = new Px(base.w, base.h, base.ox, base.oy); p.buf.set(base.buf);
    for (let x = -Math.floor(hw) + 2; x <= hw - 2; x++) {
      const lip = -h - 6 + Math.round(Math.abs(Math.sin(x * 0.7 + seed)) * 2), ph = Math.floor(rnd(x, 5, seed) * 24);
      for (let y = lip; y <= 3; y++) { const k = (y + 240 - f * 2 - ph) % 24, e = Math.abs(x) > hw - 4; let c = k < 3 ? 0 : k < 8 ? 1 : k < 15 ? 2 : 3; if (rnd(x >> 1, 9, seed) > 0.7) c = Math.max(0, c - 1); if (e) c = Math.min(4, c + 1); if (y < lip + 3) c = 2; p.set(x, y, W[c]); }
    }
    for (let i = 0; i < w * 1.6; i++) { const a = rnd(i, f % 6, seed) * (w + 6) - hw - 3, b = rnd(f % 4, i, seed) * 8; p.set(a, 1 + b, i % 3 ? 0xffffff : 0xcfeef8); p.set(a + 1, 1 + b, 0xe8f8ff); }
    out.push(sprOf(p));
  }
  return out;
}
