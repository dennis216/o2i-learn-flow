// Round 9: where the boats lie and how they go. A pier is stamped into the
// level grid when the map loads (planks, walkable at the shore's level), the
// ferry lies at its head, and a crossing follows open water round the islands.
import { F, M, isFace, type Grid } from '../world.ts';
export type Pier = { x: number; y: number; dir: 's' | 'e' | 'w'; len: number; level: number; land: [number, number]; head: [number, number]; berth: [number, number]; piles: [number, number, boolean][]; /** no wider at its end: boats lie along it */ slim?: boolean };
const at = (g: Grid, x: number, y: number) => (Math.max(0, Math.min(g.H - 1, y >> 2)) * g.W + Math.max(0, Math.min(g.W - 1, x >> 2)));
export const isSea = (g: Grid, x: number, y: number) => g.mat[at(g, x, y)] <= M.reef && !(g.flag[at(g, x, y)] & F.bridge);

/** The nearest stretch of shore from which a straight pier reaches water open
 * enough for the ferry. roam: how far one can walk from there, 0 to 1; a
 * ledge that leads nowhere is taken only when there is no other shore. */
export function findPier(g: Grid, x0: number, y0: number, walkable: (x: number, y: number) => boolean, taken: Pier[], roam: (x: number, y: number) => number = () => 1): Pier | null {
  const room = (x: number, y: number) => { for (let i = -72; i <= 72; i += 12) for (let j = -20; j <= 30; j += 10) if (!isSea(g, x + i, y + j)) return false; return taken.every((p) => Math.abs(p.berth[0] - x) > 150 || Math.abs(p.berth[1] - y) > 60); };
  let best: Pier | null = null, bs = 1e9;
  for (let r = 0; r <= 280; r += 8) {
    if (best && r > bs) break;
    for (let a = 0; a < 40; a++) {
      const x = Math.round((x0 + Math.cos(a * 0.157) * r) / 8) * 8, y = Math.round((y0 + Math.sin(a * 0.157) * r) / 8) * 8;
      if (!walkable(x, y)) continue;
      for (const [dir, dx, dy] of [['s', 0, 1], ['e', 1, 0], ['w', -1, 0]] as const) {
        // off the shore within a step, then only water
        let wet = 0; for (let k = 8; k <= 28 && !wet; k += 4) if (isSea(g, x + dx * k, y + dy * k)) wet = k; else if (isFace(g.mat[at(g, x + dx * k, y + dy * k)]) || !walkable(x + dx * k, y + dy * k) && !(g.mat[at(g, x + dx * k, y + dy * k)] <= M.rockshore)) break;
        if (!wet) continue;
        for (let len = wet + 28; len <= 150; len += 8) {
          // beside a south pier's head, never before it: the wheelhouse would
          // stand in front of whoever is waiting there
          const hx = x + dx * len, hy = y + dy * len, tries: [number, number][] = dir === 's' ? [[hx + 90, hy - 8], [hx - 90, hy - 8]] : [[hx + dx * 68, hy + 2]];
          const berth = tries.find(([u, v]) => room(u, v));
          if (!berth) continue;
          let clear = true; for (let k = wet + 4; k < len; k += 4) if (!isSea(g, x + dx * k, y + dy * k)) clear = false;
          if (!clear) break;
          const score = r + len * 0.6 + (dir === 's' ? 0 : 30);
          if (score < bs && score + (1 - roam(x, y)) * 600 < bs) { bs = score + (1 - roam(x, y)) * 600; best = { x, y, dir, len, level: g.flag[at(g, x, y)] & 7, land: [x, y], head: [hx - dx * 8, hy - dy * 8], berth, piles: [] }; }
          break;
        }
      }
    }
  }
  return best;
}
export function layPier(g: Grid, p: Pier) {
  const HW = 12, put = (x: number, y: number) => { const i = at(g, x, y); if (g.mat[i] <= M.wetsand || g.mat[i] === M.rockshore || g.mat[i] === 27) g.flag[i] = (g.flag[i] & ~(7 | F.block | F.cliff | F.stairs)) | F.bridge | p.level; };
  const dx = p.dir === 'e' ? 1 : p.dir === 'w' ? -1 : 0, dy = p.dir === 's' ? 1 : 0;
  for (let k = 0; k <= p.len; k += 2) for (let s = -HW; s < HW; s += 2) put(p.x + dx * k + (dy ? s : 0), p.y + dy * k + (dx ? s : 0));
  // a wider head to stand about on and fish from
  if (!p.slim) for (let k = p.len - 20; k <= p.len; k += 2) for (let s = -HW * 2; s < HW * 2; s += 2) put(p.x + dx * k + (dy ? s : 0), p.y + dy * k + (dx ? s : 0));
  for (let k = 26; k <= p.len; k += 22) for (const s of [-1, 1]) { const w = k > p.len - 22 && !p.slim ? HW * 2 : HW; p.piles.push(dy ? [p.x + s * w, p.y + k, k > p.len - 22] : [p.x + dx * k, p.y + (s > 0 ? w : -w + 4), s > 0 || k > p.len - 22]); }
}

