// Round 17: finding the way. A place asked for, on foot over ground a person
// can really stand on, keeping to the roads where there are any; to a pier
// first when there is water between. The search runs a little in every frame,
// so asking for the far end of the island never holds the picture up.
import { BERTHS, type Side } from './docks.ts';
type Pt = [number, number];
export const G = 8, MAXN = 800 * 600;
/** Pixels to a metre, for what is told to the player: a tile is one metre. */
export const METRE = 16;
export type Deps = { stand: (x: number, y: number, lv: number, r?: number) => number; road: (x: number, y: number) => boolean };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** One search over the whole island, made of short turns. */
export class Search {
  path: Pt[] | null = null; done = false; n = 0;
  private W = 800; private H = 600; private g = new Float32Array(MAXN).fill(1e9); private from = new Int32Array(MAXN).fill(-1); private lv = new Int8Array(MAXN); private shut = new Uint8Array(MAXN);
  private hf: number[] = []; private hn: number[] = []; private s: number; private e: number; private best: number; private bd = 1e9;
  constructor(private d: Deps, a: { x: number; y: number; level: number }, private b: { x: number; y: number }) {
    this.s = this.cell(a.x, a.y); this.e = this.cell(b.x, b.y); this.best = this.s; this.g[this.s] = 0; this.lv[this.s] = a.level; this.push(0, this.s);
  }
  private cell(x: number, y: number) { return Math.max(0, Math.min(this.H - 1, Math.floor(y / G))) * this.W + Math.max(0, Math.min(this.W - 1, Math.floor(x / G))); }
  private push(f: number, n: number) { const { hf, hn } = this; let i = hf.length; hf.push(f); hn.push(n); while (i) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hf[i] = hf[p]; hn[i] = hn[p]; i = p; } hf[i] = f; hn[i] = n; }
  private pop() { const { hf, hn } = this, top = hn[0], f = hf.pop()!, n = hn.pop()!, L = hf.length; if (L) { let i = 0; for (;;) { let m = 2 * i + 1; if (m >= L) break; if (m + 1 < L && hf[m + 1] < hf[m]) m++; if (hf[m] >= f) break; hf[i] = hf[m]; hn[i] = hn[m]; i = m; } hf[i] = f; hn[i] = n; } return top; }
  /** Go on for so many milliseconds. */
  step(ms: number) {
    if (this.done) return; const t0 = performance.now(), { W, H, g, lv, shut, d } = this, ex = this.e % W, ey = (this.e / W) | 0;
    while (this.hf.length) {
      if ((++this.n & 63) === 0 && performance.now() - t0 > ms) return;
      const c = this.pop(); if (shut[c]) continue; shut[c] = 1; const cx = c % W, cy = (c / W) | 0, far = Math.hypot(cx - ex, cy - ey);
      if (far < this.bd) { this.bd = far; this.best = c; }
      if (c === this.e || far < 1.5) { this.best = c; break; }
      if (this.n > 260000) break;
      for (const [dx, dy] of DIRS) {
        const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue; const m = y * W + x; if (shut[m]) continue;
        const X = x * G + 4, Y = y * G + 4, q = g[c] + (dx && dy ? 1.414 : 1) * (d.road(X, Y) ? 1 : 1.7); if (q >= g[m]) continue;
        const l = d.stand(X, Y, lv[c], 4); if (l < 0) continue;
        // a corner may not be cut where the ground beside it cannot be stood on
        if (dx && dy && (d.stand(X, cy * G + 4, lv[c], 3) < 0 || d.stand(cx * G + 4, Y, lv[c], 3) < 0)) continue;
        g[m] = q; this.from[m] = c; lv[m] = l; this.push(q + Math.hypot(x - ex, y - ey) * 1.08, m);
      }
    }
    this.done = true;
    // as near as one can get, if the thing itself stands on ground nobody can
    if (this.bd > 9) return;
    const p: Pt[] = []; for (let i = this.best; i >= 0; i = this.from[i]) { p.push([(i % W) * G + 4, ((i / W) | 0) * G + 4]); if (i === this.s) break; }
    p.reverse(); this.path = p;
  }
}
/** The path without its little steps, for drawing on the ground. */
export const eased = (p: Pt[]): Pt[] => p.map((_, i) => { let x = 0, y = 0, n = 0; for (let k = Math.max(0, i - 3); k <= Math.min(p.length - 1, i + 3); k++) { x += p[k][0]; y += p[k][1]; n++; } return [x / n, y / n]; });

// ---- islands and the boats between them
const ISLES: [name: string, x0: number, y0: number, x1: number, y1: number][] = [['turtle', 1020, 4150, 1810, 4800], ['star', 1815, 4215, 2320, 4800], ['coco', 4940, 4215, 5700, 4800], ['bay', 5300, 2085, 5745, 2440], ['misty', 60, 660, 640, 1108]];
export const isleOf = (x: number, y: number) => ISLES.find((q) => x >= q[1] && x <= q[3] && y >= q[2] && y <= q[4])?.[0] ?? 'main';
/** The pier to walk to when somewhere else lies over the water; null when it does not. */
export function pierFor(a: { x: number; y: number }, b: { x: number; y: number }): { line: number; side: Side; x: number; y: number } | null {
  const from = isleOf(a.x, a.y), to = isleOf(b.x, b.y); if (from === to) return null;
  let best: { line: number; side: Side; x: number; y: number } | null = null, bd = 1e9;
  BERTHS.forEach((q, line) => { for (const side of ['a', 'b'] as const) { const p = q[side].step, o = q[side === 'a' ? 'b' : 'a'].step, i = isleOf(p[0], p[1]), j = isleOf(o[0], o[1]); if (i !== from || i === j || (j !== to && !(from !== 'main' && j === 'main'))) continue; const d = Math.hypot(p[0] - a.x, p[1] - a.y) + Math.hypot(o[0] - b.x, o[1] - b.y); if (d < bd) { bd = d; best = { line, side, x: p[0], y: p[1] }; } } });
  return best;
}
