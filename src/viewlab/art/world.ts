// The sample area of the art round: one small, complete piece of island,
// used to judge view, scale and style together. A stream runs north-south
// with a wooden bridge (on the dirt road) and a stone bridge (on the
// flagstone path). West of it: the farmhouse with its yard, a fence, a
// table and chairs, a mailbox. East of it: the stone-and-timber workshop
// with a dry-stone wall, and the log lodge. Trees and bushes all round.
//
// The ground is painted here in two ways: 'old' re-uses the first lab's
// tiles (for before/after shots at the same spot), 'new' is this round's
// ground: soft greens with blades and tufts, a dirt road with a grassy
// fringe and pebbles, stepping-stone flagstones, a stream with banks.
import { h2 } from '@/lib/islandProjection';
import type { Season, Thing } from '@/components/islandSample/sampleWorld';

export const SAMPLE_W = 720;
export const SAMPLE_H = 512;
export const SAMPLE_TOP = -80;

// Door feet (where the way in starts) of the three buildings.
export const FARMHOUSE_DOOR = { x: 176, y: 200 };
export const WORKSHOP_DOOR = { x: 600, y: 214 };
export const LODGE_DOOR = { x: 610, y: 444 };

// The stream: centre line and half width, both wandering a little.
export const streamX = (y: number) =>
  436 + 12 * Math.sin(y / 60) + 5 * Math.sin(y / 23);
export const streamHW = (y: number) => 19 + 3 * Math.sin(y / 41);
export const inStream = (x: number, y: number) =>
  Math.abs(x - streamX(y)) < streamHW(y);

export const ROAD_Y = 236; // the dirt road's centre, and the wooden bridge
export const PATH_Y = 455; // the flagstone path, and the stone bridge
export const BRIDGES = {
  wood: { x: streamX(ROAD_Y), y: ROAD_Y + 13, w: 76, d: 26 },
  stone: { x: streamX(PATH_Y), y: PATH_Y + 14, w: 84, d: 28 },
};
export const onBridge = (x: number, y: number) =>
  Object.values(BRIDGES).some(
    (b) => Math.abs(x - b.x) < b.w / 2 && y > b.y - b.d && y < b.y,
  );

type RGB = [number, number, number];
const enum G {
  Grass,
  Yard,
  Road,
  Flag,
  Bank,
  Water,
}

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
const inR = (
  x: number,
  y: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) => x >= x0 && x < x1 && y >= y0 && y < y1;

export function sampleMaterial(x: number, y: number): G {
  const d = Math.abs(x - streamX(y)) - streamHW(y) + (noise(x, y, 7) - 0.5) * 3;
  if (d < 0) return G.Water;
  if (d < 4) return G.Bank;
  const n = (noise(x, y, 11) - 0.5) * 6;
  const F = FARMHOUSE_DOOR,
    Wd = WORKSHOP_DOOR,
    L = LODGE_DOOR;
  // Dirt road: farmhouse steps south, then east over the wooden bridge to
  // the workshop.
  const e = (noise(x, y, 5) - 0.5) * 4;
  if (inR(x + n * 0.4 + e, y, F.x - 10, F.y - 4, F.x + 10, ROAD_Y + 10))
    return G.Road;
  const rw = 9 + 2 * Math.sin(x / 53) + e;
  if (x > F.x - 10 && x < Wd.x + 12 && Math.abs(y - ROAD_Y - n * 0.3) < rw)
    return G.Road;
  if (inR(x + n * 0.4, y, Wd.x - 12, Wd.y - 4, Wd.x + 12, ROAD_Y))
    return G.Road;
  // Flagstones: from the road south to the stone bridge, then to the
  // lodge. The path wanders a little and is wider in some places.
  const fw = 7 + 3 * noise(x, y, 23) + (noise(x, y, 5) - 0.5) * 2;
  const pcx = 262 + 4 * Math.sin(y / 37);
  if (y > ROAD_Y + 4 && y < PATH_Y + 4 && Math.abs(x - pcx) < fw) return G.Flag;
  const pcy = PATH_Y + 3 * Math.sin(x / 41);
  if (x > 252 && x < L.x + 8 && Math.abs(y - pcy) < fw) return G.Flag;
  if (inR(x + n * 0.3, y, L.x - 9, L.y - 4, L.x + 9, PATH_Y)) return G.Flag;
  // Packed-earth yard before the farmhouse: a worn oval, not a rectangle,
  // with a trodden spur to the woodshed.
  const yx = (x - F.x + 6) / 62,
    yy = (y - F.y - 16) / 20;
  if (yx * yx + yy * yy < 1 + (noise(x, y, 9) - 0.5) * 0.5) return G.Yard;
  if (inR(x + n * 0.5, y + n * 0.5, F.x + 50, F.y - 2, F.x + 74, F.y + 12))
    return G.Yard;
  return G.Grass;
}

