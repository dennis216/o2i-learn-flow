// Ground of the plan-D test world, painted one 640x640 chunk at a time
// straight into pixels from the 4 px material grid. Material borders wobble
// by a smooth noise so nothing reads as 4 px blocks; colours come from fixed
// ramps (B2 greens and dirt), never from arithmetic, so the pixels stay in
// palette. Graybox ground: final tiles come later.
import type { FarmGround } from './farmGround';
import type { Grid, Road } from './world';
import { M, isFace } from './world';

export const CHUNK = 640;

// The home farm's own ground (farmGround.ts), laid over the island ground;
// its rim eases into the island's grass pixel by pixel.
let overlay: FarmGround | null = null;
export function setOverlay(o: FarmGround | null) {
  overlay = o;
}
const green = (c: number) => {
  const r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;
  return g > r && g > b;
};
function blend(a: number, b: number, w: number) {
  const f = w * w * (3 - 2 * w);
  const r = (a & 255) + (((b & 255) - (a & 255)) * f),
    g = ((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * f),
    bl = ((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * f);
  return (0xff000000 | (Math.round(bl) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
}

const hex = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  // canvas pixels are little-endian ABGR in a Uint32Array
  return (0xff000000 | ((n & 0xff) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};
const ramp = (...c: string[]) => Uint32Array.from(c.map(hex));

const C = {
  grass: ramp('#1b5a38', '#2b7339', '#418b35', '#5b9f35', '#79b442', '#a5cc5e'),
  flowers: ramp('#f4f0e0', '#f2d24a', '#e98aa8', '#8fb6f0', '#f2a04a'),
  forest: ramp('#183f2a', '#22502f', '#2d6334', '#3b7538', '#55893e'),
  litter: ramp('#7a5a26', '#9a7430', '#b88a3a', '#5e4420'),
  jungle: ramp('#0a2a24', '#0f3a2e', '#164a38', '#1e5c42', '#2b704a'),
  mud: ramp('#2e3420', '#3a3e26', '#4a4a2e', '#24443e', '#2e5a56'),
  pine: ramp('#203c30', '#2a4a38', '#345a40', '#43694a'),
  needles: ramp('#5c4a30', '#6e5a3a', '#4a3c28'),
  alpine: ramp('#5f7a44', '#6f8c4a', '#86a258', '#9cb86a', '#b8cc86'),
  stone: ramp('#5a5248', '#72685c', '#8e8474', '#aa9e8a', '#c4b8a2', '#dcd0b8'),
  heath: ramp('#5e6a2e', '#6e7a30', '#7c8434', '#8c9434', '#a0a848'),
  heather: ramp('#7a4a78', '#9a5e92', '#b47aa8'),
  sand: ramp('#c9a868', '#d9bb7a', '#e8cf94', '#f1dca8', '#f8ead0'),
  wet: ramp('#9c7f4c', '#a8884e', '#b89458', '#c6a466'),
  shore: ramp('#3e3a36', '#4e4a44', '#625c54', '#7a7266', '#948a7c'),
  weed: ramp('#3a5a34', '#4a6a3a'),
  marsh: ramp('#3e5c34', '#4a6a3a', '#5a7a40', '#6a8a48'),
  reed: ramp('#9a9450', '#b8ae68', '#6e6a38'),
  pave: ramp('#9a8a70', '#ac9c80', '#bcac90', '#cbbca0', '#d8caae'),
  paveCool: ramp('#8a8a84', '#9c9a92', '#aeaba2', '#bfbcb2', '#cecbc0'),
  mortar: ramp('#7a6a54', '#6e6658'),
  soil: ramp('#5a3c1e', '#6a4622', '#7a5228', '#8a5e2e', '#9a6c36'),
  face: ramp('#38343a', '#46424a', '#555058', '#655e64', '#77706e', '#8c8480'),
  granite: ramp('#3a3c44', '#4c4f5a', '#60646e', '#767a82', '#8e9298', '#a8acb0'),
  basalt: ramp('#24262a', '#30323a', '#3c3e46', '#4a4c54', '#5c5e64', '#6e7074'),
  moss: ramp('#2e3428', '#3c4430', '#4c5438', '#5c6442', '#3e6a34', '#5a8a3e'),
  wall: ramp('#5a5246', '#6e6658', '#827a6a', '#968e7c', '#aaa290', '#c0b8a4'),
  dirt: ramp('#b27e36', '#c8913e', '#e0ac4c', '#ebbe66', '#f1cb7c'),
  // round H: the main roads' packed gravelly earth, as through the farm
  // (farmGround.ts MAIN), so a road keeps its material across the farm's rim
  mainRd: ramp('#9c7e52', '#b49458', '#c4a266', '#cba86c', '#d6b67c'),
  plank: ramp('#5e3c1e', '#7a5028', '#946634', '#ad7c44'),
  // sea from deep to the clear shallows over sand
  sea: ramp('#16406e', '#1c4c80', '#225a90', '#2a6aa0', '#3580ae', '#3f97b8', '#55b0bf', '#74c6c3', '#97d6c6'),
  reef: ramp('#2c6a7a', '#3a7e84', '#4f948a'),
  fresh: ramp('#2c6274', '#346f84', '#3c7f93', '#4a92a4', '#5aa6b0', '#78bcbc'),
};



const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (v) => (v + 0.5) / 16,
);

function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x: number, y: number, s: number) {
  const fx = x / s,
    fy = y / s,
    ix = Math.floor(fx),
    iy = Math.floor(fy),
    tx = fx - ix,
    ty = fy - iy,
    u = tx * tx * (3 - 2 * tx),
    v = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy),
    b = hash(ix + 1, iy),
    c = hash(ix, iy + 1),
    d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// Smooth wobble of material borders, tiled every 256 px.
/** The material the painter shows at (x, y): its cell, wobbled. */
export function shownCell(x: number, y: number) {
  const j = (y & (JT - 1)) * JT + (x & (JT - 1));
  return [x + JX[j], y + JY[j]] as const;
}
const JT = 256;
const JX = new Int8Array(JT * JT),
  JY = new Int8Array(JT * JT);
for (let y = 0; y < JT; y++)
  for (let x = 0; x < JT; x++) {
    JX[y * JT + x] = Math.round(
      (vnoise(x, y, 9) + 0.5 * vnoise(x + 91, y, 4) - 0.75) * 5,
    );
    JY[y * JT + x] = Math.round(
      (vnoise(x, y + 57, 9) + 0.5 * vnoise(x, y + 33, 4) - 0.75) * 5,
    );
  }

// ----------------------------------------------------------------- lawns
// The 6.3 farmhouse lawn, for the whole island: one calm base tone that
// drifts a quarter step at a time over large areas (never in hard patches),
// then small clusters of upright blades with quiet ground between them.
// Every region keeps its own ramp and its own growth: the plain short and
// lush, the forest floor darker with ferns, the alpine turf short and pale,
// the heath with heather clumps, the jungle tall and wet.
const unpack = (c: number) => [c & 255, (c >> 8) & 255, (c >> 16) & 255];
/** A ramp in quarter steps (colours between neighbours mixed evenly). */
function quarters(r: Uint32Array) {
  const out: number[] = [];
  for (let i = 0; i < r.length - 1; i++)
    for (let q = 0; q < 4; q++) {
      const a = unpack(r[i]),
        b = unpack(r[i + 1]),
        f = q / 4;
      const m = a.map((v, k) => Math.round(v + (b[k] - v) * f));
      out.push((0xff000000 | (m[2] << 16) | (m[1] << 8) | m[0]) >>> 0);
    }
  out.push(r[r.length - 1]);
  return Uint32Array.from(out);
}
type Lawn = { ramp: Uint32Array; q: Uint32Array; tone: number; tall: number; chance: number; rest: number; cell: number };
const lawnOf = (ramp: Uint32Array, tone: number, tall: number, chance: number, rest: number, cell = 9): Lawn => ({
  ramp,
  q: quarters(ramp),
  tone,
  tall,
  chance,
  rest,
  cell,
});

const LAWN = {
  plain: lawnOf(C.grass, 3, 3, 0.62, 0.33),
  verge: lawnOf(C.grass, 3.4, 2, 0.5, 0.42, 12),
  forest: lawnOf(C.forest, 2.1, 4, 0.7, 0.3, 8),
  pine: lawnOf(C.pine, 1.6, 3, 0.5, 0.4, 10),
  alpine: lawnOf(C.alpine, 2.2, 2, 0.55, 0.4, 11),
  heath: lawnOf(C.heath, 2.2, 2, 0.6, 0.35, 10),
  jungle: lawnOf(C.jungle, 2.2, 5, 0.78, 0.22, 7),
  marsh: lawnOf(C.marsh, 1.8, 5, 0.75, 0.25, 7),
};

const ROAD_ID: Record<string, number> = {
  main: 1,
  lane: 2,
  trail: 3,
  hidden: 4,
  street: 5,
  alley: 6,
  board: 7,
  stairs: 8,
  rail: 3,
  tunnel: 3,
  rope: 7,
};

/** A road follows the ground: corners are rounded into curves through the
 * segment midpoints (straight runs stay straight), and a long straight run
 * gets a gentle sideways meander. Built things (boards, stairs, rails) keep
 * their straight lines. */
function curve(g: CanvasRenderingContext2D, pts: number[][], straight: boolean) {
  if (straight || pts.length < 2) {
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    return;
  }
  // meander: split long legs and push the new points sideways
  const P: number[][] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1],
      [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.floor(len / 70);
    for (let k = 1; k <= n; k++) {
      const t = k / (n + 1);
      const amp = (hash(Math.round(ax + bx), k * 13 + Math.round(ay)) - 0.5) * Math.min(14, len * 0.06);
      P.push([ax + (bx - ax) * t - ((by - ay) / len) * amp, ay + (by - ay) * t + ((bx - ax) / len) * amp]);
    }
    P.push(pts[i]);
  }
  g.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length - 1; i++) {
    const mx = (P[i][0] + P[i + 1][0]) / 2,
      my = (P[i][1] + P[i + 1][1]) / 2;
    g.quadraticCurveTo(P[i][0], P[i][1], mx, my);
  }
  const L = P[P.length - 1];
  g.lineTo(L[0], L[1]);
}

/** Rasterise the roads crossing this chunk: kind id per pixel, 0 for none. */
function roadMask(cx: number, cy: number, roads: Road[], widths: Record<string, number>) {
  const g = roadDraw(cx, cy, roads, widths);
  return g ? roadRead(g) : new Uint8Array(CHUNK * CHUNK);
}
/** Stroke the roads near a chunk; null when none come near it. */
function roadDraw(cx: number, cy: number, roads: Road[], widths: Record<string, number>) {
  const near = roads.some((r) => { const [a, b, c, d] = r.box!; return !(c < cx - 40 || a > cx + CHUNK + 40 || d < cy - 40 || b > cy + CHUNK + 40); });
  if (!near) return null;
  const cv = document.createElement('canvas');
  cv.width = cv.height = CHUNK;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.translate(-cx, -cy);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const x0 = cx - 40,
    y0 = cy - 40,
    x1 = cx + CHUNK + 40,
    y1 = cy + CHUNK + 40;
  // Wide roads first, so a lane joining a main road keeps the main road's look.
  const order = [...roads].sort(
    (a, b) => (b.w ?? widths[b.kind] ?? 8) - (a.w ?? widths[a.kind] ?? 8),
  );
  for (const r of order) {
    const [bx0, by0, bx1, by1] = r.box!;
    if (bx1 < x0 || bx0 > x1 || by1 < y0 || by0 > y1) continue;
    const id = ROAD_ID[r.kind] ?? 3;
    g.strokeStyle = `rgb(${id * 20},0,0)`;
    g.lineWidth = r.w ?? widths[r.kind] ?? 8;
    g.beginPath();
    curve(g, r.pts, r.kind === 'board' || r.kind === 'stairs' || r.kind === 'rail' || r.kind === 'rope');
    g.stroke();
  }
  return g;
}
function roadRead(g: CanvasRenderingContext2D) {
  const d = g.getImageData(0, 0, CHUNK, CHUNK).data;
  const out = new Uint8Array(CHUNK * CHUNK);
  for (let i = 0; i < out.length; i++)
    if (d[i * 4 + 3] > 140) out[i] = Math.round(d[i * 4] / 20);
  return out;
}

/**
 * A chunk being painted a few rows at a time, so a frame never waits long:
 * call step(ms) until it returns true, then use `canvas`.
 */
/** Longest single step of each kind (development numbers). */
const imgPool: ImageData[] = [];
export const stepMax = { alloc: 0, draw: 0, read: 0, rows: 0, upload: 0 };
export type ChunkJob = { canvas: HTMLCanvasElement; step: (budgetMs: number) => boolean; ms: number };
export function chunkJob(grid: Grid, ccx: number, ccy: number, roads: Road[], widths: Record<string, number>): ChunkJob {
  const cx = ccx * CHUNK,
    cy = ccy * CHUNK;
  const cv = document.createElement('canvas');
  cv.width = cv.height = CHUNK;
  const g = cv.getContext('2d')!;
  let img: ImageData | null = null, px: Uint32Array | null = null, road: Uint8Array | null = null;
  let roadG: CanvasRenderingContext2D | null | undefined = undefined;
  const { mat, flag, val, W: GW, H: GH } = grid;
  const cell = (x: number, y: number) => {
    const gx = Math.min(GW - 1, Math.max(0, x >> 2)),
      gy = Math.min(GH - 1, Math.max(0, y >> 2));
    return gy * GW + gx;
  };
  const hAt = (x: number, y: number) => val[cell(x, y)];
  let ly = 0;
  const job: ChunkJob = {
    canvas: cv,
    ms: 0,
    step(budget) {
      const t0 = performance.now();
      // each heavy setup piece gets a step of its own
      if (!img) {
        img = imgPool.pop() ?? g.createImageData(CHUNK, CHUNK);
        px = new Uint32Array(img.data.buffer);
        job.ms += performance.now() - t0;
        stepMax.alloc = Math.max(stepMax.alloc, performance.now() - t0);
        return false;
      }
      if (roadG === undefined) {
        roadG = roadDraw(cx, cy, roads, widths);
        job.ms += performance.now() - t0;
        stepMax.draw = Math.max(stepMax.draw, performance.now() - t0);
        return false;
      }
      if (!road) {
        road = roadG ? roadRead(roadG) : new Uint8Array(CHUNK * CHUNK);
        roadG = null;
        job.ms += performance.now() - t0;
        stepMax.read = Math.max(stepMax.read, performance.now() - t0);
        return false;
      }
      while (ly < CHUNK) {
        const y = cy + ly;
        for (let lx = 0; lx < CHUNK; lx++) {
          const x = cx + lx;
          const ov = overlay;
          let ow = 0, ok = 0;
          if (ov) {
            const oi = x - ov.x0, oj = y - ov.y0;
            if (oi >= 0 && oj >= 0 && oi < ov.W && oj < ov.H) {
              ok = oj * ov.W + oi;
              ow = ov.wt[ok];
              if (ow === 255) { px![ly * CHUNK + lx] = ov.px[ok]; continue; }
            }
          }
          const j = (y & (JT - 1)) * JT + (x & (JT - 1));
          const ci = cell(x + JX[j], y + JY[j]);
          const ce = cell(x, y); // exact, for stairs, bridges and water depth
          let m = mat[ci];
          const fe = flag[ce];
          const r = hash(x, y);
          const rd = road![ly * CHUNK + lx];
          if (fe & 16) m = 255; // bridge
          else if ((fe & 8) && mat[ce] !== M.river && mat[ce] !== M.lake) m = 254; // stairs
          else if (mat[ce] === M.field || m === M.field) m = mat[ce]; // fields keep straight edges
          if ((fe & 64) && !rd && m > M.reef && m !== 255 && m !== 254 && m !== M.river && m !== M.lake && !isFace(m) && !isFace(mat[cell(x, y + 6)])) {
            // a steep edge with no rock face showing: a stony rim marks it
            px![ly * CHUNK + lx] = C.stone[(y & 3) === 0 ? 1 : hash(x >> 1, y >> 2) < 0.5 ? 3 : 2];
            continue;
          }
          if (ow) {
            const base = rd && m !== 255 && m !== 254 && m !== M.river && m !== M.lake && !isFace(m) && m > M.reef
              ? roadPixel(rd, x, y, r, lx, ly, road!, m, () => groundPixel(m, x, y, r, ce, val, hAt, mat, cell, fe))
              : groundPixel(m, x, y, r, ce, val, hAt, mat, cell, fe);
            const top = ov!.px[ok], w = ow / 255;
            // old and new roads are never mixed: a road simply runs on
            const a = green(base), b = green(top);
            px![ly * CHUNK + lx] = a && b ? blend(base, top, w) : !b ? (w > 0.3 ? top : base) : w > 0.55 ? top : base;
            continue;
          }
          px![ly * CHUNK + lx] =
            rd && m !== 255 && m !== 254 && m !== M.river && m !== M.lake && !isFace(m) && m > M.reef
              ? roadPixel(rd, x, y, r, lx, ly, road!, m, () => groundPixel(m, x, y, r, ce, val, hAt, mat, cell, fe))
              : groundPixel(m, x, y, r, ce, val, hAt, mat, cell, fe);
        }
        ly++;
        if ((ly & 1) === 0 && performance.now() - t0 > budget) break;
      }
      job.ms += performance.now() - t0;
      stepMax.rows = Math.max(stepMax.rows, performance.now() - t0);
      if (ly < CHUNK) return false;
      if (ly === CHUNK && performance.now() - t0 > budget * 0.5) { ly++; return false; } // upload next frame
      g.putImageData(img!, 0, 0);
      if (imgPool.length < 2) imgPool.push(img!); // reuse the buffer: less garbage to collect
      stepMax.upload = Math.max(stepMax.upload, performance.now() - t0);
      img = null; px = null; road = null;
      return true;
    },
  };
  return job;
}

/** Paint one chunk at once (overview map, tests). */
export function paintChunk(grid: Grid, ccx: number, ccy: number, roads: Road[], widths: Record<string, number>) {
  const j = chunkJob(grid, ccx, ccy, roads, widths);
  while (!j.step(1e9));
  return j.canvas;
}

function edgeOf(road: Uint8Array, lx: number, ly: number) {
  const at = (x: number, y: number) =>
    x < 0 || y < 0 || x >= CHUNK || y >= CHUNK ? 1 : road[y * CHUNK + x];
  if (!at(lx, ly - 1) || !at(lx, ly - 2)) return 2; // north edge: grass lip
  if (!at(lx - 1, ly) || !at(lx + 1, ly) || !at(lx, ly + 1)) return 1;
  return 0;
}

function roadPixel(rd: number, x: number, y: number, r: number, lx: number, ly: number, road: Uint8Array, m: number, ground: () => number) {
  const e = edgeOf(road, lx, ly);
  if (rd === 5 || rd === 6) {
    // town paving: irregular stones, rows offset, warm and cool areas
    const row = Math.floor(y / 5),
      off = (hash(row, 7) * 7) | 0,
      sx = Math.floor((x + off) / 7);
    const mortar = (y % 5 === 0) || ((x + off) % 7 === 0);
    const cool = vnoise(x, y, 90) > 0.55;
    const P = cool ? C.paveCool : C.pave;
    if (e) return C.mortar[0];
    if (mortar) return C.mortar[(hash(sx, row) * 2) | 0];
    const k = 1 + ((hash(sx, row) * 3.4) | 0);
    return P[Math.min(4, k + ((y % 5) === 1 ? 1 : 0))];
  }
  if (rd === 7) {
    const seam = x % 5 === 0;
    return seam ? C.plank[0] : C.plank[1 + ((hash(Math.floor(x / 5), Math.floor(y / 23)) * 3) | 0)];
  }
  if (rd === 8) return C.stone[y % 4 === 0 ? 1 : y % 4 === 1 ? 4 : 3];
  // the ground itself frays over the road's upper edge (a lip of the
  // region's own grass), then each region its own track:
  if (e === 2) return ground();
  if (m === M.rock || m === M.scree || m === M.alpine || m === M.heath) {
    // mountain gravel: grey-brown stones, some larger and lit
    if (e === 1) return C.stone[1];
    const k = hash(x >> 1, y >> 1);
    return C.stone[k > 0.85 ? 4 : k > 0.45 ? 3 : 2];
  }
  if (m === M.forest || m === M.pine || m === M.jungle || m === M.marsh) {
    // woodland earth: darker, leaf litter, roots across
    if (e === 1) return C.soil[0];
    if (r < 0.04) return C.litter[(r * 100) | 0];
    if ((x + (y >> 2)) % 23 === 0 && hash(x >> 3, y >> 4) < 0.3) return C.soil[0];
    const n = vnoise(x, y, 9);
    return C.soil[n > 0.6 ? 4 : n > 0.35 ? 3 : 2];
  }
  if (m === M.sand || m === M.wetsand) {
    if (e === 1) return C.sand[0];
    return C.sand[vnoise(x, y, 7) > 0.5 ? 1 : 0];
  }
  if (rd === 1) {
    // a main road: packed gravelly earth, small stones in pairs
    if (e === 1) return C.mainRd[0];
    const n = vnoise(x, y, 13);
    if (r < 0.012 || hash(x - 1, y) < 0.012) return C.stone[r < 0.006 ? 4 : 3];
    return C.mainRd[n > 0.66 ? 4 : n > 0.4 ? 3 : 2];
  }
  // plain dirt: worn centre, darker edges, pebbles
  if (e === 1) return C.dirt[0];
  const n = vnoise(x, y, 11);
  let k = n > 0.62 ? 4 : n > 0.4 ? 3 : 2;
  if (rd === 4) k = Math.max(1, k - 1); // hidden paths fainter
  if (r < 0.025) return C.stone[3];
  if (r > 0.985) return C.dirt[0];
  return C.dirt[k];
}

/** The base tone at (x, y): slow drift, quarter steps. */
function lawnTone(L: Lawn, x: number, y: number, slope: number) {
  return L.tone + (vnoise(x, y, 96) - 0.5) * 0.55 + (vnoise(x + 300, y, 28) - 0.5) * 0.2 + (vnoise(x, y + 500, 5) - 0.5) * 0.15 + slope * 0.4;
}
/** A blade cluster at (x, y)? -1 dark, 1 lit, 0 none. Clusters root on a
 * jittered grid; each fans out a few blades, the middle tallest, the outer
 * ones leaning out; open ground is left where the rest field is low. */
function bladeAt(L: Lawn, x: number, y: number) {
  const c = L.cell;
  const i0 = Math.floor((x - 4) / c),
    i1 = Math.floor((x + 4) / c),
    j0 = Math.floor(y / c),
    j1 = Math.floor((y + L.tall + 1) / c);
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const u = i * c + ((hash(i * 7 + 3, j) * c) | 0),
        v = j * c + ((hash(j * 5 + 11, i) * c) | 0);
      if (y > v + 1 || y < v - L.tall - 1 || Math.abs(x - u) > 4) continue;
      if (vnoise(u, v, 52) < L.rest) continue;
      if (hash(u * 3 + 1, v * 7 + 2) > L.chance) continue;
      const sunny = hash(v * 13 + 5, u) < 0.35;
      const n = 3 + ((hash(v + 3, u * 11) * 2) | 0);
      for (let b = 0; b < n; b++) {
        const off = b - (n - 1) / 2;
        const hgt = Math.max(1, Math.round(L.tall * (1 - Math.abs(off) / n) * (0.7 + hash(u + b, v) * 0.5)));
        const bx = u + Math.round(off * (1 + hash(u, v * 3) * 0.8));
        const root = v + (hash(bx * 2 + 1, v + b * 5) > 0.5 ? 1 : 0);
        if (x === bx && y <= root && y > root - hgt) {
          if (sunny) return y === root ? -1 : 1;
          return hgt > 2 && y === root - hgt + 1 && hash(bx, v + b) > 0.45 ? 1 : -1;
        }
        if (hgt > 2 && Math.abs(off) >= 1 && x === bx + Math.sign(off) && y === root - hgt + 1) return sunny ? 1 : -1;
      }
    }
  return 0;
}
function lawnPixel(L: Lawn, x: number, y: number, slope: number, darken = 0) {
  const t = lawnTone(L, x, y, slope) - darken;
  const top = L.ramp.length - 1;
  const b = bladeAt(L, x, y);
  if (b) {
    const k = Math.max(0, Math.min(top, Math.floor(t) + b));
    return L.ramp[k];
  }
  const q = Math.max(0, Math.min(L.q.length - 1, Math.round(t * 4)));
  return L.q[q];
}

