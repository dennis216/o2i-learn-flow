// The farmhouse built as a solid (see islandBuild.ts): a fieldstone plinth,
// log walls whose courses wrap round the corner, a deep shingled gable roof
// with real eaves and a barge board on its gable end, a stone chimney, a
// covered plank porch on posts, wooden steps with treads and risers, a
// recessed door and windows, and a woodpile. (x, y) is the middle of the
// foot of the front wall.

import { DEPTH } from './islandSolid.ts';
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
import {
  clapboard,
  shingleRoof,
  stones,
  underEaves,
} from './islandMaterials.ts';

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

export const A = {
  W: 46, // half width of the walls
  D: 34, // depth of the walls, front to back
  plinth: 5,
  wall: 32, // eave height
  rise: 26, // main ridge above the eaves
  over: 6, // eave overhang at the front and back
  side: 4, // eave overhang at the gable ends
  /** The front-facing gable over the door: its span and peak. */
  gable: { x0: 0, x1: 34, z: 50, back: 14 },
  porch: { x0: 2, x1: 32, d: -12, z: 4 },
  door: { x0: 10, x1: 24, z1: 30 },
  window: { x0: -36, x1: -16, z0: 13, z1: 28 },
  chimney: { x0: -30, x1: -21, d0: 16, d1: 24, z: 72 },
};

const ROOF5 = [387, 388, 389, 390, 391],
  DEEP = 392,
  WALL4 = [235, 236, 237, 238],
  TRIM = [236, 237, 238],
  MOSS = 215;

/** The faces of every roof plane of A, for drawing and for the snow mask. */
function roofFacesA(P: (x: number, d: number, z: number) => V) {
  const { W, D, wall, rise, over, side, gable: G } = A,
    sw = W + side,
    rd = D / 2,
    gm = (G.x0 + G.x1) / 2,
    gx0 = G.x0 - 3,
    gx1 = G.x1 + 3;
  return {
    main: [
      P(-sw, -over, wall),
      P(sw, -over, wall),
      P(-sw, rd, wall + rise),
    ] as [V, V, V],
    // The cross gable's two slopes run back from its front rakes.
    gl: [
      P(gx0, -over, wall - 2),
      P(gx0, G.back, wall - 2),
      P(gm, -over, G.z + 2),
    ] as [V, V, V],
    gr: [
      P(gm, -over, G.z + 2),
      P(gm, G.back, G.z + 2),
      P(gx1, -over, wall - 2),
    ] as [V, V, V],
  };
}

