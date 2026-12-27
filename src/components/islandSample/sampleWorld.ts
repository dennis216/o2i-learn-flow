// The sample area for round 6: a farmhouse yard, a dirt road, a river with a
// footbridge, a forest edge and a small cobbled square. Everything is drawn
// from the hand-authored sprite sheet in src/assets/island-sample.
import lowJson from '@/assets/island-sample/sample-low.json';
import midJson from '@/assets/island-sample/sample-mid.json';
import highJson from '@/assets/island-sample/sample-high.json';
import lowUrl from '@/assets/island-sample/sample-low.png';
import midUrl from '@/assets/island-sample/sample-mid.png';
import highUrl from '@/assets/island-sample/sample-high.png';

export type Frame = [number, number, number, number, number, number];
// Stage 1: three camera elevations, one sprite sheet each (see
// tools/island-art/lib.py VIEWS). The scene swaps the sheet and the house's
// footprint together.
export type View = 'low' | 'mid' | 'high';
export const VIEWS: Record<
  View,
  { json: Record<string, Frame>; url: string; back: number }
> = {
  low: {
    json: lowJson as unknown as Record<string, Frame>,
    url: lowUrl,
    back: 60,
  },
  mid: {
    json: midJson as unknown as Record<string, Frame>,
    url: midUrl,
    back: 52,
  },
  high: {
    json: highJson as unknown as Record<string, Frame>,
    url: highUrl,
    back: 44,
  },
};
export let view: View = 'mid';
export let atlas = VIEWS[view].json;
export function setView(v: View) {
  view = v;
  atlas = VIEWS[v].json;
}

export const TILE = 16;
export const MAP_W = 704;
export const MAP_H = 544;
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];

// ---------------------------------------------------------------------------
// Ground layout

export const enum M {
  Grass,
  DarkGrass,
  Flowers,
  Dirt,
  Cobble,
  Water,
}

// The river runs across the map; its banks wander a little.
export const riverTop = (x: number) =>
  352 + Math.round(3 * Math.sin(x / 37) + 2 * Math.sin(x / 13 + 1));
export const riverBottom = (x: number) =>
  398 + Math.round(3 * Math.sin(x / 29 + 2) + 1.5 * Math.sin(x / 11));

export const DOOR_X = 232; // the farmhouse door, fixed for every level
export const HOUSE_Y = 200; // the ground line in front of the porch

// Dirt roads as polylines with a half width.
const ROADS: { pts: [number, number][]; w: number }[] = [
  {
    pts: [
      [DOOR_X, HOUSE_Y],
      [DOOR_X, 262],
      [292, 300],
      [360, 326],
      [360, 430],
      [372, 470],
      [440, 486],
    ],
    w: 11,
  },
  {
    pts: [
      [DOOR_X, 262],
      [168, 278],
      [96, 272],
      [0, 284],
    ],
    w: 9,
  },
];
// A cobbled square with straight curbs south-east of the river.
export const SQUARE = { x0: 432, y0: 440, x1: 672, y1: 528 };

// Hand-placed patches of flowers and of shaded grass (under the forest).
const FLOWER_TILES: [number, number][] = [
  [9, 14],
  [10, 14],
  [18, 11],
  [19, 11],
  [27, 15],
  [5, 19],
  [6, 19],
  [30, 8],
  [31, 8],
  [24, 18],
  [12, 30],
  [13, 30],
];
const SHADE: [number, number, number][] = [
  [60, 120, 90],
  [40, 230, 60],
  [640, 140, 80],
];

function segDist(
  px: number,
  py: number,
  a: [number, number],
  b: [number, number],
) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const l = dx * dx + dy * dy;
  const t = l
    ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l))
    : 0;
  return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
}

