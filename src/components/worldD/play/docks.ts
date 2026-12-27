// Round 17: where every ferry lies and the way it goes. A dock is a pier, the
// side of it the boat lies along, which way its bow points and where people
// step across. Courses are worked out for the whole hull, in curves a boat can
// hold, and kept in assets/sea.json (scripts/island/bake-sea.mjs); nothing is
// decided while somebody is aboard.
import { quayPier, isSea, type Pier } from './harbour.ts';
import { BOAT, CRAFT, type BoatKind } from './boats.ts';
import { aboard } from './hulls.ts';
import type { Grid } from '../world.ts';
export type Side = 'a' | 'b';
export type Pose = [number, number, number]; // x, y, heading: 0 east, a quarter turn south
export type Dock = { pier: [number, number, 's' | 'e' | 'w', number, number]; /** lies across the pier's end, or along its left or right side */ lie: 'end' | 'l' | 'r'; bow: 0 | 1 | 2 | 3; /** how far back from the pier's end the gangway comes down */ /** only this way round */ one?: boolean; back?: number; /** backing out: which way the bow comes round, -1 to the left */ swing?: 1 | -1; /** no room to go ahead with this bow: back away first, so far and so much */ aback?: Record<number, [number, number]> };
const Q = Math.PI / 2;
export const DOCKS: Record<Side, Dock>[] = [
  { a: { pier: [3672, 3848, 's', 160, 0], lie: 'l', bow: 3, back: 40, swing: 1 }, b: { pier: [1532, 4488, 's', 92, 0], lie: 'end', bow: 0, one: true } },
  { a: { pier: [5976, 1528, 's', 48, 0], lie: 'end', bow: 0, aback: { 2: [60, -1] } }, b: { pier: [5528, 2240, 's', 72, 0], lie: 'end', bow: 0 } },
  { a: { pier: [3672, 3848, 's', 160, 0], lie: 'r', bow: 3, back: 34, swing: 1 }, b: { pier: [2104, 4384, 's', 52, 0], lie: 'end', bow: 0 } },
  { a: { pier: [4464, 3960, 's', 52, 0], lie: 'end', bow: 0 }, b: { pier: [5144, 4344, 'w', 96, 0], lie: 'end', bow: 1, one: true } },
  { a: { pier: [552, 1216, 'w', 76, 1], lie: 'end', bow: 3 }, b: { pier: [428, 1052, 'e', 64, 0], lie: 'end', bow: 3 } },
  { a: { pier: [3520, 3800, 's', 152, 0], lie: 'r', bow: 3, back: 34, swing: -1 }, b: { pier: [5630, 1868, 's', 92, 1], lie: 'end', bow: 0 } },
  { a: { pier: [5624, 3850, 's', 52, 0], lie: 'end', bow: 0 }, b: { pier: [5304, 4584, 's', 44, 0], lie: 'end', bow: 0 } },
];
/** One way of lying there. out: how it gets clear of the pier, a string of
 * poses; astern when it backs away. in: the pose it comes in from. */