export function farmhouseA(r: Paint, x: number, y: number) {
  const {
      W,
      D,
      plinth,
      wall,
      rise,
      over,
      side,
      gable: G,
      porch: Pr,
      door: Dd,
      window: Wn,
    } = A,
    P = (px: number, d: number, z: number) => at(x, y, px, d, z),
    sw = W + side,
    top = wall + rise,
    rd = D / 2,
    gm = (G.x0 + G.x1) / 2;
  castShadow(r, x, y, [
    [-W, 0, 0],
    [W, 0, 0],
    [W, D, 0],
    [-W, D, 0],
    [sw, -over, wall],
    [sw, D + over, wall],
    [sw, rd, top],
    [-sw, rd, top],
  ]);
  // Woodpile against the left wall: split logs, end grain out, a chopping
  // block with an axe in it.
  box(r, x, y, -W - 15, -W - 1, 6, 20, 0, 15, {
    front: (s, t) => {
      const row = Math.floor(t / 4),
        col = Math.floor((s + (row % 2) * 2) / 4),
        cx = (s + (row % 2) * 2) % 4,
        cy = t % 4;
      if (cx < 0.6 || cy < 0.6) return 218;
      const ring = Math.hypot(cx - 2, cy - 2);
      return ring < 0.8 ? 236 : hash(col, row) > 0.5 ? 238 : 237;
    },
    top: (s) => (s % 3 < 1 ? 219 : 220),
    side: () => 219,
  });
  box(r, x, y, -W - 13, -W - 6, -6, -1, 0, 5, {
    front: (s, t) => (t > 3.6 ? 238 : s % 2 < 1 ? 220 : 219),
    top: (s, t) => (Math.hypot(s - 3.5, t - 2.5) < 1.2 ? 236 : 237),
    side: () => 218,
  });
  box(r, x, y, -W - 10, -W - 9, -4, -3, 5, 12, {
    front: () => 236,
    side: () => 235,
  });
  box(r, x, y, -W - 12, -W - 8, -4.5, -3, 10, 12, {
    front: () => 358,
    side: () => 357,
  });
  // Chimney first: the roof hides its foot.
  const C = A.chimney;
  box(r, x, y, C.x0, C.x1, C.d0, C.d1, 0, C.z, {
    front: stones([352, 353, 354, 355, 356], 352, { cw: 5, ch: 3, seed: 4 }),
    side: stones([352, 352, 353, 354, 355], 352, {
      cw: 5,
      ch: 3,
      seed: 5,
      shade: 1,
    }),
    top: (s, t) =>
      s > 1.5 && s < C.x1 - C.x0 - 1.5 && t > 1.5 && t < C.d1 - C.d0 - 1.5
        ? 200
        : 356,
  });
  box(r, x, y, C.x0 - 1, C.x1 + 1, C.d0 - 1, C.d1 + 1, C.z - 2, C.z, {
    front: () => 355,
    side: () => 353,
    top: () => 356,
  });
  // Plinth and walls; the eaves' shadow darkens the top of the walls.
  box(r, x, y, -W, W, 0, D, 0, plinth, {
    front: stones([352, 353, 354, 355, 356], 352, { cw: 7, ch: 3, seed: 1 }),
    side: stones([352, 352, 353, 354, 355], 352, {
      cw: 7,
      ch: 3,
      seed: 2,
      shade: 1,
    }),
  });
  const wallH = wall - plinth,
    boards = clapboard(WALL4, 3),
    boardsDark = clapboard(WALL4, 5, 1);
  box(r, x, y, -W, W, 0, D, plinth, wall, {
    front: underEaves(
      (s, t, fu, fv) =>
        s < 2 || s > W * 2 - 2
          ? s < 1 || s > W * 2 - 1
            ? TRIM[0]
            : TRIM[2]
          : boards(s, t, fu, fv),
      wallH,
      5,
      [DEEP, 235],
    ),
    side: underEaves(boardsDark, wallH, 4, [DEEP, DEEP]),
  });
  // The front gable wall over the door, boarded vertically.
  face(
    r,
    P(G.x0, 0, wall),
    P(G.x1, 0, wall),
    P(G.x0, 0, G.z),
    (s, t) => {
      const cx = s - (G.x1 - G.x0) / 2;
      // A round vent window in the gable.
      const rr = Math.hypot(cx, t - 9);
      if (rr < 3.2) return rr < 2.2 ? (cx + (t - 9) > 0.5 ? 248 : 249) : 236;
      if (
        t >
        G.z - wall - 5 - Math.abs(cx) * ((G.z - wall) / ((G.x1 - G.x0) / 2))
      )
        return 234;
      const k = s % 4;
      return k < 1 ? 235 : k < 2 ? 238 : 237;
    },
    G.x1 - G.x0,
    G.z - wall,
    (fu, fv) => fv <= 1 - Math.abs(fu - 0.5) * 2,
  );
  // Door: a frame, a recessed plank leaf, the recess shading its top and
  // left, an iron latch.
  const dw = Dd.x1 - Dd.x0,
    dh = Dd.z1 - plinth;
  face(
    r,
    P(Dd.x0 - 2, -0.5, plinth),
    P(Dd.x1 + 2, -0.5, plinth),
    P(Dd.x0 - 2, -0.5, Dd.z1 + 2),
    (s, t) => {
      const u = s - 2,
        v = t;
      if (u < 0 || u >= dw || v >= dh)
        return u < -1 || u > dw || v > dh + 1 ? 238 : 236;
      if (v > dh - 2 || u < 1) return DEEP;
      if (Math.abs(u - dw + 3) < 0.8 && Math.abs(v - dh * 0.45) < 1.2)
        return 357;
      const plank = Math.floor((u - 1) / 3);
      return (u - 1) % 3 < 0.8 ? 231 : hash(plank, 2) > 0.5 ? 268 : 267;
    },
    dw + 4,
    dh + 2,
  );
  // Window: a pale frame with a deep recess, four panes, sky glints, a sill,
  // green shutters and a flower box.
  const ww = Wn.x1 - Wn.x0,
    wh = Wn.z1 - Wn.z0;
  face(
    r,
    P(Wn.x0, -0.5, Wn.z0),
    P(Wn.x1, -0.5, Wn.z0),
    P(Wn.x0, -0.5, Wn.z1),
    (s, t) => {
      if (s < 1.5 || s > ww - 1.5 || t < 1.5 || t > wh - 1.5)
        return s < 0.8 || t > wh - 0.8 ? 237 : 238;
      if (Math.abs(s - ww / 2) < 0.7 || Math.abs(t - wh / 2) < 0.6) return 237;
      if (t > wh - 3 || s < 2.6) return DEEP;
      const g = s - (wh - t) * 0.8;
      return g > 3 && g < 5.5 ? 249 : 248;
    },
    ww,
    wh,
  );
  for (const sx of [Wn.x0 - 6, Wn.x1 + 1])
    box(r, x, y, sx, sx + 5, -1.5, 0, Wn.z0, Wn.z1, {
      front: (s, t) => (Math.floor(t) % 3 === 0 ? 4 : s < 1 ? 4 : 5),
      side: () => 4,
    });
  box(r, x, y, Wn.x0 - 1, Wn.x1 + 1, -2, 0, Wn.z0 - 2, Wn.z0, {
    front: () => 237,
    top: () => 238,
    side: () => 236,
  });
  box(r, x, y, Wn.x0, Wn.x1, -5, -2, Wn.z0 - 7, Wn.z0 - 2, {
    front: (s, t) => (t > 3.5 ? 237 : s % 4 < 1 ? 235 : 236),
    top: (s) => [246, 214, 245, 215, 247, 214][Math.floor(s / 2) % 6],
    side: () => 235,
  });
  // A lantern beside the door.
  box(r, x, y, Dd.x1 + 4, Dd.x1 + 7, -2, 0, 20, 25, {
    front: (s, t) => (t > 1 && t < 4 && s > 0.8 && s < 2.2 ? 245 : 357),
    side: () => 357,
  });
  // The porch deck, a step, posts with caps, potted plants by the step.
  box(r, x, y, Pr.x0, Pr.x1, Pr.d, 0, 0, Pr.z, {
    front: (s, t) => (t > Pr.z - 1.5 ? 237 : t < 1.2 ? DEEP : 236),
    side: () => 235,
    top: (s, t, fu, fv) => {
      // Boards run across; the house shades the back of the deck.
      if (fv > 0.8) return 235;
      const row = Math.floor(t / 2.6);
      if (t - row * 2.6 < 0.7) return 236;
      return hash(Math.floor((s + row * 13) / 17), row) > 0.7 ? 238 : 237;
    },
  });
  box(r, x, y, Dd.x0 - 2, Dd.x1 + 2, Pr.d - 4, Pr.d, 0, 2, {
    front: () => 235,
    side: () => 234,
    top: (s) => (s % 5 < 0.8 ? 236 : 238),
  });
  for (const px of [Pr.x0, Pr.x1 - 2]) {
    box(r, x, y, px, px + 2, Pr.d, Pr.d + 2, Pr.z, Pr.z + 9, {
      front: () => 237,
      side: () => 235,
    });
    box(
      r,
      x,
      y,
      px - 0.5,
      px + 2.5,
      Pr.d - 0.5,
      Pr.d + 2.5,
      Pr.z + 9,
      Pr.z + 10.5,
      {
        front: () => 238,
        top: () => 238,
        side: () => 236,
      },
    );
  }
  for (const [px, n] of [
    [Dd.x0 - 9, 246],
    [Dd.x1 + 4, 247],
  ] as const) {
    box(r, x, y, px, px + 5, Pr.d - 7, Pr.d - 3, 0, 4, {
      front: (s, t) => (t > 3 ? 345 : 344),
      side: () => 343,
      top: () => DEEP,
    });
    box(r, x, y, px - 1, px + 6, Pr.d - 6, Pr.d - 4, 4, 8, {
      front: (s, t) => ((s + t) % 3 < 1 ? n : t > 2 ? 216 : 214),
      top: (s) => (s % 2 ? 216 : n),
    });
  }
  // A rain barrel at the right corner.
  box(r, x, y, W + 2, W + 10, 2, 10, 0, 11, {
    front: (s, t) => (t % 5 < 1 ? 357 : s < 2 ? 236 : s > 6 ? 235 : 237),
    side: () => 235,
    top: (s, t) =>
      s > 1 && s < 7 && t > 1 && t < 7 ? (s % 3 < 1 ? 236 : 237) : 235,
  });
  // Main roof: the front slope, the eave board under it, the rakes.
  const F = roofFacesA(P),
    lvMain = Math.abs(F.main[2][1] - F.main[0][1]);
  face(
    r,
    F.main[0],
    F.main[1],
    F.main[2],
    shingleRoof(ROOF5, { moss: MOSS, seed: 1 }),
    sw * 2,
    lvMain,
  );
  box(r, x, y, -sw, sw, -over - 1, -over, wall - 3, wall, {
    front: (s, t) => (t > 2 ? 237 : t > 1 ? 236 : 234),
    side: () => 234,
  });
  // The cross gable: its two slopes, the boards along its rakes.
  const lvG = Math.abs(F.gl[2][1] - F.gl[0][1]),
    glMat = shingleRoof(ROOF5, { moss: MOSS, seed: 7 }),
    grMat = shingleRoof(ROOF5, { moss: MOSS, seed: 9, shade: 1 });
  face(
    r,
    F.gl[0],
    F.gl[1],
    F.gl[2],
    // Courses run along the rakes, as on the reference houses.
    (s, t, fu, fv) => glMat(t, s, fu, Math.min(0.9, fv)),
    (G.back + over) * DEPTH,
    lvG,
  );
  face(
    r,
    F.gr[0],
    F.gr[1],
    F.gr[2],
    (s, t, fu, fv) => grMat(lvG - t, s, fu, Math.min(0.9, 1 - fv)),
    (G.back + over) * DEPTH,
    lvG,
  );
  for (let i = 0; i <= 24; i++) {
    const f = i / 24,
      [lx, ly] = P(
        G.x0 - 3 + (gm - G.x0 + 3) * f,
        -over - 0.5,
        wall - 2 + (G.z + 2 - wall + 2) * f,
      ),
      [rx, ry] = P(
        gm + (G.x1 + 3 - gm) * f,
        -over - 0.5,
        G.z + 2 - (G.z + 2 - wall + 2) * f,
      );
    r(Math.round(lx), Math.round(ly), 2, 3, i % 2 ? 237 : 238);
    r(Math.round(rx), Math.round(ry), 2, 3, i % 2 ? 236 : 237);
  }
  r(
    Math.round(P(gm, -over, G.z + 2)[0]) - 1,
    Math.round(P(gm, -over, G.z + 2)[1]) - 2,
    3,
    3,
    238,
  );
}