export function material(x: number, y: number): M {
  if (y >= riverTop(x) && y < riverBottom(x)) return M.Water;
  if (x >= SQUARE.x0 && x < SQUARE.x1 && y >= SQUARE.y0 && y < SQUARE.y1)
    return M.Cobble;
  for (const r of ROADS) {
    // The edge wanders by up to 1.5 px so the road does not look ruled.
    const w = r.w + 1.2 * Math.sin(x / 7 + y / 11) + 0.6 * Math.sin(y / 3.3);
    for (let i = 0; i + 1 < r.pts.length; i++) {
      if (segDist(x, y, r.pts[i], r.pts[i + 1]) < w) return M.Dirt;
    }
  }
  const tx = x >> 4,
    ty = y >> 4;
  if (FLOWER_TILES.some(([a, b]) => a === tx && b === ty)) return M.Flowers;
  for (const [cx, cy, r] of SHADE) {
    const d = Math.hypot((x - cx) / 1.2, y - cy);
    if (d < r + 4 * Math.sin(Math.atan2(y - cy, x - cx) * 5))
      return M.DarkGrass;
  }
  return M.Grass;
}

// A stable variant per tile so neighbouring tiles differ but never flicker.
const variant = (tx: number, ty: number, n: number) =>
  (((tx * 73856093) ^ (ty * 19349663)) >>> 0) % n;

type RGB = [number, number, number];
const shade = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];
const BANK: RGB[] = [
  [96, 62, 38],
  [74, 48, 32],
];
const FOAM: RGB = [214, 238, 246];
const CURB_LIGHT: RGB = [178, 172, 166];
const CURB_DARK: RGB = [78, 74, 80];

// Paint the ground into an ImageData. `sheet` holds the sprite sheet pixels.
export function paintGround(
  sheet: ImageData,
  season: Season,
  wet: boolean,
  waterFrame: number,
): ImageData {
  const out = new ImageData(MAP_W, MAP_H);
  const mat = new Uint8Array(MAP_W * MAP_H);
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++) mat[y * MAP_W + x] = material(x, y);
  const at = (x: number, y: number) =>
    x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? M.Grass : mat[y * MAP_W + x];
  const sw = sheet.width,
    sp = sheet.data;
  const tileName = (m: M, tx: number, ty: number) => {
    switch (m) {
      case M.Water:
        return `water_${season}_${waterFrame}`;
      case M.Dirt:
        return `${wet ? 'dirtwet' : 'dirt'}_${variant(tx, ty, 2)}`;
      case M.Cobble:
        return `${wet ? 'cobblewet' : 'cobble'}_${variant(tx, ty, 3)}`;
      case M.Flowers:
        return season === 'winter'
          ? `grass_${season}_${variant(tx, ty, 4)}`
          : `flowers_${season}_${variant(tx, ty, 2)}`;
      case M.DarkGrass:
        return `dgrass_${season}_${variant(tx, ty, 4)}`;
      default:
        return `grass_${season}_${variant(tx, ty, 4)}`;
    }
  };
  const od = out.data;
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const m = mat[y * MAP_W + x] as M;
      const f = atlas[tileName(m, x >> 4, y >> 4)];
      const si = ((f[1] + (y & 15)) * sw + f[0] + (x & 15)) * 4;
      let c: RGB = [sp[si], sp[si + 1], sp[si + 2]];
      const land = m !== M.Water;
      if (m === M.Water) {
        // North bank: we see its earth face just above the water line, then
        // the water in its shadow. South bank: a thin line of foam.
        const up1 = at(x, y - 1),
          up2 = at(x, y - 2),
          up3 = at(x, y - 3);
        if (up1 !== M.Water) c = BANK[0];
        else if (up2 !== M.Water) c = BANK[1];
        else if (up3 !== M.Water || at(x, y - 5) !== M.Water)
          c = shade(c, 0.72);
        else if (at(x, y + 1) !== M.Water) c = FOAM;
        else if (at(x, y + 2) !== M.Water) c = shade(c, 1.12);
      } else if (m === M.Cobble) {
        const edge =
          at(x - 1, y) !== M.Cobble ||
          at(x + 1, y) !== M.Cobble ||
          at(x, y - 1) !== M.Cobble ||
          at(x, y + 1) !== M.Cobble;
        const edge2 =
          at(x - 2, y) !== M.Cobble ||
          at(x + 2, y) !== M.Cobble ||
          at(x, y - 2) !== M.Cobble ||
          at(x, y + 2) !== M.Cobble;
        if (edge) c = CURB_DARK;
        else if (edge2)
          c = at(x, y + 2) !== M.Cobble ? shade(CURB_LIGHT, 0.82) : CURB_LIGHT;
      } else if (m === M.Dirt) {
        // Grass casts a 1-px shadow onto the road below and to the right of it.
        const up = at(x, y - 1),
          left = at(x - 1, y);
        if (
          (up !== M.Dirt && up !== M.Water) ||
          (left !== M.Dirt && left !== M.Water)
        )
          c = shade(c, 0.78);
      } else if (land) {
        // Grass meeting the road: a darker lip on its lower edge, lit on top.
        const down = at(x, y + 1),
          up = at(x, y - 1);
        if (down === M.Dirt || down === M.Cobble) c = shade(c, 0.74);
        else if (up === M.Dirt) c = shade(c, 1.1);
        // Land meeting water from below (south bank): wet edge.
        if (up === M.Water || at(x, y - 2) === M.Water) c = shade(c, 0.8);
      }
      const o = (y * MAP_W + x) * 4;
      od[o] = Math.min(255, c[0]);
      od[o + 1] = Math.min(255, c[1]);
      od[o + 2] = Math.min(255, c[2]);
      od[o + 3] = 255;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Farmhouse

