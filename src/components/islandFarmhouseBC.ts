// Farmhouses B and C, built as solids with the same kit and rules as
// farmhouse A (islandFarmhouse.ts) and the lighthouse.
//   B: stone and timber: a fieldstone ground storey, a timber-framed
//      upper storey with lime plaster, a steep slate roof and an outside
//      stone chimney on the gable end.
//   C: the bigger, upgraded farmhouse: a sage-boarded main block under a
//      front-facing gable, a lower board-and-batten kitchen wing with its
//      own roof and brick chimney, a plank deck with a gabled entry porch.
// (x, y) is the middle of the foot of the front wall.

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
import { fieldstone, logs, shingles, solid } from './islandFarmhouse.ts';

type Paint = (x: number, y: number, w: number, h: number, n: number) => void;
type Foot = { x0: number; x1: number; y0: number; y1: number };

const WOOD = [235, 236, 237, 238],
  TIMBER = [369, 370, 371],
  PLASTER = [377, 378, 379],
  SLATE = [372, 373, 374, 375, 376],
  SHAKE = [380, 381, 382, 383],
  SAGE = [384, 385, 386],
  WHITE = [348, 349, 350, 351],
  BRICK = [342, 343, 344, 345],
  STONE = [352, 353, 354, 355, 356],
  GLASS = [248, 249];
void logs;

/** A window: frame, mullions, a glint, a shadowed recess, a sill. */
function windowMat(w: number, h: number, frame = WOOD, panes = 2): Mat {
  return (s, t) => {
    if (s < 1.5 || s > w - 1.5 || t < 1.5 || t > h - 1.5)
      return s < 1 || t > h - 1 ? frame[frame.length - 1] : frame[1];
    if (panes > 1 && Math.abs(s - w / 2) < 0.6) return frame[1];
    if (Math.abs(t - h / 2) < 0.5) return frame[1];
    if (s < 2.5 || t > h - 2.5) return 200;
    const g = s - 2 - (h - t) * 0.7;
    return g > 1.5 && g < 4 ? GLASS[1] : GLASS[0];
  };
}

/** A plank door in a frame, with a recess shadow and a handle. */
function doorMat(w: number, h: number, leaf: number[], frame: number[]): Mat {
  return (s, t) => {
    if (s < 1.5 || s > w - 1.5 || t > h - 1.5)
      return s < 1 || t > h - 1 ? frame[frame.length - 1] : frame[1];
    if (s < 2.6 || t > h - 3) return WOOD[0];
    if (Math.abs(s - w * 0.78) < 0.7 && Math.abs(t - h * 0.45) < 0.7)
      return 245;
    return Math.floor((s - 1.5) / 3) % 2 ? leaf[0] : leaf[1];
  };
}

/** Footprint rows of a box on the ground. */
function footRows(
  x: number,
  y: number,
  x0: number,
  x1: number,
  d0: number,
  d1: number,
) {
  const rows: Foot[] = [];
  for (let d = d0; d < d1; d += 2) {
    const [sx, sy] = at(x, y, x0, d, 0);
    rows.push({
      x0: sx,
      x1: sx + x1 - x0,
      y0: Math.floor(sy) - 1,
      y1: Math.floor(sy) + 1,
    });
  }
  return rows;
}

// ---------------------------------------------------------------- B

export const B = {
  W: 46,
  D: 44,
  stone: 16,
  wall: 34,
  rise: 30,
  over: 5,
  side: 3,
};

/** Timber frame with lime plaster panels; dark is 1 on the shaded side. */
function halfTimber(len: number, h: number, dark: number, braces = true): Mat {
  return (s, t) => {
    const T = TIMBER,
      P = PLASTER;
    if (t < 2 || t > h - 2) return t < 1 || t > h - 1 ? T[0] : T[1];
    const bay = 12,
      k = s % bay,
      i = Math.floor(s / bay);
    if (k < 2 || s > len - 2) return k < 1 ? T[0] : T[1];
    if (braces && i % 2 === 0) {
      const diag = Math.abs((k - 2) * ((h - 4) / (bay - 2)) - (t - 2));
      if (diag < 1.3) return T[1];
    }
    const blot = hash(Math.floor(s / 3), Math.floor(t / 3));
    return P[Math.max(0, (blot > 0.85 ? 2 : 1) - dark)];
  };
}

