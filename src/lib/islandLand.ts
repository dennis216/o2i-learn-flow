// The island's terrain data. Every pixel of the overworld has one answer to
// "what is here": its terrain type, its elevation (0 lowland, 1 or 2 on a
// plateau), its water body and depth, whether it can be walked on, and the
// layer it is drawn in. Cliffs, side walls, stairs, the stream, the lake on
// the lip, the waterfall, its plunge pool and the river are all read from
// here: the painters draw what this says, and walking, route-finding and
// tree placement test against it, so the picture and the rules agree.

export const TILE = 16;
/** Height of a rock face in pixels: two tiles. */
export const CLIFF = 32;
/** Width of the rock wall along a plateau's side where its edge steps. */
export const SIDE = 12;

type Segment = [number, number, number];
// Two continuous tiers of plateau across the north, on the 16 px grid.
// Each tier is a run of segments [x0, x1, top]: ground north of `top` is
// high, and the rock face fills the CLIFF pixels below it.
export const tiers: Segment[][] = [
  [
    [-1504, -896, -432],
    [-896, -640, -400],
    [-640, -384, -384],
    [-384, -160, -416],
    [-160, -16, -400],
    [-16, 96, -304],
    [96, 336, -384],
    [336, 528, -368],
    [528, 768, -384],
    [768, 1056, -416],
    [1056, 1168, -448],
    [1168, 2032, -496],
  ],
  [
    [-96, 192, -704],
    [192, 640, -688],
    [640, 816, -720],
  ],
];
export const stairColumns: [number, number][] = [
  [0, -576],
  [0, -272],
  [0, 224],
  [0, 640],
  [0, 992],
  [1, 400],
];
// The waterfall system, top to bottom, all on the notch of high ground
// between x -16 and 96 whose face runs from y -304 to -272.
export const FALLS = { x0: 22, x1: 50, lip: -304, foot: -272 };
// Long runs jog in and out by a tile every few tiles, so no face runs dead
// straight. Whole 48 px chunks jog; the first and last chunk of a run, any
// chunk a flight of steps touches, and the face the falls pour over (with
// room either side for the mill wheel) stay level.
const JOG = [0, 16, 0, -16, 16, 0, -16];
function edgeOf(k: number, x: number) {
  for (const [x0, x1, top] of tiers[k])
    if (x >= x0 && x < x1) {
      const chunk = Math.floor((x - x0) / 48),
        last = Math.floor((x1 - 1 - x0) / 48);
      if (chunk === 0 || chunk >= last) return top;
      const c0 = x0 + chunk * 48;
      if (
        stairColumns.some(
          ([t, u]) => t === k && u + 16 > c0 - 8 && u - 16 < c0 + 56,
        ) ||
        (top === FALLS.lip && c0 < FALLS.x1 + 32 && c0 + 48 > FALLS.x0 - 40)
      )
        return top;
      return (
        top + JOG[(((chunk * 5 + k * 3 + Math.floor(x0 / 16)) % 7) + 7) % 7]
      );
    }
  return -Infinity;
}
// The tops are fixed, so read them once into a table per tier.
const X0 = -1520,
  X1 = 2048;
const tops = tiers.map((_, k) => {
  const a = new Float64Array(X1 - X0);
  for (let x = X0; x < X1; x++) a[x - X0] = edgeOf(k, x);
  return a;
});
/** The top edge of tier k at column x, or -Infinity off the tier. */
export function edge(k: number, x: number) {
  const i = Math.floor(x) - X0;
  return i < 0 || i >= X1 - X0 ? -Infinity : tops[k][i];
}

// Flights of steps, two tiles wide, set into the face. `foot` and `top` are
// where a walker steps on and off.
export const stairWidth = 12;
export const stairs = stairColumns.map(([k, x]) => {
  const top = edge(k, x);
  return {
    tier: k,
    x,
    foot: { x, y: top + CLIFF + 6 },
    top: { x, y: top - 12 },
  };
});
export const onStairs = (p: { x: number; y: number }) =>
  stairs.some(
    (st) =>
      Math.abs(p.x - st.x) <= stairWidth &&
      p.y >= st.top.y - 2 &&
      p.y <= st.foot.y + 2,
  );

/**
 * Where tier k's edge steps beside column x, the side of the higher run
 * (the one reaching further south) shows a rock wall SIDE px wide. Returns
 * the wall's span [from, to) in y and which way it faces (-1 west, 1 east),
 * or null.
 */
export function sideWall(k: number, x: number) {
  const top = edge(k, x);
  if (top === -Infinity) return null;
  for (const d of [-1, 1] as const)
    for (let i = 1; i <= SIDE; i++) {
      const other = edge(k, x + d * i);
      if (other === top) continue;
      if (other > top) break;
      // The neighbour reaches less far south: this run's side is exposed
      // from the neighbour's top edge down to this run's own face.
      return {
        from: other === -Infinity ? top - 400 : other,
        to: top,
        facing: d,
        depth: i - 1,
      };
    }
  return null;
}

// ---------------------------------------------------------------- water

/** The rows where a bridge deck crosses the river. */
export const BRIDGES = [123, -190];
export type WaterKind = 'none' | 'stream' | 'lake' | 'falls' | 'pool' | 'river';
export const riverX = (y: number) => 36 + Math.sin((y + 259) / 57) * 27;
/** The rim of a water body that wanders by `rough` of its size. */
const basin =
  (cx: number, cy: number, rx: number, ry: number, rough = 0.14) =>
  (x: number, y: number) => {
    const a = Math.atan2((y - cy) / ry, (x - cx) / rx);
    const k =
      1 + rough * (Math.sin(a * 3 + cx) * 0.6 + Math.sin(a * 5 + cy) * 0.4);
    return (1 - Math.hypot((x - cx) / rx, (y - cy) / ry) / k) * ry * 1.3;
  };
