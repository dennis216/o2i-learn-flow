// Round 9: what lies about between the landmarks: flowers, shrubs, stumps,
// logs, stones, shells, driftwood, fallen carvings, reeds. Chosen by what the
// ground is and drawn in patches (a meadow of bluebells, a shingle of shells),
// so each region has its own floor and the plains are not one green.
import { M } from '../world';
import type { Prop } from '../world';
const rnd = (a: number, b: number, s = 0) => { let h = (a * 374761393 + b * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Smooth patches: neighbouring cells agree. */
const patch = (x: number, y: number, s: number) => { const f = (v: number) => v * v * (3 - 2 * v), X = Math.floor(x), Y = Math.floor(y), u = f(x - X), v = f(y - Y); return (rnd(X, Y, s) * (1 - u) + rnd(X + 1, Y, s) * u) * (1 - v) + (rnd(X, Y + 1, s) * (1 - u) + rnd(X + 1, Y + 1, s) * u) * v; };
const FLOWERS = ['poppy', 'daisy', 'bell', 'gold'];
export function strew(mat: (x: number, y: number) => number, free: (x: number, y: number) => boolean): Prop[] {
  const out: Prop[] = [], S = 40;
  for (let gy = 1; gy < 4800 / S - 1; gy++) for (let gx = 1; gx < 6400 / S - 1; gx++) {
    const x = Math.round((gx + rnd(gx, gy, 1)) * S), y = Math.round((gy + rnd(gx, gy, 2)) * S), m = mat(x, y), r = rnd(gx, gy, 3), pt = patch(gx / 6, gy / 6, 7), rare = rnd(gx, gy, 4);
    let k = '';
    if (m === M.grass || m === M.meadow) { if (pt > 0.56) k = r < 0.62 ? FLOWERS[Math.floor(patch(gx / 9, gy / 9, 11) * 5.2) % 4] : ''; else if (pt < 0.3) k = r < 0.12 ? 'stump' : r < 0.2 ? 'crag' : r < 0.26 ? 'log' : ''; else k = r < 0.1 ? 'daisy' : r > 0.965 ? 'crag' : ''; }
    else if (m === M.forest || m === M.pine) k = r < 0.12 ? 'log' : r < 0.24 ? 'stump' : r < 0.38 ? 'fern2' : r < 0.44 ? 'crag' : pt > 0.6 && r < 0.62 ? 'bell' : '';
    else if (m === M.jungle) k = r < 0.1 ? 'log' : r < 0.17 ? 'bones' : pt > 0.55 && r < 0.34 ? 'poppy' : '';
    else if (m === M.sand || m === M.wetsand) k = r < 0.14 ? 'shells' : r < 0.2 ? 'star' : r < 0.27 ? 'drift' : r < 0.3 ? 'crag' : '';
    else if (m === M.alpine || m === M.heath) k = r < 0.3 ? 'heather' : r < 0.4 ? 'crag' : pt > 0.6 && r < 0.6 ? 'gold' : '';
    else if (m === M.rock || m === M.scree) k = r < 0.22 ? 'crag' : '';
    else if (m === M.marsh) k = r < 0.5 ? 'reeds' : '';
    if (!k || k === 'fern2' || !free(x, y)) continue;
    if (k === 'crag') k = ['crag', 'crag1', 'crag2'][Math.floor(rare * 3)];
    out.push({ k, x, y });
    // flowers and shells come in company
    if (FLOWERS.includes(k) || k === 'heather' || k === 'reeds') for (let i = 0; i < 2; i++) { const X = x + Math.round((rnd(gx, gy, 20 + i) - 0.5) * 46), Y = y + Math.round((rnd(gx, gy, 30 + i) - 0.5) * 34); if (rare > 0.35 && mat(X, Y) === m && free(X, Y)) out.push({ k, x: X, y: Y }); }
  }
  return out;
}