export function farmhouseB(r: Paint, x: number, y: number) {
  const { W, D, stone, wall, rise, over, side } = B,
    P = (px: number, d: number, z: number) => at(x, y, px, d, z),
    top = wall + rise,
    rd = D / 2,
    sw = W + side,
    lv = Math.hypot(rd + over, rise);
  castShadow(r, x, y, [
    [-W, 0, 0],
    [W, 0, 0],
    [W, D, 0],
    [-W, D, 0],
    [sw, -over, wall],
    [sw, D + over, wall],
    [sw, rd, top],
    [W + 8, 26, 80],
  ]);
  // Ground storey in fieldstone, upper storey timber-framed.
  box(r, x, y, -W, W, 0, D, 0, stone, {
    front: fieldstone(0),
    side: fieldstone(1),
  });
  box(r, x, y, -W, W, 0, D, stone, wall, {
    front: halfTimber(W * 2, wall - stone, 0),
    side: halfTimber(D, wall - stone, 1, false),
  });
  // The gable end: plaster with a king post and a small window.
  face(
    r,
    P(W, 0, wall),
    P(W, D, wall),
    P(W, 0, top),
    (s, t) => {
      if (Math.abs(s - rd) < 1.2) return TIMBER[1];
      if (Math.abs(s - rd) < 4 && t > 10 && t < 18)
        return s - rd > 2.5 || t < 11 || t > 17 ? TIMBER[0] : GLASS[0];
      if (t < 2) return TIMBER[0];
      return hash(Math.floor(s / 3), Math.floor(t / 3)) > 0.85
        ? PLASTER[1]
        : PLASTER[0];
    },
    D,
    rise,
    (fu, fv) => fv <= 1 - Math.abs(fu - 0.5) * 2,
  );
  // The eaves shade the top of the wall.
  for (let u = -W; u < W; u++)
    r(Math.round(P(u, 0, wall)[0]), Math.round(P(u, 0, wall)[1]), 1, 2, 227);
  // Door through the stone, under a heavy lintel.
  face(
    r,
    P(10, -0.5, 0),
    P(26, -0.5, 0),
    P(10, -0.5, 30),
    doorMat(16, 30, [267, 268], TIMBER),
    16,
    30,
  );
  box(r, x, y, 8, 28, -1.5, 0, 30, 33, {
    front: fieldstone(0),
    top: solid(STONE[4]),
  });
  // Windows in the timber storey, with sills; a flower pot by the door.
  for (const wx of [-37, -17]) {
    face(
      r,
      P(wx, -0.5, 19),
      P(wx + 12, -0.5, 19),
      P(wx, -0.5, 30),
      windowMat(12, 11, TIMBER),
      12,
      11,
    );
    box(r, x, y, wx - 1, wx + 13, -2, 0, 17, 19, {
      front: solid(STONE[2]),
      top: solid(STONE[4]),
      side: solid(STONE[1]),
    });
  }
  // Two stone steps.
  box(r, x, y, 8, 28, -4, 0, 0, 2, {
    front: fieldstone(0),
    top: solid(STONE[4]),
    side: fieldstone(1),
  });
  box(r, x, y, 6, 30, -8, -4, 0, 1, {
    front: solid(STONE[2]),
    top: solid(STONE[3]),
    side: solid(STONE[1]),
  });
  box(r, x, y, 31, 37, -5, -1, 0, 6, {
    front: (s, t) => (t > 4 ? BRICK[1] : BRICK[2]),
    top: (s) => (hash(s, 2) > 0.4 ? 246 : 215),
    side: solid(BRICK[0]),
  });
  // Slate roof, its fascia and barge boards.
  const slate = shingles(sw * 2, lv, 3, SLATE.slice(0, 4));
  face(
    r,
    P(-sw, -over, wall),
    P(sw, -over, wall),
    P(-sw, rd, top),
    (s, t, fu, fv) => {
      const n = slate(s, t, fu, fv);
      return n === 215 ? SLATE[4] : n;
    },
    sw * 2,
    lv,
  );
  box(r, x, y, -sw, sw, -over - 0.5, -over, wall - 2, wall, {
    front: solid(TIMBER[1]),
  });
  face(
    r,
    P(sw, -over, wall - 3),
    P(sw, rd, top - 3),
    P(sw, -over, wall),
    (s, t) => (t > 2 ? TIMBER[2] : TIMBER[0]),
    lv,
    3,
  );
  face(
    r,
    P(sw, rd, top - 3),
    P(sw, D + 3, wall - 3),
    P(sw, rd, top),
    (s, t) => (t > 2 ? TIMBER[1] : TIMBER[0]),
    lv,
    3,
  );
  // A slate hood over the door on two brackets.
  face(
    r,
    P(6, -7, 34),
    P(30, -7, 34),
    P(6, 0, 38),
    shingles(24, 8, 3, SLATE.slice(0, 4)),
    24,
    8,
  );
  for (const bxp of [7, 28])
    box(r, x, y, bxp, bxp + 1, -6, 0, 30, 34, {
      front: solid(TIMBER[1]),
      side: solid(TIMBER[0]),
    });
  // Outside chimney on the gable end, stepping in toward the top.
  box(r, x, y, W, W + 8, 16, 28, 0, 46, {
    front: fieldstone(0),
    side: fieldstone(1),
    top: solid(STONE[3]),
  });
  box(r, x, y, W + 1, W + 7, 18, 26, 46, 80, {
    front: fieldstone(0),
    side: fieldstone(1),
    top: (s, t) => (s > 1.5 && s < 4.5 && t > 1.5 && t < 6.5 ? 200 : STONE[4]),
  });
}