export type Level = 1 | 2 | 3;
// Per level: sprite width, door centre and solid wall span in sprite pixels.
export const HOUSE: Record<
  Level,
  {
    w: number;
    door: number;
    x0: number;
    x1: number;
    // Parts that stand 8 px nearer the viewer than the main wall (entry
    // wings, the kitchen wing): sprite x ranges.
    front: [number, number][];
  }
> = {
  1: { w: 104, door: 52, x0: 12, x1: 92, front: [[31, 73]] },
  2: {
    w: 136,
    door: 52,
    x0: 12,
    x1: 128,
    front: [
      [31, 73],
      [92, 129],
    ],
  },
  3: {
    w: 168,
    door: 48,
    x0: 12,
    x1: 124,
    front: [
      [27, 69],
      [79, 121],
    ],
  },
};
export const HOUSE_AY = 122;
export function houseRect(level: Level) {
  const h = HOUSE[level];
  const left = DOOR_X - h.door;
  return {
    left,
    top: HOUSE_Y - HOUSE_AY,
    // Back edge of the solid footprint: the foot of the back wall, one wall
    // height below the back eave (tools/island-art/lib.py VIEWS). It rises
    // as the camera does, because the house's depth shows more.
    back: HOUSE_Y - HOUSE_AY + VIEWS[view].back,
    w: h.w,
    h: 128,
    x0: left + h.x0,
    x1: left + h.x1,
  };
}

// ---------------------------------------------------------------------------
// Objects

export type Thing = {
  sprite: string; // may contain {s} for the season
  x: number;
  y: number;
  solid?: [number, number, number, number]; // dx, dy, w, h from (x, y)
  shadow?: string;
  ground?: boolean; // drawn flat under everything else
  light?: number; // light radius at night
  lightY?: number;
};

const tree = (kind: 'oak' | 'pine', x: number, y: number): Thing => ({
  sprite: `${kind}_{s}`,
  x,
  y,
  solid: kind === 'oak' ? [-5, -4, 10, 5] : [-3, -3, 6, 4],
  shadow: kind === 'oak' ? 'shadow_tree' : 'shadow_pine',
});

