import type { Paint } from './islandPixels';
import type { IslandStyle } from '../lib/island';

// People are drawn at their own pixel size (24px standing), never resampled:
// at 0.8 nearest-neighbour shrinking dropped one row and column in five,
// so their pixels came out uneven beside the buildings and trees. A 24px
// person stands just under a 27px farmhouse door.
export const actorScale = 1;
export type Facing = 'up' | 'down' | 'side';
export type Pose = {
  face: Facing;
  step: number;
  seconds: number;
  idle: number;
  cold: boolean;
  hot: boolean;
  wet: boolean;
  wind: number;
  night: boolean;
  sheltered: boolean;
  speed: number;
  reduced: boolean;
  riding: boolean;
  airborne?: boolean;
  landing?: boolean;
};
export const still: Pose = {
  face: 'down',
  step: -1,
  seconds: 0,
  idle: 0,
  cold: false,
  hot: false,
  wet: false,
  wind: 0,
  night: false,
  sheltered: false,
  speed: 1,
  reduced: false,
  riding: false,
};
export function orientation(dx: number, dy: number, previous: Facing): Facing {
  if (Math.hypot(dx, dy) < 0.001) return previous;
  return Math.abs(dy) > Math.abs(dx) * (previous === 'side' ? 1.12 : 0.88)
    ? dy < 0
      ? 'up'
      : 'down'
    : 'side';
}
export function behavior(p: Pose, coat: boolean) {
  const free = p.step < 0 && !p.riding && !p.reduced;
  const idle = free ? p.idle : 0;
  const cold = p.cold && !p.sheltered;
  const shiver =
    cold && idle > (coat ? 14 : 7) && (idle - (coat ? 14 : 7)) % 8 < 1.65;
  const breath = cold && idle > 2 ? (idle - 2) % (coat ? 4.6 : 3.2) : 10;
  const blink =
    !p.reduced && (p.seconds % 4.7 < 0.13 || p.seconds % 11.6 > 11.44);
  const look = idle > 4 && idle % 12 > 4 && idle % 12 < 6;
  const wipe = idle > 5 && (p.wet || p.hot) && !p.sheltered && idle % 9 < 1.3;
  const yawn =
    !shiver &&
    !wipe &&
    idle > (p.night ? 8 : 18) &&
    idle % 15 > 10 &&
    idle % 15 < 12;
  return { shiver, breath, blink, look, wipe, yawn };
}
// Every pose uses the same boot line. Head and pack move independently.
export function explorer(
  r: Paint,
  pose: Pose,
  style: IslandStyle,
  coat: boolean,
  scarf: boolean,
  tool?: { lean: number; drop: number },
) {
  const { step, idle, face, seconds: t, reduced, riding } = pose;
  const f = step < 0 ? 0 : step % 8,
    walking = step >= 0,
    side = face === 'side',
    back = face === 'up';
  const { blink, shiver, look, wipe, yawn } = behavior(pose, coat);
  const gait = walking ? [0, 1, 2, 1, 0, -1, -2, -1][f] : 0;
  const rise = walking ? [0, 1, 1, 0, 0, 1, 1, 0][f] : 0;
  const jolt = shiver ? Math.round(Math.sin(t * 36)) : 0;
  const shirt = style.shirt ?? (coat ? 11 : 20),
    hair = style.hair ?? 0;
  const scarfColor = style.necker ?? (scarf ? 23 : 19);
  const x = tool?.lean ?? jolt + (side && walking && pose.speed === 2 ? 1 : 0),
    y =
      tool?.drop ??
      (pose.landing ? 2 : 0) +
        -rise -
        (!walking && !reduced && Math.sin(t * 2.6) > 0.45 ? 1 : 0);
  const b: Paint = (u, v, w, h, n) => r(x + u, y + v, w, h, n);
  for (const d of [-1, 1]) {
    const thrust = gait * d,
      lift = riding
        ? d === 1
          ? 2
          : 0
        : walking && (d > 0 ? f : f + 4) % 8 < 3
          ? [1, 2, 1][(d > 0 ? f : f + 4) % 8]
          : 0;
    const foot = side ? Math.round(d + thrust * 1.52) : d * 2;
    const bottom =
      -2 -
      (pose.airborne ? (d === 1 ? 2 : 1) : 0) -
      lift +
      (side ? 0 : Math.round(thrust * 0.5));
    r(d * 2 - 2, -7 - rise, 4, 4, 0);
    r(foot - 2, bottom - 3, 4, 4, 0);
    r(foot - 1, bottom - 3, 2, 2, d > 0 ? 16 : 1);
    r(foot - 2, bottom, side ? 5 : 4, 2, 1);
    r(foot - 1, bottom, 3, 1, 3);
    if (lift) r(foot - 2, bottom + 1, 4, 1, 2);
  }
  const pack = (u: number, v: number) => {
    b(u, v, 8, 8, 1);
    b(u + 1, v, 6, 7, 2);
    b(u + 1, v + 1, 6, 3, 3);
    b(u + 2, v + 1, 4, 1, 9);
    b(u + 3, v + 3, 2, 2, 12);
    b(u + 2, v + 6, 4, 1, 3);
    b(u - 1, v + 2, 1, 4, 1);
    b(u + 6, v + 2, 1, 4, 27);
    b(u + 2, v + 5, 2, 1, 2);
  };
  if (side && style.pack !== false)
    pack(-7, -12 + (walking && f % 4 === 0 ? 1 : 0));
  b(-4, -13, 9, 8, 0);
  b(-3, -12, 7, 6, shirt);
  b(-3, -11, 1, 5, coat ? 13 : 19);
  b(0, -11, 1, 5, 1);
  b(1, -10, 1, 1, 15);
  b(1, -8, 1, 1, 12);
  b(-4, -6, 9, 1, 1);
  b(0, -6, 2, 1, 9);
  b(-3, -7, 2, 1, 2);
  b(2, -7, 2, 1, 1);
  if (coat) b(-3, -7, 7, 1, 18);
  if (!side && !back && style.pack !== false) {
    b(-3, -11, 1, 4, 2);
    b(3, -11, 1, 4, 2);
    b(-3, -10, 1, 1, 12);
  }
  if (back && style.pack !== false)
    pack(-4, -13 + (walking && f % 4 === 0 ? 1 : 0));
  if (!tool) {
    for (const d of side ? [1] : [-1, 1]) {
      const u = pose.airborne ? d * 7 : side ? -1 - gait * 2 : d * 5,
        v = pose.airborne
          ? -14
          : riding
            ? -19
            : shiver || yawn || wipe
              ? -12
              : -9 + Math.round(gait * d * 0.6);
      b(side ? -2 : d * 4 - 1, -12, 3, 4, 0);
      b(side ? -2 - gait : d * 4 - 1, -11, 3, 3, shirt);
      b(u - 1, v, 3, 4, 0);
      b(u - 1, v, 3, 2, shirt);
      b(u, v + 2, 2, 2, coat ? 3 : 10);
      if (pose.airborne) b(d * 5 - 1, -12, 3, 2, shirt);
      if (riding) b(u - 1, -17, 2, 6, shirt);
    }
  }
  const shift = look ? (side ? -1 : Math.sign(Math.sin(idle * 1.4))) : 0;
  const head: Paint = (u, v, w, h, n) =>
    b(u + shift, v - (yawn ? 1 : 0), w, h, n);
  head(-5, -21, 11, 8, 0);
  head(-4, -22, 9, 10, 1);
  head(-5, -21, 11, 6, hair);
  head(-3, -23, 7, 3, hair);
  head(-5, -20, 2, 5, hair);
  head(-4, -22, 8, 2, hair);
  if (!back) {
    const a = side ? -1 : -4;
    head(a, -19, side ? 7 : 9, 5, 26);
    head(a + 1, -15, side ? 5 : 7, 2, 10);
    head(a, -19, side ? 7 : 9, 1, 3);
    head(a - 1, -16, 2, 2, 10);
    for (const u of side ? [3] : [-2, 2]) {
      head(u, -18, 2, 1, 2);
      head(u, -17, 2, blink || yawn ? 1 : 2, 0);
      if (!blink && !yawn) head(u, -17, 1, 1, 15);
      head(u - 1, -15, 2, 1, 21);
    }
    if (!yawn && !back) head(side ? 4 : 0, -14, 2, 1, 2);
    if (yawn) head(side ? 4 : 0, -15, 2, 2, 1);
    if (shiver || yawn) {
      b(side ? 4 : -2, -13, 4, 2, 10);
      b(side ? 3 : 1, -12, 3, 2, coat ? 3 : 10);
    }
    if (wipe) {
      b(1, -18, 4, 3, 10);
      b(3, -16, 3, 5, shirt);
    }
  } else {
    head(-4, -18, 9, 4, hair);
    head(-4, -15, 2, 2, hair);
    head(3, -15, 2, 2, hair);
    head(-2, -15, 4, 1, 16);
  }
  if (style.wearHat) {
    head(-6, -24, 12, 5, 1);
    head(-5, -24, 10, 4, style.hat ?? 12);
    head(-4, -24, 6, 1, 15);
    head(-5, -21, 11, 2, 19);
    head(-7, -20, 15, 2, 1);
    head(-6, -20, 13, 1, 9);
    head(-5, -22, 2, 2, 14);
  } else {
    for (const [u, v, w, h] of [
      [-6, -21, 3, 5],
      [-4, -23, 3, 4],
      [-2, -24, 3, 5],
      [1, -23, 4, 4],
      [4, -22, 2, 4],
      [5, -21, 2, 2],
      [-5, -17, 2, 3],
    ]) {
      head(u, v, w, h, hair);
    }
    if (!back) {
      head(-4, -20, 2, 3, hair);
      head(-2, -20, 2, 2, hair);
      head(0, -21, 2, 3, hair);
      head(3, -21, 2, 2, hair);
    }
    head(-4, -21, 2, 1, 16);
    head(-2, -22, 3, 1, 16);
    head(2, -21, 1, 1, 16);
    head(-2, -22, 3, 1, 16);
    head(2, -21, 2, 1, 16);
    head(-1, -24 + (rise ? 1 : 0), 3, 1, hair);
  }
  b(-4, -13, 9, 2, scarfColor);
  b(0, -13, 4, 1, scarf ? 25 : 21);
  for (let i = 0; i < 6; i++) {
    const wave = reduced
      ? 0
      : Math.round(
          Math.sin(i * 0.64 + t * (walking ? 12 : 5)) * (walking ? 1.4 : 0.6),
        );
    const u = side ? -4 - i : 2 + i * 0.6;
    b(
      u,
      -12 + wave + (side ? 1 : Math.floor(i * 0.65)) - (pose.wind ? 1 : 0),
      2,
      2,
      scarfColor,
    );
  }
  if (pose.cold && idle > 5 && !pose.sheltered) {
    head(-4, -24, 4, 1, 35);
    if (idle > 12) head(1, -24, 3, 1, 35);
  }
  if (pose.wet && !pose.sheltered && !reduced) {
    b(-5, -15 + ((t * 9) % 9), 1, 2, 14);
  }
}
export function exhale(
  r: Paint,
  ctx: CanvasRenderingContext2D,
  p: Pose,
  x: number,
  y: number,
  sign: number,
  coat: boolean,
) {
  const { breath: f } = behavior(p, coat);
  if (f > 1.45 || p.face === 'up') return;
  const d = p.face === 'side' ? sign : 1;
  for (let i = 0; i < 4; i++) {
    const v = (f - i * 0.1) / 1.1;
    if (v < 0 || v >= 1) continue;
    const u =
        x +
        d *
          ((p.face === 'side' ? 6 * actorScale : 1) +
            v * (12 + p.wind * 4) +
            i),
      h = y - 12 * actorScale - 11 * v + Math.sin(v * 6 + i) * 1.3;
    ctx.globalAlpha = 0.73 * (1 - v);
    r(u - 1 - v * 3, h + 1, 4 + v * 7, 2 + v * 2, 37);
    r(u - 1 - v * 3, h, 3 + v * 7, 2 + v * 2, 34);
    r(u - v * 2, h - 1, 2 + v * 5, 2 + v * 3, 35);
  }
  ctx.globalAlpha = 1;
}