export function farmRoofB(u: number, v: number) {
  const { W, D, wall, rise, over, side } = B,
    P = (px: number, d: number, z: number) => at(0, 0, px, d, z),
    q = (a: V, b: V, c: V) => onFace(a, b, c, u + 0.5, v + 0.5),
    sw = W + side;
  const ch = q(P(W, 16, 46), P(W + 8, 16, 46), P(W, 16, 82));
  if (ch) return -1;
  const main = q(
    P(-sw, -over, wall),
    P(sw, -over, wall),
    P(-sw, D / 2, wall + rise),
  );
  if (main) return 1 - main[1];
  const hood = q(P(6, -7, 34), P(30, -7, 34), P(6, 0, 38));
  if (hood) return 0.6;
  return -1;
}

export const farmFootprintB = (x: number, y: number) =>
  footRows(x, y, -B.W, B.W + 8, 0, B.D);

// ---------------------------------------------------------------- C

const MAIN = { x0: -14, x1: 44, d0: 0, d1: 42, wall: 40, rise: 24, over: 4 },
  WING = { x0: -52, x1: -14, d0: 6, d1: 38, wall: 26, rise: 14, over: 4 };

/** Horizontal clapboard: each board's lower edge throws a thin shadow. */
function clapboard(ramp: number[], dark: number): Mat {
  return (s, t) => {
    const k = t % 3;
    if (k < 0.8) return ramp[0];
    return ramp[Math.max(0, (k > 2.2 ? 2 : 1) - dark)];
  };
}

/** Board and batten in weathered timber. */
function battens(dark: number): Mat {
  return (s) => {
    const k = s % 6;
    if (k < 1) return TIMBER[0];
    if (k < 2) return TIMBER[2 - dark];
    return TIMBER[1];
  };
}

/** A front-facing gable roof (ridge running back): left slope, right slope. */
function frontGable(
  r: Paint,
  P: (x: number, d: number, z: number) => V,
  x0: number,
  x1: number,
  d0: number,
  d1: number,
  eave: number,
  apex: number,
  over: number,
  ramp: number[],
  course = 3,
) {
  const mid = (x0 + x1) / 2,
    run = (x1 - x0) / 2 + over,
    lv = Math.hypot(run, apex - eave),
    len = d1 - d0 + over * 2;
  const shake = shingles(len, lv, course, ramp);
  // Left slope lit, right slope in shade; courses run along the ridge.
  face(
    r,
    P(x0 - over, d0 - over, eave - 1),
    P(x0 - over, d1 + over, eave - 1),
    P(mid, d0 - over, apex),
    shake,
    len,
    lv,
  );
  face(
    r,
    P(mid, d0 - over, apex),
    P(mid, d1 + over, apex),
    P(x1 + over, d0 - over, eave - 1),
    (s, t, fu, fv) => {
      const n = shake(s, lv - t, fu, 1 - fv);
      return n === ramp[3] ? ramp[2] : n === ramp[2] ? ramp[1] : n;
    },
    len,
    lv,
  );
  // Fascia boards along the front rakes.
  for (let i = 0; i <= 20; i++) {
    const f = i / 20,
      [lx, ly] = P(
        x0 - over + (mid - x0 + over) * f,
        d0 - over,
        eave - 1 + (apex - eave + 1) * f,
      ),
      [rx, ry] = P(
        mid + (x1 + over - mid) * f,
        d0 - over,
        apex - (apex - eave + 1) * f,
      );
    r(Math.round(lx), Math.round(ly), 2, 2, WHITE[2]);
    r(Math.round(rx), Math.round(ry), 2, 2, WHITE[1]);
  }
}

