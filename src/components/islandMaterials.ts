// Hand-built pixel materials for buildings. Each is a function of the
// pixel's place on a face (s, t in screen pixels for front faces), and is
// built from pixel clusters the way a pixel artist lays them: tones come in
// patches rather than per-pixel noise, edges are shadows rather than black
// outlines, and wear, moss and grain are sparse.

import { hash, type Mat } from './islandBuild.ts';

/** Smooth value noise, cells cw × ch, 0..1. */
export function patch(u: number, v: number, cw: number, ch: number, seed = 0) {
  const gx = u / cw,
    gy = v / ch,
    x0 = Math.floor(gx),
    y0 = Math.floor(gy),
    fx = gx - x0,
    fy = gy - y0,
    sx = fx * fx * (3 - 2 * fx),
    sy = fy * fy * (3 - 2 * fy);
  const a = hash(x0 + seed, y0),
    b = hash(x0 + 1 + seed, y0),
    c = hash(x0 + seed, y0 + 1),
    d = hash(x0 + 1 + seed, y0 + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));

/**
 * Roof shingles in courses `course` px tall, laid along s. ramp runs dark to
 * light (5 tones). The top of the face is the ridge side when ridgeUp.
 * Each shingle: a lit upper body, a darker lower lip, a gap only in its
 * lower half; whole patches of the roof shift a tone (weathering), a few
 * shingles are replaced (lighter) and moss gathers in low clusters.
 */
export function shingleRoof(
  ramp: number[],
  {
    course = 4,
    width = 6,
    moss = -1,
    seed = 0,
    shade = 0,
  }: {
    course?: number;
    width?: number;
    moss?: number;
    seed?: number;
    shade?: number;
  } = {},
): Mat {
  return (s, t, fu, fv) => {
    void fu;
    const row = Math.floor(t / course),
      k = t - row * course,
      off = (row % 2) * (width / 2) + hash(row, seed) * 2,
      col = Math.floor((s + off) / width),
      e = s + off - col * width,
      id = hash(col * 7 + seed, row);
    // A ridge cap along the top; the lowest course a touch darker.
    if (fv > 0.97) return ramp[clamp(3 - shade, 0, 4)];
    if (fv > 0.94) return ramp[clamp(1 - shade, 0, 4)];
    // Weathered patches and a few replaced shingles.
    const wear = patch(s, t, 14, 9, seed) - 0.5,
      tone =
        2 +
        (wear > 0.22 ? -1 : wear < -0.25 ? 1 : 0) +
        (id > 0.93 ? 1 : 0) -
        shade;
    // The gap between shingles shows only in the lower half of a course.
    if (e < 1 && k >= course / 2) return ramp[clamp(tone - 2, 0, 4)];
    // The lip: the course's bottom row is in the next course's shadow.
    if (k >= course - 1)
      return ramp[clamp(tone - 1 - (id > 0.5 ? 1 : 0), 0, 4)];
    if (
      moss >= 0 &&
      fv < 0.45 &&
      patch(s + 40, t, 7, 4, seed + 3) > 0.86 &&
      hash(s, t) > 0.35
    )
      return moss;
    // A lit top edge on most shingles, a highlight pixel on some.
    if (k === 0 && e > 1 && e < width - 1)
      return ramp[clamp(tone + (id > 0.3 ? 1 : 0), 0, 4)];
    if (k === 1 && e > 1 && e < 2 && id > 0.6)
      return ramp[clamp(tone + 2, 0, 4)];
    return ramp[clamp(tone, 0, 4)];
  };
}

/**
 * Horizontal clapboard: boards 3 or 4 px, each lapping the one below so
 * its bottom row is a shadow line; sparse grain streaks and knots; boards
 * differ slightly in tone. ramp dark→light (4 tones).
 */
export function clapboard(ramp: number[], seed = 0, shade = 0): Mat {
  // Board edges from the bottom up, varied heights.
  return (s, t) => {
    let y = 0,
      i = 0,
      h = 3;
    while (true) {
      h = hash(i, seed) > 0.55 ? 4 : 3;
      if (t < y + h) break;
      y += h;
      i++;
    }
    const k = t - y,
      board = hash(i + 50, seed),
      tone = (board > 0.8 ? 1 : board < 0.15 ? -1 : 0) - shade;
    // The board above casts its lap shadow on this board's top row.
    if (k >= h - 1) return ramp[clamp(1 + tone - 1, 0, 3)];
    // Butt joints, staggered.
    const joint = (s + hash(i, seed + 4) * 40) % 37;
    if (joint < 1) return ramp[clamp(tone + 0, 0, 3)];
    // Grain streaks.
    if (k === 1 && hash(Math.floor(s / 5), i * 3 + seed) > 0.82)
      return ramp[clamp(1 + tone, 0, 3)];
    if (k === 0) return ramp[clamp(3 + tone, 0, 3)];
    return ramp[clamp(2 + tone, 0, 3)];
  };
}

/**
 * Irregular stones (a jittered grid's cells) with mortar joints, lit from
 * the upper left. ramp dark→light (5 tones), mortar a colour.
 */
export function stones(
  ramp: number[],
  mortar: number,
  { cw = 8, ch = 5, seed = 0, shade = 0 } = {},
): Mat {
  const site = (i: number, j: number): [number, number] => [
    (i + 0.25 + hash(i + seed, j) * 0.5) * cw,
    (j + 0.25 + hash(j + 9, i + seed) * 0.5) * ch,
  ];
  return (s, t) => {
    const gi = Math.floor(s / cw),
      gj = Math.floor(t / ch);
    let d1 = 1e9,
      d2 = 1e9,
      id = 0,
      cx = 0,
      cy = 0;
    for (let j = gj - 1; j <= gj + 1; j++)
      for (let i = gi - 1; i <= gi + 1; i++) {
        const [sx, sy] = site(i, j),
          d = Math.hypot((s - sx) / cw, (t - sy) / ch);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          id = i * 131 + j;
          cx = sx;
          cy = sy;
        } else if (d < d2) d2 = d;
      }
    if (d2 - d1 < 0.14) return mortar;
    const k = hash(id, seed + 2),
      base = (k > 0.7 ? 3 : k > 0.3 ? 2 : 1) - shade;
    // t grows upward on a wall: the lit side is up and left.
    const lit = (cx - s) / cw - (cy - t) / ch;
    const n =
      d2 - d1 < 0.3
        ? lit > 0
          ? base
          : base - 1
        : lit > 0.25
          ? base + 1
          : base;
    return ramp[clamp(n, 0, 4)];
  };
}

/** Darken a material near the top of a wall: the shadow under the eaves. */
export function underEaves(
  mat: Mat,
  top: number,
  depth: number,
  ramp: number[],
): Mat {
  return (s, t, fu, fv) => {
    const below = top - t;
    if (below < 0) return mat(s, t, fu, fv);
    if (below < depth * 0.45) return ramp[0];
    if (below < depth && (s + t) % 2 === 0) return ramp[0];
    if (below < depth) return ramp[1];
    return mat(s, t, fu, fv);
  };
}

/** The same material with its axes swapped (courses along the other edge). */
export const swapped =
  (mat: Mat): Mat =>
  (s, t, fu, fv) =>
    mat(t, s, fv, fu);
