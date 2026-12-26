// Round 15: what makes a wood a wood. Which trees keep company where, how
// close they stand (and so how dark it is beneath), and what grows on the
// floor: ferns and toadstools in the shade, hazel and holly in the middle
// storey, flowers only where the light gets in.
import { FLOOR_OF, rnd } from './flora';

export type Tree = [number, number, string, number];
const sm = (v: number) => v * v * (3 - 2 * v);
/** Smooth patches: neighbours agree. */
export const patch = (x: number, y: number, s: number, o: number) => { const X = Math.floor(x / s), Y = Math.floor(y / s), u = sm(x / s - X), v = sm(y / s - Y); return (rnd(X, Y, o) * (1 - u) + rnd(X + 1, Y, o) * u) * (1 - v) + (rnd(X, Y + 1, o) * (1 - u) + rnd(X + 1, Y + 1, o) * u) * v; };
/** A tree of the wide land takes the kind that belongs to its stand. */
export function kinOf(kind: string, x: number, y: number): string {
  const a = patch(x, y, 260, 31), b = patch(x, y, 190, 32), r = rnd(x, y, 33);
  switch (kind) {
    case 'pine': return a > 0.6 ? (r < 0.62 ? 'larch' : r < 0.72 ? 'birch' : 'pine') : a < 0.34 ? (r < 0.34 ? 'cedar' : r < 0.4 ? 'holly' : 'pine') : r < 0.07 ? 'larch' : r < 0.12 ? 'holly' : r < 0.135 ? 'dead' : 'pine';
    case 'dark': return r < 0.4 ? 'cedar' : r < 0.52 ? 'holly' : 'pine';
    case 'oak': return b > 0.6 ? (r < 0.5 ? 'elm' : r < 0.6 ? 'hazel' : 'oak') : b < 0.36 ? (r < 0.28 ? 'hazel' : r < 0.36 ? 'holly' : 'oak') : r < 0.12 ? 'elm' : r < 0.2 ? 'hazel' : r < 0.212 ? 'dead' : 'oak';
    case 'maple': return b > 0.62 && r < 0.4 ? 'poplar' : r < 0.12 ? 'hazel' : 'maple';
    case 'birch': return a > 0.64 && r < 0.3 ? 'poplar' : 'birch';
  }
  return kind;
}

const LOWS = new Set(['fern', 'shroom', 'twig', 'tuft', 'pebble', 'reed', 'bloom', 'hedge', 'log', 'stump', 'shrub', 'sapling', 'dead', 'mushroom']);
/** The company trees keep: how closed the crowns are (0 open .. 1 closed),
 * and the shade right at each foot. */
export class Shade {
  static S = 16; W = 402; H = 302; d = new Float32Array(402 * 302);
  /** 4 px cells: shade of the nearest crown (0..255), and needles or leaves. */
  cw = 1600; ch = 1200; foot = new Uint8Array(1600 * 1200); kind = new Uint8Array(1600 * 1200);
  constructor(trees: Tree[]) {
    const { S } = Shade, RX = 92, RY = 66;
    for (const [x, y, k0] of trees) {
      const k = k0[0] === '*' ? k0.slice(1) : k0; if (LOWS.has(k)) continue;
      const w = k === 'ancient' ? 1.6 : k === 'poplar' || k === 'holly' || k === 'cherry' || k === 'fruit' ? 0.6 : k === 'banana' || k === 'palm' ? 0.5 : 1;
      for (let j = Math.max(0, Math.ceil((y - RY) / S)); j <= Math.min(this.H - 1, (y + RY) / S); j++) for (let i = Math.max(0, Math.ceil((x - RX) / S)); i <= Math.min(this.W - 1, (x + RX) / S); i++) { const q = 1 - ((i * S - x) / RX) ** 2 - ((j * S - y) / RY) ** 2; if (q > 0) this.d[j * this.W + i] += q * q * w * 0.3; }
      const f = FLOOR_OF[k]; if (!f) continue; const rx = f[0] * 1.05, ry = f[0] * 0.54, nd = k === 'pine' || k === 'larch' || k === 'cedar' ? 2 : 1;
      for (let j = Math.max(0, Math.floor((y - ry) / 4)); j <= Math.min(this.ch - 1, (y + ry) / 4); j++) for (let i = Math.max(0, Math.floor((x - rx) / 4)); i <= Math.min(this.cw - 1, (x + rx) / 4); i++) { const q = 1 - Math.hypot((i * 4 + 2 - x) / rx, (j * 4 + 2 - y + 1) / ry), o = j * this.cw + i; if (q > 0 && q * 255 > this.foot[o]) { this.foot[o] = q * 255; this.kind[o] = nd; } }
    }
  }
  at(x: number, y: number) { const X = Math.min(this.W - 2, Math.max(0, x / Shade.S)), Y = Math.min(this.H - 2, Math.max(0, y / Shade.S)), i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, k = j * this.W + i, d = this.d; return (d[k] * (1 - u) + d[k + 1] * u) * (1 - v) + (d[k + this.W] * (1 - u) + d[k + this.W + 1] * u) * v; }
}

