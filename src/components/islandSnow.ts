// Snow on the farmhouse roofs. Rather than stripes, snow lies in broad
// drifts: a low-frequency noise field decides where it settles, so tiles
// show through in ragged patches; it banks up along the ridge, overhangs
// the eaves in lumps with a few icicles, and every drift has a thick lit
// top and a cold blue shadow on its lower edge. Each roof shape has its own
// mask, so snow never spills over a gable face, a dormer or the chimney.

type Paint = (x: number, y: number, w: number, h: number, n: number) => void;

const SNOW = 35,
  SNOW_SHADE = 34,
  ICE = 249;

const hash = (x: number, y: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
/** Smooth value noise on a coarse grid (cells 9 wide, 5 tall). */
function field(u: number, v: number) {
  const gx = u / 9,
    gy = v / 5,
    x0 = Math.floor(gx),
    y0 = Math.floor(gy),
    fx = gx - x0,
    fy = gy - y0,
    sx = fx * fx * (3 - 2 * fx),
    sy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0),
    b = hash(x0 + 1, y0),
    c = hash(x0, y0 + 1),
    d = hash(x0 + 1, y0 + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export type RoofShape = {
  roof: 'gable' | 'hip' | 'front' | 'kit';
  /** For solid-built houses: 0 at the ridge … 1 at the eave, or -1. */
  mask?: (u: number, v: number) => number;
  peak: number;
  eave: number;
  half: number;
  chimney: { x: number; y: number };
  gableWindow: { x: number; y: number };
};

/**
 * Where on the roof a pixel is (relative to the house centre and the foot
 * of its front wall): 0 at the ridge … 1 at the eave, or -1 when it is not
 * roof that snow can lie on.
 */
function slope(s: RoofShape, u: number, v: number) {
  if (s.mask) return s.mask(u, v);
  // Nothing settles on the chimney.
  if (Math.abs(u - s.chimney.x) < 7 && v < s.peak + 16 && v > s.chimney.y - 2)
    return -1;
  if (s.roof === 'front') {
    // Side planes run back from the steep front gable.
    const reach = s.half + 6,
      au = Math.abs(u);
    if (au > reach) return -1;
    const rake = s.peak + (au / reach) * (s.eave - s.peak),
      top = rake - 22;
    if (v < top || v >= rake) return -1;
    return (v - top) / 22;
  }
  if (v < s.peak || v >= s.eave) return -1;
  const f = (v - s.peak) / (s.eave - s.peak);
  if (s.roof === 'hip') {
    const inset = Math.round((1 - f) * 30);
    if (Math.abs(u) > s.half - 1 - inset) return -1;
    // The dormer: its cheeks and face take no snow, its little roof does.
    const dx = u - s.gableWindow.x,
      dv = v - s.gableWindow.y;
    if (Math.abs(dx) < 9 && dv > -9 && dv < 9) return -1;
    return f;
  }
  // Gable roof with a front gable over the door.
  const inset = Math.round((1 - f) * 4);
  if (Math.abs(u) > s.half + 1 - inset) return -1;
  const gtop = s.peak + 8,
    gmid = 20;
  if (v >= gtop) {
    const fg = (v - gtop) / (s.eave + 2 - gtop),
      d = Math.round(22 * fg),
      du = Math.abs(u - gmid);
    if (du < d + 2) return du >= d - 1 ? 0.2 + fg * 0.6 : -1;
  }
  return f;
}

const cache = new Map<string, [number, number, number, number, number][]>();

/** Paint the roof snow for a house at (x, y); deep 0..1 is how long it fell. */
export function roofSnow(
  r: Paint,
  x: number,
  y: number,
  s: RoofShape,
  deep: number,
) {
  const key = `${s.roof}|${s.peak}|${s.eave}|${s.half}|${Math.round(deep * 8)}`;
  let runs = cache.get(key);
  if (!runs) {
    runs = [];
    // A solid-built roof leans right with depth (islandBuild.ts SKEW).
    const L = -s.half - 8,
      R = s.half + (s.mask ? 26 : 8),
      top = Math.min(s.peak - 24, s.chimney.y),
      bottom = s.eave + 4;
    const amount = 0.38 + deep * 0.45;
    const snowy = (u: number, v: number) => {
      const f = slope(s, u, v);
      if (f < 0) return false;
      // Banked along the ridge and the eave, patchy in between.
      const bank = f < 0.1 || f > 0.9 ? 0.35 : 0,
        lean = Math.abs(u) / (s.half + 6) > 0.92 ? -0.15 : 0;
      return (
        field(u + 31, v + 7) * 0.75 + amount + bank + lean - f * 0.15 > 0.82
      );
    };
    const grid: number[][] = [];
    for (let v = top; v <= bottom; v++) {
      const row: number[] = [];
      for (let u = L; u <= R; u++) row.push(snowy(u, v) ? 1 : 0);
      grid.push(row);
    }
    const at = (u: number, v: number) =>
      v < top || v > bottom || u < L || u > R ? 0 : grid[v - top][u - L];
    for (let v = top; v <= bottom; v++) {
      // colour -1 means no run is open (start can be negative: left of
      // the house centre).
      let start = L,
        colour = -1;
      const flush = (u: number) => {
        if (colour >= 0) runs!.push([start, v, u - start, 1, colour]);
      };
      for (let u = L; u <= R + 1; u++) {
        let n = -1;
        // The underside of each drift is cold shadow; its top is lit.
        if (u <= R && at(u, v))
          // Shallow hollows in deep snow read as faint blue dips.
          n =
            !at(u, v + 1) || !at(u, v + 2) || field(u * 1.3 + 7, v * 2.1) < 0.16
              ? SNOW_SHADE
              : SNOW;
        if (n !== colour) {
          flush(u);
          start = u;
          colour = n;
        }
      }
    }
    // Solid-built roofs: lumps under the lowest snow of each column that
    // sits at an eave.
    if (s.mask)
      for (let u = L; u <= R; u++)
        for (let v = bottom; v >= top; v--)
          if (at(u, v)) {
            const f = slope(s, u, v);
            if (f > 0.85 && !at(u, v + 1)) {
              const lump = field(u * 1.7, 90);
              if (lump + deep * 0.3 > 0.55) {
                const h = lump > 0.75 ? 2 : 1;
                runs.push([u, v + 1, 1, h, SNOW]);
                runs.push([u, v + 1 + h, 1, 1, SNOW_SHADE]);
              }
              if (hash(u, 3) > 0.9 && deep > 0.3)
                runs.push([u, v + 2, 1, 1 + Math.round(hash(u, 4) * 3), ICE]);
            }
            break;
          }
    // Lumps hanging over the eave, and a few icicles under them.
    const eaveV = s.roof === 'front' || s.roof === 'kit' ? null : s.eave - 1;
    if (eaveV !== null)
      for (let u = L + 2; u <= R - 2; u++) {
        if (slope(s, u, eaveV) < 0) continue;
        const lump = field(u * 1.7, 90);
        if (lump + deep * 0.3 > 0.55) {
          const h = lump > 0.75 ? 3 : 2;
          runs.push([u, eaveV, 1, h, SNOW]);
          runs.push([u, eaveV + h, 1, 1, SNOW_SHADE]);
        }
        if (hash(u, 3) > 0.9 && deep > 0.3)
          runs.push([u, eaveV + 3, 1, 1 + Math.round(hash(u, 4) * 3), ICE]);
      }
    cache.set(key, runs);
  }
  for (const [u, v, w, h, n] of runs) r(x + u, y + v, w, h, n);
}
