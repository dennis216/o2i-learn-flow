import { climb } from './islandSeasons.ts';
import type { Spot } from './island';

// Spread-out layout for the starting region. Ids stay the same so saves keep
// working; only where each place stands on the island changes.
// [old x, old y, new x, new y]
export const moved: Record<string, [number, number, number, number]> = {
  grove: [93, 131, 175, -290],
  timber0: [93, 131, 175, -290],
  timber1: [520, 44, 620, -90],
  timber2: [134, -74, 230, -110],
  wild: [162, 143, 300, -330],
  dog: [197, 191, 360, -140],
  camp: [239, 178, 265, 165],
  post: [213, 98, 515, 40],
  well: [308, 106, 250, 60],
  dry: [306, 186, 370, 135],
  plot: [366, 162, 560, 132],
  farm: [456, 190, 470, 160],
  rocks: [420, 89, 560, -330],
  carpentry: [447, -102, 430, -250],
};

// How the scenery tied to a place has to slide to follow it.
export function shiftOf(id: string): [number, number] {
  const m = moved[id];
  return m ? [m[2] - m[0], m[3] - m[1]] : [0, 0];
}

export function relocate(spots: Record<string, Spot>) {
  for (const [id, [, , x, y]] of Object.entries(moved))
    if (spots[id]?.map === 0) spots[id] = { ...spots[id], x, y };
}

// The first region before the cable and sundial open the rest of the island.
export const startRegion = { east: 700, north: -410 };
// The cached terrain canvas: world (0, 0) sits at (ox, oy).
export const canvas = { ox: 1440, oy: 1330, w: 3420, h: 1800 };
// The island's extent before and after each expansion is bought.
export const extent = {
  left: [-1060, -1290],
  right: [1600, 1830],
  top: [-1000, -1190],
  bottom: [281, 422],
};
// Lakes in the outer island: [x, y, half width, half height, shape seed].
export const lakes = [
  [1360, -330, 170, 78, 1],
  [-790, -770, 150, 66, 2],
  [1240, -820, 112, 50, 3],
  [-650, -90, 92, 42, 4],
] as const;
/** Below 1 inside the lake (the shore is a ring just under 1). */
export function lakeDepth(k: number, x: number, y: number) {
  const [cx, cy, w, h, seed] = lakes[k];
  const dx = (x - cx) / w,
    dy = (y - cy) / h,
    a = Math.atan2(dy, dx);
  const wobble =
    1 +
    0.13 * Math.sin(a * 3 + seed * 1.7) +
    0.07 * Math.sin(a * 5 + seed * 4.1) +
    0.03 * Math.sin(a * 11 + seed);
  return Math.hypot(dx, dy) / wobble;
}
export function inLake(x: number, y: number) {
  for (let k = 0; k < lakes.length; k++) {
    const [cx, cy, w, h] = lakes[k];
    if (Math.abs(x - cx) > w * 1.3 || Math.abs(y - cy) > h * 1.3) continue;
    if (lakeDepth(k, x, y) < 0.97) return true;
  }
  return false;
}

// Two river crossings; a road that spans the river goes over the nearer one.
export const bridges = [123, -190];
export const riverX = (y: number) => 36 + Math.sin((y + 259) / 57) * 27;
export function viaBridge(
  a: { x: number; y: number },
  b: { x: number; y: number },
) {
  const sa = Math.sign(a.x - riverX(a.y)),
    sb = Math.sign(b.x - riverX(b.y));
  if (sa === sb || a.y > 259 || b.y > 259) return [a, b];
  const mid = (a.y + b.y) / 2;
  const y = bridges.reduce((u, v) =>
    Math.abs(v - mid) < Math.abs(u - mid) ? v : u,
  );
  const x = riverX(y);
  return [a, { x: x + sa * 30, y }, { x: x - sa * 30, y }, b];
}