/** A pier built where a plan puts it, off a stone quay (land14.ts). */
export const quayPier = ([x, y, dir, len, level]: [number, number, 's' | 'e' | 'w', number, number]): Pier => { const dx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, dy = dir === 's' ? 1 : 0, hx = x + dx * len, hy = y + dy * len; return { x, y, dir, len, level, land: [x - dx * 14, y - dy * 14], head: [hx - dx * 8, hy - dy * 8], berth: dir === 's' ? [hx + 90, hy - 8] : [hx + dx * 68, hy + 2], piles: [] }; };

/** A crossing over open water: 32 px cells, kept off the land, then pulled
 * straight. */
export function seaRoute(g: Grid, a: [number, number], b: [number, number]): [number, number][] {
  const C = 32, W = 200, H = 150, ok = new Int8Array(W * H).fill(-1);
  const open = (i: number) => { if (ok[i] < 0) { const x = (i % W) * C + 16, y = Math.floor(i / W) * C + 16; let n = 0; for (const [u, v] of [[0, 0], [-60, 0], [60, 0], [0, -26], [0, 32], [-40, 24], [40, 24]]) if (!isSea(g, x + u, y + v)) n++; ok[i] = n ? 0 : 1; } return ok[i] === 1; };
  const cell = (p: [number, number]) => { const cx = Math.floor(p[0] / C), cy = Math.floor(p[1] / C); for (let r = 0; r < 6; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = cx + i, Y = cy + j; if (X >= 0 && Y >= 0 && X < W && Y < H && open(Y * W + X)) return Y * W + X; } return -1; };
  const s = cell(a), e = cell(b); if (s < 0 || e < 0) return [a, b];
  const D = new Float64Array(W * H).fill(1e9), P = new Int32Array(W * H).fill(-1), Q: [number, number][] = [[0, s]]; D[s] = 0;
  const h = (i: number) => Math.hypot((i % W) - (e % W), Math.floor(i / W) - Math.floor(e / W));
  while (Q.length) {
    let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i;
    const [, u] = Q[m]; Q[m] = Q[Q.length - 1]; Q.pop();
    if (u === e) break;
    const ux = u % W, uy = Math.floor(u / W);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const X = ux + i, Y = uy + j; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const v = Y * W + X; if (!open(v)) continue; const d = D[u] + Math.hypot(i, j); if (d < D[v] - 1e-6) { D[v] = d; P[v] = u; Q.push([d + h(v), v]); } }
  }
  if (P[e] < 0 && e !== s) return [a, b];
  const pts: [number, number][] = [b]; for (let i = e; i >= 0; i = P[i]) pts.push([(i % W) * C + 16, Math.floor(i / W) * C + 16]); pts.push(a); pts.reverse();
  const see = (p: [number, number], q: [number, number]) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 16); for (let i = 1; i < n; i++) { const x = p[0] + ((q[0] - p[0]) * i) / n, y = p[1] + ((q[1] - p[1]) * i) / n; if (!open(Math.floor(y / C) * W + Math.floor(x / C))) return false; } return true; };
  const out = [pts[0]]; let i = 0;
  while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !see(pts[i], pts[j])) j--; out.push(pts[j]); i = j; }
  // round the corners
  let r = out; for (let k = 0; k < 2; k++) r = r.flatMap((p, n) => (n === 0 || n === r.length - 1 ? [p] : [[p[0] * 0.75 + r[n - 1][0] * 0.25, p[1] * 0.75 + r[n - 1][1] * 0.25], [p[0] * 0.75 + r[n + 1][0] * 0.25, p[1] * 0.75 + r[n + 1][1] * 0.25]] as [number, number][]));
  return r;
}
