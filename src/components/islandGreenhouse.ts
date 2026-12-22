// The glass greenhouse, built as a solid (islandBuild.ts): a low brick knee
// wall, white-painted glazing bars, a glass gable roof with a ridge cap and
// finials, a glazed door, and through the glass the staging, pots and
// plants inside. Upper glass picks up the sky in diagonal sheens; lower
// glass shows the green inside. (x, y) is the middle of the front foot.

import { at, box, castShadow, face, hash } from './islandBuild.ts';

type Paint = (x: number, y: number, w: number, h: number, n: number) => void;

const W = 30,
  D = 36,
  KNEE = 6,
  WALL = 24,
  RISE = 15,
  FRAME = [348, 349, 350, 351],
  BRICK = [342, 343, 344, 345],
  GLASS = [248, 249],
  LEAF = [213, 214, 215, 216, 217],
  STONE = [352, 353, 354, 355, 356];

/** Glass with the inside showing low down and the sky reflected high up. */
function glass(s: number, t: number, h: number, shade: number, snow: boolean) {
  const sheen = (s * 0.8 + t) % 17;
  if (t > h * 0.55 || snow) {
    if (sheen < 2.5) return GLASS[1];
    return shade
      ? GLASS[0]
      : hash(Math.floor(s / 6), 1) > 0.7
        ? GLASS[1]
        : GLASS[0];
  }
  // Inside: plants on staging, darker on the shaded side.
  const leaf = hash(Math.floor(s / 2.5), Math.floor(t / 2.5));
  if (t < 3) return shade ? 236 : 237; // the staging boards
  if (sheen < 1.6) return GLASS[1];
  return LEAF[Math.max(0, (leaf > 0.6 ? 3 : leaf > 0.25 ? 2 : 1) - shade)];
}

export function greenhouseSolid(r: Paint, x: number, y: number, snow = false) {
  const P = (px: number, d: number, z: number) => at(x, y, px, d, z),
    top = WALL + RISE,
    rd = D / 2,
    lv = Math.hypot(rd + 2, RISE);
  castShadow(
    r,
    x,
    y,
    [
      [-W, 0, 0],
      [W, 0, 0],
      [W, D, 0],
      [-W, D, 0],
      [W + 2, rd, top],
      [W + 2, -2, WALL],
      [W + 2, D + 2, WALL],
    ],
    227,
  );
  // Brick knee wall with a stone coping.
  const brick = (dark: number) => (s: number, t: number) => {
    const row = Math.floor(t / 2),
      e = (s + (row % 2) * 2) % 4;
    if (t % 2 < 0.7 || e < 0.7) return BRICK[0];
    return BRICK[
      Math.max(
        1,
        (hash(Math.floor((s + (row % 2) * 2) / 4), row) > 0.6 ? 3 : 2) - dark,
      )
    ];
  };
  box(r, x, y, -W, W, 0, D, 0, KNEE, { front: brick(0), side: brick(1) });
  box(r, x, y, -W - 0.5, W + 0.5, -0.5, D, KNEE, KNEE + 1, {
    front: () => STONE[3],
    side: () => STONE[2],
    top: () => STONE[4],
  });
  // Glazed walls: bars every 10 along the front, every 9 along the side.
  const wallH = WALL - KNEE - 1;
  box(r, x, y, -W, W, 0, D, KNEE + 1, WALL, {
    front: (s, t) => {
      if (
        (s + 5) % 10 < 1.2 ||
        t < 1 ||
        t > wallH - 1.2 ||
        Math.abs(t - wallH * 0.55) < 0.6
      )
        return FRAME[2];
      return glass(s, t, wallH, 0, snow);
    },
    side: (s, t) => {
      if (s % 9 < 1.2 || t < 1 || t > wallH - 1.2) return FRAME[1];
      return glass(s, t, wallH, 1, snow);
    },
  });
  // The glazed gable end.
  face(
    r,
    P(W, 0, WALL),
    P(W, D, WALL),
    P(W, 0, top),
    (s, t) =>
      s % 9 < 1.2 || t < 1.2
        ? FRAME[1]
        : glass(s, t + wallH, wallH + RISE, 1, snow),
    D,
    RISE,
    (fu, fv) => fv <= 1 - Math.abs(fu - 0.5) * 2,
  );
  // Door: glazed, in a frame, with a stone step.
  face(
    r,
    P(-6, -0.5, 1),
    P(6, -0.5, 1),
    P(-6, -0.5, 20),
    (s, t) => {
      if (s < 1.5 || s > 10.5 || t > 17.5) return FRAME[3];
      if (Math.abs(t - 8) < 0.7) return FRAME[2];
      if (Math.abs(s - 9) < 0.7 && Math.abs(t - 8) < 1.5) return 357;
      return (s + t) % 9 < 1.5 ? GLASS[1] : t < 8 ? LEAF[1] : GLASS[0];
    },
    12,
    19,
  );
  box(r, x, y, -8, 8, -4, 0, 0, 1.5, {
    front: () => STONE[2],
    top: () => STONE[4],
    side: () => STONE[1],
  });
  // Glass roof, then its ridge cap, eave bar and gable bars.
  face(
    r,
    P(-W - 2, -2, WALL),
    P(W + 2, -2, WALL),
    P(-W - 2, rd, top),
    (s, t) => {
      if ((s + 3) % 10 < 1.2) return FRAME[2];
      if (snow)
        return t < lv * 0.5 && hash(Math.floor(s / 3), 2) > 0.3 ? 35 : 34;
      const band = (s * 0.6 + t * 1.8) % 15;
      if (band < 2.2) return GLASS[1];
      return t < 4
        ? LEAF[2]
        : s > (W + 2) * 1.5
          ? GLASS[0]
          : hash(Math.floor(s / 10), 5) > 0.5
            ? GLASS[1]
            : GLASS[0];
    },
    (W + 2) * 2,
    lv,
  );
  box(r, x, y, -W - 2, W + 2, -2.5, -2, WALL - 1.5, WALL, {
    front: () => FRAME[2],
  });
  box(r, x, y, -W - 2, W + 2, rd - 1, rd + 1, top - 0.5, top + 1, {
    front: () => FRAME[3],
    top: () => FRAME[3],
    side: () => FRAME[1],
  });
  for (const fx of [-W - 2, W + 1])
    box(r, x, y, fx, fx + 1, rd - 0.5, rd + 0.5, top + 1, top + 5, {
      front: () => 357,
      side: () => 358,
    });
  face(
    r,
    P(W + 2, -2, WALL - 1),
    P(W + 2, rd, top - 1),
    P(W + 2, -2, WALL + 0.5),
    () => FRAME[1],
    lv,
    1.5,
  );
  face(
    r,
    P(W + 2, rd, top - 1),
    P(W + 2, D + 2, WALL - 1),
    P(W + 2, rd, top + 0.5),
    () => FRAME[0],
    lv,
    1.5,
  );
  // Pots and a watering can by the door.
  for (const [px, n] of [
    [-14, 246],
    [-10, 245],
    [12, 244],
  ] as const)
    box(r, x, y, px, px + 3, -5, -2, 0, 3, {
      front: () => BRICK[2],
      side: () => BRICK[1],
      top: () => n,
    });
}

/** Solid on the ground: thin rows following the skewed footprint, so its
 * slanted side is a smooth edge that walkers slide along. */
export const greenhouseSolids: [number, number, number, number][] = Array.from(
  { length: D / 2 },
  (_, i) => {
    const [sx, sy] = at(0, 0, 0, i * 2 + 1, 0);
    return [sx, sy, W, 1.2];
  },
);