export type Way = { bow: number; pose: Pose; out: Pose[]; astern: boolean; in: Pose };
export type Berth = { pier: Pier; ways: Way[]; /** where one stands to go aboard */ step: [number, number]; /** the gangplank: on the pier, on the deck */ plank: [number, number, number, number] };
export function berthOf(k: BoatKind, d: Dock): Berth {
  const p: Pier = { ...quayPier(d.pier), slim: d.lie !== 'end' }, B = BOAT[k], st = aboard(k).stand, dx = p.dir === 'e' ? 1 : p.dir === 'w' ? -1 : 0, dy = p.dir === 's' ? 1 : 0, end = [p.x + dx * p.len, p.y + dy * p.len], big = B.L > 50;
  // out: the way from the pier to the water; gap: hull to planks
  const back = d.back ?? 0, out: [number, number] = d.lie === 'end' ? [dx, dy] : d.lie === 'l' ? [-1, 0] : [1, 0], half = d.lie === 'end' ? 0 : 12, gap = out[1] ? 9 + B.D * 0.5 : 5;
  const ex = end[0] - (d.lie === 'end' ? 0 : dx * back) + out[0] * half, ey = end[1] - (d.lie === 'end' ? 0 : dy * back) + out[1] * half; // the edge one steps off
  const ways = (d.lie !== 'end' ? [3] : d.one ? [d.bow] : [d.bow, (d.bow + 2) % 4]).map((bow): Way => {
    const h = bow * Q, x = Math.round(ex + out[0] * (B.D + gap) - Math.cos(h) * st[0]), y = Math.round(ey + out[1] * (B.D + gap) - Math.sin(h) * st[0]);
    const slip = big ? 30 : 16, R = RADIUS(k), way: Pose[] = [];
    // backing: straight, then the stern swings away and the bow comes round
    const aback = (run: number, turn: number) => { let [X, Y, H] = way[way.length - 1]; const n = Math.round(run / 10), m = Math.round((Math.abs(turn) * R) / 10); for (let i = 0; i < n + m; i++) { if (i >= n) H += turn / m; X -= Math.cos(H) * 10; Y -= Math.sin(H) * 10; way.push([X, Y, H]); } };
    if (d.lie === 'end') {
      const off: Pose = [x + out[0] * slip, y + out[1] * slip, h]; for (let i = 0; i <= 8; i++) way.push([x + (off[0] - x) * (i / 8), y + (off[1] - y) * (i / 8), h]);
      const back = d.aback?.[bow]; if (back) aback(back[0], back[1]);
      return { bow, pose: [x, y, h], out: way, astern: !!back, in: off };
    }
    way.push([x, y, h]); aback(115, -1.3 * (d.swing ?? 1));
    return { bow, pose: [x, y, h], out: way, astern: true, in: [x, y + 130, h] };
  });
  const step: [number, number] = [Math.round(ex - out[0] * 7), Math.round(ey - out[1] * 5)]; p.head = step; p.berth = [ways[0].pose[0], ways[0].pose[1]];
  return { pier: p, ways, step, plank: [Math.round(ex - out[0] * 5), Math.round(ey - out[1] * 4), Math.round(ex + out[0] * (gap + 5)), Math.round(ey + out[1] * (gap + 5))] };
}
export const RADIUS = (k: BoatKind) => (BOAT[k].L > 50 ? 104 : k === 'launch' ? 46 : 34);
export const BERTHS: Record<Side, Berth>[] = DOCKS.map((d, i) => { const a = berthOf(CRAFT[i], d.a), b = berthOf(CRAFT[i], d.b); return { a, b }; });
{ const one = new Map<string, Pier>(); for (const q of BERTHS) for (const e of [q.a, q.b]) { const k = e.pier.x + ',' + e.pier.y, had = one.get(k); if (had) e.pier = had; else one.set(k, e.pier); } }
export const PIERS17: Pier[] = [...new Set(BERTHS.flatMap((q) => [q.a.pier, q.b.pier]))];
/** Every place a ferry may be lying: nothing else may be there. */
export const LAIN = (but = -1): Block[] => BERTHS.flatMap((q, i) => (i === but ? [] : (['a', 'b'] as const).flatMap((e) => q[e].ways.map((w) => ({ k: CRAFT[i], pose: w.pose })))));

/** Points round the outline of a hull on the water, for a pose. */
export function outline(k: BoatKind, [x, y, h]: Pose, pad = 0): [number, number][] {
  const B = BOAT[k], L = B.L + pad, D = B.D + pad, c = Math.cos(h), s = Math.sin(h), wl = B.H * 0.75, out: [number, number][] = [];
  for (const [u, v] of [[-L, -D], [-L * 0.6, -D], [-L * 0.2, -D], [L * 0.2, -D], [L * 0.6, -D], [L, 0], [L * 0.6, D], [L * 0.2, D], [-L * 0.2, D], [-L * 0.6, D], [-L, D], [0, 0], [L * 0.5, 0], [-L * 0.5, 0]]) out.push([x + u * c - v * s, y + u * s + v * c + (v * c + u * s >= 0 ? wl : 0)]);
  return out;
}
/** Do two hulls touch? Each taken as beads along its keel. */
export function touch(k: BoatKind, a: Pose, m: BoatKind, b: Pose, pad = 0) {
  const A = BOAT[k], B = BOAT[m], r = A.D + B.D + pad; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const p = (i / 4) * (A.L - A.D), q = (j / 4) * (B.L - B.D); if (Math.hypot(a[0] + Math.cos(a[2]) * p - b[0] - Math.cos(b[2]) * q, a[1] + Math.sin(a[2]) * p - b[1] - Math.sin(b[2]) * q) < r) return true; } return false;
}
export type Block = { k: BoatKind; pose: Pose };

