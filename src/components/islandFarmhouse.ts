// The farmhouse built as a solid (see islandBuild.ts): a fieldstone plinth,
// log walls whose courses wrap round the corner, a deep shingled gable roof
// with real eaves and a barge board on its gable end, a stone chimney, a
// covered plank porch on posts, wooden steps with treads and risers, a
// recessed door and windows, and a woodpile. (x, y) is the middle of the
// foot of the front wall.

import {
  at,
  box,
  castShadow,
  face,
  hash,
  onFace,
  type Mat,
  type V,
} from './islandBuild.ts';

type Paint = (x: number, y: number, w: number, h: number, n: number) => void;

// Palette: logs, roof shingles, stone, glass, door.
const WOOD = [235, 236, 237, 238],
  BARK = [218, 219, 220, 221],
  ROOF = [231, 232, 233, 234],
  ROOF_RED = ROOF,
  STONE = [352, 353, 354, 355, 356],
  GLASS = [248, 249],
  DOOR = [267, 268],
  SHADE = 227;

// Dimensions in world units (screen pixels for widths and heights).
/** The shed dormer on the front slope. */
const DORMER = { x0: 8, x1: 28, d: 4, z0: 44, z1: 54 };

export const A = {
  W: 48, // half width of the walls
  D: 48, // depth of the walls, front to back
  plinth: 5,
  wall: 36, // eave height
  rise: 27, // ridge above the eaves
  over: 6, // eave overhang, front and back
  side: 3, // eave overhang at the gable end
  porch: { x0: -12, x1: 48, d: -22, z: 6 },
  door: { x0: 11, x1: 25, z1: 32 },
  window: { x0: -38, x1: -18, z0: 14, z1: 30 },
  chimney: { x0: 18, x1: 28, d0: 36, d1: 44, z: 84 },
};

/** Log courses on a wall face; dark is 1 on the shaded side. */
export function logs(
  dark: number,
  ends: (s: number) => boolean = () => false,
): Mat {
  return (s, t) => {
    const z = t,
      row = Math.floor(z / 4),
      k = z - row * 4,
      seed = hash(row, dark * 7 + 3);
    if (ends(s)) {
      // A log end: rings in end grain, a dark rim.
      const cz = row * 4 + 2,
        rr = Math.hypot((s % 4) - 2, z - cz);
      return rr > 1.9 ? BARK[0] : rr > 1.1 ? BARK[2 - dark] : BARK[3 - dark];
    }
    if (k < 0.9) return WOOD[0]; // the chink between logs
    // The shaded side: rounded logs in two tones with a lit top edge.
    if (dark) return k > 3 ? WOOD[2] : WOOD[1];
    let n = k > 3.1 ? WOOD[3 - dark] : k > 1.8 ? WOOD[2 - dark] : WOOD[1];
    // Knots and checks, a few per log, never in a grid.
    const knot = hash(Math.floor(s / 9 + seed * 5), row);
    if (knot > 0.86 && Math.abs((s % 9) - 4) < 1 && k > 1.5 && k < 3)
      n = WOOD[0];
    if (knot < 0.08 && k > 2 && k < 3) n = WOOD[dark ? 0 : 1];
    return n;
  };
}

/** Fieldstone: courses of stones of uneven length, mortar between. */
export function fieldstone(dark: number): Mat {
  return (s, t) => {
    const row = Math.floor(t / 2.6),
      off = hash(row, 11) * 6,
      len = 4 + Math.floor(hash(row, 5) * 3),
      col = Math.floor((s + off) / len),
      e = (s + off) % len;
    if (e < 0.9 || t % 2.6 < 0.8) return STONE[0];
    const v = hash(col, row);
    return STONE[
      Math.max(1, Math.min(4, (v > 0.7 ? 4 : v > 0.3 ? 3 : 2) - dark))
    ];
  };
}

/**
 * Shingles on a slope (t runs up from the eave): staggered tabs of uneven
 * width with rounded lower corners, each its own shade, a lit lower lip and
 * a soft shadow under the course above; lighter toward the upper left.
 */