export const THINGS: Thing[] = [
  // Forest edge to the west and north-west.
  tree('pine', 18, 70),
  tree('pine', 52, 48),
  tree('oak', 92, 86),
  tree('pine', 140, 52),
  tree('oak', 30, 132),
  tree('oak', 74, 162),
  tree('pine', 118, 128),
  tree('oak', 22, 214),
  tree('pine', 62, 236),
  tree('oak', 104, 212),
  tree('pine', 10, 330),
  tree('oak', 56, 330),
  // East of the house.
  tree('oak', 368, 160),
  tree('pine', 412, 110),
  tree('oak', 470, 70),
  tree('pine', 640, 96),
  tree('oak', 610, 170),
  tree('pine', 668, 216),
  tree('oak', 540, 230),
  // South of the river.
  tree('oak', 160, 470),
  tree('pine', 100, 520),
  tree('oak', 260, 520),
  tree('pine', 690, 420),
  // Undergrowth.
  { sprite: 'bush_{s}', x: 150, y: 196, solid: [-8, -4, 16, 4] },
  { sprite: 'berrybush_{s}', x: 320, y: 214, solid: [-8, -4, 16, 4] },
  { sprite: 'bush_{s}', x: 44, y: 188, solid: [-8, -4, 16, 4] },
  { sprite: 'bush_{s}', x: 300, y: 336, solid: [-8, -4, 16, 4] },
  { sprite: 'berrybush_{s}', x: 520, y: 330, solid: [-8, -4, 16, 4] },
  { sprite: 'bush_{s}', x: 210, y: 432, solid: [-8, -4, 16, 4] },
  { sprite: 'stump_{s}', x: 132, y: 240, solid: [-6, -4, 12, 4] },
  { sprite: 'stump_{s}', x: 560, y: 120, solid: [-6, -4, 12, 4] },
  { sprite: 'rock_{s}', x: 84, y: 300, solid: [-7, -4, 14, 4] },
  { sprite: 'rock_{s}', x: 470, y: 290, solid: [-7, -4, 14, 4] },
  { sprite: 'pebble_{s}', x: 316, y: 282 },
  { sprite: 'pebble_{s}', x: 600, y: 300 },
  { sprite: 'mushrooms', x: 104, y: 230 },
  { sprite: 'mushrooms', x: 52, y: 176 },
  // Reeds along both banks.
  ...[30, 52, 150, 176, 262, 430, 452, 560, 610, 650].map(
    (x): Thing => ({ sprite: 'reeds_{s}', x, y: riverTop(x) + 1 }),
  ),
  ...[90, 240, 300, 500, 588].map(
    (x): Thing => ({ sprite: 'reeds_{s}', x, y: riverBottom(x) + 6 }),
  ),
  ...[
    [40, 377],
    [120, 382],
    [470, 372],
    [632, 380],
  ].map(([x, y]): Thing => ({ sprite: 'lily_{f}', x, y, ground: true })),
  // Tall tufts where grass meets the road.
  ...[
    [214, 228],
    [252, 240],
    [270, 286],
    [338, 312],
    [380, 340],
    [180, 266],
    [120, 286],
    [346, 446],
    [392, 470],
  ].map(([x, y], i): Thing => ({ sprite: `tuft${i % 2}_{s}`, x, y })),
  // Yard.
  { sprite: 'woodpile', x: 156, y: 176, solid: [-10, -6, 20, 6] },
  { sprite: 'rainbarrel', x: 176, y: 196, solid: [-5, -3, 10, 3] },
  { sprite: 'crate', x: 190, y: 197, solid: [-6, -3, 12, 3] },
  { sprite: 'mailbox', x: 262, y: 222, solid: [-1, -2, 3, 2] },
  { sprite: 'flowerbed_{s}', x: 200, y: 214, solid: [-12, -4, 24, 4] },
  { sprite: 'signpost', x: 254, y: 276, solid: [-1, -2, 3, 2] },
  // Yard fence with a gap for the road.
  ...[124, 140, 156, 172, 188].map(
    (x): Thing => ({ sprite: 'fence_h', x, y: 252, solid: [0, -3, 16, 3] }),
  ),
  ...[262, 278, 294, 310].map(
    (x): Thing => ({ sprite: 'fence_h', x, y: 252, solid: [0, -3, 16, 3] }),
  ),
  { sprite: 'fence_post', x: 206, y: 252, solid: [-2, -3, 5, 3] },
  { sprite: 'fence_post', x: 328, y: 252, solid: [-2, -3, 5, 3] },
  // Bridge north end and the square.
  {
    sprite: 'lamp_{n}',
    x: 326,
    y: 340,
    solid: [-2, -2, 4, 2],
    light: 46,
    lightY: -22,
  },
  {
    sprite: 'lamp_{n}',
    x: 446,
    y: 448,
    solid: [-2, -2, 4, 2],
    light: 46,
    lightY: -22,
  },
  {
    sprite: 'lamp_{n}',
    x: 660,
    y: 448,
    solid: [-2, -2, 4, 2],
    light: 46,
    lightY: -22,
  },
  { sprite: 'bench', x: 520, y: 452, solid: [-10, -4, 20, 4] },
  { sprite: 'barrel', x: 640, y: 470, solid: [-5, -3, 10, 3] },
  { sprite: 'crate', x: 654, y: 474, solid: [-6, -3, 12, 3] },
  { sprite: 'flowerbed_{s}', x: 590, y: 452, solid: [-12, -4, 24, 4] },
];