/** Shortest smooth way between two poses: arcs of one radius and straights. */
function dubins(a: Pose, b: Pose, R: number): Pose[] | null {
  const T = Math.PI * 2, mod = (v: number) => ((v % T) + T) % T, dx = b[0] - a[0], dy = b[1] - a[1], D = Math.hypot(dx, dy) / R, th = mod(Math.atan2(dy, dx)), al = mod(a[2] - th), be = mod(b[2] - th), sa = Math.sin(al), sb = Math.sin(be), ca = Math.cos(al), cb = Math.cos(be), cab = Math.cos(al - be);
  let best: [number, number, number, string] | null = null, L = 1e9; const tryIt = (t: number, p: number, q: number, w: string) => { if (t + p + q < L) { L = t + p + q; best = [t, p, q, w]; } };
  { const p2 = 2 + D * D - 2 * cab + 2 * D * (sa - sb); if (p2 >= 0) { const n = Math.atan2(cb - ca, D + sa - sb); tryIt(mod(-al + n), Math.sqrt(p2), mod(be - n), 'LSL'); } }
  { const p2 = 2 + D * D - 2 * cab + 2 * D * (sb - sa); if (p2 >= 0) { const n = Math.atan2(ca - cb, D - sa + sb); tryIt(mod(al - n), Math.sqrt(p2), mod(-be + n), 'RSR'); } }
  { const p2 = -2 + D * D + 2 * cab + 2 * D * (sa + sb); if (p2 >= 0) { const p = Math.sqrt(p2), n = Math.atan2(-ca - cb, D + sa + sb) - Math.atan2(-2, p); tryIt(mod(-al + n), p, mod(-be + n), 'LSR'); } }
  { const p2 = D * D - 2 + 2 * cab - 2 * D * (sa + sb); if (p2 >= 0) { const p = Math.sqrt(p2), n = Math.atan2(ca + cb, D - sa - sb) - Math.atan2(2, p); tryIt(mod(al - n), p, mod(be - n), 'RSL'); } }
  if (!best) return null; const [t, p, q, w] = best as [number, number, number, string], out: Pose[] = [a]; let [x, y, h] = a;
  for (const [len, m] of [[t, w[0]], [p, 'S'], [q, w[2]]] as [number, string][]) { const n = Math.max(1, Math.ceil((len * R) / 12)), e = len / n; for (let i = 0; i < n; i++) { if (m === 'S') { x += Math.cos(h) * e * R; y += Math.sin(h) * e * R; } else { const g = m === 'L' ? 1 : -1; x += (Math.sin(h + g * e) - Math.sin(h)) * R * g; y += (-Math.cos(h + g * e) + Math.cos(h)) * R * g; h += g * e; } out.push([x, y, h]); } }
  return out;
}
/** A course from clear of one berth to clear of another. */
export function course(g: Grid, k: BoatKind, a: Pose, b: Pose, blocks: Block[], rocks: [number, number, number][]): Pose[] | null {
  const R = RADIUS(k), pad = BOAT[k].L > 50 ? 9 : 5, memo = new Map<number, boolean>();
  const clear = (q: Pose, tight = false) => {
    if (!tight && (q[0] < 70 || q[1] < 70 || q[0] > 6330 || q[1] > 4730)) return false; // the picture stops at the edge of the map, so the boat keeps inside it
    for (const [x, y] of outline(k, q, tight ? 3 : pad)) if (!isSea(g, x, y)) return false;
    for (const r of rocks) if (Math.hypot(r[0] - q[0], r[1] - q[1]) < r[2] + BOAT[k].L * 0.75) return false;
    return !blocks.some((o) => Math.abs(o.pose[0] - q[0]) < 140 && Math.abs(o.pose[1] - q[1]) < 140 && touch(k, q, o.k, o.pose, tight ? 3 : 12));
  };
  const fine = (P: Pose[] | null) => !!P && P.every((q, i) => clear(q, i < 5 || i > P.length - 6));
  const straight = dubins(a, b, R); if (fine(straight)) return straight;
  // over the open sea in steps a boat can make
  const N = 16, TA = (Math.PI * 2) / N, st = R * TA, C = Math.max(16, R * 0.3), key = (q: Pose) => (Math.round(q[1] / C) * 600 + Math.round(q[0] / C)) * N + (((Math.round(q[2] / TA) % N) + N) % N);
  type Node = { q: Pose; g: number; f: number; up: Node | null; turn: number }; const heap: Node[] = [], push = (n: Node) => { heap.push(n); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const o = heap[0], l = heap.pop()!; if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; const c = i * 2 + 1; if (c < heap.length && heap[c].f < heap[m].f) m = c; if (c + 1 < heap.length && heap[c + 1].f < heap[m].f) m = c + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return o; };
  const h = (q: Pose) => Math.hypot(q[0] - b[0], q[1] - b[1]), seen = new Set<number>(); push({ q: a, g: 0, f: h(a), up: null, turn: 0 }); let end: Pose[] | null = null, from: Node | null = null;
  for (let n = 0; heap.length && n < 150000; n++) {
    const c = pop(), id = key(c.q); if (seen.has(id)) continue; seen.add(id);
    if (h(c.q) < R * 6 && n % 3 === 0 || h(c.q) < R * 2.5) { const P = dubins(c.q, b, R); if (fine(P)) { end = P; from = c; break; } }
    for (const t of [0, 1, -1]) { const [x, y, a0] = c.q, q: Pose = t ? [x + (Math.sin(a0 + t * TA) - Math.sin(a0)) * R * t, y + (Math.cos(a0) - Math.cos(a0 + t * TA)) * R * t, a0 + t * TA] : [x + Math.cos(a0) * st, y + Math.sin(a0) * st, a0]; if (q[0] < 70 || q[1] < 70 || q[0] > 6330 || q[1] > 4730) continue; const i = key(q); if (seen.has(i)) continue; let ok = memo.get(i); if (ok === undefined) { ok = clear(q, h(q) < R && false) || (c.g < R * 1.5 && clear(q, true)); memo.set(i, ok); } if (!ok) continue; const g2 = c.g + st * (t ? 1.12 : 1) + (t !== c.turn ? 6 : 0); push({ q, g: g2, f: g2 + h(q) * 1.05, up: c, turn: t }); }
  }
  if (!end) return null; const nodes: Pose[] = []; for (let c = from; c; c = c.up) nodes.push(c.q); nodes.reverse(); nodes.push(b);
  // pulled straight: from each point the furthest one a single clean curve reaches
  const out: Pose[] = [a]; let i = 0; while (i < nodes.length - 1) { let P: Pose[] | null = null, j = nodes.length - 1; for (; j > i; j -= Math.max(1, (j - i) >> 3)) { P = dubins(nodes[i], nodes[j], R); if (fine(P)) break; } if (j <= i || !P) { j = i + 1; P = i + 1 === nodes.length - 1 ? end : dubins(nodes[i], nodes[j], R)!; } out.push(...P.slice(1)); i = j; }
  return out;
}
/** How near a course comes to anything solid: for the checks. */
export function check(g: Grid, k: BoatKind, P: Pose[], blocks: Block[]) { let land = 0, hit = 0, bend = 0; P.forEach((q, i) => { for (const [x, y] of outline(k, q, 0)) if (!isSea(g, x, y)) { land++; break; } if (blocks.some((o) => touch(k, q, o.k, o.pose))) hit++; if (i) { let d = Math.abs(q[2] - P[i - 1][2]) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; bend = Math.max(bend, d / Math.max(1, Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]))); } }); return { land, hit, minRadius: Math.round(1 / Math.max(1e-6, bend)) }; }