/** Roof mask for snow: 0 at a ridge … 1 at an eave, -1 where none lies. */
export function farmRoofA(u: number, v: number) {
  const P = (px: number, d: number, z: number) => at(0, 0, px, d, z),
    q = (a: V, b: V, c: V) => onFace(a, b, c, u + 0.5, v + 0.5),
    C = A.chimney;
  if (
    q(
      P(C.x0 - 1, C.d0, A.wall),
      P(C.x1 + 1, C.d0, A.wall),
      P(C.x0 - 1, C.d0, C.z + 2),
    )
  )
    return -1;
  const F = roofFacesA(P);
  const gl = q(...F.gl);
  if (gl) return 1 - gl[1];
  const gr = q(...F.gr);
  if (gr) return gr[1];
  const main = q(...F.main);
  if (main) return 1 - main[1];
  return -1;
}

/** Where the walls (and the woodpile and barrel) stand: thin rows. */
export function farmFootprintA(x: number, y: number) {
  const { W, D } = A,
    rows: { x0: number; x1: number; y0: number; y1: number }[] = [];
  const add = (x0: number, x1: number, d0: number, d1: number) => {
    for (let d = d0; d < d1; d += 2) {
      const [sx, sy] = at(x, y, x0, d, 0);
      rows.push({
        x0: sx,
        x1: sx + x1 - x0,
        y0: Math.floor(sy) - 1,
        y1: Math.floor(sy) + 1,
      });
    }
  };
  add(-W, W, 0, D);
  add(-W - 15, -W, 6, 20);
  add(W + 2, W + 10, 2, 10);
  return rows;
}

