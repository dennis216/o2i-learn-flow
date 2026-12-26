// View lab test scene 2, laid out after the second reference set: a
// farmhouse with a deck facing a yellow dirt yard, a tilled field with
// leafy crops behind a fence, a garden inside dry-stone walls (pumpkins,
// trellised vines), a small log cabin, a field-stone cottage by a pond,
// and an orchard. The arrangement and every pixel are this project's own:
// ground textures and crops are drawn here by code; trees, bushes, rocks
// and water come from the island's own sample sprite sheet.
import { h2 } from '@/lib/islandProjection';
import type { Season, Thing } from '@/components/islandSample/sampleWorld';

export const FARM_W = 640;
export const FARM_H = 464;
// The meadow continues above y = 0, so tall roofs near the top have room.
export const FARM_TOP = -96;
// Farmhouse door and the foot of its steps.
export const FARM_DOOR = { x: 330, y: 160 };
export const CABIN_DOOR = { x: 120, y: 410 };
export const STONE_DOOR = { x: 548, y: 246 };

type RGB = [number, number, number];
export const enum G {
  Grass,
  Yard,
  Path,
  Tilled,
  Water,
}

// Smooth value noise, for ragged region edges.
function noise(x: number, y: number, s: number) {
  const fx = x / s,
    fy = y / s;
  const ix = Math.floor(fx),
    iy = Math.floor(fy);
  const tx = fx - ix,
    ty = fy - iy;
  const a = h2(ix, iy),
    b = h2(ix + 1, iy),
    c = h2(ix, iy + 1),
    d = h2(ix + 1, iy + 1);
  const sx = tx * tx * (3 - 2 * tx),
    sy = ty * ty * (3 - 2 * ty);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const inRect = (
  x: number,
  y: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) => x >= x0 && x < x1 && y >= y0 && y < y1;

// Tilled beds (exact rectangles, aligned to the 16-px grid).
export const BEDS: [number, number, number, number][] = [
  [352, 208, 496, 272], // leafy crops, east of the path
  [80, 240, 192, 288], // pumpkins inside the stone walls
  [64, 200, 248, 224], // trellis row
];
// Dry-stone garden walls: [x0, y0, x1, y1] of the enclosure, and gaps.
export const GARDEN = { x0: 56, y0: 192, x1: 256, y1: 304 };
export const POND = { cx: 568, cy: 372, rx: 52, ry: 32 };
export const inPond = (x: number, y: number) =>
  ((x - POND.cx) / POND.rx) ** 2 + ((y - POND.cy) / POND.ry) ** 2 < 1;

export function farmMaterial(x: number, y: number): G {
  if (inPond(x + (noise(x, y, 9) - 0.5) * 8, y)) return G.Water;
  for (const b of BEDS) if (inRect(x, y, ...b)) return G.Tilled;
  const n = (noise(x, y, 14) - 0.5) * 14;
  // Flagstone paths: farmhouse steps south, then west to the cabin and
  // east to the cottage.
  const d = FARM_DOOR;
  if (inRect(x, y, d.x - 12, d.y - 2, d.x + 12, 330)) return G.Path;
  if (inRect(x + n * 0.2, y, CABIN_DOOR.x - 12, 318, d.x + 12, 338))
    return G.Path;
  if (inRect(x, y, CABIN_DOOR.x - 12, 318, CABIN_DOOR.x + 12, CABIN_DOOR.y))
    return G.Path;
  if (inRect(x, y + n * 0.2, d.x - 12, 298, STONE_DOOR.x + 12, 314))
    return G.Path;
  if (inRect(x, y, STONE_DOOR.x - 12, STONE_DOOR.y - 2, STONE_DOOR.x + 12, 314))
    return G.Path;
  // Packed-earth yard in front of the farmhouse and around the field.
  if (inRect(x + n, y + n, 186, 96, 492, 300)) return G.Yard;
  return G.Grass;
}

const YARD: RGB[] = [
  [220, 160, 74],
  [206, 146, 64],
  [232, 176, 92],
  [190, 130, 58],
];
const YARD_AUTUMN: RGB[] = [
  [204, 128, 70],
  [188, 114, 62],
  [218, 146, 84],
  [170, 100, 54],
];
const PATH: RGB[] = [
  [222, 204, 168],
  [208, 188, 150],
  [232, 216, 184],
];
const MORTAR: RGB = [160, 138, 104];
const SOIL: RGB = [112, 76, 50];
const SOIL_DARK: RGB = [84, 56, 38];
const SOIL_LIGHT: RGB = [138, 98, 66];
const BANK: RGB[] = [
  [104, 70, 44],
  [80, 54, 36],
];
const FOAM: RGB = [214, 238, 246];
const shade = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];