const lake = basin(36, -326, 34, 12),
  streamX = (y: number) => 36 + Math.sin((y + 470) / 23) * 9;
/** A gentle irregularity for the outlines of the pool and lake shore. */
const wander = (v: number, seed: number) =>
  Math.sin(v / 7 + seed) * 1.6 + Math.sin(v / 3.1 + seed * 2) * 0.7;
/**
 * The plunge pool: its north side is the foot of the rock face itself
 * (the water runs right up to the rock), and it narrows southward into the
 * river, its centre line drifting from under the falls to the river's.
 */
function plunge(x: number, y: number) {
  const s = y - FALLS.foot;
  if (s < 0 || s > 36) return -99;
  const k = s / 36,
    cx = 36 + (riverX(FALLS.foot + 36) - 36) * k * k,
    half = 40 - 26 * k + wander(y, 3) * (1 - k);
  return half - Math.abs(x - cx) + wander(x, 7) * 0.5;
}
/**
 * How far (x, y) lies inside a stream, lake, pool or the river, in pixels
 * (negative outside), and which body it is in. Bodies join without gaps:
 * the stream runs into the lake, the lake narrows to the lip and spills
 * over it, the falls drop into the pool at the foot of the face, and the
 * pool narrows into the river.
 */
export function waterAt(x: number, y: number): [WaterKind, number] {
  if (x < -90 || x > 160 || y < -480 || y > 262) return ['none', -99];
  let best: [WaterKind, number] = ['none', -99];
  const take = (kind: WaterKind, d: number) => {
    if (d > best[1]) best = [kind, d];
  };
  if (y < -322) take('stream', 5 - Math.abs(x - streamX(y)));
  take('lake', lake(x, y));
  // The lake's south shore draws in to the width of the lip.
  if (y >= FALLS.lip - 16 && y < FALLS.lip) {
    const k = (y - (FALLS.lip - 16)) / 16;
    take(
      'lake',
      (FALLS.x1 - FALLS.x0) / 2 +
        9 * (1 - k) -
        Math.abs(x - 36) +
        wander(y, 1) * (1 - k),
    );
  }
  if (y >= FALLS.lip && y < FALLS.foot && x >= FALLS.x0 && x <= FALLS.x1)
    take('falls', 4);
  take('pool', plunge(x, y));
  if (y > FALLS.foot + 22)
    take('river', 11.5 + Math.sin(y / 29) * 2 - Math.abs(x - riverX(y)));
  return best;
}

// ---------------------------------------------------------------- cells

export type Terrain = 'ground' | 'cliff' | 'side' | 'stairs' | 'water';
export type Cell = {
  terrain: Terrain;
  /** 0 lowland, 1 first plateau, 2 second plateau. */
  elevation: number;
  water: WaterKind;
  /** Pixels inside the water body; negative on land. */
  depth: number;
  walkable: boolean;
  /** Draw order: 0 water, 1 ground, 2 rock faces and walls, 3 steps. */
  layer: 0 | 1 | 2 | 3;
};
/** 0 on the lowland, 1 or 2 on the plateaus. */
export function levelAt(x: number, y: number) {
  let level = 0;
  for (let k = 0; k < tiers.length; k++)
    if (y < edge(k, x) + CLIFF) level = k + 1;
  return level;
}
/** The tier whose rock face or side wall covers (x, y), or -1. */
export function rockAt(
  x: number,
  y: number,
): [number, 'cliff' | 'side'] | null {
  for (let k = tiers.length - 1; k >= 0; k--) {
    const top = edge(k, x);
    if (top === -Infinity) continue;
    if (y >= top - 2 && y < top + CLIFF + 3) return [k, 'cliff'];
    const wall = sideWall(k, x);
    if (wall && y >= wall.from - 2 && y < wall.to) return [k, 'side'];
  }
  // The rock walls either side of the cut a flight of steps climbs.
  for (const st of stairs) {
    const d = Math.abs(x - st.x),
      top = edge(st.tier, st.x);
    if (d > stairWidth + 1 && d <= stairWidth + 5 && y >= top - 11 && y < top)
      return [st.tier, 'side'];
  }
  return null;
}
export function cellAt(x: number, y: number): Cell {
  const elevation = levelAt(x, y);
  const [water, depth] = waterAt(x, y);
  if (onStairs({ x, y }))
    return {
      terrain: 'stairs',
      elevation,
      water: 'none',
      depth,
      walkable: true,
      layer: 3,
    };
  // Water, with a two-pixel margin so feet stay on the bank rather than the
  // waterline; only the decks of the two bridges cross the river.
  if (water === 'falls' || (water !== 'none' && depth > -2)) {
    const walkable =
      water === 'river' && BRIDGES.some((b) => Math.abs(y - b) <= 7);
    return { terrain: 'water', elevation, water, depth, walkable, layer: 0 };
  }
  const rock = rockAt(x, y);
  if (rock)
    return {
      terrain: rock[1],
      elevation,
      water: 'none',
      depth,
      walkable: false,
      layer: 2,
    };
  return {
    terrain: 'ground',
    elevation,
    water: 'none',
    depth,
    walkable: true,
    layer: 1,
  };
}