/** Where things on the house are on screen, relative to its foot. */
export function farmAnchorsA() {
  const P = (px: number, d: number, z: number) => at(0, 0, px, d, z),
    {
      wall,
      rise,
      over,
      door: Dd,
      window: Wn,
      chimney: C,
      gable: G,
      porch: Pr,
      D,
    } = A;
  const [cx, cy] = P((C.x0 + C.x1) / 2, (C.d0 + C.d1) / 2, C.z);
  return {
    door: (Dd.x0 + Dd.x1) / 2,
    doorTop: -Dd.z1,
    doorWidth: Dd.x1 - Dd.x0,
    doorHeight: Dd.z1 - A.plinth,
    window: {
      x: Wn.x0 + 2,
      y: -Wn.z1 + 2,
      w: Wn.x1 - Wn.x0 - 4,
      h: Wn.z1 - Wn.z0 - 4,
    },
    gableWindow: { x: (G.x0 + G.x1) / 2 - 2, y: -wall - 11, w: 4, h: 4 },
    chimney: { x: Math.round(cx), y: Math.round(cy) },
    peak: Math.round(P(0, D / 2, wall + rise)[1]),
    eave: Math.round(P(0, -over, wall)[1]),
    steps: { x: (Dd.x0 + Dd.x1) / 2, y: Math.round(P(0, Pr.d - 4, 0)[1]) },
  };
}
