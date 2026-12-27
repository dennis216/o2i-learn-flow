// Round 9 crops: twelve plants, each with its own way of growing from seed
// to harvest. They stand straight in the tilled bed (no heap of earth under
// each plant). Stages: 0 seed, 1 sprout, 2 seedling, 3 growing,
// 4 flowering or setting fruit, 5 ripe, 6 picked and growing again (or the
// stubble), 7 withered.
import { BLUE, BLUEGREEN, CREAM, DEEP, EARTH, GREEN, OLIVE, ORANGE, PINK, PURPLE, Px, RED, STRAW, WOOD, YELLOW, ramp, rnd, type Img, type Ramp } from './pixel.ts';

export type Crop = 'carrot' | 'potato' | 'tomato' | 'corn' | 'strawberry' | 'pumpkin' | 'cabbage' | 'wheat' | 'sunflower' | 'blueberry' | 'grape' | 'tulip';
export const CROP_LIST: Crop[] = ['carrot', 'potato', 'tomato', 'corn', 'strawberry', 'pumpkin', 'cabbage', 'wheat', 'sunflower', 'blueberry', 'grape', 'tulip'];
/** Crops tall enough to hide a walker. */
export const TALL: Partial<Record<Crop, number>> = { corn: 3, sunflower: 3, tomato: 4, grape: 2, wheat: 5 };
const W = 32, H = 48, OX = 16, OY = 44;
const UP = -Math.PI / 2;
const DEAD = ramp(0x3a2a18, 0x5c4626, 0x7e6438, 0xa08650, 0xc0a874);

function seedsOf(p: Px, c: number, dark: number) {
  for (const [x, y] of [[-4, -3], [0, -1], [4, -4], [-1, -6], [3, 0]]) p.set(x, y, c).set(x + 1, y, dark).set(x, y + 1, dark);
}
function sprout(p: Px, r: Ramp, wide = 3.4) {
  p.line(0, 0, 0, -3, r[1]);
  p.leaf(0, -3, UP - 1.0, wide + 1, 2.6, r).leaf(0, -3, UP + 1.0, wide + 1, 2.6, r);
}
/** A clump: leaves fanned from the foot, back ones first and darker. */
function fan(p: Px, n: number, len: number, wid: number, r: Ramp, spread = 1.25, y = 0) {
  const back = [r[0], r[0], r[1], r[2], r[3]] as unknown as Ramp;
  const L = Array.from({ length: n }, (_, i) => (n === 1 ? 0 : (i / (n - 1)) * 2 - 1)).sort((a, b) => Math.abs(a) - Math.abs(b));
  for (const k of L) p.leaf(k * 1.6, y - 1, UP + k * spread * 0.8, len * (1.12 - Math.abs(k) * 0.12), wid, back);
  for (const k of L.slice(0, Math.max(2, n - 1))) p.leaf(k * 1.4, y, UP + k * spread, len * (0.82 + Math.abs(k) * 0.1), wid, r);
}
/** A leafy bush: small leaves over a rounded body. */
function bush(p: Px, rx: number, ry: number, cy: number, r: Ramp, seed: number, size = 4) {
  const R = rnd(seed);
  p.ball(0, cy, rx, ry, [r[0], r[0], r[1], r[1], r[2]] as unknown as Ramp);
  for (let row = 0; row < 4; row++) {
    const v = -0.8 + row * 0.5, n = Math.round(rx * Math.sqrt(1 - Math.min(0.9, v * v)) * 0.62) + 1;
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
      const x = u * rx * Math.sqrt(1 - Math.min(0.86, v * v)) * 0.8 + (R() - 0.5) * 1.6, y = cy + v * ry * 0.85 + (R() - 0.5);
      p.leaf(x, y, UP + u * 1.25 + (R() - 0.5) * 0.5, size + R() * 1.2, 3, row > 2 ? ([r[0], r[1], r[1], r[2], r[3]] as unknown as Ramp) : r);
    }
  }
}
const berries = (p: Px, at: [number, number][], rad: number, r: Ramp) => at.forEach(([x, y]) => p.ball(x, y, rad, rad, r));
function blossom(p: Px, x: number, y: number, petal: number, heart: number) {
  p.set(x - 1, y, petal).set(x + 1, y, petal).set(x, y - 1, petal).set(x, y + 1, petal).set(x, y, heart);
}