export function farmhouseC(r: Paint, x: number, y: number) {
  const P = (px: number, d: number, z: number) => at(x, y, px, d, z),
    M = MAIN,
    G = WING;
  castShadow(r, x, y, [
    [G.x0, G.d0, 0],
    [M.x1, M.d0, 0],
    [M.x1, M.d1, 0],
    [G.x0, G.d1, 0],
    [M.x1 + M.over, M.d0, M.wall],
    [M.x1 + M.over, M.d1, M.wall],
    [(M.x0 + M.x1) / 2, M.d1, M.wall + M.rise],
  ]);
  // The kitchen wing: lower, set back, board and batten, its own roof.
  box(r, x, y, G.x0, G.x1, G.d0, G.d1, 0, 4, { front: fieldstone(0) });
  box(r, x, y, G.x0, G.x1, G.d0, G.d1, 4, G.wall, { front: battens(0) });
  face(
    r,
    P(-44, G.d0 - 0.5, 10),
    P(-30, G.d0 - 0.5, 10),
    P(-44, G.d0 - 0.5, 21),
    windowMat(14, 11, WOOD),
    14,
    11,
  );
  const gm = (G.d0 + G.d1) / 2,
    glv = Math.hypot(gm - G.d0 + G.over, G.rise);
  box(r, x, y, -40, -32, 22, 30, 18, 58, {
    front: (s, t) =>
      t % 3 < 0.8
        ? BRICK[0]
        : (Math.floor(t / 3) + Math.floor(s / 4)) % 2
          ? BRICK[2]
          : BRICK[1],
    side: (s, t) => (t % 3 < 0.8 ? BRICK[0] : BRICK[1]),
    top: (s, t) => (s > 2 && s < 6 && t > 2 && t < 6 ? 200 : BRICK[3]),
  });
  face(
    r,
    P(G.x0 - G.over, G.d0 - G.over, G.wall),
    P(G.x1, G.d0 - G.over, G.wall),
    P(G.x0 - G.over, gm, G.wall + G.rise),
    shingles(G.x1 - G.x0 + G.over, glv, 3, SHAKE),
    G.x1 - G.x0 + G.over,
    glv,
  );
  box(
    r,
    x,
    y,
    G.x0 - G.over,
    G.x1,
    G.d0 - G.over - 0.5,
    G.d0 - G.over,
    G.wall - 2,
    G.wall,
    { front: solid(WHITE[1]) },
  );

  // Main block: stone footing, sage clapboard, white corner boards.
  box(r, x, y, M.x0, M.x1, M.d0, M.d1, 0, 5, {
    front: fieldstone(0),
    side: fieldstone(1),
  });
  box(r, x, y, M.x0, M.x1, M.d0, M.d1, 5, M.wall, {
    front: (s, t, fu, fv) =>
      s < 2 || s > M.x1 - M.x0 - 2
        ? WHITE[2]
        : t > M.wall - 9
          ? clapboard(SAGE, 1)(s, t, fu, fv)
          : clapboard(SAGE, 0)(s, t, fu, fv),
    side: (s, t, fu, fv) =>
      s < 2
        ? WHITE[1]
        : t > M.wall - 9
          ? SAGE[0]
          : clapboard(SAGE, 1)(s, t, fu, fv),
  });
  // The front gable wall above the eaves, with its window.
  const mid = (M.x0 + M.x1) / 2,
    half = (M.x1 - M.x0) / 2;
  face(
    r,
    P(M.x0, M.d0, M.wall),
    P(M.x1, M.d0, M.wall),
    P(M.x0, M.d0, M.wall + M.rise),
    (s, t, fu, fv) => {
      const cx = s - half;
      if (Math.abs(cx) < 5 && t > 5 && t < 17)
        return windowMat(10, 12, WHITE)(cx + 5, t - 5, fu, fv);
      if (t < 2) return SAGE[0];
      return clapboard(SAGE, 0)(s, t, fu, fv);
    },
    M.x1 - M.x0,
    M.rise,
    (fu, fv) => fv <= 1 - Math.abs(fu - 0.5) * 2,
  );
  frontGable(
    r,
    P,
    M.x0,
    M.x1,
    M.d0,
    M.d1,
    M.wall,
    M.wall + M.rise,
    M.over,
    SHAKE,
  );
  // Windows and door on the main front.
  for (const wx of [-8, 30]) {
    face(
      r,
      P(wx, -0.5, 13),
      P(wx + 10, -0.5, 13),
      P(wx, -0.5, 28),
      windowMat(10, 15, WHITE),
      10,
      15,
    );
    for (const sx of [wx - 4, wx + 10])
      box(r, x, y, sx, sx + 4, -1, 0, 13, 28, {
        front: (s, t) => (Math.floor(t) % 3 === 0 ? SAGE[0] : 4),
        side: solid(SAGE[0]),
      });
  }
  face(
    r,
    P(11, -0.5, 5),
    P(25, -0.5, 5),
    P(11, -0.5, 31),
    doorMat(14, 26, [37, 36], WHITE),
    14,
    26,
  );
  // The deck, its railing, the steps and a gabled entry porch.
  box(r, x, y, M.x0 + 2, M.x1 - 2, -14, 0, 0, 5, {
    front: (s, t) => (t > 3 ? WOOD[2] : s % 4 < 1.4 ? 200 : WOOD[0]),
    side: solid(WOOD[0]),
    top: (s, t) => {
      const row = Math.floor(t / 2.4);
      if (t - row * 2.4 < 0.7) return WOOD[1];
      return hash(Math.floor((s + row * 7) / 14), row) > 0.5
        ? WOOD[3]
        : WOOD[2];
    },
  });
  for (const [a, b] of [
    [M.x0 + 3, 7],
    [29, M.x1 - 3],
  ]) {
    box(r, x, y, a, b, -13.5, -12.5, 15, 17, {
      front: solid(WHITE[2]),
      top: solid(WHITE[3]),
    });
    for (let u = a + 1; u < b; u += 3)
      box(r, x, y, u, u + 1, -13.5, -12.5, 5, 15, {
        front: solid(hash(u, 4) > 0.5 ? WHITE[1] : WHITE[2]),
      });
  }
  box(r, x, y, 9, 27, -18, -14, 0, 3, {
    front: solid(WOOD[1]),
    side: solid(WOOD[0]),
    top: solid(WOOD[3]),
  });
  box(r, x, y, 9, 27, -22, -18, 0, 1.5, {
    front: solid(WOOD[1]),
    side: solid(WOOD[0]),
    top: solid(WOOD[3]),
  });
  for (const px of [7, 28])
    box(r, x, y, px, px + 2, -13, -11, 5, 34, {
      front: (s) => (s < 1 ? WHITE[3] : WHITE[2]),
      side: solid(WHITE[0]),
    });
  face(
    r,
    P(5, -14, 34),
    P(31, -14, 34),
    P(5, -14, 42),
    (s, t, fu, fv) => (t < 1.5 ? WHITE[1] : clapboard(WHITE, 0)(s, t, fu, fv)),
    26,
    8,
    (fu, fv) => fv <= 1 - Math.abs(fu - 0.5) * 2,
  );
  frontGable(r, P, 5, 31, -14, 0, 34, 43, 2, SHAKE);
}

