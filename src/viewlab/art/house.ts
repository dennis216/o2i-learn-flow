// Houses as real volumes, drawn in the game's oblique view.
//
// The view: a point (x, y, z) lands on the screen at (x, y - z). Ground
// depth and height both keep their size, as in the rest of the island.
// Fronts face the viewer; side walls run straight away from the eye and
// do not show, as in a classic farm game.
//
// A house is a set of volumes (walls under a roof), porches, chimneys and
// openings. Every surface is sampled finely and splatted with a depth test
// (the nearer point, the larger y, wins), so roofs meet in real valleys,
// a front gable sits against the main roof, eaves hang over walls and the
// chimney rises out of the slope. Light falls from the upper left and in
// front; each surface is shaded by how it faces it, and every point checks
// whether something stands between it and the sun, which gives the eave
// shadows, the chimney's shadow on the roof and the wing's on the wall.
// The ground shadow uses the same test, for any sun, so it has the house's
// real outline at every hour.
//
// The porch is its own layer: its floor lies under whoever stands on it,
// its front rail, front posts, steps and roof are drawn over them.
//
// Winter lays snow with thickness on everything open to the sky: deeper
// on gentle slopes and along ridges and valleys, lumps hanging at the
// eaves, thin on steep pitches where the roof shows through, melted round
// chimneys, a line along rails, steps and sills.
//
// Pure computation: no canvas, so the same code runs offline.

import { h2 } from '@/lib/islandProjection';
import { LOOK, R, shadeHue, type BaseKey, type RGBn } from './palette';
import type { WallKind, Block } from './kit';
import { stonePx, wallPx } from './paintB';
import {
  DOOR,
  DOOR_PLAIN,
  FLOWERBOX,
  ROUND,
  SHUTTER,
  sprPx,
  TILES,
  WINDOW,
  LOGEND,
  type Spr,
} from './pixels';
import { awningPx, decorPx, type HDecor } from './townDecor';

export type Rect = [number, number, number, number]; // x0, y0 (back), x1, y1 (front)

export type HRoof = {
  kind: 'gable' | 'hip' | 'shed';
  axis: 'x' | 'y'; // gable: the ridge's direction
  rise: number;
  eave: number;
  rake: number;
  ridge?: number; // gable along x: where the ridge stands, 0 back .. 1 front
  mat: 'shingle' | 'slate' | 'shake' | 'glass';
  tone: BaseKey;
  trim?: BaseKey; // fascia and rake boards
  /** Round I: a gambrel (two pitches a side): [share of the half-span that
   * is the steep lower pitch, height fraction at the break]. */
  gambrel?: [number, number];
};

/** A gable's section: t = 0 at the ridge .. 1 at the wall line; returns
 * [height as a share of the rise, slope relative to a plain gable]. */
export function roofProfile(f: HRoof, t: number): [number, number] {
  const g = f.gambrel;
  if (!g) return [1 - t, 1];
  const [gl, hb] = g,
    tb = 1 - gl;
  if (t >= tb) return [(hb * (1 - t)) / gl, hb / gl];
  return [hb + (1 - hb) * (1 - t / tb), (1 - hb) / tb];
}

export type HVol = {
  id: string;
  r: Rect;
  h: number; // wall top
  plinth?: number;
  plinthTone?: BaseKey;
  wall: WallKind;
  tone: BaseKey;
  upper?: { from: number; wall: WallKind; tone: BaseKey };
  corners?: boolean;
  roof: HRoof;
  woodshed?: boolean; // an open front stacked with firewood
  glass?: boolean; // glazed walls above the plinth (a greenhouse)
};

export type HOpen = {
  vol: string;
  x: number; // centre
  z: number; // sill / threshold height
  w: number;
  h: number;
  kind: 'door' | 'window' | 'round' | 'barn';
  color?: BaseKey;
  shutters?: BaseKey;
  box?: boolean;
  plain?: boolean;
};

export type HPorch = {
  r: Rect; // y0 against the wall, y1 the front edge
  h: number; // floor height
  tone: BaseKey;
  rails: ('S' | 'E' | 'W')[];
  gap?: [number, number]; // the opening in the front rail, over the steps
  steps?: number;
  stepTone?: BaseKey;
  roof?: {
    z: number; // height of its low (front) edge over the ground
    rise: number;
    eave: number;
    depth?: number; // how far it reaches out from the wall (default: the floor)
    span?: [number, number]; // its x extent (default: the floor's)
    mat: 'shingle' | 'slate' | 'shake';
    tone: BaseKey;
    trim?: BaseKey;
  };
  posts?: number[]; // x of the front posts (and the back ones by the wall)
  postTone?: BaseKey;
};

export type HChim = {
  x: number;
  y: number;
  w: number;
  d: number;
  top: number;
  tone: BaseKey;
};

export type House = {
  vols: HVol[];
  opens: HOpen[];
  porches: HPorch[];
  chims: HChim[];
  seed: number;
  /** Flower beds along the front: x0, x1. */
  beds?: [number, number][];
  /** Facade parts of the town's buildings (townDecor.ts). */
  decor?: HDecor[];
};

export type HouseArt = {
  w: number;
  h: number;
  ox: number; // screen position of the world origin in the image
  oy: number;
  body: Uint8ClampedArray; // RGBA
  front: Uint8ClampedArray; // RGBA: porch rails, front posts, steps, porch roof
  /** Where walkers stop being behind each layer. */
  bodyFoot: number;
  frontFoot: number;
  /** Ground the player cannot cross. */
  solids: Rect[];
  /** Porch floors and steps the player can stand on, with their height. */
  floors: { r: Rect; h: number }[];
  /** Screen-space anchors (relative to the origin). */
  opens: { kind: string; x: number; y: number; w: number; h: number }[];
  /** Screen anchors of the facade parts (lamps, shop windows, signs). */
  decors?: { kind: string; x: number; y: number; w: number; h: number }[];
  chims: { x: number; y: number }[];
  peak: number;
  eave: number;
  left: number;
  right: number;
  porchFront: number;
  steps: { x: number; y: number };
  /** Ground shadow for a sun leaning sx, sy per unit of height: alpha 0..1. */
  shadow: (
    sx: number,
    sy: number,
  ) => { w: number; h: number; x0: number; y0: number; a: Uint8Array };
  /** Test only: the surface id of each pixel and its depth. */
  debug?: { id: Int16Array; depth: Float32Array };
};

const fl = Math.floor;
/** Toward the sun: `lx` across (+ east, the morning), always a little in
 * front so the faces the player sees are lit; the island's shadows fall
 * the other way (see islandLife.ts sunAt). */
export const SUN_Y = 0.35;
export function sunDir(lx: number): [number, number, number] {
  const n = Math.hypot(lx, SUN_Y, 1);
  return [lx / n, SUN_Y / n, 1 / n];
}
const SUN = sunDir(-0.5);

type Surf = {
  id: number;
  roofish: boolean;
  layer: 0 | 1;
};

// ---------------------------------------------------------------------------
// Geometry

type Plane = { z: number; nx: number; ny: number; part: number };