export function shingles(
  lu: number,
  lv: number,
  course = 4,
  ROOF = ROOF_RED,
): Mat {
  return (s, t) => {
    if (t > lv - 2.2) return t > lv - 1.1 ? ROOF[3] : ROOF[0]; // ridge cap
    const row = Math.floor(t / course),
      k = t - row * course,
      w = 5 + Math.floor(hash(row, 1) * 3),
      off = hash(row, 2) * w,
      col = Math.floor((s + off) / w),
      e = s + off - col * w,
      v = hash(col, row);
    const corner = k < 1.1 && (e < 0.9 || e > w - 0.9);
    if (corner) return ROOF[0];
    if (e < 0.8 && k < course - 1.2) return ROOF[0];
    const light = (1 - s / lu) * 0.5 + (t / lv) * 0.5; // upper left is lit
    if (k > course - 1) return v > 0.5 ? ROOF[1] : ROOF[0];
    if (k < 1) return light > 0.35 ? ROOF[3] : ROOF[2];
    if (v > 0.95 && row > 1 && light < 0.6) return 215; // a little moss
    const n = v * 0.6 + light * 0.7;
    return n > 0.85 ? ROOF[3] : n > 0.45 ? ROOF[2] : ROOF[1];
  };
}

export const plank =
  (dark: number): Mat =>
  (s, t) => {
    const row = Math.floor(t / 3),
      seam = t - row * 3 < 0.8,
      butt = (s + hash(row, 9) * 20) % 20 < 0.9;
    if (seam || butt) return WOOD[0];
    return WOOD[
      Math.max(1, (hash(Math.floor(s / 20), row) > 0.5 ? 3 : 2) - dark)
    ];
  };

export const solid =
  (n: number): Mat =>
  () =>
    n;