function groundPixel(
  m: number,
  x: number,
  y: number,
  r: number,
  ce: number,
  val: Uint8Array,
  hAt: (x: number, y: number) => number,
  mat: Uint8Array,
  cell: (x: number, y: number) => number,
  fe: number,
): number {
  const bay = BAYER[(y & 3) * 4 + (x & 3)];
  // light from the north-west on hills
  const shade = () => {
    const d = hAt(x - 8, y - 8) - hAt(x + 8, y + 8) + (vnoise(x, y, 3) - 0.5) * 1.2;
    return d > 1.8 ? 1 : d < -1.8 ? -1 : 0;
  };
  // the same light on hills, smooth (no grain): -1 .. 1
  const slope = () => Math.max(-1, Math.min(1, (hAt(x - 8, y - 8) - hAt(x + 8, y + 8)) / 3));
  const below = (k: number) => mat[cell(x, y + k)];
  switch (m) {
    case 255: {
      // bridge planks across the crossing, rails along the sides
      const rail = !(mat[cell(x - 4, y)] === M.river || mat[cell(x - 4, y)] === M.lake) ? 0 : 1;
      void rail;
      const seam = y % 4 === 0;
      return seam ? C.plank[0] : C.plank[2 + ((hash(Math.floor(y / 4), Math.floor(x / 30)) * 2) | 0)];
    }
    case 254:
      return C.stone[y % 4 === 0 ? 0 : y % 4 === 1 ? 4 : y % 4 === 2 ? 3 : 2];
    case M.deep:
    case M.sea:
    case M.shallow:
    case M.reef: {
      const d = val[ce] / 4; // cells from land
      const t = Math.min(1, d / 34);
      const f = (1 - Math.pow(t, 0.6)) * (C.sea.length - 1);
      let k = Math.floor(f) + (f - Math.floor(f) > bay ? 1 : 0);
      k = Math.max(0, Math.min(C.sea.length - 1, k));
      if (m === M.reef && d < 8 && vnoise(x, y, 7) > 0.55)
        return C.reef[vnoise(x, y, 3) > 0.6 ? 2 : (vnoise(x, y, 5) > 0.5 ? 1 : 0)];
      return C.sea[k];
    }
    case M.river:
    case M.lake: {
      const d = val[ce] / 12;
      const f = Math.max(0, (1 - Math.min(1, d / 5)) * 4.2);
      const k = Math.min(5, Math.floor(f) + (f - Math.floor(f) > bay ? 1 : 0) + (m === M.lake ? 0 : 1));
      return C.fresh[k];
    }
    case M.face:
    case M.face_granite:
    case M.face_basalt:
    case M.face_moss:
    case M.face_wall: {
      // rock walls: a ragged grass lip on top, a dark foot, and a texture of
      // their own: layered rock, granite blocks, basalt columns, mossy
      // earth, or the cut stone of a town retaining wall
      const up = mat[cell(x, y - 2)], up2 = mat[cell(x, y - 1 - Math.round(vnoise(x, 7, 5) * 3))];
      if (!isFace(up) || !isFace(up2)) return m === M.face_wall ? C.wall[5] : C.grass[r < 0.6 ? 1 : 0];
      if (!isFace(below(2))) return C.face[0];
      if (!isFace(below(5)) && m !== M.face_wall) return (r < 0.5 ? C.face : C.basalt)[1];
      if (m === M.face_wall) {
        const row = Math.floor(y / 5), off = row % 2 ? 4 : 0;
        if (y % 5 === 0 || (x + off) % 9 === 0) return C.wall[0];
        return C.wall[2 + ((hash(Math.floor((x + off) / 9), row) * 3) | 0)];
      }
      if (m === M.face_basalt) {
        const col = Math.floor((x + vnoise(0, y, 20) * 4) / 4);
        if ((x + Math.floor(vnoise(0, y, 20) * 4)) % 4 === 0) return C.basalt[0];
        return C.basalt[2 + ((hash(col, Math.floor(y / 11)) * 3) | 0) - (x % 4 === 3 ? 1 : 0)];
      }
      if (m === M.face_granite) {
        const bx = Math.floor((x + (Math.floor(y / 7) % 2) * 5) / 10), by = Math.floor(y / 7);
        if (y % 7 === 0 || (x + (by % 2) * 5) % 10 === 0) return C.granite[r < 0.5 ? 0 : 1];
        const lit = (x + (by % 2) * 5) % 10 < 3 || y % 7 === 1;
        return C.granite[Math.min(5, 2 + ((hash(bx, by) * 2) | 0) + (lit ? 1 : 0))];
      }
      if (m === M.face_moss) {
        if (vnoise(x, y, 5) > 0.6) return C.moss[r < 0.5 ? 4 : 5];
        if (hash(x, Math.floor(y / 4)) < 0.03) return C.moss[0];
        return C.moss[1 + ((vnoise(x, y, 3) * 3) | 0)];
      }
      const band = Math.floor((y + vnoise(x, 0, 13) * 6) / 5);
      const crack = hash(Math.floor(x / 3), band) < 0.12;
      if (crack) return C.face[1];
      let k = 2 + ((hash(Math.floor(x / 4), band) * 3) | 0);
      if ((y + Math.floor(vnoise(x, 0, 13) * 6)) % 5 === 0) k = Math.max(1, k - 2);
      return C.face[Math.min(5, k)];
    }
    case M.sand:
    case M.wetsand: {
      if (m === M.wetsand) return C.wet[r < 0.04 ? 3 : (vnoise(x, y, 6) > 0.5 ? 2 : 1)];
      const ripple = (x * 0.35 + y + vnoise(x, y, 14) * 8) % 7 < 1;
      if (r < 0.012) return C.sand[0];
      return C.sand[ripple ? 3 : vnoise(x, y, 18) > 0.55 ? 2 : 2 + (r > 0.9 ? 1 : 0)];
    }
    case M.rockshore: {
      const n = vnoise(x, y, 5);
      if (n > 0.45) {
        const lit = vnoise(x - 2, y - 2, 5) < n - 0.05;
        return C.shore[lit ? 3 : n > 0.7 ? 2 : 1];
      }
      return r < 0.3 ? C.weed[0] : C.shore[0];
    }
    case M.forest: {
      // forest floor: darker lawn, ferns, a few fallen leaves
      if (r < 0.006) return C.litter[(r * 600) % 4 | 0];
      const fern = vnoise(x, y, 23) > 0.7 && hash(x >> 2, y >> 1) < 0.18;
      if (fern) return C.forest[(y & 1) ? 1 : 3];
      return lawnPixel(LAWN.forest, x, y, slope());
    }
    case M.jungle: {
      const n = vnoise(x, y, 31);
      if (n > 0.76) return C.mud[vnoise(x, y, 9) > 0.55 ? 4 : 3]; // wet hollows
      if (n > 0.72) return C.mud[1];
      return lawnPixel(LAWN.jungle, x, y, slope());
    }
    case M.pine: {
      if (r < 0.02) return C.needles[(r * 150) % 3 | 0];
      return lawnPixel(LAWN.pine, x, y, slope());
    }
    case M.alpine: {
      if (r < 0.006) return C.stone[4];
      if (r > 0.9975) return C.flowers[(r * 1e4) % 4 | 0];
      return lawnPixel(LAWN.alpine, x, y, slope());
    }
    case M.rock:
    case M.scree: {
      const n = vnoise(x, y, m === M.scree ? 3 : 8);
      const base = m === M.scree ? 3 : 2;
      return C.stone[Math.max(0, Math.min(5, base + shade() + (n > 0.62 ? 1 : n < 0.3 ? -1 : 0)))];
    }
    case M.heath: {
      const clump = vnoise(x, y, 13);
      if (clump > 0.74 && hash(x >> 1, y) < 0.55) return C.heather[vnoise(x - 1, y - 1, 3) > 0.6 ? 2 : 1];
      return lawnPixel(LAWN.heath, x, y, slope());
    }
    case M.marsh: {
      const n = vnoise(x, y, 14);
      if (n > 0.68) return C.fresh[n > 0.74 ? 3 : 2];
      if (n > 0.64) return C.mud[1];
      if (x % 3 === 0 && hash(Math.floor(x / 3), Math.floor(y / 7)) < 0.22 && y % 7 < 4) return C.reed[y % 7 < 1 ? 1 : 0];
      return lawnPixel(LAWN.marsh, x, y, slope());
    }
    case M.town: {
      const row = Math.floor(y / 6),
        off = (hash(row, 3) * 9) | 0,
        sx = Math.floor((x + off) / 9);
      if (y % 6 === 0 || (x + off) % 9 === 0) return C.mortar[0];
      return C.pave[1 + ((hash(sx, row) * 3) | 0)];
    }
    case M.field: {
      // a field elsewhere (the small farmsteads): plain rows
      const k = y % 6;
      return C.soil[k < 2 ? 3 : k === 5 ? 1 : 2];
    }
    default: {
      // the plain's lawn; darker in the lee of a cliff, a little shorter
      // and dustier along the roads, a rare flower
      void fe;
      const lee = isFace(mat[cell(x, y - 3)]) ? 1.6 : isFace(mat[cell(x, y - 7)]) ? 0.8 : 0;
      if (r > 0.9985 && !lee) return C.flowers[(r * 1e5) % 5 | 0];
      return lawnPixel(LAWN.plain, x, y, slope(), lee);
    }
  }
}
