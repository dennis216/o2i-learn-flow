// One chunk of the island's ground, start to finish: the wide land (paint.ts),
// its season (sky.ts), then the finished zones over it (ground12.ts). Runs in
// the painters' worker; on a browser without one, in the game itself.
import { CHUNK, chunkJob, setOverlay, setWoods, shownCell, type ChunkJob } from './paint';
import { data, isFace, M, type Grid } from './world';
import { isWall, STEPS, woodAt, ZONES } from './land12';
import { bend, Land, type Stand, type Zone } from './ground12';
import { setShore, shoreAt, wetAt } from './water';
import { makeClime } from './clime';
import { Shade, type Tree } from './play/grove';
import { tint } from './play/sky';
import type { Season } from './play/items.ts';
import { paintFarmGround, type FarmGround, type FarmGroundIn } from './farmGround';

type Rect = [number, number, number, number];
/** Everything the ground depends on that is only known once the houses and trees stand. */
export type Site = { grid: Grid; trees: Tree[]; walls: Rect[]; stars: Stand[]; farm: Omit<FarmGroundIn, 'water' | 'open'> };
export const CXN = Math.ceil(data.size[0] / CHUNK);

export function groundScene(site: Site) {
  const before = site.grid; let grid = site.grid, now: Season = 0;
  const clime = makeClime(() => before), woods = new Shade(site.trees);
  setShore(before); setWoods(woods, (x, y) => now === 3 && !clime.evergreen(x, y));
  const at = (x: number, y: number) => Math.min(before.H - 1, Math.max(0, y >> 2)) * before.W + Math.min(before.W - 1, Math.max(0, x >> 2));
  const land = (z: Zone, w: { x0: number; y0: number; x1: number; y1: number }) => new Land(z, {
    wood: (x, y) => Math.max(woodAt(z, x, y), woods.at(x, y)),
    open: (x, y) => {
      const e = at(x, y), f = before.flag[e], [sx, sy] = shownCell(x, y), m2 = before.mat[at(sx, sy)], gm = before.mat[e];
      if (gm <= 6 || m2 === 13 || (m2 === 12 && z.id === 'E')) return false;
      if (isWall(x, y - 3) || isWall(x, y + 3) || isWall(x - 3, y) || isWall(x + 3, y)) return shoreAt(x, y) < -3;
      return !(f & (8 | 16 | 32 | 64)) && shoreAt(x, y) < -3 && !isFace(gm) && !isFace(m2);
    },
    water: (x, y) => shoreAt(x, y) > -2,
    walls: site.walls.filter(([a, b, c, d]) => c > w.x0 - 30 && a < w.x1 + 30 && d > w.y0 - 30 && b < w.y1 + 30),
    face: isWall, steps: STEPS,
    trees: site.stars.filter((q) => q.x > Math.max(z.x0, w.x0) - 80 && q.x < Math.min(z.x1, w.x1) + 80 && q.y > Math.max(z.y0, w.y0) - 80 && q.y < Math.min(z.y1, w.y1) + 80),
  }, w);
  return {
    clime, woods,
    /** The grid once the piers are laid. */
    laid(g: Grid) { grid = g; },
    setFarm(f: FarmGround) { setOverlay(f); },
    farm(): FarmGround {
      return paintFarmGround({ ...site.farm, water: wetAt, open: (x, y) => {
        const e = at(x, y), f = before.flag[e];
        if (f & (8 | 16 | 32 | 64) || wetAt(x, y)) return false;
        const [sx, sy] = shownCell(x, y), m = before.mat[at(sx, sy)];
        return m > M.reef && !isFace(m) && !isFace(before.mat[e]);
      } });
    },
    job(k: number, season: Season): ChunkJob {
      const base = chunkJob(grid, k % CXN, Math.floor(k / CXN), data.roads, data.widths), X0 = (k % CXN) * CHUNK, Y0 = Math.floor(k / CXN) * CHUNK, G = 40;
      const zones = ZONES.filter((z) => z.x0 < X0 + CHUNK && z.x1 > X0 && z.y0 < Y0 + CHUNK && z.y1 > Y0), on: Land[] = [];
      let st = 0, row = 0, im: ImageData | null = null, px: Uint32Array | null = null;
      const job: ChunkJob = { canvas: base.canvas, ms: 0, step(budget) {
        const t0 = performance.now(); now = season;
        const end = (done: boolean) => { job.ms += performance.now() - t0; return done; };
        if (st === 0) { if (!base.step(budget)) return end(false); st = 1; if (performance.now() - t0 > budget * 0.4) return end(false); }
        const g = base.canvas.getContext('2d')!;
        if (st === 1) { tint(base.canvas, season, clime.thaw(X0, Y0)); st = 2; if (!zones.length) return end(true); return end(false); }
        if (st === 2) {
          const z = zones[on.length]; if (z) { on.push(land(z, { x0: X0 - G, y0: Y0 - G, x1: X0 + CHUNK + G, y1: Y0 + CHUNK + G })); return end(false); }
          im = g.getImageData(0, 0, CHUNK, CHUNK); px = new Uint32Array(im.data.buffer); row = Math.max(0, Math.min(...zones.map((q) => q.y0)) - Y0) & ~1; st = 3;
        }
        while (row < CHUNK) { for (const l of on) l.paint(px!, CHUNK, X0, Y0, row, row + 2, season); row += 2; if (performance.now() - t0 > budget) break; }
        if (row < CHUNK) return end(false);
        g.putImageData(im!, 0, 0); im = null; px = null; on.length = 0; return end(true);
      } };
      return job;
    },
  };
}
export type GroundScene = ReturnType<typeof groundScene>;

