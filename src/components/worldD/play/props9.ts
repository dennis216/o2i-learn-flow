// Things that stand on the farm in round 9: what the player sets down, the
// litter to be cleared, the shipping box and the compost bin.
import { CREAM, DEEP, EARTH, GREEN, OLIVE, ORANGE, Px, RED, STEEL, STONE, STRAW, WOOD, BLUE, YELLOW, ramp, rnd, toCanvas, type Ramp } from './pixel.ts';
import { propArt } from '@/viewlab/art/townProps';
export type Stand = { c: HTMLCanvasElement; ox: number; oy: number };
const cache = new Map<string, Stand>();
const keep = (k: string, f: () => Px) => { let s = cache.get(k); if (!s) { const p = f(); cache.set(k, (s = { c: toCanvas(p.img()), ox: p.ox, oy: p.oy })); } return s; };
const plank = (p: Px, x: number, y: number, w: number, h: number, across: boolean, seed: number) => {
  const R = rnd(seed);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = across ? j : i, n = across ? h : w, r = R(); p.set(x + i, y + j, e === 0 ? WOOD[4] : e === n - 1 ? WOOD[1] : r > 0.88 ? WOOD[1] : r > 0.7 ? WOOD[3] : WOOD[2]); }
};
export function standArt(k: string): Stand {
  if (k === 'bowls') return keep('bowls', () => {
    // two glazed bowls on a mat: biscuits and water
    const p = new Px(38, 16, 19, 9);
    p.rect(-17, -3, 35, 8, 0x5a3a28).rect(-16, -2, 33, 6, 0xb8543c).rect(-16, -2, 33, 1, 0xd87850); for (let x = -15; x < 17; x += 4) p.rect(x, 0, 2, 2, 0xe8c890);
    for (const [x, r, w] of [[-9, STEEL, 0], [8, ramp(0x141c56, 0x2a4c9c, 0x4474d0, 0x7aa4f0, 0xc8dcff), 1]] as [number, Ramp, number][]) { p.ball(x, 0, 6.5, 3.6, r); p.ball(x, -1.6, 5.4, 2.1, r); p.ball(x, -1.4, 4.4, 1.5, w ? ramp(0x2c6c98, 0x4c94bc, 0x6cb4d8, 0x94d0ec, 0xe4f8ff) : WOOD, false); if (w) p.rect(x - 2, -2, 3, 1, 0xe4f8ff); else for (const q of [-3, -1, 1, 3]) p.set(x + q, -2, 0xdcae68).set(x + q, -1, 0x8c5528); }
    return p;
  });
  if (k === 'chest') return keep('chest', () => {
    const p = new Px(24, 24, 12, 21);
    p.rect(-9, -11, 18, 12, WOOD[0]); plank(p, -8, -7, 16, 7, true, 3); p.rect(-8, -4, 16, 1, WOOD[0]);
    for (let j = 0; j < 8; j++) p.rect(-8 + (j > 5 ? 0 : 0), -15 + j, 16, 1, j === 0 ? WOOD[1] : j === 1 ? WOOD[4] : j < 5 ? WOOD[3] : WOOD[2]);
    p.rect(-9, -14, 1, 7, WOOD[0]).rect(8, -14, 1, 7, WOOD[0]).rect(-8, -16, 16, 1, WOOD[0]).rect(-8, -8, 16, 1, WOOD[0]);
    for (const x of [-7, 5]) p.rect(x, -15, 2, 15, STRAW[1]).rect(x, -15, 1, 15, STRAW[3]);
    p.box(-2, -10, 4, 5, STRAW); p.set(0, -7, WOOD[0]);
    return p;
  });
  if (k === 'trellis') return keep('trellis', () => {
    const p = new Px(20, 40, 10, 37);
    for (const x of [-7, 5]) { p.rect(x, -32, 2, 33, WOOD[2]).rect(x, -32, 1, 33, WOOD[4]).rect(x + 2, -31, 1, 31, WOOD[0]).set(x, -33, WOOD[1]); }
    for (const y of [-27, -19, -11]) { p.rect(-8, y, 17, 2, WOOD[3]).rect(-8, y + 2, 17, 1, WOOD[0]).rect(-8, y, 17, 1, WOOD[4]); for (const x of [-7, 5]) p.rect(x, y, 2, 2, STRAW[3]).set(x + 1, y + 1, STRAW[1]); }
    return p;
  });
  if (k === 'sprinkler') return keep('sprinkler', () => {
    const p = new Px(20, 20, 10, 16);
    p.rect(-4, -1, 9, 2, STONE[1]).rect(-3, -2, 7, 1, STONE[3]);
    p.rect(-1, -9, 3, 8, STEEL[2]).rect(-1, -9, 1, 8, STEEL[4]).rect(1, -9, 1, 8, STEEL[1]);
    p.box(-4, -13, 9, 5, STRAW); p.rect(-6, -11, 2, 2, STRAW[2]).rect(5, -11, 2, 2, STRAW[1]).rect(-1, -15, 3, 2, STRAW[3]);
    return p.outline(0x2a1a10);
  });
  if (k === 'bin') return keep('bin', () => {
    const p = new Px(40, 34, 20, 30);
    p.rect(-16, -16, 32, 17, WOOD[0]); for (let i = 0; i < 4; i++) plank(p, -15 + i * 8, -10, 7, 10, false, i + 5);
    p.rect(-15, -3, 30, 2, WOOD[1]).rect(-15, -3, 30, 1, WOOD[3]);
    // the lid lies half open on its hinge: a dark mouth with crates of green inside
    p.rect(-15, -15, 30, 5, 0x24160e); for (const [x, r] of [[-11, ORANGE], [-5, GREEN], [1, RED], [7, STRAW], [11, GREEN]] as const) p.ball(x, -12, 2.8, 2.3, r);
    for (let j = 0; j < 9; j++) p.rect(-16 + Math.floor(j / 5), -24 + j, 32 - Math.floor(j / 5) * 2, 1, j === 0 ? WOOD[4] : j === 4 ? WOOD[1] : j === 8 ? WOOD[0] : WOOD[3]);
    p.rect(-16, -25, 32, 1, WOOD[0]);
    for (const x of [-14, 12]) p.rect(x, -24, 2, 9, STEEL[1]).rect(x, -24, 1, 9, STEEL[3]).rect(x, -10, 2, 10, STEEL[1]).rect(x, -10, 1, 10, STEEL[3]);
    p.box(-4, -8, 9, 7, CREAM); p.ball(0.5, -4.5, 2.4, 2.4, STRAW);
    return p;
  });
  if (k === 'compost') return keep('compost', () => {
    const p = new Px(34, 30, 17, 27);
    for (let i = 0; i < 40; i++) { const R = rnd(i + 9), x = -11 + R() * 22, y = -17 + R() * 6; p.ball(x, y, 1.8, 1.4, R() < 0.5 ? EARTH : R() < 0.6 ? OLIVE : DEEP, false); }
    for (let j = 0; j < 4; j++) { p.rect(-13, -13 + j * 3.6, 26, 3, WOOD[2]).rect(-13, -13 + j * 3.6, 26, 1, WOOD[4]).rect(-13, -11 + j * 3.6, 26, 1, WOOD[0]); }
    for (const x of [-14, 12]) p.rect(x, -20, 3, 21, WOOD[2]).rect(x, -20, 1, 21, WOOD[4]).rect(x + 2, -20, 1, 21, WOOD[0]).rect(x, -21, 3, 1, WOOD[0]);
    p.bar(6, -24, 9, -10, 1.4, WOOD).rect(4, -26, 5, 3, STEEL[2]).rect(4, -26, 5, 1, STEEL[4]);
    return p;
  });
  const key = 'old' + k; let s = cache.get(key);
  if (!s) { const a = propArt(k as never, 1), c = document.createElement('canvas'); c.width = a.w; c.height = a.h; c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(a.rgba), a.w, a.h), 0, 0); cache.set(key, (s = { c, ox: a.ox, oy: a.oy })); }
  return s;
}
export function fenceArt(e: boolean, w: boolean, s: boolean, n: boolean): Stand {
  return keep(`fence${+e}${+w}${+s}${+n}`, () => {
    const p = new Px(34, 40, 17, 28);
    if (n) for (const x of [-3, 1]) p.rect(x, -28, 2, 14, WOOD[2]).rect(x, -28, 1, 14, WOOD[3]);
    if (e) for (const y of [-11, -6]) p.rect(2, y, 15, 3, WOOD[2]).rect(2, y, 15, 1, WOOD[4]).rect(2, y + 2, 15, 1, WOOD[0]);
    if (w) for (const y of [-11, -6]) p.rect(-17, y, 15, 3, WOOD[2]).rect(-17, y, 15, 1, WOOD[4]).rect(-17, y + 2, 15, 1, WOOD[0]);
    p.rect(-3, -15, 6, 16, WOOD[0]).rect(-2, -14, 4, 14, WOOD[2]).rect(-2, -14, 1, 14, WOOD[4]).rect(-2, -15, 4, 2, WOOD[4]).rect(1, -12, 1, 12, WOOD[1]).rect(-1, -16, 2, 1, WOOD[0]);
    if (s) for (const x of [-3, 1]) p.rect(x, -3, 2, 15, WOOD[2]).rect(x, -3, 1, 15, WOOD[3]).rect(x + 2, -2, 1, 13, WOOD[0]);
    return p;
  });
}
export function debrisArt(k: string, v: number, season = 0): Stand {
  return keep(`d${k}${v}${k === 'weed' ? season : 0}`, () => {
    const p = new Px(22, 24, 11, 21), R = rnd(v * 31 + 7), g = season === 2 ? OLIVE : season === 3 ? STRAW : v === 1 ? DEEP : GREEN;
    if (k === 'weed') {
      // long wild grass: curved blades from one crown, dark at the root, lit
      // at the tips; flowers sit on their own stalks
      const n = [15, 13, 12][v];
      for (let i = 0; i < n; i++) {
        const side = ((i * 7) % n) / (n - 1) * 2 - 1, len = (v === 1 ? 8 : 11) + R() * 4 - Math.abs(side) * 3.4, lean = side * (v === 1 ? 7.5 : 6) + (R() - 0.5), x0 = side * 3.2, fat = v === 1 ? 2 : 1;
        for (let q = 0; q <= len; q += 0.5) { const u = q / len, x = x0 + lean * u * u, y = -q + Math.abs(lean) * u * u * 0.35, c = u < 0.22 ? g[0] : u < 0.45 ? g[1] : u < 0.8 ? g[2 + (i % 2)] : g[i % 3 ? 3 : 4]; p.set(x, y, c); if (u < 0.62) p.set(x + 1, y, u < 0.3 ? g[0] : fat > 1 ? g[2] : g[1]); }
      }
      p.rect(-4, 0, 9, 1, g[0]);
      if (v !== 1 && season < 2) for (const [x, h, c] of v === 2 ? [[-4, 12, YELLOW], [1, 14, YELLOW], [5, 11, YELLOW]] as [number, number, Ramp][] : [[-2, 13, CREAM], [4, 12, CREAM]] as [number, number, Ramp][]) { p.line(x * 0.4, -2, x, -h, g[1]); p.rect(x - 1, -h - 1, 3, 1, c[3]).rect(x, -h - 2, 1, 3, c[3]).set(x, -h - 1, c === CREAM ? YELLOW[3] : ORANGE[2]).set(x - 1, -h, c[1]); }
    }
    else if (k === 'stone') { p.ball(-1, -4, [6.5, 5.5, 7][v], [5, 5.6, 4.6][v], STONE); if (v !== 1) p.ball(5, -2, 2.8, 2.4, STONE); p.line(-3, -6, -1, -4, STONE[1]).line(-1, -4, -2, -2, STONE[1]); if (v === 2) p.rect(-5, -8, 5, 1, GREEN[2]).rect(-6, -7, 3, 1, GREEN[3]); }
    else if (k === 'twig') { const s = v === 1 ? -1 : 1; p.bar(-8 * s, -1, 7 * s, -5, 2.6, WOOD).bar(0, -3, 4 * s, -9, 1.6, WOOD).bar(-3 * s, -2, -6 * s, -7, 1.4, WOOD); p.leaf(4 * s, -9, -0.9, 4, 2.4, OLIVE).leaf(7 * s, -5, 0.2, 4, 2.4, GREEN); }
    else { p.ball(0, -4, 7, 5, WOOD); p.rect(-6, -7, 13, 6, WOOD[2]).rect(-6, -7, 2, 6, WOOD[3]).rect(5, -7, 2, 6, WOOD[1]); p.ball(0.5, -8, 6.6, 3.2, STRAW); p.ball(0.5, -8, 3.4, 1.5, WOOD, false).ball(0.5, -8, 1.8, 0.8, STRAW, false); p.bar(-5, -1, -9, 1, 2, WOOD).bar(5, -1, 9, 0, 2, WOOD); p.rect(-6, -3, 3, 2, GREEN[2]); }
    if (k !== 'weed') { const q = p; for (let x = -7; x < 8; x++) if (q.get(x, 1) < 0 && Math.abs(x) < 7) q.set(x, 1, 0x2c4a28); }
    return p;
  });
}
const stones: HTMLCanvasElement[] = [];
export function pathStone(v: number) {
  if (stones[v]) return stones[v];
  const p = new Px(18, 18), R = rnd(v * 17 + 3), G = ramp(0x6a6660, 0x8c887e, 0xb0aa9c, 0xcac4b4, 0xe4dece);
  const S = [[[5, 5, 4.6, 4], [13, 6, 3.6, 4.6], [6, 13, 5, 3.6], [14, 14, 3, 3]], [[9, 5, 6.6, 4], [4, 12, 3.4, 4], [12, 13, 5, 3.8]], [[4, 5, 3.6, 4], [12, 4.6, 5, 3.6], [9, 12.6, 7, 4]], [[6, 8, 5.4, 7], [14, 5, 3.2, 4], [14, 13, 3.4, 4]]][v];
  for (const [x, y, a, b] of S) { p.ball(x, y + 0.8, a, b, ramp(0x4a5a34, 0x4a5a34, 0x4a5a34, 0x4a5a34, 0x4a5a34), false); for (let j = Math.floor(y - b); j <= y + b; j++) for (let i = Math.floor(x - a); i <= x + a; i++) { const u = (i - x) / a, w = (j - y) / b, d = u * u + w * w; if (d > 1) continue; const q = R(); p.set(i, j, d > 0.74 ? (u + w < -0.3 ? G[4] : u + w > 0.5 ? G[0] : G[1]) : q > 0.9 ? G[1] : q > 0.72 ? G[3] : G[2]); } }
  return (stones[v] = toCanvas(p.img()));
}
void BLUE;
