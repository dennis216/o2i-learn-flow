// Solids in the island's oblique projection, shared by every round or
// curved structure: heights go straight up at full scale, horizontal depth
// is drawn at half scale (DEPTH), so a horizontal circle is a 2:1 ellipse
// and a square footprint W wide is W / 2 deep. Light from the upper left.

type Paint = (x: number, y: number, w: number, h: number, n: number) => void;

/**
 * Projection schemes under comparison (dev switch isle-proj):
 *   1 (default) top-down front: depth goes straight up the screen, steep view, no side
 *     walls; roofs show large, like a hand-drawn top-down farm game.
 *   2 slight lean: a narrow strip of the right-hand side shows.
 *   3 the 45-degree oblique of the last round.
 * skew is the screen x shift per unit of depth, depth the screen y per unit.
 */
export const PROJECTIONS = {
  '1': { skew: 0, depth: 0.8 },
  '2': { skew: 0.18, depth: 0.65 },
  '3': { skew: 0.5, depth: 0.5 },
} as const;
export type Projection = keyof typeof PROJECTIONS;
export const projection: Projection = (() => {
  try {
    const v =
      (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV &&
      globalThis.localStorage?.getItem('isle-proj');
    if (v && v in PROJECTIONS) return v as Projection;
  } catch {
    /* no storage: keep the default */
  }
  return '1';
})();

/** How deep horizontal surfaces are drawn (3: a circle is a 2:1 ellipse). */
export const DEPTH: number = PROJECTIONS[projection].depth;
/** Screen x shift per unit of depth. */
export const SKEW: number = PROJECTIONS[projection].skew;

export const hash = (x: number, y: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
};

/**
 * Light on a curved wall: 0 dark … 3 lit, from where across the tower the
 * pixel is (nx = -1 at the left edge, 1 at the right). The light comes from
 * the upper left, so the brightest band sits left of the middle.
 */
export function level(nx: number) {
  if (nx < -0.86) return 2;
  if (nx < -0.2) return 3;
  if (nx < 0.3) return 2;
  if (nx < 0.72) return 1;
  return 0;
}

/**
 * Paint the front of a solid of revolution standing on (cx, cy): radius
 * rad(z) between heights z0 and z1. colour(u, z, light, phi) picks each
 * pixel; phi is the angle round the tower (0 facing the viewer).
 */
export function revolve(
  r: Paint,
  cx: number,
  cy: number,
  z0: number,
  z1: number,
  rad: (z: number) => number,
  colour: (u: number, z: number, light: number, phi: number) => number,
  outline = -1,
) {
  let R = 0;
  for (let z = z0; z <= z1; z += 1) R = Math.max(R, rad(z));
  const top = Math.floor(cy - z1 - DEPTH * R) - 1,
    bottom = Math.ceil(cy - z0 + DEPTH * R) + 1;
  for (let u = -Math.ceil(R); u <= Math.ceil(R); u++) {
    const uc = u + 0.5;
    let first = Infinity,
      last = -Infinity;
    for (let y = top; y <= bottom; y++) {
      let z = cy - y;
      for (let k = 0; k < 3; k++) {
        const rr = rad(Math.max(z0, Math.min(z1, z)));
        z = cy - (y + 0.5) + DEPTH * Math.sqrt(Math.max(0, rr * rr - uc * uc));
      }
      if (z < z0 || z > z1) continue;
      const rr = rad(z);
      if (Math.abs(uc) > rr) continue;
      const nx = uc / rr;
      const n = colour(uc, z, level(nx), Math.asin(nx));
      if (n >= 0) r(cx + u, y, 1, 1, n);
      first = Math.min(first, y);
      last = Math.max(last, y);
    }
    // Outline the silhouette's left and right edges.
    if (outline >= 0 && first <= last && Math.abs(uc) > R - 1.5) {
      for (let y = first; y <= last; y++) r(cx + u, y, 1, 1, outline);
    }
  }
}

/** The flat top of a disc at height z, as a filled 2:1 ellipse. */
export function disc(
  r: Paint,
  cx: number,
  cy: number,
  z: number,
  R: number,
  colour: (u: number, v: number) => number,
) {
  const yc = cy - z,
    b = R * DEPTH;
  for (let j = -Math.ceil(b); j <= Math.ceil(b); j++) {
    const w = Math.sqrt(Math.max(0, 1 - (j * j) / (b * b))) * R;
    for (let u = -Math.round(w); u < Math.round(w); u++)
      r(cx + u, Math.round(yc + j), 1, 1, colour(u, j));
  }
}

/** An ellipse ring (front or back half) at height z: rails and rims. */
export function arc(
  r: Paint,
  cx: number,
  cy: number,
  z: number,
  R: number,
  front: boolean,
  n: number,
  step = 1,
) {
  for (let u = -Math.round(R); u <= Math.round(R); u += step) {
    const d = DEPTH * Math.sqrt(Math.max(0, R * R - u * u));
    r(cx + u, Math.round(cy - z + (front ? d : -d)), 1, 1, n);
  }
}

/**
 * A boulder half sunk in the turf, in the cliff-rock colours: lit on the
 * upper left, dark below, outlined, a crack, turf lapping its foot.
 * (x, y) is the middle of its foot; w its half width, h its height.
 */
export function boulder(
  r: Paint,
  x: number,
  y: number,
  w: number,
  h: number,
  seed = 1,
) {
  const ROCK = [328, 329, 330, 331, 332, 333];
  r(x - w + 2, y, w * 2 + 1, 2, 227);
  for (let j = 0; j < h; j++)
    for (let i = -w; i <= w; i++) {
      const e =
        (i / w) ** 2 +
        ((h - j) / h) ** 2 +
        (hash(i + seed * 7, j) - 0.5) * 0.12;
      if (e > 1) continue;
      const edge = e > 0.8,
        lit = i < w * 0.1 && j < h * 0.55,
        top = i < -w * 0.2 && j < h * 0.35;
      r(
        x + i,
        y - h + j,
        1,
        1,
        edge
          ? ROCK[0]
          : top
            ? ROCK[5]
            : lit
              ? ROCK[4]
              : j > h * 0.75
                ? ROCK[2]
                : ROCK[3],
      );
    }
  r(x + Math.round(w * 0.2), y - h + 2, 1, Math.max(1, h - 4), ROCK[1]);
  for (let i = -w + 1; i < w; i += 3) r(x + i, y - 1, 1, 2, i % 2 ? 214 : 215);
}