/** How near a way or a yard of the finished zones a point lies (0 and below: on it), for what is planted and strewn. */
export class Ways {
  private f: { z: Zone; W: number; d: Float32Array }[];
  constructor() {
    const Q = 6;
    this.f = ZONES.map((z) => {
      const W = Math.ceil((z.x1 - z.x0) / Q) + 2, H = Math.ceil((z.y1 - z.y0) / Q) + 2, d = new Float32Array(W * H).fill(99);
      const box = (x0: number, y0: number, x1: number, y1: number, f: (x: number, y: number) => number) => { for (let j = Math.max(0, Math.floor((y0 - z.y0) / Q)); j <= Math.min(H - 1, Math.ceil((y1 - z.y0) / Q)); j++) for (let i = Math.max(0, Math.floor((x0 - z.x0) / Q)); i <= Math.min(W - 1, Math.ceil((x1 - z.x0) / Q)); i++) { const v = f(z.x0 + i * Q, z.y0 + j * Q), k = j * W + i; if (v < d[k]) d[k] = v; } };
      for (const w of z.ways) { const P = bend(w.pts), R = w.w / 2, m = R + 26; for (let s = 1; s < P.length; s++) { const [ax, ay] = P[s - 1], [bx, by] = P[s], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1; box(Math.min(ax, bx) - m, Math.min(ay, by) - m, Math.max(ax, bx) + m, Math.max(ay, by) + m, (x, y) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)); return Math.hypot(x - ax - dx * t, (y - ay - dy * t) * 1.1) - R; }); } }
      for (const q of z.spots) if (q.k !== 'moss' && q.k !== 'litter') box(q.x - q.rx - 26, q.y - q.ry - 26, q.x + q.rx + 26, q.y + q.ry + 26, (x, y) => { const u = Math.abs(x - q.x), v = Math.abs(y - q.y); if (q.box) { const a = u - q.rx, b = v - q.ry; return Math.max(a, b) < 0 ? Math.max(a, b) : Math.hypot(Math.max(0, a), Math.max(0, b)); } return (Math.hypot(u / q.rx, v / q.ry) - 1) * Math.min(q.rx, q.ry); });
      return { z, W, d };
    });
  }
  near(x: number, y: number) {
    let m = 99;
    for (const { z, W, d } of this.f) if (x >= z.x0 && y >= z.y0 && x < z.x1 && y < z.y1) { const X = (x - z.x0) / 6, Y = (y - z.y0) / 6, i = X | 0, j = Y | 0, u = X - i, v = Y - j, k = j * W + i; m = Math.min(m, (d[k] * (1 - u) + d[k + 1] * u) * (1 - v) + (d[k + W] * (1 - u) + d[k + W + 1] * u) * v); }
    return m;
  }
}