const GRASS: Record<Season, RGB[]> = {
  // dark, mid, light, tip
  spring: [
    [92, 150, 74],
    [110, 168, 84],
    [128, 184, 94],
    [156, 204, 112],
  ],
  summer: [
    [84, 138, 66],
    [100, 156, 76],
    [118, 172, 86],
    [146, 194, 102],
  ],
  autumn: [
    [128, 132, 66],
    [148, 148, 74],
    [166, 160, 84],
    [194, 178, 98],
  ],
  winter: [
    [196, 206, 212],
    [214, 222, 228],
    [230, 236, 240],
    [244, 248, 250],
  ],
};
const ROAD: RGB[] = [
  [158, 120, 80],
  [184, 146, 100],
  [200, 164, 116],
  [216, 182, 134],
];
const YARD: RGB[] = [
  [170, 134, 90],
  [192, 158, 110],
  [206, 174, 124],
  [220, 190, 140],
];
const FLAG: RGB[] = [
  [112, 112, 104],
  [146, 144, 134],
  [168, 164, 150],
  [190, 186, 170],
];
const WATER: RGB[] = [
  [52, 104, 140],
  [64, 122, 160],
  [86, 146, 182],
  [128, 182, 210],
];
const BANK: RGB[] = [
  [96, 74, 54],
  [122, 96, 68],
  [146, 120, 86],
];
const FLOWERS: RGB[] = [
  [244, 240, 228],
  [242, 206, 96],
  [226, 120, 140],
  [176, 150, 222],
];

export function paintSample(
  sheet: ImageData | null,
  atlas: Record<string, number[]>,
  season: Season,
  frame: number,
  style: 'old' | 'new',
): ImageData {
  const W = SAMPLE_W,
    T = SAMPLE_TOP,
    H = SAMPLE_H - T;
  const out = new ImageData(W, H);
  const mat = new Uint8Array(W * H);
  for (let j = 0; j < H; j++)
    for (let x = 0; x < W; x++) mat[j * W + x] = sampleMaterial(x, j + T);
  const at = (x: number, y: number) =>
    x < 0 || y < T || x >= W || y >= SAMPLE_H
      ? G.Grass
      : (mat[(y - T) * W + x] as G);
  const sw = sheet?.width ?? 0,
    sp = sheet?.data;
  const tile = (name: string, x: number, y: number): RGB => {
    const f = atlas[name] ?? atlas[`grass_${season}_0`];
    if (!f || !sp) return [100, 156, 76];
    const si = ((f[1] + (y & 15)) * sw + f[0] + (x & 15)) * 4;
    return [sp[si], sp[si + 1], sp[si + 2]];
  };
  const gr = GRASS[season];
  for (let j = 0; j < H; j++)
    for (let x = 0; x < W; x++) {
      const y = j + T;
      const m = at(x, y);
      let c: RGB;
      if (style === 'old') {
        // The first lab's look: tiled grass, flat road colours.
        if (m === G.Water) c = tile(`water_${season}_${frame}`, x, y);
        else if (m === G.Grass) c = tile(`grass_${season}_0`, x, y);
        else if (m === G.Bank) c = BANK[1];
        else if (m === G.Flag) c = (x + y) % 9 === 0 ? FLAG[0] : FLAG[2];
        else c = m === G.Yard ? YARD[2] : ROAD[2];
      } else c = paintNew(m, x, y, at, gr, season, frame);
      const i = (j * W + x) * 4;
      out.data[i] = c[0];
      out.data[i + 1] = c[1];
      out.data[i + 2] = c[2];
      out.data[i + 3] = 255;
    }
  return out;
}