// Paint the scene's ground. `sheet` holds the sample sprite sheet pixels,
// `atlas` its frames (grass and water tiles come from there).
export function paintFarm(
  sheet: ImageData,
  atlas: Record<string, number[]>,
  season: Season,
  frame: number,
): ImageData {
  const W = FARM_W,
    T = FARM_TOP,
    H = FARM_H - T;
  const out = new ImageData(W, H);
  const mat = new Uint8Array(W * H);
  for (let j = 0; j < H; j++)
    for (let x = 0; x < W; x++)
      mat[j * W + x] = j + T < 0 ? G.Grass : farmMaterial(x, j + T);
  const at = (x: number, y: number) =>
    x < 0 || y < T || x >= W || y >= FARM_H
      ? G.Grass
      : (mat[(y - T) * W + x] as G);
  const sw = sheet.width,
    sp = sheet.data;
  const tile = (name: string, x: number, y: number): RGB => {
    const f = atlas[name] ?? atlas[`grass_${season}_0`];
    const si = ((f[1] + (y & 15)) * sw + f[0] + (x & 15)) * 4;
    return [sp[si], sp[si + 1], sp[si + 2]];
  };
  const yard = season === 'autumn' ? YARD_AUTUMN : YARD;
  const od = out.data;
  for (let y = T; y < FARM_H; y++)
    for (let x = 0; x < W; x++) {
      const m = mat[(y - T) * W + x] as G;
      const tx = x >> 4,
        ty = y >> 4;
      let c: RGB;
      if (m === G.Water) {
        c = tile(`water_${season}_${frame}`, x, y);
        if (at(x, y - 1) !== G.Water) c = BANK[0];
        else if (at(x, y - 2) !== G.Water) c = BANK[1];
        else if (at(x, y - 3) !== G.Water || at(x, y - 5) !== G.Water)
          c = shade(c, 0.74);
        else if (at(x, y + 1) !== G.Water) c = FOAM;
      } else if (m === G.Grass) {
        const v = Math.floor(h2(tx, ty * 3 + 1) * 4);
        const dark = noise(x, y, 40) > 0.62;
        c = tile(`${dark ? 'dgrass' : 'grass'}_${season}_${v}`, x, y);
        // A darker lip where grass ends above bare ground.
        const below = at(x, y + 1);
        if (below === G.Yard || below === G.Path || below === G.Tilled)
          c = shade(c, 0.72);
        else if (at(x, y + 2) === G.Yard || at(x, y + 2) === G.Path)
          c = shade(c, 0.88);
      } else if (m === G.Yard) {
        // Packed earth: broad soft patches, a fine grain, a few pebbles.
        const r = h2(x * 7 + 3, y * 5 + 1);
        c = r < 0.08 ? yard[1] : r > 0.95 ? yard[2] : yard[0];
        c = shade(c, 0.95 + noise(x, y, 22) * 0.1);
        if (h2(x >> 1, (y >> 1) + 999) < 0.006) c = yard[3];
        if (h2(x, y + 4242) < 0.004) c = [236, 196, 120];
        if (at(x, y - 1) === G.Grass || at(x - 1, y) === G.Grass)
          c = shade(c, 0.8);
      } else if (m === G.Path) {
        // Flagstones: cells of a jittered grid.
        const s = 8;
        let d1 = 1e9,
          d2 = 1e9,
          id = 0;
        for (let j = ((y / s) | 0) - 1; j <= ((y / s) | 0) + 1; j++)
          for (let i = ((x / s) | 0) - 1; i <= ((x / s) | 0) + 1; i++) {
            const px = (i + 0.2 + h2(i, j) * 0.6) * s,
              py = (j + 0.2 + h2(i + 50, j) * 0.6) * s;
            const dd = Math.hypot(x - px, y - py);
            if (dd < d1) {
              d2 = d1;
              d1 = dd;
              id = i * 97 + j;
            } else if (dd < d2) d2 = dd;
          }
        c = d2 - d1 < 1.2 ? MORTAR : PATH[Math.floor(h2(id, 2) * 3)];
        if (d2 - d1 < 2.2 && d2 - d1 >= 1.2) c = shade(c, 0.92);
        if (at(x, y - 1) !== G.Path && at(x, y - 1) !== G.Water)
          c = shade(c, 0.82);
      } else {
        // Tilled soil: furrows every 4 px, each tile's top edge lit.
        const fy = y & 15,
          fx = x & 15;
        c = SOIL;
        if ((y & 3) === 0) c = SOIL_DARK;
        else if ((y & 3) === 1) c = SOIL_LIGHT;
        if (h2(x, y * 3) < 0.08) c = shade(c, 0.86);
        if (fx === 0 && h2(tx, ty) < 0.5) c = shade(c, 0.9);
        if (at(x, y - 1) !== G.Tilled) c = SOIL_DARK;
        else if (at(x, y + 1) !== G.Tilled) c = SOIL_LIGHT;
        if (at(x - 1, y) !== G.Tilled || at(x + 1, y) !== G.Tilled)
          c = shade(c, 0.85);
        void fy;
      }
      const o = ((y - T) * W + x) * 4;
      od[o] = Math.min(255, c[0]);
      od[o + 1] = Math.min(255, c[1]);
      od[o + 2] = Math.min(255, c[2]);
      od[o + 3] = 255;
    }
  return out;
}