// The road network: a ring road round the heart of the first region, with
// lanes off it to each place and on to the rest of the island.
export type Road = [string, string, 'main' | 'lane'];
export const roads: Road[] = [
  // Ring road: courtyard, cabin plot, sawmill bend, homestead, post and farm.
  ['camp', 'well', 'main'],
  ['well', 'building', 'main'],
  ['building', 'timber2', 'main'],
  ['timber2', 'dog', 'main'],
  ['dog', 'home', 'main'],
  ['home', 'post', 'main'],
  ['post', 'plot', 'main'],
  ['plot', 'farm', 'main'],
  ['farm', 'dry', 'main'],
  ['dry', 'camp', 'main'],
  ['camp', 'beach', 'main'],
  // Lanes in the first region.
  ['camp', 'tide', 'lane'],
  ['well', 'cape', 'lane'],
  ['dry', 'dock', 'lane'],
  ['farm', 'wormflat', 'lane'],
  ['dog', 'carpentry', 'lane'],
  ['carpentry', 'rocks', 'lane'],
  ['carpentry', 'wild', 'lane'],
  ['wild', 'grove', 'lane'],
  ['grove', 'ruins', 'lane'],
  ['ruins', 'timber2', 'lane'],
  ['timber2', 'winch', 'lane'],
  ['home', 'timber1', 'lane'],
  ['timber1', 'flowers', 'lane'],
  ['flowers', 'rocks', 'lane'],
  // On to the rest of the island.
  ['ruins', 'falls', 'lane'],
  ['flowers', 'cliffs', 'lane'],
  ['cliffs', 'mill', 'lane'],
  ['mill', 'goat', 'lane'],
  ['plot', 'goat', 'lane'],
  ['goat', 'cove', 'lane'],
  ['cape', 'dye', 'lane'],
  ['dye', 'delta', 'lane'],
  ['dye', 'nest', 'lane'],
  ['nest', 'glade', 'lane'],
  ['glade', 'falls', 'lane'],
  ['duck', 'delta', 'lane'],
  ['ridge', 'wind', 'lane'],
  ['glade', 'ridge', 'lane'],
  ['wind', 'fern', 'lane'],
  ['fern', 'pressroom', 'lane'],
  ['pressroom', 'delta', 'lane'],
  ['glasshill', 'falls', 'lane'],
  ['orchid', 'glasshill', 'lane'],
  ['orchid', 'night', 'lane'],
  ['night', 'cliffs', 'lane'],
  ['rail', 'night', 'lane'],
  ['rail', 'pasture', 'lane'],
  ['pasture', 'saltern', 'lane'],
  ['saltern', 'cove', 'lane'],
];

type Pt = { x: number; y: number };
const hash = (s: string) => {
  let h = 7;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 1000003;
  return h;
};
// Points along each road, one every two pixels, as gentle curves rather than
// zigzags. Each road bows a little to one side, the same way every time.
export function roadPoints(spots: Record<string, Spot>) {
  const out: (Pt & { w: number })[] = [];
  for (const [a, b, kind] of roads) {
    if (spots[a]?.map !== 0 || spots[b]?.map !== 0) continue;
    // Roads between the lowland and the plateaus go by the steps.
    const steps = climb(spots[a], spots[b]);
    const legs = steps.length
      ? [spots[a], ...steps, spots[b]]
      : viaBridge(spots[a], spots[b]);
    const seed = hash(a + b);
    for (let k = 1; k < legs.length; k++) {
      const p = legs[k - 1],
        q = legs[k];
      const length = Math.hypot(q.x - p.x, q.y - p.y);
      if (length < 1) continue;
      const bow =
        legs.length > 2 ? 0 : ((seed % 9) - 4) * 0.035 * Math.min(length, 260);
      const nx = -(q.y - p.y) / length,
        ny = (q.x - p.x) / length;
      const steps = Math.ceil(length / 2);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps,
          lift = 4 * t * (1 - t) * bow + Math.sin(t * Math.PI * 2 + seed) * 2;
        out.push({
          x: p.x + (q.x - p.x) * t + nx * lift,
          y: p.y + (q.y - p.y) * t + ny * lift,
          w: kind === 'main' ? 11 : 6,
        });
      }
    }
  }
  return out;
}
// A coarse grid of road cells, to keep trees and clutter off the roads and
// to let walkers prefer them.
export function roadMask(points: (Pt & { w: number })[], cell = 8) {
  const set = new Set<number>();
  const key = (x: number, y: number) =>
    Math.floor((x + 2048) / cell) * 4096 + Math.floor((y + 2048) / cell);
  for (const p of points)
    for (let dx = -p.w - 2; dx <= p.w + 2; dx += cell / 2)
      for (let dy = -p.w + 1; dy <= p.w - 1; dy += cell / 2)
        set.add(key(p.x + dx, p.y + dy));
  return (x: number, y: number) => set.has(key(x, y));
}