export function farmRoofC(u: number, v: number) {
  const P = (px: number, d: number, z: number) => at(0, 0, px, d, z),
    q = (a: V, b: V, c: V) => onFace(a, b, c, u + 0.5, v + 0.5),
    M = MAIN,
    G = WING;
  const slopes = (
    x0: number,
    x1: number,
    d0: number,
    d1: number,
    eave: number,
    apex: number,
    over: number,
  ) => {
    const mid = (x0 + x1) / 2;
    const L = q(
      P(x0 - over, d0 - over, eave - 1),
      P(x0 - over, d1 + over, eave - 1),
      P(mid, d0 - over, apex),
    );
    if (L) return 1 - L[1];
    const R = q(
      P(mid, d0 - over, apex),
      P(mid, d1 + over, apex),
      P(x1 + over, d0 - over, eave - 1),
    );
    if (R) return R[1];
    return -1;
  };
  const porch = slopes(5, 31, -14, 0, 34, 43, 2);
  if (porch >= 0) return porch;
  const main = slopes(M.x0, M.x1, M.d0, M.d1, M.wall, M.wall + M.rise, M.over);
  if (main >= 0) return main;
  if (q(P(-40, 22, 30), P(-32, 22, 30), P(-40, 22, 60))) return -1;
  const gm = (G.d0 + G.d1) / 2;
  const wing = q(
    P(G.x0 - G.over, G.d0 - G.over, G.wall),
    P(G.x1, G.d0 - G.over, G.wall),
    P(G.x0 - G.over, gm, G.wall + G.rise),
  );
  if (wing) return 1 - wing[1];
  return -1;
}

export const farmFootprintC = (x: number, y: number) => [
  ...footRows(x, y, MAIN.x0, MAIN.x1, MAIN.d0, MAIN.d1),
  ...footRows(x, y, WING.x0, WING.x1, WING.d0, WING.d1),
];
