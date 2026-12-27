// Works out every ferry's course; run by scripts/island/bake-sea.mjs, never by the game.
import type { Grid } from '../world.ts';
import { data } from '../world.ts';
import { CRAFT } from './boats.ts';
import { BERTHS, check, course, LAIN, PIERS17, type Block, type Pose } from './docks.ts';
import { layPier } from './harbour.ts';
export function bakeSea(g: Grid, old: { x: number; y: number; len: number }[], only?: string[]) {
  for (const o of old) for (let y = o.y - 30; y < o.y + o.len + 30; y += 2) for (let x = o.x - o.len - 30; x < o.x + o.len + 30; x += 2) { const i = (y >> 2) * g.W + (x >> 2); if (g.mat[i] <= 5) g.flag[i] &= ~16; }
  for (const q of PIERS17) layPier(g, q);
  const rocks = data.props.filter((q) => q.k === 'seastack').map((q) => [q.x, q.y, 34] as [number, number, number]), out: Record<string, { to: number; p: number[] }> = {}, told: Record<string, unknown> = {};
  // a crown that leans out over the water hides the boat behind it: pass a little farther off, except close to a dock
  const quay = BERTHS.flatMap((q) => [...q.a.ways, ...q.b.ways].map((w) => w.in)), wet = (x: number, y: number) => { const m = g.mat[(Math.round(y) >> 2) * g.W + (Math.round(x) >> 2)]; return m <= 5; };
  for (const [tx, ty] of data.trees) if (wet(tx, ty - 62) && !quay.some((q) => Math.hypot(q[0] - tx, q[1] - ty) < 210)) rocks.push([tx, ty - 46, 26]);
  const go = (id: string, i: number, from: Pose, ways: { bow: number; in: Pose }[], bl: Block[], own: Pose[]) => {
    let best: { len: number; to: number; P: Pose[] } | null = null;
    for (const v of ways) { const P = course(g, CRAFT[i], from, v.in, bl, rocks); if (!P) continue; let len = 0; for (let j = 1; j < P.length; j++) len += Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); if (!best || len < best.len) best = { len, to: v.bow, P }; }
    if (!best) { told[id] = 'NO WAY'; return; }
    const e = best.P.length - 1; out[id] = { to: best.to, p: best.P.filter((_, n) => n % 2 === 0 || n === e).flatMap((q) => [Math.round(q[0]), Math.round(q[1]), Math.round(q[2] * 1000)]) };
    told[id] = { len: Math.round(best.len), to: best.to, ...check(g, CRAFT[i], best.P, bl), own: check(g, CRAFT[i], own, bl) };
  };
  BERTHS.forEach((q, i) => { for (const s of ['a', 'b'] as const) for (const w of q[s].ways) { const id = i + s + w.bow; if (only && !only.some((o) => id.startsWith(o))) continue; go(id, i, w.out[w.out.length - 1], q[s === 'a' ? 'b' : 'a'].ways, LAIN(i), [...w.out, w.in]); } });
  if (!only || only.includes('open')) go('open', 5, [4180, 4560, Math.PI], BERTHS[5].a.ways, LAIN(5), []);
  return { out, told };
}