type Draw = (p: Px, s: number, v: number) => void;
// Round 16: a tile is sixteen pixels. A plant keeps to about thirteen and
// stands on its stem, so the earth shows round its foot, between the plants
// of a row and between the rows. No two stand alike: v turns and stretches
// the leaves a little.
let turn = 0, big = 1;
/** A feathered frond: a rib with short leaflets each side, light through it. */
function frond(p: Px, k: number, len: number, y0: number, r: Ramp) {
  const a = UP + k * 0.5 + turn;
  for (let t = 0; t <= len; t++) {
    const x = Math.cos(a) * t + k * t * t * 0.022, y = y0 + Math.sin(a) * t + t * t * Math.abs(k) * 0.02, w = t < 3 || t > len - 1 ? 0 : t % 2 ? 1 : t > len * 0.35 && t < len * 0.85 ? 2 : 1;
    for (let d = 1; d <= w; d++) p.set(x - d, y - d * 0.6, d === w ? r[4] : r[3]).set(x + d, y - d * 0.6, r[2]);
    p.set(x, y, t > len - 2 ? r[4] : t < 3 ? r[0] : r[1]);
  }
}
const DRAW: Record<Crop, Draw> = {
  carrot(p, s) {
    if (s === 0) return seedsOf(p, 0xd8b070, 0x7a5030);
    if (s === 1) return void p.line(0, 0, 0, -2, GREEN[1]).line(-1, -3, -3, -5, GREEN[3]).line(1, -3, 3, -5, GREEN[2]).set(-3, -5, GREEN[4]);
    if (s === 6) return;
    const L = [0, 0, 5, 8, 10, 11][s] * big, K = s === 2 ? [-0.8, 0.8, 0] : [-1.15, 1.1, -0.6, 0.6, 0];
    if (s >= 4) { const f = s === 5; p.ball(0, 0, f ? 3.2 : 2.2, f ? 2.6 : 1.6, ORANGE); if (f) p.line(-1, 0, 1, 0, ORANGE[1]).set(-1, -1, ORANGE[4]); }
    for (const k of K) frond(p, k, L * (1 - Math.abs(k) * 0.14), s >= 4 ? -2 : 0, GREEN);
  },
  potato(p, s) {
    if (s === 0) return seedsOf(p, 0xc89a60, 0x6a4424);
    if (s === 1) return sprout(p, DEEP, 2.2);
    if (s === 2) return fan(p, 3, 5.4 * big, 3.6, DEEP, 1.0);
    if (s === 6) return;
    p.line(-2, 0, -3, -4, DEEP[0]).line(2, 0, 3, -4, DEEP[0]).line(0, 0, 0, -4, DEEP[1]);
    bush(p, s === 3 ? 5 : 6, s === 3 ? 3.4 : 4.2, s === 3 ? -6 : -7, s === 5 ? OLIVE : DEEP, 5 + Math.round(big * 20), 3.2);
    if (s === 4) for (const [x, y] of [[-3, -11], [2, -12]]) blossom(p, x, y, 0xf4ecff, 0xf0c040);
    if (s === 5) { p.ball(-4, 0, 2.5, 2, EARTH); p.ball(4, 0, 2.3, 1.9, EARTH); p.ball(0, 1, 2.8, 2.1, EARTH); }
  },
  tomato(p, s) {
    if (s === 0) return seedsOf(p, 0xe8d8a0, 0x8a6a40);
    if (s === 1) return sprout(p, GREEN, 2.4);
    if (s === 2) return fan(p, 3, 6 * big, 3.4, GREEN, 0.95);
    const top = s === 3 ? -16 : -23;
    p.bar(3, 1, 3, top - 3, 1, WOOD);
    p.line(0, 0, 2, top + 3, GREEN[1]);
    const N = s === 3 ? 3 : 5;
    for (let i = 0; i < N; i++) {
      const y = -6 - i * ((-top - 7) / N), L = (5.8 - i * 0.35) * big;
      p.leaf(1, y, UP - 1.2 + turn, L, 3.4, GREEN).leaf(1, y - 2, UP + 1.2 + turn, L, 3.4, GREEN);
    }
    p.leaf(2, top + 4, UP - 0.3, 4, 3, GREEN);
    if (s === 4) { for (const [x, y] of [[-3, -18], [4, -14]]) blossom(p, x, y, 0xffe05a, 0xc88a1c); berries(p, [[3, -8], [-2, -12]], 1.6, GREEN); }
    if (s === 5) berries(p, [[-3, -7], [4, -9], [-3, -14], [4, -17], [0, -20]], 2.2, RED);
  },
  corn(p, s) {
    if (s === 0) return seedsOf(p, 0xf4cc50, 0xa87820);
    if (s === 1) return void p.leaf(0, 0, UP - 0.3, 6, 2, GREEN);
    if (s === 2) return void p.leaf(0, 0, UP - 0.6 + turn, 8, 2.4, GREEN).leaf(0, 0, UP + 0.6 + turn, 8, 2.4, GREEN).leaf(0, 0, UP, 10, 2.4, GREEN);
    const top = s === 3 ? -19 : s === 6 ? -22 : -31;
    p.bar(0, 1, 0, top, 1.2, GREEN);
    const N = s === 3 ? 3 : 5;
    for (let i = 0; i < N; i++) {
      const y = -5 - i * ((-top - 8) / N), d = i % 2 ? 1 : -1, len = (7.6 - i * 0.4) * big;
      // each blade rises, then bends over
      p.leaf(d * 0.5, y, UP + d * 0.75, len * 0.66, 2.4, GREEN);
      p.leaf(d * (0.5 + Math.sin(0.75) * len * 0.56), y - Math.cos(0.75) * len * 0.56, UP + d * 2, len * 0.6, 2.2, GREEN);
    }
    p.leaf(0, top + 4, UP - 0.25, 7, 2.4, GREEN).leaf(0, top + 4, UP + 0.3, 6, 2.4, GREEN);
    if (s >= 4) for (const k of [-0.6, 0, 0.6]) p.line(0, top + 1, k * 5, top - 5, s === 6 ? STRAW[1] : STRAW[3]);
    if (s === 4) { p.ball(3, -15, 1.5, 3, GREEN); p.line(4, -19, 5, -20, 0xf0a0a0); }
    if (s === 5)
      for (const [x, y, d] of [[3.6, -12, 1], [-3.2, -18, -1]] as const) {
        p.ball(x, y, 2.4, 4.4, YELLOW);
        for (let j = -2; j <= 2; j += 2) p.set(x, y + j, YELLOW[1]);
        p.leaf(x - d * 0.6, y + 5, UP - d * 0.3, 6, 2.4, GREEN);
        p.line(x, y - 5, x + d, y - 6, 0xc8743c);
      }
  },
  strawberry(p, s) {
    if (s === 0) return seedsOf(p, 0xe8c060, 0x8a5a24);
    if (s === 1) return sprout(p, GREEN, 2);
    // three broad leaflets on each stalk, low over the earth
    const tri = (x: number, y: number, a: number, L: number) => { p.line(0, 0, x, y, GREEN[0]); for (const k of [-0.95, 0.95, 0]) p.leaf(x, y, a + k, L, 2.8, GREEN); };
    tri(0, -4, UP + turn, (s === 2 ? 3 : 4) * big);
    if (s >= 2) { tri(-3, -2, UP - 0.9, (s === 2 ? 2.6 : 3.6) * big); tri(3, -2, UP + 0.9, (s === 2 ? 2.6 : 3.6) * big); }
    if (s === 4) for (const [x, y] of [[-3, -6], [3, -7]]) blossom(p, x, y, 0xffffff, 0xf0c040);
    if (s === 5)
      for (const [x, y] of [[-4, 0], [1, 1], [5, -1]]) {
        p.ball(x, y, 2, 2.5, RED).set(x - 1, y, YELLOW[4]).set(x, y + 1, YELLOW[3]);
        p.set(x - 1, y - 2, GREEN[3]).set(x, y - 3, GREEN[4]).set(x + 1, y - 2, GREEN[2]);
      }
  },
  pumpkin(p, s) {
    if (s === 0) return seedsOf(p, 0xf4ecd0, 0x9a8a60);
    if (s === 1) return sprout(p, GREEN, 3);
    if (s === 6) return;
    if (s === 2) return fan(p, 3, 6 * big, 5, GREEN, 1.0);
    const vine = (n: number) => { p.line(-7, 0, 7, 0, GREEN[1]).line(-6, 1, 5, 1, GREEN[0]); for (const [x, a] of [[-5, -0.7], [5, 0.7]] as const) p.leaf(x * 0.8, 0, UP + a + turn, n, n * 0.86, GREEN); };
    vine((s === 3 ? 5.6 : 6) * big);
    if (s === 3) p.leaf(0, 0, UP, 8, 6, GREEN);
    if (s === 4) { p.ball(0, -3, 3.4, 3, OLIVE); p.ball(-4, -7, 1.8, 1.6, YELLOW); p.set(-4, -7, ORANGE[1]); }
    if (s === 5) {
      const o = ORANGE;
      p.ball(-3.6, -4, 3.2, 4.4, o).ball(3.8, -4, 3.2, 4.4, [o[0], o[1], o[1], o[2], o[3]] as unknown as Ramp).ball(0, -4, 3.6, 5, o);
      p.line(-1.6, -8, -2, 0, o[1]).line(2, -8, 2.4, 0, o[1]);
      p.bar(0, -8, 1, -11, 1, GREEN); p.leaf(1, -9, 0.2, 5, 3.4, GREEN);
    }
  },
  cabbage(p, s) {
    if (s === 0) return seedsOf(p, 0x8a5a3a, 0x3e2616);
    if (s === 1) return sprout(p, BLUEGREEN, 2.4);
    if (s === 2) return fan(p, 4, 5.4 * big, 4, BLUEGREEN, 1.15);
    if (s === 6) return;
    const L = (s === 3 ? 5.6 : 6.6) * big;
    for (const k of [-1, 1, -0.5, 0.5]) p.leaf(k, -2, UP + k * 1.4 + turn, L, 5.4, BLUEGREEN);
    for (const k of [-0.7, 0.7]) p.leaf(k, -1, UP + k * 2.3, L * 0.8, 5, BLUEGREEN);
    if (s >= 4) {
      const G = ramp(0x2c5a40, 0x6aa868, 0x98cc80, 0xc8ec9c, 0xf0ffc8), r = s === 5 ? 4.8 : 3.2;
      p.ball(0, -4, r, r * 0.9, G);
      for (let t = -1; t <= 1; t += 0.2) p.set(t * r * 0.7, -4 + r * 0.35 - Math.cos(t * 1.3) * r * 0.5, G[1]);
      for (let t = 0; t < r * 0.7; t++) p.set(-t * 0.25, -4 - r * 0.15 - t * 0.7, G[4]);
    }
  },
  wheat(p, s) {
    if (s === 0) return seedsOf(p, 0xf0d070, 0xa88030);
    if (s === 1) { for (const x of [-4, 0, 4]) p.line(x, 0, x - 1, -3, GREEN[1]).set(x - 1, -4, GREEN[4]); return; }
    if (s === 6) { for (let i = -4; i <= 4; i += 2) p.line(i, 0, i, -2, STRAW[1]).set(i, -3, STRAW[4]); return; }
    // three small sheaves from their own roots, earth between them
    const h = [0, 0, 7, 11, 14, 15][s] * big, r = s === 5 ? STRAW : s === 4 ? OLIVE : GREEN;
    for (const [fx, fy, n] of [[-1, -3, 3], [-4, 0, 3], [4, 0, 3]] as const) for (let i = 0; i < n; i++) {
      const k = i - 1, hh = h - Math.abs(k) * 2 - (fx > 0 ? 1 : 0), x1 = fx + k * 1.7 + turn * 8;
      p.line(fx + k * 0.6, fy, x1, fy - hh, k > 0 ? r[1] : r[2]);
      if (s >= 4) for (let q = 0; q < 5; q++) { const yy = fy - hh - q; p.set(x1, yy, r[q % 2 ? 3 : 4]); if (q < 4) p.set(x1 + (q % 2 ? 1 : -1), yy, r[q % 2 ? 1 : 3]); }
      else p.set(x1, fy - hh - 1, r[4]);
    }
  },
  sunflower(p, s) {
    if (s === 0) return seedsOf(p, 0x4a3a34, 0x1e1614);
    if (s === 1) return sprout(p, GREEN, 2.6);
    if (s === 2) return fan(p, 3, 6.4 * big, 4, GREEN, 0.95);
    if (s === 6) return;
    const top = s === 3 ? -17 : -25;
    p.bar(0, 1, 0, top, 1.2, GREEN);
    for (let i = 0; i < (s === 3 ? 2 : 3); i++) { const y = -6 - i * 6; p.leaf(0, y, UP - 1.2 + turn, (6.4 - i * 0.4) * big, 4, GREEN).leaf(0, y - 2, UP + 1.2 + turn, (6.4 - i * 0.4) * big, 4, GREEN); }
    if (s === 3) return void p.ball(0, top, 2.4, 2.4, GREEN);
    if (s === 4) { p.ball(0, top - 2, 3.6, 3.6, GREEN); p.ball(0, top - 3, 2, 2, YELLOW); return; }
    const cy = top - 3;
    for (let i = 0; i < 12; i++) p.leaf(Math.cos(i * 0.5236) * 2.6, cy + Math.sin(i * 0.5236) * 2.6, i * 0.5236, 4.6, 2.6, YELLOW);
    p.ball(0, cy, 3.4, 3.4, ramp(0x2e1a10, 0x4a2a18, 0x6e4224, 0x8e5c30, 0xb07e44));
  },
  blueberry(p, s) {
    if (s === 0) return seedsOf(p, 0x5a6ac0, 0x20285a);
    if (s === 1) return sprout(p, DEEP, 2.2);
    if (s === 2) { p.line(0, 0, -2, -6, WOOD[1]).line(0, -2, 2, -6, WOOD[1]); fan(p, 3, 5 * big, 3, DEEP, 1.0, -3); return; }
    p.line(-1, 1, -3, -5, WOOD[1]).line(0, 1, 0, -5, WOOD[2]).line(1, 1, 3, -5, WOOD[1]);
    bush(p, s === 3 ? 5 : 6, s === 3 ? 4.4 : 5.4, s === 3 ? -8.5 : -10, DEEP, 11 + Math.round(big * 20), 3.2);
    if (s === 4) for (const [x, y] of [[-4, -11], [0, -15], [4, -10]]) blossom(p, x, y, 0xffe8f4, 0xe890b0);
    if (s === 5) berries(p, [[-4, -10], [-2, -7], [0, -14], [4, -12], [4, -8], [0, -10]], 1.6, BLUE);
  },
  grape(p, s) {
    if (s === 0) return seedsOf(p, 0x8a5a70, 0x3a1c30);
    if (s === 1) return sprout(p, GREEN, 2.4);
    p.bar(-7, 2, -7, -28, 1, WOOD).bar(7, 2, 7, -28, 1, WOOD).bar(-8, -27, 8, -27, 1, WOOD).bar(-7, -16, 7, -16, 0.6, WOOD);
    const top = s === 2 ? -13 : -27;
    p.line(-1, 1, 1, top, WOOD[1]);
    const R = rnd(21 + Math.round(big * 20)), N = s === 2 ? 4 : 11;
    for (let i = 0; i < N; i++) {
      const y = s === 2 ? -4 - i * 2.4 : -26 + (i % 4) * 4.4 + R() * 2, x = s === 2 ? (i % 2 ? 2 : -2) : -6 + ((i * 7) % 11) * 1.2;
      p.leaf(x, y, UP + (R() - 0.5) * 3.2, 4.6, 4.2, i % 4 === 3 ? DEEP : GREEN);
    }
    if (s === 4) for (const [x, y] of [[-4, -19], [4, -15]]) p.ball(x, y, 1.6, 2.4, OLIVE);
    if (s === 5) for (const [cx, cy] of [[-4, -20], [3, -21], [0, -13]]) for (const [x, y] of [[-1.5, 0], [1.5, 0], [0, 2.4], [0, 4.6]]) p.ball(cx + x, cy + y, 1.5, 1.5, PURPLE);
  },
  tulip(p, s, v) {
    const C = [RED, YELLOW, PINK, PURPLE][v % 4];
    if (s === 0) return void p.ball(-3, -2, 1.6, 2, EARTH).ball(3, -3, 1.6, 2, EARTH);
    if (s === 1) return void p.leaf(0, 0, UP, 5, 2, BLUEGREEN);
    if (s === 6) return;
    if (s === 2) return void p.leaf(-1, 0, UP - 0.35, 7, 2.6, BLUEGREEN).leaf(1, 0, UP + 0.35, 7, 2.6, BLUEGREEN);
    const flower = (x: number, y0: number, h: number) => {
      p.line(x, y0, x, y0 - h, GREEN[1]);
      p.leaf(x, y0, UP - 0.4, h * 0.66, 2, BLUEGREEN).leaf(x, y0, UP + 0.4, h * 0.6, 2, BLUEGREEN);
      if (s === 3) p.ball(x, y0 - h - 1, 1.4, 2, GREEN);
      else if (s === 4) p.ball(x, y0 - h - 1, 1.7, 2.6, C);
      else { p.ball(x, y0 - h - 1, 2.4, 2.4, C); p.leaf(x - 1.4, y0 - h, UP - 0.2, 4.4, 2, C).leaf(x + 1.4, y0 - h, UP + 0.2, 4.4, 2, C); }
    };
    flower(0, -3, 11 * big); flower(-4, 0, 8 * big); flower(4, 0, 9 * big);
  },
};
void CREAM;
const cache = new Map<string, Img>();
export function cropArt9(kind: Crop, stage: number, frame = 1, v = 0): Img {
  const k = `${kind}${stage}${frame}${v}`;
  let a = cache.get(k);
  if (!a) {
    const p = new Px(W, H, OX, OY);
    turn = [-0.07, 0.05, 0.11, -0.02][v % 4]; big = [1, 0.92, 1.05, 0.97][v % 4];
    DRAW[kind](p, stage === 7 ? 3 : stage, v);
    if (stage === 7)
      // withered: the grown plant in dead browns, drooping a little
      p.buf.forEach((c, i) => { if (c >= 0) { const l = ((c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255; p.buf[i] = DEAD[Math.min(4, Math.floor(l * 6))]; } });
    p.sway(frame - 1, -5);
    a = p.img();
    cache.set(k, a);
  }
  return a;
}