/** The roof over volume v at (x, y): its height and slope, or null. */
function roofAt(v: HVol, x: number, y: number): Plane | null {
  const [x0, y0, x1, y1] = v.r;
  const f = v.roof;
  if (f.kind === 'gable' && f.axis === 'x') {
    if (
      x < x0 - f.rake ||
      x > x1 + f.rake ||
      y < y0 - f.eave ||
      y > y1 + f.eave
    )
      return null;
    const yr = y0 + (y1 - y0) * (f.ridge ?? 0.5);
    const kF = f.rise / Math.max(1, y1 - yr),
      kB = f.rise / Math.max(1, yr - y0);
    if (f.gambrel) {
      const [hF, sF] = roofProfile(f, (y - yr) / Math.max(1, y1 - yr)),
        [hB, sB] = roofProfile(f, (yr - y) / Math.max(1, yr - y0));
      return y >= yr
        ? { z: v.h + f.rise * hF, nx: 0, ny: kF * sF, part: 0 }
        : { z: v.h + f.rise * hB, nx: 0, ny: -kB * sB, part: 1 };
    }
    return y >= yr
      ? { z: v.h + f.rise - kF * (y - yr), nx: 0, ny: kF, part: 0 }
      : { z: v.h + f.rise - kB * (yr - y), nx: 0, ny: -kB, part: 1 };
  }
  if (f.kind === 'gable') {
    if (
      x < x0 - f.eave ||
      x > x1 + f.eave ||
      y < y0 - f.rake ||
      y > y1 + f.rake
    )
      return null;
    const xm = (x0 + x1) / 2,
      k = f.rise / ((x1 - x0) / 2);
    if (f.gambrel) {
      const [hh, ss] = roofProfile(f, Math.abs(x - xm) / ((x1 - x0) / 2));
      return x <= xm ? { z: v.h + f.rise * hh, nx: -k * ss, ny: 0, part: 2 } : { z: v.h + f.rise * hh, nx: k * ss, ny: 0, part: 3 };
    }
    return x <= xm
      ? { z: v.h + f.rise - k * (xm - x), nx: -k, ny: 0, part: 2 }
      : { z: v.h + f.rise - k * (x - xm), nx: k, ny: 0, part: 3 };
  }
  if (f.kind === 'shed') {
    if (
      x < x0 - f.rake ||
      x > x1 + f.rake ||
      y < y0 - f.eave ||
      y > y1 + f.eave
    )
      return null;
    const k = f.rise / (y1 - y0);
    return { z: v.h + f.rise - k * (y - y0), nx: 0, ny: k, part: 0 };
  }
  // Hip, ridge along x: the lowest of four planes.
  if (x < x0 - f.eave || x > x1 + f.eave || y < y0 - f.eave || y > y1 + f.eave)
    return null;
  const yr = (y0 + y1) / 2,
    k = f.rise / ((y1 - y0) / 2),
    run = f.rise / k;
  const cands: Plane[] = [
    { z: f.rise - k * (y - yr), nx: 0, ny: k, part: 0 },
    { z: f.rise - k * (yr - y), nx: 0, ny: -k, part: 1 },
    { z: f.rise - k * (x0 + run - x), nx: -k, ny: 0, part: 2 },
    { z: f.rise - k * (x - (x1 - run)), nx: k, ny: 0, part: 3 },
  ];
  let best = cands[0];
  for (const c of cands) if (c.z < best.z) best = c;
  return { ...best, z: v.h + Math.min(f.rise, best.z) };
}

function canopyAt(p: HPorch, x: number, y: number): Plane | null {
  const c = p.roof;
  if (!c) return null;
  const [x0, x1] = c.span ?? [p.r[0], p.r[2]];
  const y0 = p.r[1];
  const y1 = canopyFront(p);
  if (x < x0 - 1 || x > x1 + 1 || y < y0 || y > y1 + c.eave) return null;
  const k = c.rise / (y1 - y0);
  return { z: c.z + c.rise - k * (y - y0) + k * 0, nx: 0, ny: k, part: 0 };
}

const THICK = 2.5;
/** Stands for snow until the light is worked out. */
const SNOW_C = 0xfefefe;
/** Snow lying a little lower, in the dip over a course of tiles. */
const SNOW_DIP = 0xfefefd;

function inside(r: Rect, x: number, y: number) {
  return x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
}

type Slab = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };
const SLABS = new WeakMap<House, Slab[]>();
/** Awnings and balconies as thin slabs, for shadows (cached per house). */
function slabsOf(hs: House): Slab[] {
  let out = SLABS.get(hs);
  if (out) return out;
  out = [];
  for (const d of hs.decor ?? []) {
    if (d.kind !== 'awning' && d.kind !== 'balcony') continue;
    const v = hs.vols.find((q) => q.id === d.vol);
    if (!v) continue;
    const y1 = v.r[3],
      o = d.out ?? 6;
    out.push({
      x0: d.x - d.w / 2,
      x1: d.x + d.w / 2,
      y0: y1,
      y1: y1 + o,
      z0: d.kind === 'awning' ? d.z + d.h : d.z,
      z1: d.z + (d.kind === 'awning' ? 0 : 0),
    });
  }
  SLABS.set(hs, out);
  return out;
}

/** Is the point (x, y, z) inside something solid? */
function solidAt(hs: House, x: number, y: number, z: number): boolean {
  if (z < 0) return true;
  for (const v of hs.vols) {
    const p = roofAt(v, x, y);
    if (!p) continue;
    if (inside(v.r, x, y)) {
      if (z <= p.z) return true;
    } else if (z <= p.z && z >= p.z - THICK) return true;
  }
  if (hs.decor) for (const sl of slabsOf(hs)) {
    if (x < sl.x0 || x > sl.x1 || y < sl.y0 || y > sl.y1) continue;
    const zz = sl.z0 + (sl.z1 - sl.z0) * ((y - sl.y0) / Math.max(0.01, sl.y1 - sl.y0));
    if (z <= zz && z >= zz - 1.5) return true;
  }
  for (const c of hs.chims)
    if (
      Math.abs(x - c.x) <= c.w / 2 &&
      Math.abs(y - c.y) <= c.d / 2 &&
      z <= c.top
    )
      return true;
  for (const p of hs.porches) {
    if (inside(p.r, x, y) && z <= p.h) return true;
    const cp = canopyAt(p, x, y);
    if (cp && z <= cp.z && z >= cp.z - THICK) return true;
    if (p.roof)
      for (const px of postXs(p))
        for (const py of [p.r[1] + 1, canopyFront(p) - 1])
          if (
            Math.abs(x - px) <= 1.2 &&
            Math.abs(y - py) <= 1.2 &&
            z <= p.roof.z
          )
            return true;
  }
  return false;
}

function canopyFront(p: HPorch) {
  return p.roof?.depth ? p.r[1] + p.roof.depth : p.r[3];
}

function postXs(p: HPorch) {
  return p.posts ?? [p.r[0] + 1, p.r[2] - 1];
}