export function farmhouseA(r: Paint, x: number, y: number) {
  const { W, D, plinth, wall, rise, over } = A;
  const P = (px: number, d: number, z: number) => at(x, y, px, d, z);
  const top = wall + rise,
    ridgeD = D / 2;

  // Cast shadow, then a soft contact line along the foot.
  castShadow(r, x, y, [
    [-W, 0, 0],
    [W, 0, 0],
    [W, D, 0],
    [-W, D, 0],
    [W + over, -over, wall],
    [W + over, D + over, wall],
    [W + over, ridgeD, top],
    [A.chimney.x1, A.chimney.d1, A.chimney.z],
  ]);

  // Woodpile against the left wall, behind everything else.
  box(r, x, y, -W - 13, -W - 1, 6, 26, 0, 14, {
    front: (s, t) => {
      const row = Math.floor(t / 3.4),
        cx = ((s + (row % 2) * 1.7) % 3.4) - 1.7,
        cz = (t % 3.4) - 1.7,
        rr = Math.hypot(cx, cz);
      return rr > 1.6 ? BARK[0] : rr > 0.9 ? BARK[2] : 237;
    },
    top: (s, t) => ((s + t) % 4 < 1 ? BARK[0] : BARK[1]),
  });

  // Chimney first: the roof hides all of it below the ridge line.
  const C = A.chimney;
  box(r, x, y, C.x0, C.x1, C.d0, C.d1, 30, C.z, {
    front: fieldstone(0),
    side: fieldstone(1),
    top: (s, t) => (s > 2 && s < 8 && t > 2 && t < 6 ? 200 : STONE[4]),
  });

  // Plinth and walls.
  box(r, x, y, -W, W, 0, D, 0, plinth, {
    front: fieldstone(0),
    side: fieldstone(1),
  });
  // Under the eaves the wall is in the roof's shadow.
  const eaveShade =
    (m: Mat, depth = 4): Mat =>
    (s, t, fu, fv) => {
      const n = m(s, t, fu, fv);
      return t > wall - plinth - depth && n >= 0
        ? n === WOOD[3]
          ? WOOD[1]
          : n === WOOD[2]
            ? WOOD[1]
            : WOOD[0]
        : n;
    };
  box(r, x, y, -W, W, 0, D, plinth, wall, {
    side: eaveShade(
      logs(1, (s) => s < 4),
      3,
    ),
    front: eaveShade(
      logs(0, (s) => s > W * 2 - 3),
      4,
    ),
  });
  // The gable end above the side wall: upright boards with a small vent.
  face(
    r,
    P(W, 0, wall),
    P(W, D, wall),
    P(W, 0, top),
    (s, t) => {
      const ap = Math.abs(s - ridgeD),
        vent = ap < 3 && t > rise - 13 && t < rise - 7;
      if (vent) return ap > 2 || t < rise - 12 || t > rise - 8 ? WOOD[0] : 200;
      if (t < 3) return WOOD[0]; // shadow under the eave line
      return s % 7 < 1.2 ? WOOD[0] : s % 7 < 2.6 ? WOOD[2] : WOOD[1];
    },
    D,
    rise,
    (fu, fv) => fv <= 1 - Math.abs(fu - 0.5) * 2,
  );

  // Door: a recessed opening with a frame, a plank leaf and a lintel shadow.
  const Dd = A.door;
  face(
    r,
    P(Dd.x0 - 2, -0.5, plinth),
    P(Dd.x1 + 2, -0.5, plinth),
    P(Dd.x0 - 2, -0.5, Dd.z1 + 2),
    (s, t) => {
      const w = Dd.x1 - Dd.x0 + 4,
        h = Dd.z1 + 2 - plinth;
      if (s < 2 || s > w - 2 || t > h - 2)
        return s < 1 || t > h - 1 ? WOOD[3] : WOOD[2];
      const u = s - 2;
      if (u < 1.2 || t > h - 4) return WOOD[0]; // recess shade
      if (Math.abs(u - (w - 4) * 0.78) < 0.8 && Math.abs(t - h * 0.45) < 0.8)
        return 245;
      return Math.floor(u / 3.3) % 2 ? DOOR[0] : DOOR[1];
    },
    Dd.x1 - Dd.x0 + 4,
    Dd.z1 + 2 - plinth,
  );

  // Window: frame, cross bars, a sky reflection, a sill that sticks out,
  // and a flower box below it.
  const Wn = A.window;
  face(
    r,
    P(Wn.x0, -0.5, Wn.z0),
    P(Wn.x1, -0.5, Wn.z0),
    P(Wn.x0, -0.5, Wn.z1),
    (s, t) => {
      const w = Wn.x1 - Wn.x0,
        h = Wn.z1 - Wn.z0;
      if (s < 2 || s > w - 2 || t < 2 || t > h - 2)
        return s < 1 || t > h - 1 ? WOOD[3] : WOOD[2];
      if (Math.abs(s - w / 2) < 0.8 || Math.abs(t - h / 2) < 0.6)
        return WOOD[2];
      if (s < 3 || t > h - 3) return 200; // the frame's shadow in the recess
      const glint = s - 2 - (h - t) * 0.7;
      return glint > 2 && glint < 4.5 ? GLASS[1] : GLASS[0];
    },
    Wn.x1 - Wn.x0,
    Wn.z1 - Wn.z0,
  );
  for (const sx of [Wn.x0 - 6, Wn.x1 + 1])
    box(r, x, y, sx, sx + 5, -1, 0, Wn.z0, Wn.z1, {
      front: (s, t) =>
        t < 1 || t > Wn.z1 - Wn.z0 - 1 || s < 0.8
          ? 4
          : Math.floor(t) % 3 === 0
            ? 4
            : 5,
      side: solid(4),
    });
  box(r, x, y, Wn.x0 - 1, Wn.x1 + 1, -2, 0, Wn.z0 - 2, Wn.z0, {
    front: solid(WOOD[1]),
    top: solid(WOOD[3]),
    side: solid(WOOD[0]),
  });
  box(r, x, y, Wn.x0 - 1, Wn.x1 + 1, -4, -1, Wn.z0 - 7, Wn.z0 - 3, {
    front: plank(0),
    top: (s) => {
      const f = Math.floor(s / 3);
      return hash(f, 3) > 0.45 ? [246, 245, 244, 25][f % 4] : 215;
    },
    side: plank(1),
  });

  // Porch: deck, posts, rails, then its roof.
  const Pr = A.porch;
  box(r, x, y, Pr.x0, Pr.x1, Pr.d, 0, 0, Pr.z, {
    front: (s, t) =>
      t > Pr.z - 2
        ? WOOD[2]
        : t > Pr.z - 3
          ? WOOD[0]
          : s % 4 < 1.4
            ? 200
            : WOOD[0],
    side: (s, t) => (t > Pr.z - 2 ? WOOD[1] : WOOD[0]),
    top: (s, t) => {
      const row = Math.floor(t / 2.4);
      if (t - row * 2.4 < 0.7) return WOOD[1];
      // The porch roof's shadow falls on the back of the deck.
      const shaded = t > -Pr.d - 7;
      return shaded
        ? WOOD[1]
        : hash(Math.floor((s + row * 7) / 16), row) > 0.5
          ? WOOD[3]
          : WOOD[2];
    },
  });
  const postAt = [Pr.x0 + 1, 7, 29, Pr.x1 - 3];
  const roofLow = Pr.z + 14;
  for (const px of postAt)
    box(r, x, y, px, px + 2, Pr.d + 1, Pr.d + 3, Pr.z, roofLow, {
      front: (s) => (s < 1 ? WOOD[3] : WOOD[2]),
      side: solid(WOOD[0]),
    });
  // Rails between the posts, leaving the opening at the steps.
  for (const [a, b] of [
    [Pr.x0 + 3, 7],
    [31, Pr.x1 - 3],
  ]) {
    box(r, x, y, a, b, Pr.d + 1.5, Pr.d + 2.5, Pr.z + 10, Pr.z + 12, {
      front: (s, t) => (t > 1 ? WOOD[3] : WOOD[1]),
      top: solid(WOOD[3]),
    });
    for (let u = a + 2; u < b - 1; u += 4)
      box(r, x, y, u, u + 1, Pr.d + 1.5, Pr.d + 2.5, Pr.z, Pr.z + 10, {
        front: solid(hash(u, 4) > 0.5 ? WOOD[2] : WOOD[1]),
      });
  }
  // Steps down from the porch: treads lit, risers in shade.
  const sx0 = Dd.x0 - 3,
    sx1 = Dd.x1 + 3;
  box(r, x, y, sx0, sx1, Pr.d - 4, Pr.d, 0, 4, {
    front: (s, t) => (t > 3 ? WOOD[2] : WOOD[1]),
    side: solid(WOOD[0]),
    top: (s, t) => (t > 3 ? WOOD[1] : s % 7 < 0.9 ? WOOD[1] : WOOD[3]),
  });
  box(r, x, y, sx0, sx1, Pr.d - 8, Pr.d - 4, 0, 2, {
    front: solid(WOOD[1]),
    side: solid(WOOD[0]),
    top: (s, t) => (t > 3 ? WOOD[1] : s % 7 < 0.9 ? WOOD[1] : WOOD[3]),
  });
  // A small shingled hood on brackets over the door, and a lantern.
  face(
    r,
    P(Dd.x0 - 4, -7, Dd.z1 + 1),
    P(Dd.x1 + 4, -7, Dd.z1 + 1),
    P(Dd.x0 - 4, 0, Dd.z1 + 4),
    shingles(Dd.x1 - Dd.x0 + 8, 7.6, 3),
    Dd.x1 - Dd.x0 + 8,
    7.6,
  );
  box(r, x, y, Dd.x0 - 4, Dd.x1 + 4, -7.5, -7, Dd.z1 - 1, Dd.z1 + 1, {
    front: (s, t) => (t > 1 ? WOOD[2] : WOOD[1]),
    side: solid(WOOD[0]),
  });
  for (const bxp of [Dd.x0 - 3, Dd.x1 + 2])
    box(r, x, y, bxp, bxp + 1, -6, 0, Dd.z1 - 4, Dd.z1 - 1, {
      front: solid(WOOD[1]),
      side: solid(WOOD[0]),
    });
  box(r, x, y, Dd.x1 + 4, Dd.x1 + 7, -3, -1, 20, 26, {
    front: (s, t) => (t < 1 || t > 5 ? 357 : s > 0.8 && s < 2.2 ? 245 : 357),
    side: solid(358),
    top: solid(359),
  });

  // Main roof: the front slope, its fascia, and the barge boards.
  const sw = W + A.side;
  const e0 = P(-sw, -over, wall),
    e1 = P(sw, -over, wall),
    rg = P(-sw, ridgeD, top);
  const lv = Math.hypot(ridgeD + over, rise);
  face(r, e0, e1, rg, shingles(sw * 2, lv), sw * 2, lv);
  box(r, x, y, -sw, sw, -over - 0.5, -over, wall - 3, wall, {
    front: (s, t) => (t > 2 ? WOOD[2] : WOOD[1]),
  });
  // Barge boards down both rakes of the gable end, with thickness.
  face(
    r,
    P(sw, -over, wall - 3),
    P(sw, ridgeD, top - 3),
    P(sw, -over, wall),
    (s, t) => (t > 2 ? WOOD[2] : WOOD[1]),
    lv,
    3,
  );
  face(
    r,
    P(sw, ridgeD, top - 3),
    P(sw, D + 3, wall - 3),
    P(sw, ridgeD, top),
    (s, t) => (t > 2 ? WOOD[1] : WOOD[0]),
    lv,
    3,
  );
  // A shed dormer with a little window breaks up the long roof: its front,
  // its shaded right cheek down to the main roof, and its own slope.
  const dm = DORMER,
    roofZ = (d: number) => wall + ((d + over) * rise) / (ridgeD + over),
    dmTop = (d: number) => dm.z1 + ((d - dm.d) * 3) / 14;
  face(
    r,
    P(dm.x1, dm.d, dm.z0),
    P(dm.x1, dm.d + 14, dm.z0),
    P(dm.x1, dm.d, dm.z1 + 3),
    () => WOOD[1],
    14,
    dm.z1 + 3 - dm.z0,
    (fu, fv) => {
      const d = dm.d + fu * 14,
        z = dm.z0 + fv * (dm.z1 + 3 - dm.z0);
      return z >= roofZ(d) && z <= dmTop(d);
    },
  );
  face(
    r,
    P(dm.x0, dm.d, dm.z0),
    P(dm.x1, dm.d, dm.z0),
    P(dm.x0, dm.d, dm.z1),
    (s, t) => {
      const w = dm.x1 - dm.x0,
        h = dm.z1 - dm.z0,
        wx = Math.abs(s - w / 2);
      if (wx < 4 && t > 2 && t < h - 2) {
        if (wx > 3 || t < 3 || t > h - 3) return WOOD[3];
        if (Math.abs(s - w / 2) < 0.6) return WOOD[2];
        return s - w / 2 - (t - 3) * 0.6 > 0 ? GLASS[1] : GLASS[0];
      }
      if (t > h - 2) return WOOD[0]; // under its eave
      return s % 4 < 1 ? WOOD[0] : WOOD[2];
    },
    dm.x1 - dm.x0,
    dm.z1 - dm.z0,
    (fu, fv) => dm.z0 + fv * (dm.z1 - dm.z0) >= roofZ(dm.d) - 1,
  );
  face(
    r,
    P(dm.x0 - 2, dm.d - 2, dm.z1),
    P(dm.x1 + 2, dm.d - 2, dm.z1),
    P(dm.x0 - 2, dm.d + 14, dmTop(dm.d + 14)),
    shingles(dm.x1 - dm.x0 + 4, 16, 3),
    dm.x1 - dm.x0 + 4,
    16,
  );
  box(r, x, y, dm.x0 - 2, dm.x1 + 2, dm.d - 2.5, dm.d - 2, dm.z1 - 2, dm.z1, {
    front: (s, t) => (t > 1 ? WOOD[2] : WOOD[1]),
    side: solid(WOOD[0]),
  });
}