/** The floor's own growth. `free` keeps it off ways, doors and water; `warm`
 * is the rainforest, which has its own. */
export function undergrowth(sh: Shade, free: (x: number, y: number, r: number) => boolean, ground: (x: number, y: number) => 'wood' | 'warm' | 'high' | null): Tree[] {
  const out: Tree[] = [], S = 26, used = new Set<number>();
  const put = (x: number, y: number, k: string, v: number, r = 6) => { x = Math.round(x); y = Math.round(y); const c = (y >> 4) * 400 + (x >> 4); if (used.has(c) || x < 20 || y < 20 || x > 6380 || y > 4780 || !free(x, y, r)) return false; used.add(c); out.push([x, y, '*' + k, v]); return true; };
  for (let gy = 1; gy < 4800 / S - 1; gy++) for (let gx = 1; gx < 6400 / S - 1; gx++) {
    const x = (gx + rnd(gx, gy, 41)) * S, y = (gy + rnd(gx, gy, 42)) * S, g = ground(x, y); if (!g) continue;
    const d = sh.at(x, y), r = rnd(gx, gy, 43), v = Math.floor(rnd(gx, gy, 44) * 40), p = patch(x, y, 120, 45), q = patch(x, y, 90, 46);
    if (g === 'high') { if (r < 0.05) put(x, y, r < 0.02 ? 'pebble' : 'tuft', v); continue; }
    if (d > 0.62) { // closed: ferns in drifts, wood that fell, toadstools
      if (p > 0.5 && r < 0.75) { put(x, y, 'fern', v); if (r < 0.3) put(x + 17, y + 6, 'fern', v + 1); }
      else if (p < 0.33 && r < 0.3) put(x, y, r < 0.16 ? 'twig' : 'shroom', v);
      else if (r < 0.05) put(x, y, 'log', v, 22); else if (r < 0.075) { if (put(x, y, 'stump', v, 10)) put(x + 15, y + 5, 'shroom', v); }
      else if (r < 0.16) put(x, y, g === 'warm' ? 'fern' : 'shrub', v, 12); else if (r < 0.2) put(x, y, 'sapling', v); else if (r < 0.42) put(x, y, 'fern', v); else if (r < 0.48) put(x, y, 'twig', v);
    } else if (d > 0.26) { // the hem: shrubs, young trees, long grass, a few flowers
      if (q > 0.5 && r < 0.3) { if (put(x, y, 'shrub', v, 12)) { put(x + 20, y + 5, r < 0.15 ? 'fern' : 'tuft', v); if (r < 0.1) put(x - 19, y + 7, 'bloom', v); } }
      else if (r < 0.06) put(x, y, 'sapling', v); else if (r < 0.2) put(x, y, 'tuft', v); else if (r < 0.25) put(x, y, 'fern', v); else if (r < 0.28) put(x, y, 'bloom', v);
    } else if (d > 0.1 && r < 0.05) put(x, y, r < 0.03 ? 'tuft' : 'bloom', v);
  }
  return out;
}
