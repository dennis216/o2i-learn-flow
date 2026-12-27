// Ground of the plan-D test world, painted one 320x320 chunk at a time
// straight into pixels from the 4 px material grid. Material borders wobble
// by a smooth noise so nothing reads as 4 px blocks; colours come from fixed
// ramps (B2 greens and dirt), never from arithmetic, so the pixels stay in
// palette. Graybox ground: final tiles come later.
import type { FarmGround } from './farmGround';
import type { Grid, Road } from './world';
import { shoreAt, waterPixel, bankPixel } from './water';
import { M, isFace } from './world';
import { matPixel, woodPixel } from './ground12';
import { Shade } from './play/grove';
import { crag } from './play/rock';

export const CHUNK = 320;

// The home farm's own ground (farmGround.ts), laid over the island ground;
// its rim eases into the island's grass pixel by pixel.
let overlay: FarmGround | null = null;
let woods: Shade | null = null;
let cold: (x: number, y: number) => boolean = () => false;
export const setWoods = (w: Shade, winter: (x: number, y: number) => boolean = () => false) => { woods = w; cold = winter; };
/** What the trees make of the ground beneath them; 0 where none stand. */
function beneath(x: number, y: number) {
  if (!woods) return 0; const w = woods.at(x, y), o = (y >> 2) * woods.cw + (x >> 2), f = woods.foot[o]; if (w < 0.24 && !f) return 0;
  if (cold(x, y)) return abgr(matPixel(f > 110 && vnoise(x, y, 9) > 0.45 ? 'litter' : 'snow', x, y, 3));
  const c = woodPixel(x, y, w, f / 255, woods.kind[o]); return c < 0 ? 0 : abgr(c);
}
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
  heathDry: ramp('#7a6656', '#93806c'),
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
  seaDark: ramp('#133862')[0],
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
/** Stone steps: each tread is laid from blocks of uneven length, joints
 * staggered from step to step, worn light in front of a dark riser; moss
 * sits in some of the joints. */