// Bridge: deck from y 344 to 408 over x 336..384.
export const BRIDGE = { x: 336, y0: 340, y1: 412 };

// ---------------------------------------------------------------------------
// Collision

export function blockedOutside(x: number, y: number, level: Level): boolean {
  if (x < 4 || y < 8 || x > MAP_W - 4 || y > MAP_H - 2) return true;
  const onBridge =
    x >= BRIDGE.x + 8 && x <= BRIDGE.x + 40 && y >= BRIDGE.y0 && y <= BRIDGE.y1;
  if (onBridge) return false;
  if (x >= BRIDGE.x && x < BRIDGE.x + 48 && y >= BRIDGE.y0 && y <= BRIDGE.y1)
    return true;
  if (y >= riverTop(x) - 2 && y < riverBottom(x) + 1) return true;
  const h = houseRect(level);
  if (x >= h.x0 && x <= h.x1 && y >= h.back) {
    // The main wall's foot is 8 px further back than the wings' feet.
    const near = HOUSE[level].front.some(
      ([a, b]) => x >= h.left + a && x <= h.left + b,
    );
    if (y <= HOUSE_Y - (near ? 10 : 18)) return true;
  }
  for (const t of THINGS) {
    if (!t.solid) continue;
    const [dx, dy, w, hh] = t.solid;
    if (
      x >= t.x + dx - 3 &&
      x <= t.x + dx + w + 3 &&
      y >= t.y + dy - 1 &&
      y <= t.y + dy + hh
    )
      return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Interiors: each level has its own room plan.

export type Room = {
  w: number; // floor width in tiles
  h: number; // floor depth in tiles
  wall: 'log' | 'paper';
  door: number; // exit x (px) along the bottom edge
  partition?: { x: number; gap: [number, number] }; // a wall that splits rooms
  things: Thing[];
  windows: number[]; // x positions of wall windows
};
export const WALL_H = 40;

export const ROOMS: Record<Level, Room> = {
  1: {
    w: 10,
    h: 6,
    wall: 'log',
    door: 80,
    windows: [24, 112],
    things: [
      { sprite: 'rug_1', x: 52, y: 92, ground: true },
      { sprite: 'bed_1', x: 20, y: 86, solid: [-11, -34, 22, 34] },
      {
        sprite: 'fireplace_{fire}',
        x: 76,
        y: 50,
        solid: [-15, -10, 30, 10],
        light: 60,
        lightY: -6,
      },
      { sprite: 'table', x: 120, y: 98, solid: [-14, -12, 28, 12] },
      { sprite: 'chair_down', x: 120, y: 84, solid: [-5, -4, 10, 4] },
      { sprite: 'chest', x: 148, y: 54, solid: [-9, -6, 18, 6] },
      { sprite: 'study_desk', x: 140, y: 130, solid: [-15, -10, 30, 10] },
      { sprite: 'plant', x: 8, y: 132, solid: [-4, -3, 8, 3] },
    ],
  },
  2: {
    w: 14,
    h: 7,
    wall: 'paper',
    door: 104,
    windows: [24, 136, 190],
    things: [
      { sprite: 'rug_2', x: 66, y: 98, ground: true },
      { sprite: 'bed_2', x: 20, y: 86, solid: [-11, -34, 22, 34] },
      { sprite: 'bookshelf', x: 48, y: 78, solid: [-12, -8, 24, 8] },
      {
        sprite: 'fireplace_{fire}',
        x: 100,
        y: 50,
        solid: [-15, -10, 30, 10],
        light: 64,
        lightY: -6,
      },
      { sprite: 'table', x: 100, y: 116, solid: [-14, -12, 28, 12] },
      { sprite: 'chair_down', x: 100, y: 102, solid: [-5, -4, 10, 4] },
      { sprite: 'chair_up', x: 100, y: 126, solid: [-5, -4, 10, 4] },
      { sprite: 'kitchen', x: 194, y: 72, solid: [-22, -12, 44, 12] },
      { sprite: 'chest', x: 150, y: 54, solid: [-9, -6, 18, 6] },
      { sprite: 'study_desk', x: 196, y: 140, solid: [-15, -10, 30, 10] },
      { sprite: 'plant', x: 8, y: 146, solid: [-4, -3, 8, 3] },
      { sprite: 'plant', x: 216, y: 108, solid: [-4, -3, 8, 3] },
    ],
  },
  3: {
    w: 18,
    h: 8,
    wall: 'paper',
    door: 168,
    partition: { x: 96, gap: [88, 116] },
    windows: [20, 60, 124, 236, 264],
    things: [
      // Bedroom (west).
      { sprite: 'rug_1', x: 32, y: 104, ground: true },
      { sprite: 'bed_2', x: 22, y: 86, solid: [-11, -34, 22, 34] },
      { sprite: 'bookshelf', x: 64, y: 78, solid: [-12, -8, 24, 8] },
      { sprite: 'chest', x: 72, y: 150, solid: [-9, -6, 18, 6] },
      { sprite: 'plant', x: 10, y: 162, solid: [-4, -3, 8, 3] },
      // Main room (east).
      { sprite: 'rug_2', x: 150, y: 104, ground: true },
      {
        sprite: 'fireplace_{fire}',
        x: 176,
        y: 50,
        solid: [-15, -10, 30, 10],
        light: 70,
        lightY: -6,
      },
      { sprite: 'table', x: 172, y: 124, solid: [-14, -12, 28, 12] },
      { sprite: 'chair_down', x: 172, y: 110, solid: [-5, -4, 10, 4] },
      { sprite: 'chair_up', x: 172, y: 134, solid: [-5, -4, 10, 4] },
      { sprite: 'kitchen', x: 254, y: 72, solid: [-22, -12, 44, 12] },
      { sprite: 'bookshelf', x: 124, y: 78, solid: [-12, -8, 24, 8] },
      { sprite: 'study_desk', x: 256, y: 152, solid: [-15, -10, 30, 10] },
      { sprite: 'plant', x: 278, y: 120, solid: [-4, -3, 8, 3] },
      { sprite: 'painting', x: 204, y: 10, ground: true },
    ],
  },
};

export function blockedInside(x: number, y: number, level: Level): boolean {
  const r = ROOMS[level];
  const W = r.w * TILE,
    H = r.h * TILE;
  if (x < 6 || x > W - 6 || y < WALL_H + 6) return true;
  if (y > WALL_H + H - 2) return !(Math.abs(x - r.door) < 9);
  if (r.partition) {
    const p = r.partition;
    if (Math.abs(x - p.x) < 6 && !(y > p.gap[0] && y < p.gap[1])) return true;
  }
  for (const t of r.things) {
    if (!t.solid) continue;
    const [dx, dy, w, h] = t.solid;
    if (
      x >= t.x + dx - 3 &&
      x <= t.x + dx + w + 3 &&
      y >= t.y + dy - 1 &&
      y <= t.y + dy + h
    )
      return true;
  }
  return false;
}