/** Does anything stand between (x, y, z) and a sun leaning (sx, sy, 1)? */
function shaded(hs: House, x: number, y: number, z: number, dir = SUN) {
  const top = 90;
  for (let t = 1.2; t < top; t += 0.9) {
    const zz = z + dir[2] * t;
    if (zz > top) break;
    if (solidAt(hs, x + dir[0] * t, y + dir[1] * t, zz)) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// The painter

export type PaintOpts = {
  /** Gray model: no materials, only how each face meets the light, with
   * openings kept as flat dark shapes. For checking volume alone. */
  gray?: boolean;
};

export function paintHouse(
  hs: House,
  winter = false,
  lx = -0.5,
  opts: PaintOpts = {},
): HouseArt {
  const gray = !!opts.gray;
  const L = sunDir(lx);
  const seed = hs.seed;
  // Bounds in world x and screen Y.
  let bx0 = Infinity,
    bx1 = -Infinity,
    by0 = Infinity,
    by1 = -Infinity;
  const grow = (x: number, Y: number) => {
    bx0 = Math.min(bx0, x);
    bx1 = Math.max(bx1, x);
    by0 = Math.min(by0, Y);
    by1 = Math.max(by1, Y);
  };
  for (const v of hs.vols) {
    const e = Math.max(v.roof.eave, v.roof.rake) + 2;
    grow(v.r[0] - e, v.r[1] - e - v.h - v.roof.rise - 6);
    grow(v.r[2] + e, v.r[3] + e);
  }
  for (const c of hs.chims) grow(c.x, c.y - c.top - 8);
  for (const p of hs.porches) {
    grow(p.r[0] - 2, p.r[3] + (p.steps ?? 0) * 3 + 4);
    grow(p.r[2] + 2, p.r[3] + 6);
  }
  const M = 4;
  const ox = Math.ceil(-bx0) + M,
    oy = Math.ceil(-by0) + M;
  const W = Math.ceil(bx1 - bx0) + 2 * M,
    H = Math.ceil(by1 - by0) + 2 * M;
  const N = W * H;
  const col = new Int32Array(N).fill(-1);
  const dep = new Float32Array(N).fill(-1e9);
  const sid = new Int16Array(N).fill(-1);
  const lay = new Uint8Array(N);
  const surfs: Surf[] = [];
  const surf = (roofish: boolean, layer: 0 | 1 = 0) => {
    const s = { id: surfs.length, roofish, layer };
    surfs.push(s);
    return s;
  };
  // Splat one point; d is its depth (larger is nearer).
  const put = (x: number, Y: number, d: number, c: number, s: Surf) => {
    const X = fl(x + ox),
      YY = fl(Y + oy);
    if (X < 0 || YY < 0 || X >= W || YY >= H || c === -1) return;
    const i = YY * W + X;
    if (d < dep[i] - 1e-4) return;
    dep[i] = d;
    col[i] = c;
    sid[i] = s.id;
    lay[i] = s.layer;
  };
  // Light: how the surface faces the sun, and whether it is in shadow.
  // Worked out only for the points that end up seen: lit() files the
  // request and returns a reference, the last pass resolves it.
  const pend: number[] = [];
  const lit = (
    c: RGBn,
    n: [number, number, number],
    x: number,
    y: number,
    z: number,
  ) => {
    pend.push(c, n[0], n[1], n[2], x, y, z);
    return -(2 + pend.length / 7 - 1);
  };
  const resolve = (ref: number) => {
    const k = (-ref - 2) * 7;
    const c =
        gray && pend[k] !== SNOW_C && pend[k] !== SNOW_DIP ? 0xa9a9a4 : pend[k],
      n = [pend[k + 1], pend[k + 2], pend[k + 3]],
      x = pend[k + 4],
      y = pend[k + 5],
      z = pend[k + 6];
    const ln = Math.hypot(n[0], n[1], n[2]);
    const f = (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / ln;
    // A colour test may set the lit and shaded faces further apart.
    let kk = 0.74 + 0.36 * Math.max(0, f);
    if (LOOK.slope !== 1) kk = 0.92 + (kk - 0.92) * LOOK.slope;
    if (shaded(hs, x, y, z + 0.3, L)) kk = Math.min(kk, 0.94) * 0.76;
    if (c === SNOW_C || c === SNOW_DIP) {
      if (c === SNOW_DIP) kk -= 0.12;
      // Snow: its own cold ramp, with soft lumps so it never reads flat.
      kk +=
        (noise(x / 2.6, y / 2.1) - 0.5) * 0.12 +
        (noise(x / 7, y / 5) - 0.5) * 0.1;
      return kk < 0.56
        ? 0x7f93b8
        : kk < 0.64
          ? 0x93a6c8
          : kk < 0.7
            ? 0xb3c3dd
            : kk < 0.84
              ? 0xd3deee
              : kk < 0.98
                ? 0xe9f0f8
                : 0xf9fbff;
    }
    kk = Math.round(kk / 0.06) * 0.06;
    return shadeHue(c, kk);
  };

  // Snow thickness on an open, upward-facing point (winter only).
  const chimDist = (x: number, y: number) => {
    let d = Infinity;
    for (const c of hs.chims) d = Math.min(d, Math.hypot(x - c.x, y - c.y));
    return d;
  };
  const noise = (x: number, y: number) => {
    const xi = fl(x),
      yi = fl(y),
      fx = x - xi,
      fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx),
      sy = fy * fy * (3 - 2 * fy);
    const a =
      h2(xi, yi + seed) + (h2(xi + 1, yi + seed) - h2(xi, yi + seed)) * sx;
    const b =
      h2(xi, yi + 1 + seed) +
      (h2(xi + 1, yi + 1 + seed) - h2(xi, yi + 1 + seed)) * sx;
    return a + (b - a) * sy;
  };
  const snowOn = (x: number, y: number, slope: number, edge: number) => {
    if (!winter) return 0;
    // Steep pitches shed snow; gentle ones keep it. The open field of a
    // slope holds less than its banks, so the structure shows through.
    let s = 1.7 - slope * 0.8;
    // Banked along ridges and valleys, thick at the eave lip.
    s += edge;
    // Wind strips it in patches, not in rows.
    const n = noise(x / 10 + 3, y / 7) * 0.75 + noise(x / 2.4, y / 1.9) * 0.25;
    s += (n - 0.5) * 3.2;
    // The warm chimney melts a ring round itself.
    const cd = chimDist(x, y);
    if (cd < 8) s -= (8 - cd) * 0.3;
    return Math.max(0, Math.min(3.2, s));
  };
  const SNOW = R('white');
  // Snow is painted white; light and shadow (cold blue) come later.
  const snowCol = (
    _n: [number, number, number],
    _x: number,
    _y: number,
    _z: number,
  ) => SNOW_C;
  void SNOW;

  // ---- Walls: each volume's front face, gable triangle included.
  const byFront = [...hs.vols].sort((a, b) => a.r[3] - b.r[3]);
  for (const v of byFront) {
    const s = surf(false);
    const [x0, , x1, y1] = v.r;
    const len = x1 - x0;
    const gableY = v.roof.kind === 'gable' && v.roof.axis === 'y';
    const bl = {
      upper: v.upper?.from ?? 0,
      upperWall: v.upper?.wall ?? v.wall,
      upperTone: v.upper?.tone ?? v.tone,
      wall: v.wall,
      tone: v.tone,
      h: v.h,
      plinth: v.plinth ?? 0,
      roof: { rise: v.roof.rise },
    } as unknown as Block;
    const gableBl = {
      ...bl,
      upper: 0,
      wall: v.upper?.wall ?? (v.wall === 'logs' ? 'boards' : v.wall),
      tone: v.upper?.tone ?? v.tone,
    } as unknown as Block;
    for (let x = x0; x < x1; x += 0.5) {
      const u = x - x0;
      const zt = gableY
        ? v.h + v.roof.rise * roofProfile(v.roof, Math.abs(x - (x0 + x1) / 2) / (len / 2))[0]
        : v.h;
      for (let z = 0; z < zt; z += 0.5) {
        let c: RGBn;
        if (z < (v.plinth ?? 0))
          c = stonePx(u + 3, z, R(v.plinthTone ?? 'stone'), seed + 9, false);
        else if (v.woodshed && z < v.h - 2) c = woodpile(u, z, len, v.h);
        else if (v.glass)
          c =
            z < zt - 1.2
              ? glassWall(
                  u,
                  z - (v.plinth ?? 0),
                  len,
                  v.h - (v.plinth ?? 0),
                  seed,
                )
              : R('white')[2];
        else if (z >= v.h) c = wallPx(gableBl, u, z, len, seed + 2);
        else c = wallPx(bl, u, z, len, seed);
        if (
          v.corners &&
          !v.glass &&
          z >= (v.plinth ?? 0) &&
          (u < 2.5 || u > len - 2.5)
        ) {
          const tr = R(v.wall === 'halftimber' ? 'woodDark' : v.tone);
          c = u < 1 || (u > len - 2.5 && u < len - 1.5) ? tr[4] : tr[2];
        }
        // A dark seam along the ground.
        if (z < 1) c = shadeHue(c, 0.7);
        put(x, y1 - z, y1, lit(c, [0, 1, 0], x, y1 + 0.2, z), s);
      }
    }
  }

  // ---- Openings, stamped on their wall where nothing nearer stands.
  const volOf = new Map(hs.vols.map((v) => [v.id, v]));
  const openSurf = surf(false);
  const stampOn = (
    spr: Spr,
    X: number,
    Y: number,
    w: number,
    h: number,
    tone: BaseKey,
    depth: number,
    flip = false,
  ) => {
    const ramp = R(tone);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        let sx = fl((i * spr.w) / w);
        const sy = fl((j * spr.h) / h);
        if (flip) sx = spr.w - 1 - sx;
        const c = sprPx(spr, sx, sy, ramp);
        if (c < 0) continue;
        const PX = fl(X + i + ox),
          PY = fl(Y + j + oy);
        if (PX < 0 || PY < 0 || PX >= W || PY >= H) continue;
        const k = PY * W + PX;
        if (dep[k] > depth + 0.3) continue;
        col[k] = c;
        sid[k] = openSurf.id;
      }
  };
  const openAnchors: HouseArt['opens'] = [];
  for (const o0 of hs.opens) {
    const v = volOf.get(o0.vol);
    if (!v) continue;
    const y1 = v.r[3];
    // A door or a ground-floor window behind a porch stands on its floor.
    const pp = hs.porches.find(
      (p) =>
        p.r[1] <= y1 + 1 &&
        p.r[3] > y1 + 1 &&
        o0.x > p.r[0] &&
        o0.x < p.r[2] &&
        o0.z < 20,
    );
    const o = pp ? { ...o0, z: o0.z + pp.h } : o0;
    const Yb = y1 - o.z,
      Yt = y1 - o.z - o.h;
    if (o.kind === 'barn') {
      // Two board leaves in a light frame, each braced with a cross.
      const fr = R('cream'),
        lf = R(o.color ?? 'red');
      for (let j = 0; j < o.h; j++)
        for (let i = 0; i < o.w; i++) {
          const PX = fl(o.x - o.w / 2 + i + ox),
            PY = fl(Yt + j + oy);
          if (PX < 0 || PY < 0 || PX >= W || PY >= H) continue;
          const k = PY * W + PX;
          if (dep[k] > y1 + 0.3) continue;
          const half = o.w / 2,
            u = i < half ? i : i - half,
            hw = half - 2,
            hh = o.h - 2;
          let c: number;
          if (i < 2 || i >= o.w - 2 || j < 2)
            c = i === 0 || j === 0 ? fr[2] : fr[4];
          else if (Math.abs(i - half) < 1) c = fr[1];
          else if (
            u < 3 ||
            u > half - 2 ||
            j > o.h - 3 ||
            Math.abs(j - o.h / 2) < 1.2
          )
            c = fr[3];
          else if (
            Math.abs((u - 2) / hw - (j - 2) / hh) < 0.1 ||
            Math.abs((u - 2) / hw - (1 - (j - 2) / hh)) < 0.1
          )
            c = fr[3];
          else c = (u | 0) % 3 === 0 ? lf[2] : lf[3];
          col[k] = lit(c, [0, 1, 0], o.x, y1 + 0.2, o.z + o.h - j);
          sid[k] = openSurf.id;
        }
    } else if (o.kind === 'door') {
      stampOn(
        o.plain ? DOOR_PLAIN : DOOR,
        o.x - (o.w + 4) / 2,
        Yt - 2,
        o.w + 4,
        o.h + 2,
        o.color ?? 'woodWarm',
        y1,
      );
    } else if (o.kind === 'round') {
      stampOn(
        ROUND,
        o.x - (o.w + 2) / 2,
        Yt - 1,
        o.w + 2,
        o.h + 2,
        'cream',
        y1,
      );
    } else {
      if (o.shutters) {
        const sw = Math.max(4, Math.round(o.w * 0.38));
        stampOn(SHUTTER, o.x - o.w / 2 - 2 - sw, Yt, sw, o.h, o.shutters, y1);
        stampOn(SHUTTER, o.x + o.w / 2 + 2, Yt, sw, o.h, o.shutters, y1, true);
      }
      stampOn(
        WINDOW,
        o.x - (o.w + 4) / 2,
        Yt - 2,
        o.w + 4,
        o.h + 4,
        'cream',
        y1,
      );
      if (o.box)
        stampOn(
          FLOWERBOX,
          o.x - (o.w + 4) / 2,
          Yb + 1,
          o.w + 4,
          6,
          'woodWarm',
          y1 + 0.5,
        );
      // A sill: a ledge seen from above, snowed on in winter.
      for (let x = o.x - o.w / 2 - 2; x < o.x + o.w / 2 + 2; x++) {
        const k = fl(Yb + (o.box ? 0 : 2) + oy) * W + fl(x + ox);
        if (k >= 0 && k < N && winter && !o.box) col[k] = 0xf4f7fa;
        if (o.box && winter) {
          const k2 = fl(Yb + oy) * W + fl(x + ox);
          if (k2 >= 0 && k2 < N && h2(fl(x), 7) > 0.3) col[k2] = 0xf4f7fa;
        }
      }
    }
    openAnchors.push({
      kind: o.kind,
      x: Math.round(o.x - o.w / 2),
      y: Math.round(Yt),
      w: Math.round(o.w),
      h: Math.round(o.h),
    });
  }

  // ---- Roofs.
  const fascia = (t?: BaseKey) => R(t ?? 'woodDark');
  for (const v of hs.vols) {
    const f = v.roof;
    const ramp = R(f.tone);
    const rs = h2(seed, v.r[0]) * 97;
    const parts = new Map<number, Surf>();
    const sOf = (part: number) => {
      let s = parts.get(part);
      if (!s) parts.set(part, (s = surf(true)));
      return s;
    };
    const fasS = surf(true);
    const [x0, y0, x1, y1] = v.r;
    const ex = Math.max(f.eave, f.rake) + 1;
    const kMax =
      f.kind === 'shed'
        ? f.rise / (y1 - y0)
        : f.axis === 'x' || f.kind === 'hip'
          ? (f.rise / Math.max(1, Math.min(y1 - y0, x1 - x0) * 0.4)) * (f.gambrel ? f.gambrel[1] / f.gambrel[0] : 1)
          : 0;
    const dy = 0.5 / (1 + kMax);
    for (let x = x0 - ex; x <= x1 + ex; x += 0.5)
      for (let y = y0 - ex; y <= y1 + ex; y += dy) {
        const p = roofAt(v, x, y);
        if (!p) continue;
        // Texture coordinates along the courses: the courses run parallel
        // to the eave of each slope.
        let along: number, up: number;
        if (p.part === 0) {
          along = x;
          up = (y1 + f.eave - y) * (1 + Math.abs(p.ny)) * 0.8;
        } else if (p.part === 1) {
          along = x;
          up = (y - (y0 - f.eave)) * (1 + Math.abs(p.ny)) * 0.8 + 40;
        } else if (p.part === 2) {
          along = y * 1.2;
          up = (x - (x0 - f.eave)) * (1 + Math.abs(p.nx)) * 0.8;
        } else {
          along = y * 1.2 + 13;
          up = (x1 + f.eave - x) * (1 + Math.abs(p.nx)) * 0.8;
        }
        let c = roofCover(f.mat, along + rs, up, ramp, seed + p.part * 5);
        // Weathering: soft patches of moss and sun-bleach, not in rows.
        const wx = noise((along + rs) / 9, up / 7);
        if (wx < 0.22) c = shadeHue(c, 0.9);
        else if (wx > 0.8) c = shadeHue(c, 1.06);
        const n: [number, number, number] = [p.nx, p.ny, 1];
        let z = p.z;
        let s = sOf(p.part);
        // The eave and rake boards: the slab's thickness at its edges.
        const edgeF =
          f.kind === 'gable' && f.axis === 'y'
            ? y > y1 + f.rake - 1
            : y > y1 + f.eave - 1;
        if (edgeF) {
          const fr = fascia(f.trim);
          for (let t = 0; t < THICK + 0.5; t += 0.5)
            put(
              x,
              y - (z - t),
              y + 0.05,
              lit(t < 0.6 ? fr[4] : fr[2], [0, 1, 0], x, y + 0.5, z - t),
              fasS,
            );
        }
        // Snow: open to the sky?
        if (winter) {
          const slope = Math.hypot(p.nx, p.ny);
          const lip = edgeF ? 0.9 : 0;
          const ridgeBank = f.rise + v.h - p.z < 2 ? 0.8 : 0;
          // Warm glass melts its snow: only a rim along the eave and the bars.
          // The slope facing the sun loses more of it.
          const sunny = p.nx < -0.2 ? -1.2 : 0;
          const sn =
            f.mat === 'glass'
              ? edgeF
                ? 1
                : snowOn(x, y, slope, 0) - 2.2
              : snowOn(x, y, slope, lip + ridgeBank + sunny);
          const open = !shaded(hs, x, y, z + 0.5, [0, 0, 1]);
          // Thin snow lies in the grooves; tile tops show through it.
          // A ragged, dithered edge where the snow runs out.
          const thin = sn < 0.75 && (fl(x * 2) + fl(y * 2)) % 2 === 0;
          // Away from the banks, snow lies along each course's upper lap and
          // the lower edge of every course shows dark: rows, not a sheet.
          const course =
            !edgeF &&
            !ridgeBank &&
            Math.abs(p.ny) >= Math.abs(p.nx) &&
            sn < 2.4 &&
            (up / 4) % 1 > 0.6;
          if (sn > 0.4 && open && !thin && !course) {
            z += sn;
            c = sn < 2 && (up / 4) % 1 > 0.72 ? SNOW_DIP : SNOW_C;
            n[0] *= 0.7;
            n[1] *= 0.7;
            s = sOf(100 + p.part);
          } else c = shadeHue(c, 0.8, 1.8); // wet, dark and cold
        }
        put(x, y - z, y, lit(c, n, x, y, z), s);
        // The snow's own edge where it overhangs the eave: its thickness.
        if (c === SNOW_C && edgeF)
          for (let t = 0.5; t < z - p.z + 0.6; t += 0.5)
            put(
              x,
              y - z + t,
              y + 0.1,
              lit(SNOW_C, [0, 1, 0.4], x, y + 0.6, z - t),
              s,
            );
      }
    // Ridge cap along the ridge line.
    if (f.kind !== 'shed') {
      const capS = surf(true);
      // A hip narrower than it is deep has its ridge running into the
      // picture, as high as its width allows.
      const narrowHip = f.kind === 'hip' && x1 - x0 < y1 - y0;
      if ((f.axis === 'x' || f.kind === 'hip') && !narrowHip) {
        const yr =
          f.kind === 'hip' ? (y0 + y1) / 2 : y0 + (y1 - y0) * (f.ridge ?? 0.5);
        const run = f.kind === 'hip' ? (y1 - y0) / 2 : -f.rake;
        for (let x = x0 + run; x <= x1 - run; x += 0.5) {
          const zr = v.h + f.rise + (winter ? 2.6 : 0);
          // A rounded cap of ridge tiles: lit crown, shaded flank, and
          // the shadow it lays on the slope below; a joint every 5 px.
          const joint = ((fl(x) % 5) + 5) % 5 === 0;
          for (let j = 0; j < 4; j++) {
            const kk = [4, 3, 2, 0][j] - (joint && j > 0 && j < 3 ? 1 : 0);
            const c = winter
              ? lit(SNOW_C, [0, j - 1.5, 1], x, yr, zr)
              : ramp[Math.max(0, kk)];
            put(x, yr - zr - 2 + j, yr + 0.3, c, capS);
          }
        }
      } else if (!winter) {
        const xm = (x0 + x1) / 2;
        const half = (x1 - x0) / 2;
        const kk = f.rise / ((y1 - y0) / 2);
        const [ya, yb, top] = narrowHip
          ? [y0 + half, y1 - half, kk * half]
          : [y0 - f.rake, y1 + f.rake, f.rise];
        for (let y = ya; y <= yb; y += 0.5) {
          const zr = v.h + top;
          // Six pixels wide with a rounded section: the side toward the
          // sun lit, the far side shaded, dark edges where it sits on the
          // tiles, a joint every 5 px up the slope.
          const joint = ((fl(y - zr) % 5) + 5) % 5 === 0;
          for (let i = -3; i <= 2; i++) {
            const kk =
              [0, 2, 4, 4, 3, 1][i + 3] - (joint && i > -3 && i < 2 ? 1 : 0);
            const c = winter
              ? lit(SNOW_C, [i * 0.5, 0, 1], xm + i, y, zr)
              : ramp[Math.max(0, kk)];
            put(xm + i, y - zr, y + 0.3, c, capS);
          }
        }
      }
    }
  }

  // ---- Chimneys: stone faces from the ground up (only what clears the
  // roof shows), a dark flue on top, a lead flashing where it meets tiles.
  for (const c of hs.chims) {
    const s = surf(false);
    const ramp = R(c.tone);
    const yf = c.y + c.d / 2;
    for (let x = c.x - c.w / 2; x < c.x + c.w / 2; x += 0.5)
      for (let z = 0; z < c.top; z += 0.5) {
        const u = x - (c.x - c.w / 2);
        let k = stonePx(u + 2, z, ramp, seed + 3, true);
        if (c.top - z < 2) k = ramp[4];
        put(x, yf - z, yf, lit(k, [0, 1, 0], x, yf + 0.3, z), s);
      }
    for (let x = c.x - c.w / 2; x < c.x + c.w / 2; x += 0.5)
      for (let y = c.y - c.d / 2; y < yf; y += 0.5) {
        const rim =
          x - (c.x - c.w / 2) < 1.2 ||
          c.x + c.w / 2 - x < 1.2 ||
          y - (c.y - c.d / 2) < 1.2 ||
          yf - y < 1.2;
        let k = rim ? ramp[4] : 0x2a2224;
        if (winter && rim && h2(fl(x), fl(y)) > 0.4) k = 0xf2f5f8;
        put(x, y - c.top, y, k, s);
      }
  }

  // ---- Facade parts (townDecor.ts): flat parts on their wall, awnings,
  // balconies and flags as geometry standing out from it.
  const decorAnchors: NonNullable<HouseArt['decors']> = [];
  for (const d of hs.decor ?? []) {
    const v = volOf.get(d.vol);
    if (!v) continue;
    const y1 = v.r[3];
    const s = surf(false);
    const X0 = d.x - d.w / 2;
    decorAnchors.push({ kind: d.kind, x: Math.round(X0), y: Math.round(y1 - d.z - d.h), w: d.w, h: d.h });
    if (d.kind === 'awning') {
      // A sloping canvas from the wall out to its valance, then the
      // valance hanging straight down with a scalloped hem.
      const o = d.out ?? 6,
        top = d.z + d.h,
        drop = Math.max(2, d.h - 3);
      for (let x = X0; x < X0 + d.w; x += 0.5)
        for (let t = 0; t <= o; t += 0.25) {
          const z = top - (drop * t) / o;
          const c = awningPx(d, x - X0, t, o + 0.5);
          put(x, y1 + t - z, y1 + t, lit(c, [0, drop / o, 1], x, y1 + t + 0.3, z), s);
        }
      const zf = top - drop;
      for (let x = X0; x < X0 + d.w; x += 0.5) {
        const u = x - X0,
          hem = 3 + (Math.abs(((u % 4) + 4) % 4 - 2) < 1 ? 1 : 0);
        for (let z = zf - hem; z <= zf; z += 0.5) {
          const c = awningPx(d, u, 0, 9);
          put(x, y1 + o - z, y1 + o + 0.1, lit(z < zf - hem + 1 ? shadeHue(c, 0.85) : c, [0, 1, 0], x, y1 + o + 0.4, z), s);
        }
      }
      continue;
    }
    if (d.kind === 'balcony') {
      // Floor slab on brackets, a front fascia, posts and a top rail.
      const o = d.out ?? 6,
        tone = R(d.tone ?? 'woodWarm');
      for (let x = X0; x < X0 + d.w; x += 0.5) {
        for (let t = 0; t <= o; t += 0.5)
          put(x, y1 + t - d.z, y1 + t, lit((fl(t) + fl(x)) % 4 === 0 ? tone[2] : tone[3], [0, 0, 1], x, y1 + t, d.z + 0.3), s);
        for (let z = d.z - 2; z < d.z; z += 0.5) put(x, y1 + o - z, y1 + o + 0.05, lit(tone[2], [0, 1, 0], x, y1 + o + 0.3, z), s);
        const u = x - X0;
        const post = fl(u) % 3 === 0 || u < 1 || u > d.w - 1;
        for (let z = d.z; z <= d.z + d.h; z += 0.5) {
          const rail = z > d.z + d.h - 1.5;
          if (!post && !rail) continue;
          put(x, y1 + o - z, y1 + o + 0.1, lit(rail ? tone[4] : tone[3], [0, 1, 0], x, y1 + o + 0.4, z), s);
        }
      }
      for (const bx of [X0 + 2, X0 + d.w - 3])
        for (let t = 0; t < o; t += 0.5)
          for (let z = d.z - 2 - (o - t) * 0.8; z < d.z - 2; z += 0.5)
            put(bx, y1 + t - z, y1 + t, lit(tone[1], [0, 1, 0], bx, y1 + t + 0.3, z), s);
      continue;
    }
    if (d.kind === 'flag') {
      // A pole from the roof and a cloth that ripples.
      const o = d.out ?? 0,
        y = y1 - o,
        tone = R(d.tone ?? 'red'),
        two = R(d.tone2 ?? 'cream');
      for (let z = d.z; z < d.z + d.h; z += 0.5) put(d.x, y - z, y + 0.2, lit(R('iron')[z > d.z + d.h - 1 ? 4 : 2], [0, 1, 0], d.x, y + 0.5, z), s);
      for (let u = 1; u < d.w; u += 0.5)
        for (let k = 0; k < 7; k += 0.5) {
          const wave = Math.sin(u / 2.2) * 0.9;
          const z = d.z + d.h - 1 - k + wave;
          const c = k < 2.5 ? tone[3] : k < 4.5 ? two[4] : tone[3];
          put(d.x + u, y - z, y + 0.2, lit(c, [0, 1, -Math.cos(u / 2.2) * 0.4], d.x + u, y + 0.5, z), s);
        }
      continue;
    }
    const px = decorPx(d);
    if (!px) continue;
    const dz = 0.1 + (d.kind === 'hang' || d.kind === 'lamp' ? 1 : 0);
    for (let j = 0; j < d.h; j++)
      for (let i = 0; i < d.w; i++) {
        const c = px(i, j);
        if (c < 0) continue;
        const z = d.z + d.h - j - 0.5;
        put(X0 + i, y1 - z, y1 + dz, lit(c, [0, 1, 0], X0 + i, y1 + dz + 0.2, z), s);
      }
  }

  // ---- Porches: floor, skirt, steps, posts, rails, roof.
  for (const p of hs.porches) {
    const [x0, y0, x1, y1] = p.r;
    const ramp = R(p.tone),
      dark = R('woodDark');
    const floorS = surf(false, 0);
    const frontS = surf(false, 1);
    // Floor boards run along the front; light falls in under the roof.
    for (let x = x0; x < x1; x += 0.5)
      for (let y = y0; y < y1; y += 0.5) {
        const v = (y - y0) * 1;
        const row = fl(v / 4);
        let c = sprPx(
          TILES.plank,
          ((fl(x + h2(row, seed) * 24) % 24) + 24) % 24,
          3 - (((fl(v) % 4) + 4) % 4),
          ramp,
        );
        if (c < 0) c = ramp[3];
        let z = p.h;
        let s = floorS;
        if (winter && !shaded(hs, x, y, z + 0.5, [0, 0, 1])) {
          const sn = 0.8 + noise(x / 3, y / 3) * 1.2;
          z += sn;
          c = SNOW_C;
          s = floorS;
        }
        put(x, y - z, y, lit(c, [0, 0, 1], x, y, z), s);
      }
    // Skirt: the floor's front edge and the lattice below it.
    for (let x = x0; x < x1; x += 0.5)
      for (let z = 0; z < p.h; z += 0.5) {
        const c =
          p.h - z < 1
            ? ramp[4]
            : sprPx(TILES.slats, ((fl(x) % 5) + 5) % 5, 0, dark);
        put(x, y1 - z, y1, lit(c, [0, 1, 0], x, y1 + 0.2, z), frontS);
      }
    // Steps, down from the gap toward the viewer.
    const gap = p.gap ?? [(x0 + x1) / 2 - 8, (x0 + x1) / 2 + 8];
    const n = p.steps ?? 0;
    const sr = R(p.stepTone ?? p.tone);
    for (let i = 0; i < n; i++) {
      const h = (p.h * (n - i)) / (n + 1);
      const ya = y1 + i * 3,
        yb = ya + 3;
      for (let x = gap[0]; x < gap[1]; x += 0.5) {
        for (let y = ya; y < yb; y += 0.5) {
          let c = y - ya < 0.6 ? sr[4] : sr[3];
          let z = h;
          if (winter && !shaded(hs, x, y, z + 0.5, [0, 0, 1])) {
            z += 0.8;
            c = SNOW_C;
          }
          put(x, y - z, y, lit(c, [0, 0, 1], x, y, z), frontS);
        }
        for (let z = 0; z < h; z += 0.5)
          put(
            x,
            yb - z,
            yb,
            lit(z > h - 1 ? sr[2] : dark[2], [0, 1, 0], x, yb + 0.2, z),
            frontS,
          );
      }
    }
    // Posts: back ones against the wall (body), front ones (front layer).
    const postTop = p.roof ? p.roof.z : p.h + 9;
    if (p.roof)
      for (const px of postXs(p))
        for (const [py, s] of [
          [y0 + 1, floorS],
          [canopyFront(p) - 1, frontS],
        ] as const)
          for (let x = px - 1.5; x < px + 1.5; x += 0.5)
            for (let z = p.h; z < postTop; z += 0.5) {
              const pr = R(p.postTone ?? 'cream');
              const c =
                x - (px - 1.5) < 0.6 ? pr[4] : x > px + 0.9 ? pr[2] : pr[3];
              put(
                x,
                py + 1.2 - z,
                py + 1.2,
                lit(c, [0, 1, 0], x, py + 1.5, z),
                s,
              );
            }
    // Rails: a top rail and balusters; a gap at the steps.
    const railZ = p.h + 9;
    const rr = R(p.postTone ?? p.tone);
    const railTop = (x: number, y: number, s: Surf, d: number) => {
      let c = rr[4];
      let zz = railZ;
      if (
        winter &&
        !shaded(hs, x, y, railZ + 0.5, [0, 0, 1]) &&
        h2(fl(x), fl(y)) > 0.15
      ) {
        c = SNOW_C;
        zz += 1;
      }
      put(x, y - zz, d, lit(c, [0, 0, 1], x, y, zz), s);
      put(x, y - railZ + 1, d, lit(rr[2], [0, 1, 0], x, y + 0.2, railZ - 1), s);
    };
    if (p.rails.includes('S'))
      for (let x = x0; x < x1; x += 0.5) {
        if (x > gap[0] && x < gap[1] && n) continue;
        railTop(x, y1 - 0.5, frontS, y1 + 0.1);
        if (((fl(x) % 4) + 4) % 4 === 0 && x === fl(x))
          for (let z = p.h; z < railZ; z += 0.5)
            put(
              x,
              y1 - 0.5 - z,
              y1 + 0.1,
              lit(rr[3], [0, 1, 0], x, y1, z),
              frontS,
            );
        if (railZ - 4 > p.h)
          put(
            x,
            y1 - 0.5 - (p.h + 3),
            y1 + 0.1,
            lit(rr[3], [0, 1, 0], x, y1, p.h + 3),
            frontS,
          );
      }
    for (const side of ['E', 'W'] as const)
      if (p.rails.includes(side)) {
        const x = side === 'W' ? x0 + 0.5 : x1 - 0.5;
        for (let y = y0; y < y1; y += 0.5) {
          railTop(x, y, y > (y0 + y1) / 2 ? frontS : floorS, y);
          if (((fl(y) % 4) + 4) % 4 === 0 && y === fl(y))
            for (let z = p.h; z < railZ; z += 0.5)
              put(
                x,
                y - z,
                y,
                lit(rr[3], [0, 1, 0], x, y, z),
                y > (y0 + y1) / 2 ? frontS : floorS,
              );
        }
      }
    // The porch roof: a shed on the posts, its fascia at the front.
    if (p.roof) {
      const c0 = p.roof;
      const rs = surf(true, 1);
      const fr = fascia(c0.trim);
      const ramp2 = R(c0.tone);
      const cf = canopyFront(p);
      const [cx0, cx1] = c0.span ?? [x0, x1];
      for (let x = cx0 - 1; x <= cx1 + 1; x += 0.5)
        for (let y = y0; y <= cf + c0.eave; y += 0.25) {
          const cp = canopyAt(p, x, y)!;
          let z = cp.z;
          const up = (cf + c0.eave - y) * (1 + cp.ny) * 0.8;
          let c = roofCover(c0.mat, x + 31, up, ramp2, seed + 17);
          if (y > cf + c0.eave - 1)
            for (let t = 0; t < THICK + 0.5; t += 0.5)
              put(
                x,
                y - (z - t),
                y + 0.05,
                lit(t < 0.6 ? fr[4] : fr[2], [0, 1, 0], x, y + 0.5, z - t),
                rs,
              );
          if (winter && !shaded(hs, x, y, z + 0.5, [0, 0, 1])) {
            const sn = snowOn(
              x,
              y,
              cp.ny + 0.6,
              y > cf + c0.eave - 1.5 ? 0.6 : 0,
            );
            if (sn > 0.3) {
              z += sn;
              c = (up / 4) % 1 > 0.7 ? SNOW_DIP : SNOW_C;
            }
          }
          put(x, y - z, y, lit(c, [0, cp.ny, 1], x, y, z), rs);
        }
    }
  }

  // ---- Icicles under snowy eaves.
  // (Added in the outline pass below, where the eave's lower edge is known.)

  if (gray)
    // Anything painted straight from a sprite (doors, windows, caps) becomes
    // a flat value: dark where it was dark, mid where it was light.
    for (let i = 0; i < N; i++) {
      const c = col[i];
      if (c < 0) continue;
      const l =
        ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;
      col[i] = l < 90 ? 0x45454a : l < 160 ? 0x6e6e72 : 0x8e8e90;
    }
  for (let i = 0; i < N; i++) if (col[i] < -1) col[i] = resolve(col[i]);

  // ---- Outline and creases.
  const out = new Int32Array(col);
  const isSnow = (c: number) =>
    c === 0x7f93b8 ||
    c === 0x93a6c8 ||
    c === 0xb3c3dd ||
    c === 0xd3deee ||
    c === 0xe9f0f8 ||
    c === 0xf9fbff;
  const dk = (c: number, f: number) =>
    isSnow(c) ? (f < 0.5 ? 0x5a6a8c : 0x8798ba) : shadeHue(c, f);
  for (let Y = 1; Y < H - 1; Y++)
    for (let X = 1; X < W - 1; X++) {
      const i = Y * W + X;
      const c = col[i];
      if (c < 0) continue;
      // The silhouette: dark below and right, softer above and left.
      if (col[i + W] < 0 || col[i + 1] < 0) {
        out[i] = dk(c, 0.42);
        continue;
      }
      if (col[i - W] < 0 || col[i - 1] < 0) {
        out[i] = dk(c, 0.62);
        continue;
      }
      // Where a nearer thing passes in front of a farther one, the farther
      // one darkens in a line (the outline of the nearer thing).
      for (const j of [i - W, i + W, i - 1, i + 1]) {
        if (
          dep[j] - dep[i] > 1.5 &&
          surfs[sid[j]]?.layer === surfs[sid[i]]?.layer
        ) {
          out[i] = dk(c, 0.55);
          break;
        }
        // Two roof planes meeting: a crease (valley or hip).
        if (
          sid[j] !== sid[i] &&
          sid[j] >= 0 &&
          surfs[sid[i]]?.roofish &&
          surfs[sid[j]]?.roofish &&
          Math.abs(dep[j] - dep[i]) <= 1.5 &&
          j > i
        ) {
          out[i] = dk(c, 0.72);
          break;
        }
      }
    }
  if (winter)
    // Icicles: below the lowest snow of a column that ends at an eave.
    for (let X = 1; X < W - 1; X++)
      for (let Y = H - 3; Y > 1; Y--) {
        const i = Y * W + X;
        if (
          isSnow(col[i]) &&
          col[i + W] >= 0 &&
          !isSnow(col[i + W]) &&
          !surfs[sid[i + W]]?.roofish
        ) {
          if (h2(X, seed) > 0.86) {
            const L = 1 + fl(h2(X, 3) * 3);
            for (let k = 1; k <= L; k++)
              out[i + k * W] = k === L ? 0xb8d8ee : 0xdcecf6;
          }
          break;
        }
      }

  // ---- Split into the two layers.
  const body = new Uint8ClampedArray(N * 4),
    front = new Uint8ClampedArray(N * 4);
  for (let i = 0; i < N; i++) {
    const c = out[i];
    if (c < 0) continue;
    const dst = lay[i] ? front : body;
    dst[i * 4] = (c >> 16) & 255;
    dst[i * 4 + 1] = (c >> 8) & 255;
    dst[i * 4 + 2] = c & 255;
    dst[i * 4 + 3] = 255;
  }

  // ---- What the game needs besides the picture.
  const solids: Rect[] = hs.vols.map((v) => v.r);
  const floors: HouseArt['floors'] = [];
  let porchFront = Math.max(...hs.vols.map((v) => v.r[3]));
  let steps = { x: 0, y: porchFront + 2 };
  for (const p of hs.porches) {
    const [x0, y0, x1, y1] = p.r;
    floors.push({ r: p.r, h: p.h });
    porchFront = Math.max(porchFront, y1);
    const gap = p.gap ?? [(x0 + x1) / 2 - 8, (x0 + x1) / 2 + 8];
    // Rails are thin, but a walker's step can be longer: their solid band
    // reaches a little outside, never into the porch.
    if (p.rails.includes('S')) {
      if (gap[0] > x0) solids.push([x0 - 3, y1 - 1.5, gap[0], y1 + 3]);
      if (gap[1] < x1) solids.push([gap[1], y1 - 1.5, x1 + 3, y1 + 3]);
    }
    if (p.rails.includes('W')) solids.push([x0 - 4, y0, x0 + 1.5, y1 + 3]);
    if (p.rails.includes('E')) solids.push([x1 - 1.5, y0, x1 + 4, y1 + 3]);
    if (p.roof)
      for (const px of postXs(p))
        solids.push([px - 1.5, canopyFront(p) - 2.5, px + 1.5, canopyFront(p)]);
    const n = p.steps ?? 0;
    for (let i = 0; i < n; i++) {
      const h = (p.h * (n - i)) / (n + 1);
      floors.push({ r: [gap[0], y1 + i * 3, gap[1], y1 + i * 3 + 3], h });
    }
    steps = { x: (gap[0] + gap[1]) / 2, y: y1 + n * 3 + 2 };
  }
  let peak = 0;
  for (const v of hs.vols) {
    const zr = v.h + v.roof.rise;
    const yr =
      v.roof.axis === 'x' || v.roof.kind === 'hip'
        ? v.r[1] + (v.r[3] - v.r[1]) * (v.roof.ridge ?? 0.5)
        : v.r[3] + v.roof.rake;
    peak = Math.min(peak, yr - zr);
  }
  const main = hs.vols[0];

  const shadowCache = new Map<string, ReturnType<HouseArt['shadow']>>();
  const shadow: HouseArt['shadow'] = (sx, sy) => {
    const key = sx.toFixed(2) + ',' + sy.toFixed(2);
    const hit = shadowCache.get(key);
    if (hit) return hit;
    let gx0 = Infinity,
      gx1 = -Infinity,
      gy0 = Infinity,
      gy1 = -Infinity;
    const top = Math.max(
      ...hs.vols.map((v) => v.h + v.roof.rise),
      ...hs.chims.map((c) => c.top),
    );
    for (const v of hs.vols) {
      const e = Math.max(v.roof.eave, v.roof.rake);
      for (const [x, y] of [
        [v.r[0] - e, v.r[1] - e],
        [v.r[2] + e, v.r[3] + e],
      ]) {
        for (const z of [0, top]) {
          gx0 = Math.min(gx0, x + sx * z);
          gx1 = Math.max(gx1, x + sx * z);
          gy0 = Math.min(gy0, y + sy * z);
          gy1 = Math.max(gy1, y + sy * z);
        }
      }
    }
    for (const p of hs.porches) {
      gy1 = Math.max(gy1, p.r[3] + (p.steps ?? 0) * 3 + 2);
    }
    gx0 = fl(gx0) - 2;
    gy0 = fl(gy0) - 2;
    const w = Math.ceil(gx1 - gx0) + 4,
      h = Math.ceil(gy1 - gy0) + 4;
    const a = new Uint8Array(w * h);
    const len = Math.hypot(sx, sy, 1);
    const dir: [number, number, number] = [-sx / len, -sy / len, 1 / len];
    const sol = new Uint8Array(w * h),
      inSh = new Uint8Array(w * h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const x = gx0 + i + 0.5,
          y = gy0 + j + 0.5;
        if (solidAt(hs, x, y, 0.5))
          sol[j * w + i] = 1; // under the house itself
        else if (shaded(hs, x, y, 0.2, dir)) inSh[j * w + i] = 1;
      }
    // Levels, not one flat tone: a dark contact line where the walls,
    // porch and steps meet the ground; the cast shadow's body; a lighter
    // two-pixel rim where it thins out.
    const at = (arr: Uint8Array, i: number, j: number) =>
      i < 0 || j < 0 || i >= w || j >= h ? 0 : arr[j * w + i];
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const k = j * w + i;
        if (sol[k]) continue;
        let near = 9;
        for (let dj = -3; dj <= 3; dj++)
          for (let di = -3; di <= 3; di++)
            if (at(sol, i + di, j + dj))
              near = Math.min(near, Math.hypot(di, dj * 1.4));
        if (near <= 1.5) a[k] = 255;
        else if (near <= 3 && (inSh[k] || j > 0)) a[k] = inSh[k] ? 235 : 120;
        else if (inSh[k]) {
          let rim = false;
          for (let dj = -2; dj <= 2 && !rim; dj++)
            for (let di = -2; di <= 2; di++)
              if (!at(inSh, i + di, j + dj) && !at(sol, i + di, j + dj)) {
                rim = true;
                break;
              }
          a[k] = rim ? 110 : 175;
        }
      }
    const res = { w, h, x0: gx0, y0: gy0, a };
    shadowCache.set(key, res);
    return res;
  };

  return {
    w: W,
    h: H,
    ox,
    oy,
    body,
    front,
    bodyFoot: Math.max(...hs.vols.map((v) => v.r[3])),
    frontFoot: porchFront,
    solids,
    floors,
    opens: openAnchors,
    decors: decorAnchors,
    chims: hs.chims.map((c) => ({ x: c.x, y: Math.round(c.y - c.top) })),
    peak: Math.round(peak),
    eave: (() => {
      // The underside of the main roof's front eave, where lights hang.
      const ye =
        main.r[3] +
        (main.roof.axis === 'y' && main.roof.kind === 'gable'
          ? 0
          : main.roof.eave) -
        0.5;
      const pl = roofAt(
        main,
        (main.r[0] + main.r[2]) / 2 -
          (main.roof.axis === 'y' ? (main.r[2] - main.r[0]) / 2 : 0),
        ye,
      );
      return Math.round(ye - (pl ? pl.z - THICK : main.h));
    })(),
    left: Math.round(Math.min(...hs.vols.map((v) => v.r[0]))),
    right: Math.round(Math.max(...hs.vols.map((v) => v.r[2]))),
    porchFront: Math.round(porchFront),
    steps: { x: Math.round(steps.x), y: Math.round(steps.y) },
    shadow,
    debug: { id: sid, depth: dep },
  };
}