function stepPixel(x: number, y: number) {
  const row = Math.floor(y / 6), v = y - row * 6, off = Math.floor(hash(row, 5) * 22), W = 22;
  let col = Math.floor((x + off) / W), u = x + off - col * W;
  const cut = Math.floor(hash(col, row * 3 + 1) * 9);
  if (u < cut) { col--; u += W; }
  const from = Math.floor(hash(col, row * 3 + 1) * 9), k = hash(col, row + 91), joint = u === from;
  if (v === 5) return C.stone[0];
  if (v === 4) return C.stone[joint ? 0 : 1];
  if (joint) return vnoise(x, y, 26) > 0.62 && v > 0 ? C.forest[3] : C.stone[1];
  if (v === 0) return C.stone[k < 0.2 ? 4 : 5];
  const base = k < 0.2 ? 2 : k > 0.86 ? 4 : 3;
  if (v === 3 && hash(x >> 1, y) < 0.3) return C.stone[2];
  return hash(x, y) < 0.035 ? C.stone[2] : C.stone[base];
}
export function vnoise(x: number, y: number, s: number) {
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
  board: 9,
  stairs: 3,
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
  // a boardwalk needs room beside its deck for piles and rail; the deck itself lies over whatever crosses it
  for (const r of [...order.filter((q) => q.kind === 'board').map((q) => ({ ...q, w: 40 })), ...order.filter((q) => q.kind !== 'board'), ...order.filter((q) => q.kind === 'board').map((q) => ({ ...q, w: 16 }))]) {
    const [bx0, by0, bx1, by1] = r.box!;
    if (bx1 < x0 || bx0 > x1 || by1 < y0 || by0 > y1) continue;
    const id = ROAD_ID[r.kind] ?? 3;
    g.strokeStyle = `rgb(${id * 20},0,0)`;
    g.lineWidth = r.w ?? (r.kind === 'trail' || r.kind === 'stairs' ? 15 : r.kind === 'hidden' ? 12 : r.kind === 'lane' ? 17 : r.kind === 'board' ? 14 : widths[r.kind]) ?? 8;
    g.beginPath();
    curve(g, r.pts, r.kind === 'board' || r.kind === 'rail' || r.kind === 'rope');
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
  walks = roads.filter((r) => r.kind === 'board').map((r) => r.pts);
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
          const sh = shoreAt(x, y);
          if (sh > -7 && !isFace(mat[ce]) && !isFace(mat[cell(x, y - 8)]) && !isFace(mat[cell(x, y + 8)]) && !(fe & 8)) {
            // river and pond: a smooth edge with its bank and shallows
            if (sh > 0) { px![ly * CHUNK + lx] = waterPixel(x, y, sh, mat[ce] === M.river || mat[ce] === M.lake ? val[ce] / 12 : 0); continue; }
            const b = rd ? 0 : bankPixel(x, y, sh);
            if (b && !ow) { px![ly * CHUNK + lx] = b; continue; }
            if (m === M.river || m === M.lake) {
              // land here, though its cell is water: take the bank's own ground
              const ax = shoreAt(x + 3, y) - shoreAt(x - 3, y), ay = shoreAt(x, y + 3) - shoreAt(x, y - 3), al = Math.hypot(ax, ay) || 1;
              m = mat[cell(Math.round(x - (ax / al) * 9), Math.round(y - (ay / al) * 9))];
              if (m === M.river || m === M.lake || m <= M.reef || isFace(m)) m = M.grass;
            }
          } else if (fe & 16) { /* a deck stands over it, drawn as a thing of its own (spans.ts, play/piers.ts) */ }
          else if ((fe & 8) && mat[ce] !== M.river && mat[ce] !== M.lake) m = 254; // stairs
          else if (mat[ce] === M.field || m === M.field) m = mat[ce]; // fields keep straight edges
          if ((fe & 64) && !rd && m > M.reef && m !== 255 && m !== 254 && m !== M.river && m !== M.lake && !isFace(m) && !isFace(mat[cell(x, y + 6)]) && !isFace(mat[cell(x, y + 11)]) && !isFace(mat[cell(x, y + 16)])) {
            // a steep edge with no rock face showing: a stony rim marks it
            const q = blockAt(x, y, 8, 6, 3);
            px![ly * CHUNK + lx] = CE < 0.3 && m !== M.rock && m !== M.sand ? groundPixel(m, x, y, r, ce, val, hAt, mat, cell, fe) : q === 0 ? C.stone[0] : C.stone[Math.min(4, q)];
            continue;
          }
          if (ow) {
            const base = rd && m !== 255 && m !== 254 && m !== M.river && m !== M.lake && !isFace(m) && m > M.reef
              ? roadPixel(rd, x, y, r, lx, ly, road!, m, () => groundPixel(m, x, y, r, ce, val, hAt, mat, cell, fe))
              : groundPixel(m, x, y, r, ce, val, hAt, mat, cell, fe);
            const top = ov!.px[ok], w = ow / 255;
            // two earths meet in broken grains, never in a line
            const a = green(base), b = green(top);
            px![ly * CHUNK + lx] = a && b ? blend(base, top, w) : !a && !b ? (w > 0.08 + 0.72 * (hash(x >> 1, y >> 1) * 0.6 + r * 0.4) ? top : base) : !b ? (w > 0.3 ? top : base) : w > 0.55 ? top : base;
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

/** Trodden earth as in the finished zones (round 14): the same grain and the
 * same soft brown, blades of the lawn hanging over its upper edge and
 * standing up at its lower one, a thin shade where the ground drops to it. */
const abgr = (c: number) => (0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16)) >>> 0;
const DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
/** How far in from the road's edge, up to 10. */
const insideOf = (at: (a: number, b: number) => number, lx: number, ly: number) => { for (const r of [2, 3, 4, 5, 6, 8, 10]) for (const [u, v] of DIR8) if (!at(Math.round(lx + u * r), Math.round(ly + v * r))) return r; return 11; };
function trodden(rd: number, x: number, y: number, lx: number, ly: number, road: Uint8Array, m: number, ground: () => number) {
  const at = (a: number, b: number) => (a < 0 || b < 0 || a >= CHUNK || b >= CHUNK ? 1 : road[b * CHUNK + a]), wood = m === M.forest || m === M.pine || m === M.jungle || m === M.marsh, small = rd !== 1;
  const slow = vnoise(x, y, 19) * 2.4 + (small ? Math.max(0, vnoise(x, y, 58) - (wood ? 0.42 : 0.58)) * (wood ? 17 : 11) : 0), f = Math.floor(slow + hash(x >> 1, 7) * 1.9), g = Math.floor(slow * 0.8 + hash(x >> 1, y >> 4) * 1.7), side = Math.floor(slow + hash(5, y >> 2) * 1.2);
  if (!at(lx, ly - f - 1) || !at(lx, ly + g + 1) || !at(lx - side - 1, ly) || !at(lx + side + 1, ly)) return ground();
  const near = !at(lx, ly - f - 3) ? 0.34 : !at(lx, ly + g + 2) || !at(lx - side - 2, ly) || !at(lx + side + 2, ly) ? 0.18 : 0, ice = cold(x, y), d = insideOf(at, lx, ly) - (slow + 1), half = small ? 7 : 11;
  let c = matPixel(wood && rd !== 1 ? 'trail' : rd === 1 ? 'sandy' : 'earth', x, y, ice ? 3 : 1, -Math.max(0.2, d), half);
  const shade = wood && rd === 1 ? 0.2 : 0, k = Math.min(0.6, near * (wood ? 0.7 : 1) + shade);
  if (k && ice) return abgr(near ? 0xb4c3d8 : c);
  if (k) { const q = (v: number, o: number) => Math.round(v * (1 - k) + o * k); c = (q(c >> 16, 0x4a) << 16) | (q((c >> 8) & 255, 0x3a) << 8) | q(c & 255, 0x26); }
  return abgr(c);
}

/** The low walks through marsh and dunes: boards laid across two beams on short piles, a rope along the far side. */
let walks: number[][][] = [];
const LOGS = ['#3d2a1c', '#5f4229', '#7f5b38', '#9c7549', '#b8915f', '#d4b283'].map((c) => hex(c)), CORD = ['#6b5230', '#a88a54', '#d8c088'].map((c) => hex(c)), DRIFT = ['#b9c8dd', '#dce6f1', '#f6fafd'].map((c) => hex(c)), GREEN = hex('#6b8f42'), WEED = hex('#4b5a3a');
function walkPixel(x: number, y: number, ground: () => number) {
  const i = Math.floor(x / 4), u = x - i * 4, mx = i * 4 + 2, ice = cold(x, y);
  let v = 99; for (const P of walks) for (let j = 1; j < P.length; j++) { const [ax, ay] = P[j - 1], [bx, by] = P[j]; if (mx < ax || mx >= bx) continue; const q = y - Math.round(ay + ((by - ay) * (mx - ax)) / (bx - ax)); if (Math.abs(q) < Math.abs(v)) v = q; }
  if (v < -17 || v > 16) return ground();
  const p = ((x % 24) + 24) % 24, tone = hash(i, 77), long = hash(i, 78) < 0.3 ? 1 : 0;
  if (v >= -8 - long && v <= 7) {
    const e = Math.min(v + 8, 7 - v) / 8;
    if (ice && hash(x >> 1, y >> 1) * 0.5 + hash(x >> 3, y >> 2) * 0.5 >= e * 1.35 - 0.1) return DRIFT[u === 3 ? 0 : hash(x, y) < 0.3 ? 1 : 2];
    if (u === 3) return LOGS[v > 5 ? 0 : 1];
    if ((v === -5 || v === 4) && u === 1) return LOGS[0];
    if (v === 7) return LOGS[2];
    if (tone > 0.86 && hash(v, i) < 0.3) return GREEN;
    let k = tone < 0.22 ? 2 : tone > 0.8 ? 4 : 3; if (u === 0) k++; else if (hash(i * 7 + u, Math.floor(v / 6)) < 0.14) k--; if (v < -6) k--;
    return LOGS[k];
  }
  if (v === 8 || v === 9) return LOGS[9 - v];
  if (v > 9) {
    if (p < 3 && v < 16) return v === 15 ? LOGS[0] : v > 12 ? WEED : LOGS[p === 0 ? 3 : p === 1 ? 2 : 0];
    if (v < 14) { const c = ground(), q = (s: number) => Math.round(((c >>> s) & 255) * 0.66); return ((c & 0xff000000) | (q(16) << 16) | (q(8) << 8) | q(0)) >>> 0; }
    return ground();
  }
  // the far side: short posts and a slack rope
  if (p < 3) return v === -17 ? (ice ? DRIFT[2] : LOGS[5]) : LOGS[p === 0 ? 4 : p === 1 ? 3 : 1];
  const s = -15 + Math.round(Math.sin(((p - 3) / 21) * Math.PI) * 2.4);
  return v === s ? CORD[2] : v === s + 1 ? CORD[1] : ground();
}
function roadPixel(rd: number, x: number, y: number, r: number, lx: number, ly: number, road: Uint8Array, m: number, ground: () => number) {
  if (rd < 5 && m !== M.rock && m !== M.scree && m !== M.alpine && m !== M.heath && m !== M.sand && m !== M.wetsand) return trodden(rd, x, y, lx, ly, road, m, ground);
  let e = edgeOf(road, lx, ly);
  if (rd < 5) {
    // trodden earth has no ruled edge: grass creeps in by a pixel or four
    const f = 1 + Math.floor(vnoise(x, y, 7) * 3.2 + hash(x, y) * 0.9);
    const at = (a: number, b: number) => (a < 0 || b < 0 || a >= CHUNK || b >= CHUNK ? 1 : road[b * CHUNK + a]);
    if (!at(lx - f, ly) || !at(lx + f, ly) || !at(lx, ly - f) || !at(lx, ly + f)) return ground();
    const h = f + 1;
    e = !at(lx - h, ly) || !at(lx + h, ly) || !at(lx, ly - h) || !at(lx, ly + h) ? 1 : 0;
  }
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
  if (rd === 9) return walkPixel(x, y, ground);
  if (rd === 7) {
    const seam = x % 5 === 0;
    return seam ? C.plank[0] : C.plank[1 + ((hash(Math.floor(x / 5), Math.floor(y / 23)) * 3) | 0)];
  }
  if (rd === 8) return C.stone[y % 4 === 0 ? 1 : y % 4 === 1 ? 4 : 3];
  // the ground itself frays over the road's upper edge (a lip of the
  // region's own grass), then each region its own track:
  if (e === 2) return ground();
  if (m === M.rock || m === M.scree || m === M.alpine || m === M.heath) {
    // a hill path: loose stones and dust, flat slabs set in where it is steepest
    const at = (a: number, b: number) => (a < 0 || b < 0 || a >= CHUNK || b >= CHUNK ? 1 : road[b * CHUNK + a]), d = insideOf(at, lx, ly);
    if (vnoise(x, y, 46) > 0.6 && d > 3) { const c = matPixel('flag', x, y, cold(x, y) ? 3 : 1); return abgr(c); }
    if (d < 4 && hash(x >> 1, y >> 1) < 0.4 - d * 0.08) return ground();
    return abgr(matPixel('gravel', x, y, cold(x, y) ? 3 : 1, -d, 8));
  }
  if (cold(x, y) && m !== M.sand && m !== M.wetsand) return e === 1 ? hex('#aebdd2') : abgr(matPixel(rd === 1 ? 'sandy' : 'earth', x, y, 3, -8, 10)); // trodden snow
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
    const n = vnoise(x, y, 13) * 0.5 + vnoise(x + 31, y * 1.6, 5) * 0.5;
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

/** Round 17: the beach from its dry ridge to the water: pale sand with wind
 * ripples, a line of weed and shell where the last tide turned, darker sand
 * that still holds water, thin curves the waves have drawn. v: how far from
 * the land's edge, in quarter cells. */
const SHELLS = [['.w.', 'wpw', '.s.'], ['ww', 'ps'], ['.w', 'wp', 's.'], ['wpp', '.s.']], SHELLC: Record<string, string> = { w: '#fbf4e4', p: '#f0b8a0', s: '#b08a5c' }, STARS = ['..o..', 'ooooo', '.ooo.', 'o...o'];
const FOOT = [['dd', 'dd', 'l.'], ['dd', 'dd', '.l']];
function beachPixel(m: number, x: number, y: number, r: number, v: number): number {
  const wetV = m === M.wetsand, n = vnoise(x, y, 31), w2 = vnoise(x, y, 9);
  // the swash: long arcs, one within another
  const arc = (y + Math.sin(x * 0.045 + vnoise(x, y, 60) * 5) * 7 + x * 0.16) % 23;
  if (wetV) { if (arc >= 0 && arc < 1) return C.sand[2]; if (arc >= 1 && arc < 2) return C.wet[0]; if (w2 > 0.72 && n > 0.45) return C.wet[3]; return C.wet[n > 0.55 ? 2 : 1]; }
  const cx = Math.floor(x / 26), cy = Math.floor(y / 22), h = hash(cx * 5 + 3, cy * 7 + 1), u = x - cx * 26 - 3 - Math.floor(hash(cy, cx) * 16), q = y - cy * 22 - 3 - Math.floor(hash(cx + 9, cy) * 12);
  if (h < 0.36 && u >= 0 && q >= 0) { const s = SHELLS[Math.floor(h * 97) % 4], c = s[q]?.[u]; if (c && c !== '.') return hex(SHELLC[c]); if (s[q - 1]?.[u] && s[q - 1][u] !== '.') return C.sand[0]; }
  else if (h > 0.975 && STARS[q]?.[u] === 'o') return hex(q === 0 ? '#f0a070' : '#d87850');
  // feet: a line of prints wandering along the shore, here and there
  if (vnoise(x, y, 120) > 0.66) { const row = Math.floor(y / 74), base = row * 74 + 30 + Math.sin(x * 0.02 + row) * 12, st = Math.floor(x / 11), fy = Math.round(base) + (st & 1 ? 4 : 0), a = x - st * 11 - 3, b = y - fy, c = FOOT[st & 1][b]?.[a]; if (c === 'd') return C.sand[0]; if (c === 'l') return C.sand[4] ?? C.sand[3]; }
  // the tide's line of weed
  const tide = v + (w2 - 0.5) * 9; if (tide > 0 && v < 12 && Math.abs(tide - 5) < 0.9 && hash(x >> 2, y >> 1) < 0.3) return hash(x, y) < 0.5 ? hex('#8a8a4c') : hex('#6c7040');
  if (r < 0.008) return C.sand[0];
  const rip = (x * 0.3 + y + vnoise(x, y, 16) * 9) % 9; if (n > 0.42) { if (rip >= 0 && rip < 1) return C.sand[3]; if (rip >= 1 && rip < 2) return C.sand[1]; }
  return C.sand[n > 0.7 ? 3 : 2];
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

// round 9: broken rock. Each block is a cell of its own, lit from the upper
// left by where the pixel lies in it; returns 0 (crack) .. 5 (lit edge).
let CE = 0, CX = 0, CY = 0;
function blockAt(x: number, y: number, cw: number, ch: number, wob: number) {
  const gx = Math.floor(x / cw), gy = Math.floor(y / ch);
  let a = 1e9, b = 1e9, ax = 0, ay = 0, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const h = hash((gx + i) * 7 + wob, (gy + j) * 13), h2 = (h * 977) % 1;
    const px = (gx + i + 0.18 + h * 0.64) * cw, py = (gy + j + 0.18 + h2 * 0.64) * ch, dx = (x - px) / cw, dy = (y - py) / ch, d = dx * dx + dy * dy;
    if (d < a) { b = a; a = d; ax = dx; ay = dy; id = (h * 131) % 1; CX = px; CY = py; } else if (d < b) b = d;
  }
  const e = (Math.sqrt(b) - Math.sqrt(a)) * Math.min(cw, ch);
  CE = id;
  if (e < 0.95) return 0;
  const l = -ax * 0.9 - ay * 1.5 + (id - 0.5) * 0.9 + (e < 2 && ax + ay < 0 ? 0.35 : 0);
  return l > 0.62 ? 5 : l > 0.24 ? 4 : l > -0.28 ? 3 : l > -0.7 ? 2 : 1;
}
/** Rock underfoot: wide plates, thin cracks, grit and a little moss. */
function plates(x: number, y: number, r: number, light: (x: number, y: number) => number) {
  // each plate takes the light of the slope once, at its middle: no seams run across it
  const wx = vnoise(x, y, 17) * 8, wy = vnoise(y, x, 15) * 6, n = blockAt(x + wx, y + wy, 27, 17, 5), id = CE, k = light(CX - 4, CY - 3);
  if (n === 0) return r < 0.35 ? C.alpine[1] : C.stone[1];
  if (r > 0.985) return C.stone[1];
  const damp = vnoise(x, y, 26); // moss grows in small cushions, lit on top
  if (damp > 0.66) { const c = vnoise(x, y, 4) + (damp - 0.66) * 1.5; if (c > 0.6) return C.alpine[vnoise(x, y + 2, 4) + (damp - 0.66) * 1.5 <= 0.6 ? 1 : c > 0.8 ? 3 : 2]; if (vnoise(x, y - 1, 4) + (damp - 0.66) * 1.5 > 0.6) return C.stone[1]; }
  return C.stone[Math.max(1, Math.min(5, 2 + k + (id > 0.7 ? 1 : 0) + (n === 5 ? 1 : 0) - (n === 1 ? 1 : 0)))];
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
    return d > 3 ? 1 : d < -3 ? -1 : 0;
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
      return stepPixel(x, y);
    case M.deep:
    case M.sea:
    case M.shallow:
    case M.reef: {
      // currents bend the depth lines, so the open sea is never one flat tone
      const d0 = val[ce] / 4, d = Math.max(0, d0 + (vnoise(x, y, 110) - 0.5) * Math.min(26, d0 * 1.1) + (vnoise(x, y * 2, 34) - 0.5) * Math.min(6, d0 * 0.3)); // cells from land
      const t = Math.min(1, d / 34);
      const f = (1 - Math.pow(t, 0.6)) * (C.sea.length - 1);
      let k = Math.floor(f) + (f - Math.floor(f) > bay ? 1 : 0);
      k = Math.max(0, Math.min(C.sea.length - 1, k));
      if (m === M.reef && d < 8 && vnoise(x, y, 7) > 0.55)
        return C.reef[vnoise(x, y, 3) > 0.6 ? 2 : (vnoise(x, y, 5) > 0.5 ? 1 : 0)];
      // small crests, in drifts: a lit back with its shade beneath
      if (d0 > 5) {
        const gy = Math.floor(y / 9), gx = Math.floor((x + (gy & 1) * 13) / 27), h1 = hash(gx * 3 + 11, gy * 7 + 5);
        if (h1 < 0.1 + vnoise(x, y, 70) * 0.5) {
          const len = 5 + h1 * 26, lx = x + (gy & 1) * 13 - gx * 27 - 3 - hash(gx, gy) * 9, ly = y - gy * 9 - 2 - Math.floor(hash(gy, gx) * 4);
          if (lx >= 0 && lx < len) { const arc = Math.round(Math.abs(lx / len - 0.5) * 2.6), v = ly - arc; if (v === 0) return C.sea[Math.min(C.sea.length - 1, k + 1)]; if (v === 1 && lx > 1 && lx < len - 2) return k > 0 ? C.sea[k - 1] : C.seaDark; }
        }
      }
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
// round 15: living rock (play/rock.ts), broken along its own cracks, lit
      // on its upper left edges; how far below the lip and above the foot it is
      // decides its shade. Granite is paler, the mossy walls are half grown over.
      let up3 = 0, dn = 0; while (up3 < 26 && isFace(below(-up3 - 2))) up3 += 2; while (dn < 14 && isFace(below(dn + 2))) dn += 2;
      const lip = Math.max(0, up3 - Math.round(vnoise(x, 7, 5) * 3)), P = m === M.face_granite ? C.granite : C.face;
      let t = crag(x, y, lip, dn, m) + (m === M.face_granite ? 1 : 0);
      if (Math.abs(vnoise(x + y * 0.35, y * 0.3, 19) - 0.5) < 0.012) t -= 2; // a long crack, nearly upright
      if (m === M.face_moss || lip < 9) { const g = vnoise(x, y, 9) + (m === M.face_moss ? 0.12 : 0) - lip * 0.012; if (g > (m === M.face_moss ? 0.62 : 0.68)) return C.moss[t > 2 ? 5 : t > 1 || r < 0.6 ? 4 : 0]; }
      return P[Math.max(0, Math.min(5, t))];
    }
    case M.sand:
    case M.wetsand: return beachPixel(m, x, y, r, val[ce]);
    case M.rockshore: {
      const n = vnoise(x, y, 5);
      if (n > 0.45) {
        const lit = vnoise(x - 2, y - 2, 5) < n - 0.05;
        return C.shore[lit ? 3 : n > 0.7 ? 2 : 1];
      }
      return r < 0.3 ? C.weed[0] : C.shore[0];
    }
    case M.forest: {
      // forest floor (round 14: the finished zones' own)
      return abgr(matPixel('forest', x, y, 1));
    }
    case M.jungle: {
      // the rainforest's floor: the wood's own, deeper and cooler; hollows of
      // dark leaf mould with a ragged edge
      const n = vnoise(x, y, 31) + (vnoise(x, y, 6) - 0.5) * 0.16, c = matPixel(n > 0.77 ? 'litter' : 'forest', x, y, 1), q = (v: number, o: number, k: number) => Math.round(v * (1 - k) + o * k), k = n > 0.77 ? 0.34 : n > 0.74 ? 0.5 : 0.3;
      return abgr((q(c >> 16, 0x10, k) << 16) | (q((c >> 8) & 255, 0x46, k) << 8) | q(c & 255, 0x38, k));
    }
    case M.pine:
      return abgr(matPixel('forest', x, y, 1));
    case M.alpine: {
      { const b = beneath(x, y); if (b) return b; }
      if (r < 0.006) return C.stone[4];
      if (r > 0.9975 && !cold(x, y)) return C.flowers[(r * 1e4) % 4 | 0];
      return lawnPixel(LAWN.alpine, x, y, slope());
    }
    case M.rock:
      return plates(x, y, r, (px, py) => { const d = hAt(px - 12, py - 12) - hAt(px + 12, py + 12); return d > 4 ? 1 : d < -4 ? -1 : 0; });
    case M.scree: {
      const q = blockAt(x, y, 7, 5, 4);
      return q === 0 ? C.stone[1] : C.stone[Math.max(1, Math.min(5, q - (CE < 0.3 ? 1 : 0)))];
    }
    case M.heath: {
      const clump = vnoise(x, y, 13);
      if (clump > 0.74 && hash(x >> 1, y) < (cold(x, y) ? 0.2 : 0.55)) return cold(x, y) ? C.heathDry[vnoise(x - 1, y - 1, 3) > 0.6 ? 1 : 0] : C.heather[vnoise(x - 1, y - 1, 3) > 0.6 ? 2 : 1]; // in winter only bare stems stand above the snow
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
      const b = lee ? 0 : beneath(x, y); if (b) return b;
      if (r > 0.9985 && !lee) return C.flowers[(r * 1e5) % 5 | 0];
      return lawnPixel(LAWN.plain, x, y, slope(), lee);
    }
  }
}