function paintNew(
  m: G,
  x: number,
  y: number,
  at: (x: number, y: number) => G,
  gr: RGB[],
  season: Season,
  frame: number,
): RGB {
  const r = h2(x * 3 + 1, y * 7 + 2);
  if (m === G.Grass) {
    // One calm base colour. Only a few broad, faint light patches, their
    // edges broken by a dither so they never read as camouflage.
    const patch = noise(x, y, 52);
    let c = gr[1];
    if (patch > 0.8 || (patch > 0.77 && (x + y) % 2 === 0)) c = gr[2];
    // Single blades: a light tip over a dark root, sparse.
    if (h2(x, y) < 0.045) c = gr[3];
    else if (h2(x, y - 1) < 0.045) c = gr[0];
    // Tufts: a small fan of blades now and then.
    const tx = Math.floor(x / 13),
      ty = Math.floor(y / 11);
    if (h2(tx, ty + 77) < 0.09) {
      const cx = tx * 13 + 3 + Math.floor(h2(tx, ty) * 7),
        cy = ty * 11 + 8;
      const dx = x - cx,
        dy = cy - y;
      if (
        dy >= 0 &&
        dy < 4 &&
        Math.abs(dx) <= 3 - dy * 0.7 &&
        (dx + dy) % 2 === 0
      )
        c = dy > 1 ? gr[3] : gr[0];
    }
    // Wild flowers grow in small clusters (not in winter).
    const fx = Math.floor(x / 29),
      fy = Math.floor(y / 23);
    if (season !== 'winter' && h2(fx + 400, fy) < 0.16) {
      const k = Math.floor(h2(fx, fy + 3) * 4);
      for (let q = 0; q < 5; q++) {
        const px = fx * 29 + 8 + Math.floor(h2(q, fx * 31 + fy) * 13),
          py = fy * 23 + 6 + Math.floor(h2(q + 9, fx * 31 + fy) * 11);
        if (x === px && y === py) return FLOWERS[(k + (q === 4 ? 1 : 0)) % 4];
        if (x === px && y === py + 1) return gr[0];
      }
    }
    // Pebbles.
    if (h2(x >> 1, (y >> 1) + 900) < 0.004)
      c = (y & 1) === 0 ? FLAG[2] : FLAG[0];
    return c;
  }
  if (m === G.Road || m === G.Yard) {
    const P = m === G.Road ? ROAD : YARD;
    let c =
      r < 0.1 ? P[0] : r > 0.93 ? P[3] : noise(x, y, 6) < 0.35 ? P[1] : P[2];
    // Wheel ruts along the road.
    // Near the edge: darker earth, and grass blades leaning in.
    let edge = 9;
    for (const [dx, dy] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
      [0, -2],
      [0, 2],
      [-2, 0],
      [2, 0],
      [0, -3],
      [-3, 0],
      [3, 0],
    ]) {
      const n = at(x + dx, y + dy);
      if (n === G.Grass) edge = Math.min(edge, Math.abs(dx) + Math.abs(dy));
    }
    // Grass blades reach over the edge (more on the upper side, where
    // they lean toward the viewer); a darker rim of earth below them.
    if (edge === 1 && h2(x, y) < 0.6)
      c = h2(x, y + 1) < 0.5 ? GRASS.summer[0] : GRASS.summer[1];
    else if (edge === 2 && (x + y) % 2 === 0 && h2(x + 5, y) < 0.4)
      c = GRASS.summer[0];
    else if (edge <= 3 && h2(x + 2, y) < 0.7) c = P[1];
    else if (edge <= 4 && (x + y) % 2 === 0) c = P[1];
    // Pebbles.
    if (h2(x >> 1, (y >> 1) + 300) < 0.02) c = (y & 1) === 0 ? P[3] : P[0];
    return c;
  }
  if (m === G.Flag) {
    // Irregular stones of different sizes, worn in the middle of the path;
    // the stones at its edge sink into the grass.
    const s = 7;
    const gx = Math.floor(x / s),
      gy = Math.floor(y / s);
    let d1 = 1e9,
      d2 = 1e9,
      cx = 0,
      cy = 0,
      id = 0;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const X = gx + i,
          Y = gy + j;
        const px = (X + 0.1 + 0.8 * h2(X, Y)) * s,
          py = (Y + 0.1 + 0.8 * h2(X + 9, Y)) * s;
        // Some stones are bigger: their distance is scaled down.
        const k = h2(X + 3, Y + 5) < 0.3 ? 0.62 : 1;
        const d = ((x - px) ** 2 + (y - py) ** 2) * k;
        if (d < d1) {
          d2 = d1;
          d1 = d;
          cx = px;
          cy = py;
          id = X * 131 + Y;
        } else if (d < d2) d2 = d;
      }
    // How far into the path is this stone? (Edge stones sink.)
    let edge = 0;
    for (const [dx, dy] of [
      [0, -5],
      [0, 5],
      [-5, 0],
      [5, 0],
    ])
      if (at(Math.round(cx) + dx, Math.round(cy) + dy) !== G.Flag) edge++;
    const e = Math.sqrt(d2) - Math.sqrt(d1);
    const sunk = edge > 0 && h2(id, 7) < 0.45;
    if (e < 1.2 || (sunk && e < 2.4))
      return e < 0.6 || h2(x, y) < 0.5 ? GRASS.summer[0] : GRASS.summer[1];
    const tone = h2(id, 1);
    const base = tone < 0.3 ? 1 : tone < 0.8 ? 2 : 3;
    // Lit upper-left rim, dark lower-right rim.
    if (e < 2.2)
      return x - cx + (y - cy) < 0 ? FLAG[Math.min(3, base + 1)] : FLAG[0];
    if (r < 0.1) return FLAG[base - 1];
    if (!sunk && edge === 0 && r > 0.9) return FLAG[3];
    return FLAG[sunk ? Math.max(1, base - 1) : base];
  }
  if (m === G.Bank) {
    const stone = h2(x >> 1, (y >> 1) + 9) < 0.18;
    return stone ? FLAG[r < 0.5 ? 1 : 2] : BANK[r < 0.3 ? 0 : r < 0.8 ? 1 : 2];
  }
  // Water: deeper in the middle, lighter at the edges, drifting glints.
  const d = streamHW(y) - Math.abs(x - streamX(y));
  let c = d < 2 ? WATER[3] : d < 5 ? WATER[2] : d < 11 ? WATER[1] : WATER[0];
  if (season === 'winter') c = [c[0] + 70, c[1] + 70, c[2] + 50];
  const g = h2(x >> 1, ((y + frame * 3) >> 1) + 500);
  if (g < 0.02 && d > 3) c = WATER[3];
  if (
    ((x + y * 2 + frame * 2) % 23 === 0 ||
      (x * 2 - y + frame * 3) % 31 === 0) &&
    d > 4 &&
    h2(x >> 2, y >> 2) < 0.4
  )
    c = WATER[2];
  return c;
}