/**
 * Roof covering in the slope's own coordinates: `along` runs parallel to
 * the eave, `up` climbs the slope from it. Courses overlap like real
 * shingles: each casts a dark line on the course below, its lower lip
 * catches the light, pieces vary in width and tone, so it never reads as
 * a brick wall.
 */
function roofCover(
  mat: 'shingle' | 'slate' | 'shake' | 'glass',
  along: number,
  up: number,
  ramp: RGBn[],
  seed: number,
): RGBn {
  if (mat === 'glass') return glassRoof(along, up, seed);
  const ch = mat === 'shake' ? 5 : 4; // course height
  const row = fl(up / ch);
  const v = up - row * ch; // 0 at the lip, ch at the top of the course
  // Pieces of irregular width, a fresh offset each course.
  const minW = mat === 'slate' ? 5 : mat === 'shake' ? 3 : 5;
  const span = 4;
  const piece = (r: number) => {
    const a = along + h2(r, seed) * 40;
    let idx = fl(a / (minW + span));
    let start = idx * (minW + span) + fl(h2(idx, r + seed) * span * 0.7);
    if (a < start) {
      idx -= 1;
      start = idx * (minW + span) + fl(h2(idx, r + seed) * span * 0.7);
    }
    const next =
      (idx + 1) * (minW + span) + fl(h2(idx + 1, r + seed) * span * 0.7);
    return { idx, u: a - start, w: next - start };
  };
  const me = piece(row);
  const tone = h2(me.idx * 7 + 3, row * 5 + seed);
  // A quieter roof (colour test): fewer pieces off the mid tone, only the
  // lip of each course drawn, so the slope reads as one lit plane.
  const quiet = LOOK.seam < 1;
  let k = quiet
    ? tone < 0.1 * LOOK.seam
      ? 2
      : tone > 1 - 0.12 * LOOK.seam
        ? 4
        : 3
    : tone < 0.22
      ? 2
      : tone > 0.86
        ? 4
        : 3;
  if (mat === 'shake' && fl((along + row * 2) * 1.7) % 3 === 0 && v > 1)
    k = Math.max(2, k - 1);
  if (mat === 'slate') {
    // Slate: flat, square pieces; a thin shadow line under each course.
    if (v > ch - 1) k = 1;
    else if (me.u < 1 && v < ch - 1) k = 2;
    return ramp[k];
  }
  // A shingle has its own volume: a dark lower outline with rounded
  // corners, a lit bulge just above it on the sunny (left) side, and the
  // part slipped under the course above in shade.
  const corner = me.u < 1.3 || me.u > me.w - 1.3;
  if (quiet) {
    if (v < 1) k = corner && LOOK.seam > 0.5 ? 1 : 2;
    else if (v < 2.2 && me.u < me.w * 0.5 && !corner && tone > 0.5)
      k = Math.min(5, k + 1);
    return ramp[k];
  }
  if (v < 1) k = corner ? 1 : 2;
  else if (v < 2.2 && me.u < me.w * 0.66 && !corner) k = Math.min(5, k + 1);
  else if (v > ch - 1.2) k = Math.max(1, k - 1);
  else if (me.u < 1) k = 2;
  void piece(row + 1);
  return ramp[k];
}

