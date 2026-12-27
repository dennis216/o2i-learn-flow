// The home farm's ground (round G; roads and grass redone in round H), painted once into one layer that the
// chunk painter lays over the island ground, its rim fading pixel by pixel
// into the island's own grass. It is the 6.3 farmhouse lawn carried over
// to the whole farm, by the same rules and in the same B2 colours
// (islandMeadow.ts, islandColor.ts), not a new grass:
//   - grass as clumps of 1-px blades fanned from one root, laid back to
//     front from a hash of their place: no tile, nothing repeats;
//   - five small steps of value, yellow-green in the sun, blue-green in the
//     shade, large soft drifts, never a hard patch;
//   - golden earth with an olive band where it meets the grass, short
//     blades creeping onto it, a short shadow under the grass edge;
//   - trails broken into grass and earth, traces only worn grass;
//   - flat flagstones that take the earth's warmth.
// Round H: each way is drawn as what it is (farmPlan.ts WAY_W): the main
// road greyer packed earth with gravel and two worn wheel tracks, a farm
// path warm trodden earth with a paler worn middle, a trail darker and
// broken by grass, a yard pale and dusty with pebbles and twigs; where ways
// meet or end the earth flares out. Grass takes one of a few set tones by
// where it grows (sun, open, shade under trees, damp by the pond), chosen
// pixel by pixel with an ordered dither on a narrow edge, never blended into
// soft smears; it grows long at tree feet, by fences and walls, on the bank
// and toward the woods at the farm's edge, short and pale where feet pass;
// flowers in the sun, leaves and mushrooms in the shade, a few stones.
// Soil is not in this layer: it changes as the player works it (farm.ts).
import { bankPixel, shoreAt } from './water';
import { clump } from '../islandMeadow';
import { FARM_AREA, FARM_LUSH, FARM_PATHS, FARM_PAVED, FARM_RIM, FARM_WORN, FARM_YARDS, WAY_W, type Pt } from './farmPlan';

type RGB = [number, number, number];
type Rect = [number, number, number, number];