// ---------------------------------------------------------------------------
// Things: nature from the sample sheet, crops drawn below.

export type FarmThing = Thing & { fruit?: boolean };

const tree = (kind: 'oak' | 'pine', x: number, y: number, fruit = false) => ({
  sprite: `${kind}_{s}`,
  x,
  y,
  solid: (kind === 'oak' ? [-5, -4, 10, 5] : [-3, -3, 6, 4]) as [
    number,
    number,
    number,
    number,
  ],
  fruit,
});
const bush = (x: number, y: number, berry = false): FarmThing => ({
  sprite: `${berry ? 'berrybush' : 'bush'}_{s}`,
  x,
  y,
  solid: [-8, -4, 16, 4],
});

const crops: FarmThing[] = [];
const fill = (b: number[], kind: string, solid?: Thing['solid']) => {
  for (let y = b[1]; y < b[3]; y += 16)
    for (let x = b[0]; x < b[2]; x += 16)
      crops.push({ sprite: `crop:${kind}`, x: x + 8, y: y + 13, solid });
};
fill(BEDS[0], 'leafy');
fill(BEDS[1], 'pumpkin');
// Trellised vines are solid, like a short fence.
fill(BEDS[2], 'trellis', [-3, -3, 6, 3]);
// Sunflowers either side of the cabin door.
crops.push({
  sprite: 'crop:sunflower',
  x: CABIN_DOOR.x - 22,
  y: CABIN_DOOR.y - 3,
});
crops.push({
  sprite: 'crop:sunflower',
  x: CABIN_DOOR.x + 22,
  y: CABIN_DOOR.y - 3,
});

export const FARM_THINGS: FarmThing[] = [
  // Orchard, north-west.
  tree('oak', 40, 132, true),
  tree('oak', 96, 112, true),
  tree('oak', 150, 140, true),
  tree('oak', 30, 186, true),
  // Woods along the north edge, behind the back fence.
  tree('pine', 20, 52),
  tree('oak', 70, 56),
  tree('pine', 470, 48),
  tree('oak', 520, 60),
  tree('pine', 580, 44),
  tree('oak', 620, 70),
  tree('pine', 200, 40),
  tree('oak', 150, 10),
  tree('pine', 260, -20),
  tree('oak', 420, 0),
  tree('pine', 560, -10),
  tree('oak', 30, -30),
  tree('pine', 110, -50),
  tree('oak', 330, -60),
  tree('pine', 620, -60),
  // East and south.
  tree('pine', 620, 170),
  tree('oak', 610, 440),
  tree('pine', 470, 430),
  tree('oak', 300, 450),
  tree('pine', 20, 440),
  bush(176, 180, true),
  bush(480, 128),
  bush(600, 250, true),
  bush(420, 400),
  bush(230, 420, true),
  { sprite: 'stump_{s}', x: 400, y: 350, solid: [-6, -4, 12, 4] },
  { sprite: 'rock_{s}', x: 268, y: 380, solid: [-7, -4, 14, 4] },
  { sprite: 'rock_{s}', x: 486, y: 336, solid: [-7, -4, 14, 4] },
  { sprite: 'pebble_{s}', x: 214, y: 360 },
  { sprite: 'pebble_{s}', x: 456, y: 160 },
  { sprite: 'mushrooms', x: 60, y: 160 },
  { sprite: 'mushrooms', x: 128, y: 196 },
  ...[
    [516, 352],
    [524, 398],
    [614, 346],
    [622, 392],
  ].map(([x, y]): FarmThing => ({ sprite: 'reeds_{s}', x, y })),
  ...[
    [548, 368],
    [588, 384],
  ].map(([x, y]): FarmThing => ({ sprite: 'lily_{f}', x, y, ground: true })),
  ...[
    [256, 330],
    [370, 312],
    [450, 340],
    [196, 380],
    [372, 420],
    [560, 196],
  ].map(([x, y], i): FarmThing => ({ sprite: `tuft${i % 2}_{s}`, x, y })),
  ...crops,
];

// ---------------------------------------------------------------------------
// Crop sprites, drawn once into small canvases. [canvas, anchor x, anchor y]

type Px = (x: number, y: number, w: number, h: number, c: string) => void;
function sprite(w: number, h: number, draw: (p: Px) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  draw((x, y, ww, hh, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, ww, hh);
  });
  return c;
}
const OUT = '#2e1f1c';