// Trees, bushes and stones of the sample area.
const tree = (kind: 'oak' | 'pine', x: number, y: number): Thing => ({
  sprite: `${kind}_{s}`,
  x,
  y,
  solid: kind === 'oak' ? [-5, -4, 10, 5] : [-3, -3, 6, 4],
});
const bush = (x: number, y: number): Thing => ({
  sprite: 'bush_{s}',
  x,
  y,
  solid: [-7, -3, 14, 4],
});
// Trees stand in groups with open grass between them, the way woods
// grow: a pine stand to the north-west, oaks round a clearing in the
// north, a mixed grove north-east, a pine pocket west, a few oaks by the
// stream bend and a pine stand south.
export const SAMPLE_THINGS: Thing[] = [
  // North-west pine stand.
  tree('pine', 18, 52),
  tree('pine', 44, 30),
  tree('pine', 30, 8),
  tree('pine', 66, 14),
  tree('pine', 8, -22),
  tree('oak', 96, 40),
  // North oak clump.
  tree('oak', 282, 66),
  tree('oak', 316, 44),
  tree('oak', 300, 10),
  tree('pine', 344, 22),
  tree('oak', 250, -20),
  // North-east mixed grove.
  tree('pine', 520, 40),
  tree('oak', 556, 70),
  tree('pine', 586, 34),
  tree('pine', 612, 62),
  tree('oak', 650, 20),
  tree('pine', 690, 50),
  tree('oak', 700, 118),
  tree('pine', 560, -20),
  // West pine pocket.
  tree('pine', 20, 318),
  tree('pine', 46, 344),
  tree('oak', 22, 384),
  tree('oak', 70, 438),
  // By the stream bend.
  tree('oak', 540, 392),
  tree('oak', 690, 300),
  // South pine stand.
  tree('pine', 150, 494),
  tree('pine', 178, 506),
  tree('pine', 360, 500),
  tree('oak', 392, 512),
  tree('pine', 700, 490),
  bush(110, 50),
  bush(240, 150),
  bush(38, 262),
  bush(70, 356),
  bush(652, 240),
  bush(674, 446),
  bush(490, 160),
  bush(330, 300),
  bush(600, 90),
  { sprite: 'rock_{s}', x: 380, y: 186, solid: [-7, -4, 14, 4] },
  { sprite: 'rock_{s}', x: 488, y: 410, solid: [-7, -4, 14, 4] },
  { sprite: 'stump_{s}', x: 120, y: 360, solid: [-6, -4, 12, 4] },
];
