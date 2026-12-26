// Where winter ends: the rainforest, its bay and the palm isles off the
// south-east keep their green all year. Used by the game and by the painters'
// worker alike, so both draw the same line.
import { M, type Grid } from './world';
import { vnoise } from './paint';
import type { Thaw } from './play/sky';

export function makeClime(grid: () => Grid) {
  // the warm south. Snow gives out a little way inside the rainforest, under its trees: the ground thaws in
  // patches over some two hundred pixels, each patch with a rim of half-melted turf, never along a ruled line
  let JW = 0, JH = 0, depth = new Float32Array(0);
  const measure = () => {
    const g = grid();
    JW = Math.ceil(g.W / 4); JH = Math.ceil(g.H / 4); depth = new Float32Array(JW * JH); const inWoods = new Uint8Array(JW * JH);
    for (let y = 0; y < JH; y++) for (let x = 0; x < JW; x++) inWoods[y * JW + x] = g.mat[Math.min(g.H - 1, y * 4 + 2) * g.W + Math.min(g.W - 1, x * 4 + 2)] === M.jungle ? 1 : 0;
    for (const inside of [1, 0]) {
      const d = new Float32Array(JW * JH).map((_, k) => (inWoods[k] === inside ? 1e4 : 0)), at = (x: number, y: number) => (x < 0 || y < 0 || x >= JW || y >= JH ? 1e4 : d[y * JW + x]);
      for (let y = 0; y < JH; y++) for (let x = 0; x < JW; x++) d[y * JW + x] = Math.min(d[y * JW + x], at(x - 1, y) + 16, at(x, y - 1) + 16, at(x - 1, y - 1) + 22.6, at(x + 1, y - 1) + 22.6);
      for (let y = JH - 1; y >= 0; y--) for (let x = JW - 1; x >= 0; x--) d[y * JW + x] = Math.min(d[y * JW + x], at(x + 1, y) + 16, at(x, y + 1) + 16, at(x + 1, y + 1) + 22.6, at(x - 1, y + 1) + 22.6);
      for (let k = 0; k < d.length; k++) if (inWoods[k] === inside) depth[k] = inside ? d[k] : -d[k];
    }
  };
  /** How far into the warm south a point lies, in pixels; below nought is winter's side. */
  const warmth = (x: number, y: number) => {
    if (!JW) measure();
    const u = Math.max(0, Math.min(JW - 1.01, x / 16 - 0.5)), v = Math.max(0, Math.min(JH - 1.01, y / 16 - 0.5)), i = u | 0, j = v | 0, fu = u - i, fv = v - j, k = j * JW + i;
    const w = (depth[k] * (1 - fu) + depth[k + 1] * fu) * (1 - fv) + (depth[k + JW] * (1 - fu) + depth[k + JW + 1] * fu) * fv;
    const a = x + (vnoise(x, y, 130) - 0.5) * 170, b = y + (vnoise(y, x, 130) - 0.5) * 170;
    return Math.max(w - 70, Math.min(a - 4640, b - 2380), Math.min(y - 4300, x - 3600));
  };
  const south = new Map<number, boolean>();
  /** For whole things: a tree, a house, a rock is on one side or the other. */
  const evergreen = (x: number, y: number) => {
    const g = grid(), cx = Math.min(g.W - 1, x >> 2), cy = Math.min(g.H - 1, y >> 2), k = cy * g.W + cx, had = south.get(k); if (had !== undefined) return had;
    const v = warmth(cx * 4, cy * 4) > 0; south.set(k, v); return v;
  };
  /** For the ground: above nought it stays green. `broad` moves slowly enough to be blended between points, `fine` never exceeds `reach`. */
  const thaw = (ox: number, oy: number): Thaw => ({
    reach: 44, broad: (x, y) => warmth(ox + x, oy + y) + (vnoise(ox + x, oy + y, 46) - 0.5) * 190,
    fine: (x, y) => (vnoise(ox + x + 700, oy + y, 15) - 0.5) * 66 + (vnoise(ox + x, oy + y + 300, 5) - 0.5) * 22,
  });
  return { warmth, evergreen, thaw };
}