const rgb = (c: string): RGB => {
  const n = parseInt(c.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: RGB, b: RGB, f: number): RGB => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const hash = (x: number, y: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
const LAT = (() => {
  const t = new Float32Array(256 * 256);
  for (let i = 0; i < t.length; i++) t[i] = hash(i % 256, Math.floor(i / 256) + 4.5);
  return t;
})();
function noise(x: number, y: number, cell: number, seed: number) {
  const fx = x / cell + seed * 31.7,
    fy = y / cell + seed * 17.3;
  const gx = Math.floor(fx),
    gy = Math.floor(fy),
    u = fx - gx,
    v = fy - gy;
  const at = (i: number, j: number) => LAT[(i & 255) + (j & 255) * 256];
  const a = at(gx, gy),
    b = at(gx + 1, gy),
    c = at(gx, gy + 1),
    d = at(gx + 1, gy + 1);
  const su = u * u * (3 - 2 * u),
    sv = v * v * (3 - 2 * v);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}

// B2 (round 6.2/6.3, as approved): lawn ramp deep..tip, earth, stone.
const R = ['#1b5a38', '#2b7339', '#418b35', '#5b9f35', '#79b442', '#a5cc5e'].map(rgb);
const DIRT = rgb('#e0ac4c'),
  DIRT_L = rgb('#f1cb7c'),
  DIRT_D = rgb('#b27e36');
const EDGE = rgb('#8c9434');
const DRIFT = [rgb('#86b23c'), rgb('#3f8f4a')];
const STONE = ['#72685c', '#aa9e8a', '#c4b8a2', '#dcd0b8'].map(rgb).map((c) => mix(c, DIRT, 0.14));
const SHADE_DIRT = rgb('#8e5a2a');
const SHADE_GRASS = R[0];
const GRAVEL = ['#8a8070', '#a89c86', '#c6baa2'].map(rgb);
const MAIN_C = rgb('#c8a468');
const YARD_C = mix(DIRT, rgb('#ecd09a'), 0.32);
const TWIG = rgb('#7a5530');
const FLOWER = ['#f4f0e0', '#f6d84a', '#e88aa8', '#8ab0e8', '#f0a050'].map(rgb);
const LEAF = ['#c07a30', '#a85a28', '#d8a040'].map(rgb);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
const bay = (x: number, y: number) => BAYER[(x & 3) + (y & 3) * 4];
const MUD = [rgb('#5e4028'), rgb('#6e4c30'), rgb('#7e5a3a'), rgb('#4a3222')];
const BANDS = [0.34, 0.52, 0.64, 0.76];
const BAND = [mix(R[3], R[4], 0.45), mix(R[3], R[4], 0.12), mix(R[3], R[2], 0.4), mix(R[2], R[3], 0.15), mix(R[2], R[1], 0.35)];
const bandOf = (L: number) => {
  let b = 0;
  while (b < 4 && L >= BANDS[b]) b++;
  return b;
};

const GRASS = 0,
  ROAD = 1,
  YARD = 2,
  TRAIL = 3,
  PAVE = 4,
  JOINT = 5,
  MUDM = 6,
  OFF = 7, // not ours: water, bridge, stairs, cliff (the island paints it)
  MAIN = 8;

export type FarmGroundIn = {
  /** Building feet in world px: no grass under them, contact shadow. */
  walls: Rect[];
  /** Doors: grass is walked short in front of them. */
  doors: Pt[];
  /** True where the farm layer may paint (plain land, not water). */
  open: (x: number, y: number) => boolean;
  /** True on water (for the bank). */
  water: (x: number, y: number) => boolean;
  /** Tree trunks: shade round them, long grass at their feet. */
  trees?: Pt[];
  /** Fence posts and other things grass grows long against. */
  posts?: Pt[];
};
/** A tuft of long grass drawn standing, swaying on its own. */
export type Tuft = { x: number; y: number; n: number; shade: boolean; s: number };
export type FarmGround = {
  x0: number;
  y0: number;
  W: number;
  H: number;
  /** ABGR pixels, as the chunk painter writes them. */
  px: Uint32Array;
  /** 0..255: how much of the farm layer shows (0 outside, the rim fades). */
  wt: Uint8Array;
  /** Is (x, y) worn earth or paving (not for tilling)? */
  bare: (x: number, y: number) => boolean;
  tufts: Tuft[];
  ms: number;
};

export function paintFarmGround(o: FarmGroundIn): FarmGround {
  const t0 = performance.now();
  const { x0, y0, x1, y1 } = FARM_AREA;
  const W = x1 - x0,
    H = y1 - y0;
  const C = 3;
  const GW = Math.ceil(W / C) + 2,
    GH = Math.ceil(H / C) + 2;
  const cov = new Float32Array(GW * GH);
  const kind = new Uint8Array(GW * GH);
  const pav = new Float32Array(GW * GH);
  const worn = new Float32Array(GW * GH);
  const lushF = new Float32Array(GW * GH);
  // how far from a way's middle, 0 on the line, 1 at its edge
  const off = new Float32Array(GW * GH).fill(9);
  const each = (x: number, y: number, rx: number, ry: number, f: (k: number, d: number) => void) => {
    const cx0 = Math.floor((x - rx - x0) / C),
      cy0 = Math.floor((y - ry - y0) / C),
      cx1 = Math.floor((x + rx - x0) / C),
      cy1 = Math.floor((y + ry - y0) / C);
    for (let gy = Math.max(0, cy0); gy <= Math.min(GH - 1, cy1); gy++)
      for (let gx = Math.max(0, cx0); gx <= Math.min(GW - 1, cx1); gx++) {
        const px = x0 + gx * C + C / 2,
          py = y0 + gy * C + C / 2;
        const d = Math.hypot((px - x) / rx, (py - y) / ry);
        if (d <= 1) f(gy * GW + gx, d);
      }
  };
  const earth = (x: number, y: number, rx: number, ry: number, v: number, k: number) =>
    each(x, y, rx, ry, (i, d) => {
      const e = v * clamp((1 - d) * 3, 0, 1);
      if (e > cov[i] + 0.01) {
        cov[i] = e;
        kind[i] = k;
      }
    });

  // ways: discs along each line, of the way's own kind; a trace is only
  // worn grass. Each end flares out where it joins a road or a yard.
  // Only flare the end of a branch that actually meets a main road.
  // Measure along its centreline, not to the nearest control point.
  const joins = new Float32Array(GW * GH);
  const spines = FARM_PATHS.filter(p => p.kind === 'main');
  const distanceToRoad = (x: number, y: number) => {
    let best = Infinity;
    for (const path of spines) for (let i = 1; i < path.pts.length; i++) {
      const [ax, ay] = path.pts[i - 1], [bx, by] = path.pts[i];
      const dx = bx - ax, dy = by - ay;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
    }
    return best;
  };
  for (const p of FARM_PATHS) {
    const W0 = p.w ?? WAY_W[p.kind];
    const K = p.kind === 'main' ? MAIN : p.kind === 'path' ? ROAD : TRAIL;
    const v = p.kind === 'trail' ? 0.85 : 1;
    const branch = K === ROAD || p.kind === 'trail';
    const startJoin = branch && distanceToRoad(...p.pts[0]) < 13;
    const endJoin = branch && distanceToRoad(...p.pts[p.pts.length - 1]) < 13;
    for (let s = 0; s < p.pts.length - 1; s++) {
      const [ax, ay] = p.pts[s],
        [bx, by] = p.pts[s + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 2));
      for (let i = 0; i <= n; i++) {
        const x = ax + ((bx - ax) * i) / n,
          y = ay + ((by - ay) * i) / n;
        // the width breathes a little along the way
        const junction = (s === 0 && startJoin) || (s === p.pts.length - 2 && endJoin);
        const approach = junction ? clamp((29 - distanceToRoad(x, y)) / 22, 0, 1) : 0;
        const fan = approach * approach;
        const w = 7 * fan + (W0 / 2) * (0.9 + 0.2 * noise(x, y, 40, 3));
        if (p.kind === 'trace') {
          each(x, y, w + 2, w + 1, (k, d) => (worn[k] = Math.max(worn[k], 0.85 * clamp((1 - d) * 2, 0, 1))));
          continue;
        }
        if (approach > 0) {
          each(x, y, w + 2, w * 0.85 + 2, (i, d) => {
            joins[i] = Math.max(joins[i], approach * (1 - 0.34 * d * d));
          });
        }
        earth(x, y, w, w * 0.85, v, K);
        each(x, y, w, w * 0.85, (k, d) => (off[k] = Math.min(off[k], d)));
        each(x, y, w + 6, w + 4, (k, d) => (worn[k] = Math.max(worn[k], 0.5 * clamp((1 - d) * 2, 0, 1))));
      }
    }
    if (p.kind !== 'trace')
      for (const e of [p.pts[0], p.pts[p.pts.length - 1]]) {
        const r = W0 / 2 + (p.kind === 'main' ? 3 : 4);
        earth(e[0], e[1], r, r * 0.8, v, K);
      }
  }
  for (const y of FARM_YARDS) {
    // a yard's edge is ragged: a few smaller discs round its rim
    earth(y.x, y.y, y.rx, y.ry, y.v, y.mud ? MUDM : YARD);
    for (let k = 0; k < 6; k++) {
      const a = hash(y.x + k, y.y) * Math.PI * 2;
      earth(y.x + Math.cos(a) * y.rx * 0.8, y.y + Math.sin(a) * y.ry * 0.8, y.rx * 0.35, y.ry * 0.4, y.v * 0.9, y.mud ? MUDM : YARD);
    }
    each(y.x, y.y, y.rx + 10, y.ry + 7, (k, d) => (worn[k] = Math.max(worn[k], 0.6 * clamp((1 - d) * 2, 0, 1))));
  }
  for (const p of FARM_PAVED) each(p.x, p.y, p.rx, p.ry, (k, d) => (pav[k] = Math.max(pav[k], clamp((1 - d) * 2.2, 0, 1))));
  for (const w of FARM_WORN) each(w.x, w.y, w.rx, w.ry, (k, d) => (worn[k] = Math.max(worn[k], w.v * clamp((1 - d) * 1.6, 0, 1))));
  for (const l of FARM_LUSH) each(l.x, l.y, l.rx, l.ry, (k, d) => (lushF[k] = Math.max(lushF[k], l.v * clamp((1 - d) * 1.5, 0, 1))));

  // ---- per pixel fields
  const perPx = (f: Float32Array) => {
    const out = new Float32Array(W * H);
    for (let j = 0; j < H; j++) {
      const fy = j / C - 0.5,
        gy = Math.floor(fy),
        w = fy - gy;
      for (let i = 0; i < W; i++) {
        const fx = i / C - 0.5,
          gx = Math.floor(fx),
          u = fx - gx;
        const a00 = gx >= 0 && gy >= 0 ? f[gy * GW + gx] : 0,
          a10 = gx + 1 < GW && gy >= 0 ? f[gy * GW + gx + 1] : 0,
          a01 = gx >= 0 && gy + 1 < GH ? f[(gy + 1) * GW + gx] : 0,
          a11 = gx + 1 < GW && gy + 1 < GH ? f[(gy + 1) * GW + gx + 1] : 0;
        out[j * W + i] = a00 * (1 - u) * (1 - w) + a10 * u * (1 - w) + a01 * (1 - u) * w + a11 * u * w;
      }
    }
    return out;
  };
  const covP = perPx(cov),
    wornP = perPx(worn),
    pavP = perPx(pav),
    lushP = perPx(lushF),
    joinP = perPx(joins),
    offP = perPx(off);
  const at = (f: Float32Array, x: number, y: number) => {
    const i = clamp(x - x0, 0, W - 1),
      j = clamp(y - y0, 0, H - 1);
    return f[j * W + i];
  };
  const kindAt = (x: number, y: number) => {
    const gx = Math.floor((x - x0) / C),
      gy = Math.floor((y - y0) / C);
    return gx < 0 || gy < 0 || gx >= GW || gy >= GH ? 0 : kind[gy * GW + gx];
  };
  const inWall = (x: number, y: number) => o.walls.some((f) => x >= f[0] && x < f[2] && y >= f[1] && y < f[3]);

  // ---- flagstones (as the 6.3 path from the steps)
  const SX = 9,
    SY = 6;
  const seedOf = (i: number, j: number): Pt => [i * SX + 1 + hash(i * 1.7, j * 2.9) * (SX - 2), j * SY + 1 + hash(j * 3.1, i * 1.3) * (SY - 2)];
  const seedIn = (p: Pt) => at(pavP, Math.round(p[0]), Math.round(p[1])) + (noise(p[0], p[1], 7, 14) - 0.5) * 0.3 > 0.5;
  const flag = (x: number, y: number) => {
    if (at(pavP, x, y) < 0.05) return -2;
    const ci = Math.floor(x / SX),
      cj = Math.floor(y / SY);
    let d1 = 1e9,
      d2 = 1e9,
      id = -2,
      inside = false;
    for (let j = cj - 1; j <= cj + 1; j++)
      for (let i = ci - 1; i <= ci + 1; i++) {
        const s = seedOf(i, j);
        const d = Math.hypot(x + 0.5 - s[0], (y + 0.5 - s[1]) * 1.45);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          id = j * 4096 + i;
          inside = seedIn(s);
        } else if (d < d2) d2 = d;
      }
    if (!inside || d1 > 6.4) return -2;
    return d2 - d1 < 1 ? -1 : id & 0x7fffffff;
  };

  // ---- materials
  const mat = new Uint8Array(W * H);
  const sid = new Int32Array(W * H).fill(-2);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = x0 + i,
        y = y0 + j,
        k = j * W + i;
      if (!o.open(x, y)) {
        mat[k] = OFF;
        continue;
      }
      const p = flag(x, y);
      if (p !== -2) {
        mat[k] = p === -1 ? JOINT : PAVE;
        sid[k] = p;
        continue;
      }
      const fd = covP[k];
      if (fd < 0.2) continue;
      const kk = kindAt(x, y) || ROAD;
      const rough = (noise(x, y, 5, 1) - 0.5) * 0.3 + (noise(x, y, 13, 2) - 0.5) * 0.2;
      const gx = at(covP, x + 1, y) - at(covP, x - 1, y),
        gy = at(covP, x, y + 1) - at(covP, x, y - 1);
      const teeth = Math.abs(gy) > Math.abs(gx) ? (hash(x, Math.floor(y / 3)) > 0.55 ? 0.12 : 0) : hash(Math.floor(x / 3), y) > 0.55 ? 0.12 : 0;
      const brk = kk === TRAIL || kk === YARD ? (noise(x, y, 4, 16) - 0.5) * (kk === TRAIL ? 0.6 : 0.35) : 0;
      if (fd + rough - teeth + brk > 0.5) mat[k] = kk;
    }
  // tidy lone pixels
  for (let j = 1; j < H - 1; j++)
    for (let i = 1; i < W - 1; i++) {
      const k = j * W + i,
        v = mat[k];
      if (v === PAVE || v === JOINT || v === OFF) continue;
      const same = [k - 1, k + 1, k - W, k + W].filter((q) => (mat[q] === GRASS) === (v === GRASS)).length;
      if (same === 0) mat[k] = v === GRASS ? mat[k - 1] || mat[k + 1] : GRASS;
    }
  const M = (x: number, y: number) => {
    const i = x - x0,
      j = y - y0;
    return i < 0 || j < 0 || i >= W || j >= H ? GRASS : mat[j * W + i];
  };
  // distance (px, to 9) of each earth pixel from the grass, and of each
  // land pixel from water (for the bank)
  const dist = new Uint8Array(W * H),
    wdist = new Uint8Array(W * H);
  for (let k = 0; k < W * H; k++) {
    dist[k] = mat[k] === GRASS || mat[k] === OFF ? 0 : 9;
    const x = x0 + (k % W),
      y = y0 + Math.floor(k / W);
    wdist[k] = mat[k] === OFF && o.water(x, y) ? 0 : 40;
  }
  for (const d of [dist, wdist]) {
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const k = j * W + i;
        if (i) d[k] = Math.min(d[k], d[k - 1] + 1);
        if (j) d[k] = Math.min(d[k], d[k - W] + 1);
      }
    for (let j = H - 1; j >= 0; j--)
      for (let i = W - 1; i >= 0; i--) {
        const k = j * W + i;
        if (i < W - 1) d[k] = Math.min(d[k], d[k + 1] + 1);
        if (j < H - 1) d[k] = Math.min(d[k], d[k + W] + 1);
      }
  }
  const D = (x: number, y: number) => {
    const i = x - x0,
      j = y - y0;
    return i < 0 || j < 0 || i >= W || j >= H ? 0 : dist[j * W + i];
  };
  for (let k = 0; k < W * H; k++) if (dist[k] > 9) dist[k] = 9;
  const WD = (x: number, y: number) => {
    const i = x - x0,
      j = y - y0;
    return i < 0 || j < 0 || i >= W || j >= H ? 9 : wdist[j * W + i];
  };

  // ---- how lush the grass grows
  const doors = o.doors;
  const eave = (x: number, y: number) => {
    let e = 0;
    for (const f of o.walls) {
      if (x < f[0] - 8 || x >= f[2] + 8) continue;
      const below = y - f[3];
      if (below >= 0 && below < 12) e = Math.max(e, 1 - below / 12);
      if (y >= f[1] - 4 && y < f[3] + 4) {
        const side = Math.min(Math.abs(x - f[0] + 1), Math.abs(x - f[2]));
        if (side < 9) e = Math.max(e, 0.8 * (1 - side / 9));
      }
    }
    if (!e) return 0;
    const along = 0.45 + 0.75 * noise(x, y, 11, 26);
    let walked = 1;
    for (const d of doors) walked = Math.min(walked, clamp(Math.hypot((x - d[0]) / 26, (y - d[1]) / 18) - 0.4, 0, 1));
    return e * along * walked;
  };
  // shade under trees (a soft oval round the trunk, falling a little
  // south), and the long grass at their feet and against posts
  const shadeF = new Float32Array(W * H),
    feet = new Float32Array(W * H);
  const stamp = (cx: number, cy: number, rx: number, ry: number, f: Float32Array, v: number) => {
    for (let y = Math.max(y0, Math.floor(cy - ry)); y <= Math.min(y1 - 1, cy + ry); y++)
      for (let x = Math.max(x0, Math.floor(cx - rx)); x <= Math.min(x1 - 1, cx + rx); x++) {
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        if (d < 1) {
          const k = (y - y0) * W + (x - x0);
          f[k] = Math.max(f[k], v * Math.min(1, (1 - d) * 2.2));
        }
      }
  };
  for (const t of o.trees ?? []) {
    stamp(t[0] + 3, t[1] + 2, 20, 10, shadeF, 1);
    stamp(t[0], t[1] + 2, 13, 7, feet, 0.55);
  }
  for (const q of o.posts ?? []) stamp(q[0], q[1] + 1, 7, 4, feet, 0.45);
  const Lb = new Float32Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = x0 + i,
        y = y0 + j,
        k = j * W + i;
      let L = 0.47 + (noise(x, y, 30, 4) * 0.6 + noise(x, y, 12, 5) * 0.4 - 0.5) * 0.8;
      L -= clamp(covP[k] * 1.4 + pavP[k], 0, 0.7) * 0.5;
      L -= wornP[k] * 0.6;
      L += eave(x, y) * 0.32 + lushP[k] * 0.6 + feet[k] * 0.7 + shadeF[k] * 0.08;
      // the pond bank grows long
      const wd = wdist[k];
      if (wd < 10) L += (1 - wd / 10) * 0.4;
      // and the farm's edge, toward the woods
      const e = Math.min(i, W - 1 - i, j, H - 1 - j);
      if (e < 60) L += (1 - e / 60) * 0.22;
      Lb[k] = L;
    }
  const Lat = (x: number, y: number) => Lb[clamp(y - y0, 0, H - 1) * W + clamp(x - x0, 0, W - 1)];

  // ---- the grass's set tones: sun, open, shade (trees; the damp bank)
  const PAL = [BAND.map((c) => mix(c, DRIFT[0], 0.3)), BAND, BAND.map((c) => mix(mix(c, DRIFT[1], 0.3), R[0], 0.05))];
  const hcAt = (x: number, y: number) => {
    const k = clamp(y - y0, 0, H - 1) * W + clamp(x - x0, 0, W - 1);
    const wd = wdist[k];
    const v = (noise(x, y, 40, 23) - 0.5) * 1.4 - shadeF[k] * 1.1 - (wd < 16 ? (1 - wd / 16) * 0.7 : 0) + bay(x, y) * 0.18;
    return v > 0.36 ? 0 : v < -0.5 ? 2 : 1;
  };
  const tone = (b: number, x: number, y: number): RGB => PAL[hcAt(x, y)][b];
  const wornC = mix(BAND[0], EDGE, 0.32);

  // ---- blades
  const bl = new Uint8Array(W * H * 3);
  const has = new Uint8Array(W * H);
  type Root = { x: number; y: number; L: number; creep: boolean };
  const roots: Root[] = [];
  for (let gy = Math.floor(y0 / 5); gy * 5 < y1; gy++)
    for (let gx = Math.floor(x0 / 7); gx * 7 < x1; gx++) {
      const x = gx * 7 + Math.floor(hash(gx * 3.3, gy + 5) * 7),
        y = gy * 5 + Math.floor(hash(gy * 2.7, gx - 3) * 5);
      if (x < x0 || y < y0 || x >= x1 || y >= y1) continue;
      const m = M(x, y);
      const d = D(x, y);
      const creep = m !== GRASS && m !== PAVE && m !== JOINT && m !== OFF && d > 0 && d < 5;
      if (m !== GRASS && !creep) continue;
      if (inWall(x, y)) continue;
      const L = creep ? 0.1 : Lat(x, y);
      const p = creep ? 0.5 * (1 - d / 5) : L < BANDS[0] ? 0.2 : L < BANDS[1] ? 0.36 : L < BANDS[2] ? 0.46 : L < BANDS[3] ? 0.62 : 0.78;
      if (hash(gx * 1.31, gy * 2.17) > p) continue;
      roots.push({ x, y, L, creep });
    }
  roots.sort((a, b) => a.y - b.y);
  for (const q of roots) {
    const { x, y, L } = q;
    const lush = clamp((L - 0.4) / 0.45, 0, 1);
    const n = q.creep ? 1 + +(hash(x, y) > 0.5) : 3 + Math.round(lush * 2 + hash(x, y + 1) * 1.2);
    const len = q.creep ? 2.2 : 4.2 + lush * 2.4 + hash(y, x) * 1.6;
    const lean = (noise(x, y, 64, 21) - 0.5) * 0.35 + (hash(x * 2.1, y) - 0.5) * 0.5;
    const B = tone(bandOf(L), x, y);
    let shadeOf: (part: number, s: number) => RGB;
    if (q.creep) {
      const c = [mix(EDGE, R[2], 0.35), mix(EDGE, R[3], 0.45)];
      shadeOf = (part) => c[part >= 2 ? 1 : 0];
    } else if (lush < 0.45) {
      const dk = mix(B, mix(R[1], R[2], 0.5), 0.55 + 0.2 * lush),
        lit = mix(B, R[4], 0.5);
      shadeOf = (part, s) => (part >= 2 && s < -0.12 ? lit : dk);
    } else {
      const body = mix(B, mix(R[1], R[0], 0.35), 0.5),
        up = mix(B, R[3], 0.45),
        tip = mix(B, R[4], 0.55);
      shadeOf = (part, s) => (part === 3 && s < 0.25 ? tip : part === 2 && s < -0.25 ? up : body);
    }
    for (const [dx, dy, part, s] of clump(n, len, lean, x * 7 + y * 13)) {
      const px = x + dx,
        py = y + dy;
      const a = px - x0,
        b = py - y0;
      if (a < 0 || b < 0 || a >= W || b >= H) continue;
      const m = mat[b * W + a];
      if (m === PAVE || m === JOINT || m === OFF || inWall(px, py)) continue;
      if (m !== GRASS && !q.creep) continue;
      const c = shadeOf(part, s);
      const k = b * W + a;
      bl[k * 3] = c[0];
      bl[k * 3 + 1] = c[1];
      bl[k * 3 + 2] = c[2];
      has[k] = 1;
    }
  }

  // ---- colour
  const grassAt = (x: number, y: number): RGB => {
    const k = (y - y0) * W + (x - x0);
    let c: RGB;
    if (has[k]) c = [bl[k * 3], bl[k * 3 + 1], bl[k * 3 + 2]];
    else {
      c = tone(bandOf(Lat(x, y) + bay(x, y) * 0.05), x, y);
    }
    const w = wornP[k];
    if (w > 0.05) {
      c = mix(c, wornC, clamp(w, 0, 1) * 0.6);
      if (w > 0.6 && hash(x * 1.7, y * 2.3) < 0.018 * w) c = mix(wornC, DIRT, 0.55);
    }
    return c;
  };
  const offAt = (x: number, y: number) => offP[clamp(y - y0, 0, H - 1) * W + clamp(x - x0, 0, W - 1)];
  const earthBase = (x: number, y: number, m: number): RGB => {
    const v = noise(x, y, 36, 6);
    if (m === MAIN) {
      // packed gravelly earth; two wheel tracks, worn darker, broken here
      // and there; the crown between them a touch paler
      let c = mix(MAIN_C, DIRT_D, clamp((0.5 - v) * 0.3, 0, 0.1));
      const f = offAt(x, y) + bay(x, y) * 0.08;
      if (f > 0.3 && f < 0.5 && noise(x, y, 7, 33) > 0.3) c = mix(c, mix(DIRT_D, SHADE_DIRT, 0.3), 0.32);
      else if (f < 0.2) c = mix(c, DIRT_L, 0.12);
      return c;
    }
    let c = mix(mix(DIRT, DIRT_L, clamp((v - 0.5) * 0.5, 0, 0.14)), DIRT_D, clamp((0.5 - v) * 0.3, 0, 0.1));
    if (m === ROAD && offAt(x, y) + bay(x, y) * 0.16 < 0.4) c = mix(c, DIRT_L, 0.26);
    if (m === YARD) {
      c = mix(YARD_C, DIRT_D, clamp((0.5 - v) * 0.3, 0, 0.1));
      let near = 9;
      for (const d of doors) near = Math.min(near, Math.hypot((x - d[0]) / 28, (y - d[1] - 10) / 14));
      c = mix(c, DIRT_L, clamp(1 - near, 0, 1) * 0.3);
    }
    if (m === TRAIL) c = mix(c, DIRT_D, 0.2);
    return c;
  };
  const twig = (x: number, y: number): boolean => {
    const cx = Math.floor(x / 22),
      cy = Math.floor(y / 22);
    if (hash(cx * 2.3 + 1, cy * 4.1) > 0.22) return false;
    const tx = cx * 22 + 4 + Math.floor(hash(cx, cy * 2) * 12),
      ty = cy * 22 + 4 + Math.floor(hash(cy, cx * 3) * 12);
    const sl = hash(cx * 5, cy) < 0.5 ? 0.5 : -0.5;
    const u = x - tx;
    return u >= 0 && u <= 4 && y === ty + Math.round(u * sl);
  };
  const PEB = 16;
  const pebble = (x: number, y: number, m: number): RGB | null => {
    const cx = Math.floor(x / PEB),
      cy = Math.floor(y / PEB);
    if (hash(cx * 1.3 + 7, cy * 2.1) > (m === YARD ? 0.09 : 0.06)) return null;
    const n = 1 + Math.floor(hash(cx, cy + 9) * 3);
    for (let k = 0; k < n; k++) {
      const px = cx * PEB + 3 + Math.floor(hash(cx + k, cy * 3) * 10),
        py = cy * PEB + 3 + Math.floor(hash(cy + k, cx * 5) * 10);
      const big = hash(px, py) > 0.6;
      if (x < px || x > px + 1 || y < py || y > py + (big ? 2 : 1)) continue;
      const v = y - py;
      if (v === (big ? 2 : 1)) return mix(DIRT_D, SHADE_DIRT, 0.3);
      return v === 0 && x === px ? STONE[3] : v === 0 ? STONE[2] : STONE[1];
    }
    return null;
  };
  const earthAt = (x: number, y: number, m: number): RGB => {
    if (m === MUDM) {
      // the sty: dark wet earth, a puddle or two catching the sky
      const n = noise(x, y, 9, 31);
      if (n > 0.74) return n > 0.79 && hash(x, y) > 0.7 ? rgb('#7a8a88') : rgb('#4e4a40');
      const g = hash(x * 1.37, y * 2.11);
      return g < 0.08 ? MUD[3] : MUD[n > 0.5 ? 2 : n > 0.3 ? 1 : 0];
    }
    const p = m === TRAIL ? null : pebble(x, y, m);
    if (p) return p;
    if (m === MAIN) {
      // small stones pressed into the road, in twos: a lit top, a dark foot
      const sx = Math.floor(x / 5),
        sy = Math.floor(y / 4);
      if (hash(sx * 1.91, sy * 1.27) < 0.09) {
        const gx = sx * 5 + Math.floor(hash(sx, sy * 3) * 4),
          gy = sy * 4 + Math.floor(hash(sy, sx * 3) * 3);
        if (y === gy && (x === gx || x === gx + 1)) return x === gx ? GRAVEL[2] : GRAVEL[1];
        if (y === gy + 1 && (x === gx || x === gx + 1)) return GRAVEL[0];
      }
    }
    if (m === YARD && twig(x, y)) return TWIG;
    let c = earthBase(x, y, m);
    if (m === ROAD || m === TRAIL) {
      const q = clamp(at(joinP, x, y) * (1.4 + bay(x, y) * 0.08), 0, 1);
      if (q > 0) c = mix(c, MAIN_C, q * q * (3 - 2 * q));
    }
    const g = hash(x * 1.37, y * 2.11);
    const g2 = hash((x - 1) * 1.37, (y - 1) * 2.11);
    const dens = m === ROAD || m === MAIN ? 0.03 : 0.045;
    if (g < dens || g2 < dens * 0.3) c = mix(c, DIRT_D, 0.3);
    else if (g > 1 - dens * 0.7) c = mix(c, DIRT_L, 0.45);
    return c;
  };
  const S = (x: number, y: number) => {
    const i = x - x0,
      j = y - y0;
    return i < 0 || j < 0 || i >= W || j >= H ? -2 : sid[j * W + i];
  };
  const stoneAt = (x: number, y: number, id: number): RGB => {
    const t = hash(id * 0.37, 11.3);
    let c = mix(STONE[1], STONE[2], 0.25 + 0.5 * t);
    const sunk = clamp((0.85 - at(pavP, x, y)) * 1.4, 0, 0.5);
    c = mix(c, DIRT, 0.12 + 0.08 * hash(id, 5) + sunk * 0.5);
    if (sunk > 0.2 && hash(x * 1.3, y * 2.9) < sunk * 0.25) return mix(DIRT, DIRT_D, 0.25);
    const up = S(x, y - 1) !== id,
      left = S(x - 1, y) !== id,
      down = S(x, y + 1) !== id,
      right = S(x + 1, y) !== id;
    if (down) return mix(c, STONE[0], 0.2);
    if (up) return mix(c, STONE[3], 0.38);
    if (left) return mix(c, STONE[3], 0.16);
    if (right) return mix(c, STONE[0], 0.08);
    return mix(c, STONE[0], (noise(x, y, 3, id % 97) - 0.5) * 0.14 + 0.04);
  };
  const wallShade = (x: number, y: number) => {
    let s = 0;
    for (const f of o.walls) {
      if (x < f[0] - 1 || x >= f[2] + 1) continue;
      const below = y - f[3];
      if (below >= 0 && below < 4) s = Math.max(s, [0.5, 0.26, 0.1, 0.03][below]);
      if (y >= f[1] && y < f[3] + 1) {
        const side = Math.min(Math.abs(x - f[0] + 1), Math.abs(x - f[2]));
        if (side < 2) s = Math.max(s, [0.3, 0.1][side]);
      }
    }
    return s;
  };
  // ---- decor in the grass: flowers in the sun, leaves and mushrooms in
  // the shade, a stone now and then; never on worn grass
  const ix = (x: number, y: number) => clamp(y - y0, 0, H - 1) * W + clamp(x - x0, 0, W - 1);
  const decor = (x: number, y: number): RGB | null => {
    const cx = Math.floor(x / 14),
      cy = Math.floor(y / 14);
    const r = hash(cx * 7.1 + 3, cy * 3.7 + 1);
    const ax = cx * 14 + 2 + Math.floor(hash(cx, cy + 3) * 9),
      ay = cy * 14 + 2 + Math.floor(hash(cy, cx + 5) * 9);
    const k = ix(ax, ay);
    if (wornP[k] > 0.25 || M(ax, ay) !== GRASS || M(ax, ay + 2) !== GRASS || inWall(ax, ay) || WD(ax, ay) < 3) return null;
    const u = x - ax,
      v = y - ay;
    if (shadeF[k] > 0.35) {
      if (r < 0.34) {
        // a fallen leaf or two
        if (v === 0 && (u === 0 || u === 1)) return LEAF[Math.floor(hash(cx, cy) * 3)];
        if (r < 0.14 && v === 2 && (u === 3 || u === 4)) return LEAF[(Math.floor(hash(cy, cx) * 3) + 1) % 3];
      } else if (r < 0.4) {
        // a mushroom: a red cap with a pale dot, a pale stem
        if (v === 0 && u >= 0 && u <= 2) return u === 1 ? rgb('#e05a48') : rgb('#b23a30');
        if (v === -1 && u === 1) return rgb('#f4e8d8');
        if (v === 1 && u === 1) return rgb('#e8dcc0');
      }
      return null;
    }
    if (r < 0.2 && Lb[k] < 0.78) {
      // a small clump of flowers of one colour: a bright head on a dark stem
      const col = FLOWER[Math.floor(hash(cx * 3, cy * 5) * FLOWER.length)];
      for (const [fx, fy] of [[0, 0], [3, 1], [1, 3]].slice(0, 1 + Math.floor(hash(cx, cy * 7) * 3))) {
        if (u === fx && v === fy) return col;
        if (u === fx && v === fy + 1) return R[1];
      }
      return null;
    }
    if (r > 0.955) {
      // a stone half in the grass
      if (v === 0 && u >= 0 && u <= 2) return u === 0 ? STONE[3] : STONE[2];
      if (v === 1 && u >= 0 && u <= 2) return STONE[0];
    }
    return null;
  };
  const edgeLit = mix(BAND[0], EDGE, 0.45),
    fringe = mix(R[1], R[2], 0.5);
  const colour = (x: number, y: number): RGB => {
    const m = M(x, y);
    let c: RGB;
    let under = SHADE_GRASS;
    if (m === GRASS) {
      const wd = WD(x, y);
      if (wd <= 6) {
        // the bank, shared with the island's water (water.ts)
        const b = bankPixel(x, y, shoreAt(x, y));
        if (b) return [b & 255, (b >> 8) & 255, (b >> 16) & 255];
      }
      const dc = decor(x, y);
      if (dc) return dc;
      c = grassAt(x, y);
      const below = M(x, y + 1),
        above = M(x, y - 1);
      const earthy = (v: number) => v !== GRASS && v !== JOINT && v !== OFF;
      if (earthy(below) && hash(x, 7.7) > 0.3) c = mix(c, fringe, 0.42);
      else if (earthy(above) && hash(x, 3.3) > 0.35) c = mix(c, edgeLit, 0.5);
      else if ((earthy(M(x - 1, y)) || earthy(M(x + 1, y))) && hash(x, y) > 0.45) c = mix(c, EDGE, 0.3);
    } else if (m === PAVE) {
      c = stoneAt(x, y, S(x, y));
      under = STONE[0];
    } else if (m === JOINT) {
      c = at(covP, x, y) > 0.5 ? mix(DIRT_D, SHADE_DIRT, 0.3) : mix(BAND[3], R[1], 0.4);
      under = STONE[0];
    } else {
      const k = (y - y0) * W + (x - x0);
      under = SHADE_DIRT;
      if (has[k]) c = [bl[k * 3], bl[k * 3 + 1], bl[k * 3 + 2]];
      else {
        c = earthAt(x, y, m);
        const d = D(x, y);
        if (d < 4 && m !== MUDM) c = mix(c, EDGE, [0, 0.34, 0.17, 0.07][d] * (0.6 + 0.8 * noise(x, y, 9, 27)));
        const up = M(x, y - 1) === GRASS ? 0.36 : M(x, y - 2) === GRASS ? 0.13 : 0;
        const left = M(x - 1, y) === GRASS ? 0.16 : 0;
        const sh = Math.max(up, left) * (0.7 + 0.3 * hash(x, 5.1));
        if (sh) c = mix(c, SHADE_DIRT, sh);
      }
    }
    const s = wallShade(x, y);
    if (s) c = mix(c, under, s);
    return c;
  };

  // ---- out: pixels and the rim's weight
  const ISLE = [rgb('#c4a266'), rgb('#cba86c'), rgb('#d6b67c')];
  const px = new Uint32Array(W * H);
  const wt = new Uint8Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const k = j * W + i;
      if (mat[k] === OFF) continue;
      const x = x0 + i,
        y = y0 + j;
      const d = Math.min(i, W - 1 - i, j, H - 1 - j);
      const wob = (noise(x, y, 23, 9) - 0.5) * 18;
      const w = clamp((d + wob) / FARM_RIM, 0, 1);
      if (w <= 0) continue;
      let c = colour(x, y);
      // a road takes on the island's own road colours toward the farm's rim
      if (mat[k] === MAIN && w < 1) {
        const n = noise(x, y, 13, 41);
        c = mix(n > 0.66 ? ISLE[2] : n > 0.4 ? ISLE[1] : ISLE[0], c, clamp(w * 1.5 - 0.5, 0, 1));
      }
      px[k] = (0xff000000 | (Math.round(c[2]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[0])) >>> 0;
      wt[k] = Math.round(w * 255);
    }
  // ---- tufts of long grass, drawn standing so each can sway by itself:
  // at tree feet, by posts and walls, on the bank, at the woods' edge
  const tufts: Tuft[] = [];
  for (let gy = Math.floor(y0 / 9); gy * 9 < y1; gy++)
    for (let gx = Math.floor(x0 / 11); gx * 11 < x1; gx++) {
      const x = gx * 11 + Math.floor(hash(gx * 1.7, gy + 2) * 11),
        y = gy * 9 + Math.floor(hash(gy * 2.3, gx + 4) * 9);
      if (x < x0 + 8 || y < y0 + 8 || x >= x1 - 8 || y >= y1 - 8) continue;
      if (M(x, y) !== GRASS || inWall(x, y) || inWall(x, y + 3)) continue;
      const k = ix(x, y);
      const ctx = feet[k] > 0.15 || (wdist[k] > 1 && wdist[k] < 8) || eave(x, y) > 0.2;
      if (!ctx || Lb[k] < 0.7 || wornP[k] > 0.2) continue;
      if (hash(gx * 3.9, gy * 1.3) > 0.55) continue;
      tufts.push({ x, y, n: 4 + Math.floor(hash(x, y) * 3), shade: shadeF[k] > 0.35 || wdist[k] < 10, s: hash(y, x) });
    }
  return {
    tufts,
    x0,
    y0,
    W,
    H,
    px,
    wt,
    bare: (x, y) => {
      const m = M(Math.round(x), Math.round(y));
      return m !== GRASS;
    },
    ms: performance.now() - t0,
  };
}