/** Greenhouse walls: white glazing bars, the planting inside showing low
 * down through the glass, the sky reflected higher up with a diagonal
 * sheen that runs across a whole pane, not pixel by pixel. */
function glassWall(u: number, z: number, len: number, H: number, seed: number) {
  const W = R('white'),
    G = R('glass'),
    L = R('leaf');
  if (z < 1 || z > H - 1.2 || u < 1.2 || u > len - 1.2) return W[2];
  if (u % 9 < 1 || z % 11 < 1) return W[3];
  const pane = fl(u / 9) * 7 + fl(z / 11);
  if (z < H * 0.48) {
    // Benches and leaves behind the glass, a little hazed.
    const leaf = h2(fl(u / 2.5), fl(z / 2.2) + seed) + (z < 4 ? -0.4 : 0);
    if (z < 3) return R('woodDark')[2];
    return leaf > 0.55 ? L[3] : leaf > 0.25 ? L[2] : G[1];
  }
  const sheen = (u * 0.7 + z + pane * 3) % 21;
  if (sheen < 2) return G[5];
  if (sheen < 3.5) return G[4];
  return h2(pane, seed) > 0.7 ? G[2] : G[3];
}

/** A glass roof: bars along the slope and across it, panes that reflect
 * the sky; the sheen runs the way this slope faces (each plane gets its
 * own along/up frame from the caller). */
function glassRoof(along: number, up: number, seed: number): RGBn {
  const W = R('white'),
    G = R('glass');
  if (((along % 10) + 10) % 10 < 1 || ((up % 9) + 9) % 9 < 1) return W[3];
  const pane = fl(along / 10) * 13 + fl(up / 9);
  const sheen = (((along * 0.6 + up + pane * 4) % 23) + 23) % 23;
  if (sheen < 2.5) return G[5];
  if (sheen < 4) return G[4];
  return h2(pane, seed) > 0.75 ? G[2] : G[3];
}

function woodpile(u: number, z: number, len: number, h: number) {
  const dk = R('woodDark');
  if (u < 2.5 || u > len - 2.5) return u < 1 ? dk[4] : dk[2];
  if (z > h - 5) return dk[0];
  const row = fl(z / 5),
    uu = u + (row % 2) * 2.5;
  const c = sprPx(
    LOGEND,
    ((fl(uu) % 5) + 5) % 5,
    4 - (((fl(z) % 5) + 5) % 5),
    R('woodHoney'),
    h2(fl(uu / 5), row) < 0.3 ? -1 : 0,
  );
  return c < 0 ? dk[1] : c;
}