function pumpkin() {
  return sprite(18, 15, (p) => {
    // Leaves behind.
    p(1, 6, 5, 3, '#2f6b33');
    p(12, 5, 5, 3, '#2f6b33');
    p(2, 5, 3, 2, '#4f9a45');
    p(13, 4, 3, 2, '#4f9a45');
    // Body: an outlined, ribbed oval.
    const rows: [number, number][] = [
      [5, 8],
      [3, 12],
      [2, 14],
      [2, 14],
      [2, 14],
      [3, 12],
      [5, 8],
    ];
    rows.forEach(([x0, w], i) => {
      const y = 6 + i;
      p(x0 - 1, y, w + 2, 1, OUT);
      p(x0, y, w, 1, '#e07b2a');
    });
    p(4, 5, 10, 1, OUT);
    p(4, 13, 10, 1, OUT);
    for (const x of [6, 9, 12]) p(x, 7, 1, 5, '#b85a1e');
    p(4, 8, 2, 2, '#f7a24c');
    p(7, 7, 1, 2, '#f7a24c');
    p(4, 11, 10, 1, '#c3601f');
    // Stem.
    p(8, 2, 2, 4, '#5c7a2a');
    p(9, 2, 2, 1, '#3d5a1c');
  });
}
function leafy() {
  // A round cabbage-like head in a ring of outer leaves.
  return sprite(16, 13, (p) => {
    const D = '#2a6c55',
      L = '#3f9470',
      M = '#56ad84',
      H = '#8fd6ae';
    p(1, 6, 14, 5, D);
    p(2, 5, 12, 7, D);
    p(0, 8, 3, 2, L);
    p(13, 8, 3, 2, L);
    p(2, 10, 4, 2, L);
    p(10, 10, 4, 2, L);
    p(4, 2, 8, 8, D);
    p(3, 3, 10, 6, D);
    p(4, 3, 8, 6, M);
    p(5, 2, 6, 8, M);
    p(6, 3, 4, 3, H);
    p(5, 4, 1, 2, H);
    p(8, 5, 1, 4, L);
    p(6, 7, 1, 2, L);
    p(10, 6, 1, 2, L);
  });
}
function trellis(season: Season) {
  return sprite(14, 32, (p) => {
    // Stake and crossbar.
    p(6, 2, 2, 30, '#7a5232');
    p(6, 2, 1, 30, '#9a6a42');
    p(2, 6, 10, 2, '#7a5232');
    p(2, 6, 10, 1, '#9a6a42');
    // Leaves climbing the stake.
    const leaf = season === 'autumn' ? '#7a9a34' : '#3f8f3a';
    const leafD = season === 'autumn' ? '#5a7424' : '#2a6a2c';
    for (let y = 8; y < 30; y += 5) {
      p(2 + ((y / 5) & 1), y, 5, 4, leafD);
      p(7, y + 2, 5, 4, leafD);
      p(3 + ((y / 5) & 1), y, 3, 3, leaf);
      p(8, y + 2, 3, 3, leaf);
    }
    // Flowers or ripe pods.
    const fl = season === 'autumn' ? '#e9c44a' : '#f2e05a';
    for (const [x, y] of [
      [3, 11],
      [10, 15],
      [4, 21],
      [9, 26],
    ])
      p(x, y, 2, 2, fl);
  });
}
function sunflower() {
  return sprite(12, 24, (p) => {
    p(5, 9, 2, 15, '#3f7d32');
    p(1, 14, 4, 3, '#4f9a45');
    p(7, 17, 4, 3, '#4f9a45');
    p(2, 1, 8, 8, '#e8b923');
    p(1, 3, 10, 4, '#e8b923');
    p(3, 0, 6, 10, '#e8b923');
    p(3, 3, 6, 4, '#7a4a22');
    p(4, 2, 4, 6, '#7a4a22');
    p(4, 4, 2, 2, '#5a3218');
    p(3, 1, 2, 1, '#ffd95a');
  });
}

export type CropSprite = { c: HTMLCanvasElement; ax: number; ay: number };
export function cropSprites(season: Season): Record<string, CropSprite> {
  return {
    pumpkin: { c: pumpkin(), ax: 9, ay: 14 },
    leafy: { c: leafy(), ax: 8, ay: 12 },
    trellis: { c: trellis(season), ax: 7, ay: 31 },
    sunflower: { c: sunflower(), ax: 6, ay: 23 },
  };
}

// Apples on fruit trees: offsets from the tree's foot (sample oak sprite).
export const APPLES: [number, number][] = [
  [-15, -44],
  [-5, -53],
  [8, -47],
  [14, -35],
  [-11, -31],
  [2, -39],
  [-17, -37],
  [10, -56],
];
