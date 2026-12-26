// A small kit for building in the island's oblique projection, so houses
// are drawn as solids like the lighthouse rather than flat fronts.
//
// Local coordinates: x to the right, d back into the scene, z up. Heights
// are drawn at full scale, depth at half scale (DEPTH), and depth leans a
// little to the right (SKEW), so the right-hand side of every box shows.
// Every face is filled pixel by pixel through a material function that is
// told where on the face the pixel lies, so boards, shingles and stones
// follow the surface. Light comes from the upper left: tops brightest,
// fronts lit, right-hand sides in shade.

import { DEPTH, SKEW } from './islandSolid.ts';

export { SKEW };

type Paint = (x: number, y: number, w: number, h: number, n: number) => void;
export type V = [number, number];
/** Material: s, t are world units along the face; fu, fv are 0..1. -1 skips. */
export type Mat = (s: number, t: number, fu: number, fv: number) => number;

/** Screen point of a local point about an origin on the ground. */
export const at = (
  ox: number,
  oy: number,
  x: number,
  d: number,
  z: number,
): V => [ox + x + SKEW * d, oy - d * DEPTH - z];

export const hash = (x: number, y: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
};

/**
 * Fill the parallelogram a, b, c (fourth corner b + c - a) pixel by pixel.
 * lu, lv are the world lengths of the edges a→b and a→c. inside narrows it
 * (a triangle, a gable). Runs of one colour go out as one rectangle.
 */
export function face(
  r: Paint,
  a: V,
  b: V,
  c: V,
  mat: Mat,
  lu = 1,
  lv = 1,
  inside?: (fu: number, fv: number) => boolean,
) {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    vx = c[0] - a[0],
    vy = c[1] - a[1],
    det = ux * vy - uy * vx;
  if (Math.abs(det) < 1e-6) return;
  const xs = [a[0], b[0], c[0], b[0] + c[0] - a[0]],
    ys = [a[1], b[1], c[1], b[1] + c[1] - a[1]];
  const x0 = Math.floor(Math.min(...xs)),
    x1 = Math.ceil(Math.max(...xs)),
    y0 = Math.floor(Math.min(...ys)),
    y1 = Math.ceil(Math.max(...ys));
  for (let py = y0; py < y1; py++) {
    let runX = x0,
      runC = -1;
    for (let px = x0; px <= x1; px++) {
      let col = -1;
      if (px < x1) {
        const qx = px + 0.5 - a[0],
          qy = py + 0.5 - a[1],
          fu = (qx * vy - qy * vx) / det,
          fv = (ux * qy - uy * qx) / det;
        if (
          fu >= 0 &&
          fu < 1 &&
          fv >= 0 &&
          fv < 1 &&
          (!inside || inside(fu, fv))
        )
          col = mat(fu * lu, fv * lv, fu, fv);
      }
      if (col !== runC) {
        if (runC >= 0) r(runX, py, px - runX, 1, runC);
        runX = px;
        runC = col;
      }
    }
  }
}

export type Mats = { front?: Mat; side?: Mat; top?: Mat };

/** A box: its right side, its top, then its front. */
export function box(
  r: Paint,
  ox: number,
  oy: number,
  x0: number,
  x1: number,
  d0: number,
  d1: number,
  z0: number,
  z1: number,
  m: Mats,
) {
  const P = (x: number, d: number, z: number) => at(ox, oy, x, d, z);
  if (m.side)
    face(
      r,
      P(x1, d0, z0),
      P(x1, d1, z0),
      P(x1, d0, z1),
      m.side,
      d1 - d0,
      z1 - z0,
    );
  if (m.top)
    face(
      r,
      P(x0, d0, z1),
      P(x1, d0, z1),
      P(x0, d1, z1),
      m.top,
      x1 - x0,
      d1 - d0,
    );
  if (m.front)
    face(
      r,
      P(x0, d0, z0),
      P(x1, d0, z0),
      P(x0, d0, z1),
      m.front,
      x1 - x0,
      z1 - z0,
    );
}

/**
 * The shadow a solid casts on the ground: the convex hull of its foot and
 * of its high points carried down and to the right along the light, filled
 * once so the translucent shadow never doubles up.
 */
export function castShadow(
  r: Paint,
  ox: number,
  oy: number,
  points: [number, number, number][],
  colour = 227,
) {
  // The island's sun (islandLife.ts sunAt) stands a little in front, so
  // shadows fall back; props are drawn once, so theirs is the noon one.
  const pts = points.map(([x, d, z]): V => {
    const [X, Y] = at(ox, oy, x, d, 0);
    return [X + z * 0.12, Y - z * 0.35];
  });
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o: V, a: V, b: V) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: V[] = [],
    upper: V[] = [];
  for (const p of pts) {
    while (
      lower.length > 1 &&
      cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0
    )
      lower.pop();
    lower.push(p);
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (
      upper.length > 1 &&
      cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0
    )
      upper.pop();
    upper.push(p);
  }
  const hull = lower.slice(0, -1).concat(upper.slice(0, -1));
  fillPolygon(r, hull, colour);
  // Contact: a soft line along the front foot, where the thing sits on the
  // ground, so it never looks pasted on.
  const feet = points.filter((q) => q[2] === 0);
  if (feet.length >= 2) {
    const fx = feet.map(([x, d]) => at(ox, oy, x, d, 0));
    const xa = Math.min(...fx.map((q) => q[0])),
      xb = Math.max(...fx.map((q) => q[0])),
      yb = Math.max(...fx.map((q) => q[1]));
    if (xb - xa >= 2)
      r(Math.round(xa), Math.round(yb), Math.round(xb - xa), 1, colour);
  }
}

/** Even-odd scanline fill of a polygon, each pixel once. */
export function fillPolygon(r: Paint, poly: V[], colour: number) {
  if (poly.length < 3) return;
  const y0 = Math.floor(Math.min(...poly.map((p) => p[1]))),
    y1 = Math.ceil(Math.max(...poly.map((p) => p[1])));
  for (let y = y0; y < y1; y++) {
    const cy = y + 0.5,
      xs: number[] = [];
    for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i],
        [bx, by] = poly[(i + 1) % poly.length];
      if (ay <= cy !== by <= cy)
        xs.push(ax + ((cy - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = Math.round(xs[i]),
        b = Math.round(xs[i + 1]);
      if (b > a) r(a, y, b - a, 1, colour);
    }
  }
}

/** The (fu, fv) of a screen point on the parallelogram a, b, c, or null. */
export function onFace(a: V, b: V, c: V, px: number, py: number) {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    vx = c[0] - a[0],
    vy = c[1] - a[1],
    det = ux * vy - uy * vx,
    qx = px - a[0],
    qy = py - a[1],
    fu = (qx * vy - qy * vx) / det,
    fv = (ux * qy - uy * qx) / det;
  return fu >= 0 && fu < 1 && fv >= 0 && fv < 1 ? [fu, fv] : null;
}