/** Front-slope roof mask for snow: 0 at the ridge, 1 at the eave, or -1. */
export function farmRoofA(u: number, v: number) {
  const { W, D, wall, rise, over } = A;
  const P = (px: number, d: number, z: number) => at(0, 0, px, d, z);
  const C = A.chimney,
    cl = P(C.x0, C.d0, C.z),
    cr = P(C.x1, C.d0, 0);
  if (
    u >= cl[0] - 1 &&
    u <= cr[0] + 3 &&
    v <= P(0, D / 2, wall + rise)[1] + 2 &&
    v >= cl[1] - 2
  )
    return -1;
  const q = (a: V, b: V, c: V) => onFace(a, b, c, u + 0.5, v + 0.5);
  // The dormer: snow on its slope, none on its window face.
  const dm = DORMER;
  const dtop = q(
    P(dm.x0 - 2, dm.d - 2, dm.z1),
    P(dm.x1 + 2, dm.d - 2, dm.z1),
    P(dm.x0 - 2, dm.d + 14, dm.z1 + 3),
  );
  if (dtop) return 0.15 + (1 - dtop[1]) * 0.3;
  const df = q(
    P(dm.x0, dm.d, dm.z0),
    P(dm.x1 + 1, dm.d, dm.z0),
    P(dm.x0, dm.d, dm.z1),
  );
  if (df) return -1;
  const sw = W + A.side;
  const main = q(
    P(-sw, -over, wall),
    P(sw, -over, wall),
    P(-sw, D / 2, wall + rise),
  );
  if (main) return 1 - main[1];
  // The hood over the door.
  const Dd = A.door;
  const hood = q(
    P(Dd.x0 - 4, -7, Dd.z1 + 1),
    P(Dd.x1 + 4, -7, Dd.z1 + 1),
    P(Dd.x0 - 4, 0, Dd.z1 + 4),
  );
  if (hood) return 0.5 + (1 - hood[1]) * 0.5;
  return -1;
}

/** Where the walls stand on the ground: one thin row per screen line. */
export function farmFootprintA(x: number, y: number) {
  const { W, D } = A,
    rows: { x0: number; x1: number; y0: number; y1: number }[] = [];
  for (let d = 0; d < D; d += 2) {
    const [sx, sy] = at(x, y, -W, d, 0);
    rows.push({
      x0: sx,
      x1: sx + W * 2,
      y0: Math.floor(sy) - 1,
      y1: Math.floor(sy) + 1,
    });
  }
  return rows;
}
