// Five fruit trees, each with its own habit, through sapling, young tree,
// leaf, blossom, green fruit and ripe fruit, in the four seasons.
import { CREAM, DEEP, GREEN, OLIVE, ORANGE, PINK, Px, RED, WOOD, YELLOW, ramp, rnd, type Img, type Ramp } from './pixel.ts';
import type { Fruit } from './items.ts';
const W = 72, H = 92, OX = 36, OY = 88, UP = -Math.PI / 2;
const DARKWOOD = ramp(0x2c1a14, 0x4c3024, 0x6c4834, 0x90684a, 0xb89070), AUT = ramp(0x5a2410, 0x9c441a, 0xd07028, 0xeca03c, 0xffd880), GOLDLEAF = ramp(0x5e4418, 0x9a7a24, 0xccac38, 0xecd45a, 0xfff4a8), WINE = ramp(0x481420, 0x7c2430, 0xac3c3c, 0xd46450, 0xf4a080), LIME = ramp(0x2a4a1c, 0x47742a, 0x70a438, 0xa0cc4c, 0xd8f07c);
type Lump = [number, number, number, number];
/** The canopy: lumps of leaf, back to front (x, y, rx, ry). */
const FORM: Record<Fruit, { trunk: [number, number]; lumps: Lump[]; leaf: Ramp; fall: Ramp; bark: Ramp; bloom: Ramp; fruit: Ramp; green: Ramp; size: [number, number] }> = {
  apple: { trunk: [24, 5], leaf: GREEN, fall: AUT, bark: WOOD, bloom: PINK, fruit: RED, green: OLIVE, size: [2.7, 2.7], lumps: [[0, -58, 15, 11], [-16, -47, 13, 11], [16, -47, 13, 11], [-9, -37, 13, 10], [10, -37, 13, 10], [0, -46, 14, 12]] },
  orange: { trunk: [20, 4], leaf: DEEP, fall: DEEP, bark: DARKWOOD, bloom: CREAM, fruit: ORANGE, green: GREEN, size: [2.8, 2.8], lumps: [[0, -54, 18, 14], [-12, -42, 16, 14], [12, -42, 16, 14], [0, -36, 18, 13]] },
  peach: { trunk: [22, 5], leaf: LIME, fall: GOLDLEAF, bark: DARKWOOD, bloom: PINK, fruit: ramp(0x7a2c28, 0xd0604c, 0xf49470, 0xffc49c, 0xffe8cc), green: LIME, size: [2.9, 2.8], lumps: [[-20, -48, 11, 10], [20, -48, 11, 10], [-10, -55, 12, 9], [10, -55, 12, 9], [-14, -39, 11, 8], [14, -39, 11, 8], [0, -45, 12, 10]] },
  pear: { trunk: [22, 4], leaf: GREEN, fall: WINE, bark: WOOD, bloom: CREAM, fruit: YELLOW, green: OLIVE, size: [2.3, 3.2], lumps: [[0, -76, 8, 8], [-5, -66, 11, 10], [6, -63, 11, 10], [-9, -51, 13, 11], [9, -49, 13, 11], [0, -39, 15, 10]] },
  cherry: { trunk: [26, 4], leaf: DEEP, fall: WINE, bark: DARKWOOD, bloom: PINK, fruit: RED, green: OLIVE, size: [1.9, 1.9], lumps: [[-20, -56, 13, 8], [18, -60, 14, 8], [0, -66, 14, 9], [-22, -45, 12, 7], [22, -47, 12, 7], [-8, -51, 15, 9], [9, -48, 15, 9]] },
};
const dim = (r: Ramp): Ramp => [r[0], r[0], r[1], r[2], r[3]] as unknown as Ramp;
function lump(p: Px, [cx, cy, rx, ry]: Lump, r: Ramp, seed: number, len = 4.6) {
  const R = rnd(seed);
  p.ball(cx, cy, rx, ry, [r[0], r[0], r[1], r[1], r[1]] as unknown as Ramp);
  for (let row = 0; row < 5; row++) {
    const v = -0.86 + row * 0.42, half = Math.sqrt(Math.max(0.1, 1 - v * v)), n = Math.max(2, Math.round((rx * half) / 2.1));
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * 2 - 1;
      const x = cx + u * rx * half * 0.92 + (R() - 0.5) * 2, y = cy + v * ry + (R() - 0.5) * 1.6 + 2;
      const light = -u * 0.5 - v * 0.85 + (R() - 0.5) * 0.5;
      const k = light > 0.5 ? r : light > -0.25 ? ([r[0], r[1], r[2], r[2], r[3]] as unknown as Ramp) : ([r[0], r[0], r[1], r[1], r[2]] as unknown as Ramp);
      p.leaf(x, y, UP + u * 1.3 + (R() - 0.5) * 0.9, len + R(), 3.4, k, row > 0);
    }
  }
}
function trunk(p: Px, h: number, w: number, r: Ramp, spread: number) {
  for (let y = 0; y <= h; y++) {
    const t = y / h, half = w * (0.5 + 0.5 * Math.pow(1 - t, 3)) + (y < 2 ? 1.6 : 0), bend = Math.sin(t * 2.6) * 1.1;
    for (let x = -Math.round(half); x <= Math.round(half); x++) {
      const e = Math.abs(x) >= Math.round(half), u = x / half;
      p.set(x + bend, -y, e ? r[0] : u < -0.35 ? r[4 - ((y >> 1) % 3 === 0 ? 1 : 0)] : u < 0.2 ? r[(y * 3 + x) % 7 === 0 ? 1 : 3] : r[(y + x) % 5 === 0 ? 1 : 2]);
    }
  }
  for (const s of [-1, 1]) p.bar(s, -h + 4, s * spread, -h - 9, w * 0.42, r).bar(s * spread * 0.4, -h - 2, s * spread * 0.15, -h - 13, w * 0.3, r);
}
const cache = new Map<string, Img>();
/** stage 0 sapling, 1 young, 2 leaf, 3 blossom, 4 green fruit, 5 ripe. */
export function treeArt(kind: Fruit, stage: number, season: number, v = 0): Img {
  const key = `${kind}${stage}${season}${v}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const f = FORM[kind], p = new Px(W, H, OX, OY), bare = season === 3 && kind !== 'orange', leaf = season === 2 ? f.fall : season === 0 && kind !== 'orange' ? LIME : f.leaf;
  if (stage === 0) {
    p.bar(0, 0, 0, -13, 1.2, f.bark);
    p.bar(4, 1, 4, -11, 1, WOOD); p.line(0, -8, 4, -8, 0xe8dcb0);
    if (!bare) p.leaf(0, -8, UP - 1, 7, 4, leaf).leaf(0, -9, UP + 0.9, 7, 4, leaf).leaf(0, -12, UP - 0.3, 7, 4, leaf).leaf(0, -12, UP + 0.4, 6, 3.6, leaf);
  } else if (stage === 1) {
    trunk(p, 14, 2, f.bark, 6);
    if (!bare) f.lumps.filter((_, i) => i % 2 === 0 || i > 3).forEach(([x, y, rx, ry], i) => lump(p, [x * 0.5, y * 0.5 - 5, rx * 0.58, ry * 0.6], i ? leaf : dim(leaf), i * 13 + v + 3, 3.8));
  } else {
    trunk(p, f.trunk[0], f.trunk[1], f.bark, kind === 'peach' ? 15 : kind === 'pear' ? 6 : 12);
    if (bare) {
      const R = rnd(kind.length * 31 + v);
      for (let i = 0; i < 13; i++) { const [x, y, rx] = f.lumps[i % f.lumps.length], a = UP + (R() - 0.5) * 1.8; p.bar(x * 0.35, -f.trunk[0] - 7, x, y + 6, 1, f.bark); p.line(x, y + 6, x + Math.cos(a) * rx * 0.8, y + 6 + Math.sin(a) * 9, f.bark[1]); p.line(x, y + 5, x + Math.cos(a) * rx * 0.8, y + 4 + Math.sin(a) * 9, 0xf4f8ff); }
    } else {
      const base = stage === 3 ? f.bloom : leaf;
      f.lumps.forEach((l, i) => lump(p, l, stage === 3 && i % 3 === 1 && kind !== 'cherry' && kind !== 'peach' ? leaf : i < f.lumps.length / 3 ? dim(base) : base, i * 17 + v * 5 + 1));
      if (stage >= 4) {
        const R = rnd(kind.length * 7 + v + 9), at: [number, number][] = [];
        for (let g = 0; g < 200 && at.length < (kind === 'cherry' ? 13 : 11); g++) { const [x, y, rx, ry] = f.lumps[Math.floor(R() * f.lumps.length)], X = x + (R() - 0.5) * rx * 1.5, Y = y + (R() - 0.2) * ry * 1.1; if (at.every(([a, b]) => Math.hypot(a - X, b - Y) > 7.5) && p.get(X, Y) >= 0 && p.get(X, Y + 3) >= 0) at.push([X, Y]); }
        for (const [x, y] of at) {
          const s = stage === 4 ? 0.72 : 1, r = stage === 4 ? f.green : f.fruit;
          if (kind === 'cherry') { p.line(x, y - 3, x - 2, y, GREEN[1]).line(x, y - 3, x + 2, y + 1, GREEN[1]); p.ball(x - 2, y + 1, f.size[0] * s, f.size[1] * s, r).ball(x + 2.4, y + 2, f.size[0] * s, f.size[1] * s, r); }
          else { p.ball(x, y, f.size[0] * s, f.size[1] * s, r); if (kind === 'pear') p.ball(x, y - 2.4 * s, 1.4 * s, 1.8 * s, r); p.set(x, y - f.size[1] * s - 1, f.bark[1]); }
        }
      }
    }
  }
  const a = p.img();
  cache.set(key, a);
  return a;
}
