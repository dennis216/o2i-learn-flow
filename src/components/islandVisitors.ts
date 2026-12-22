import type { Paint } from './islandPixels';
import type { Air } from './islandLife';
import type { Point } from './islandLandscape';
import type { Viewport } from './islandTracks';
const noise = (i: number) => Math.abs(Math.sin(i * 33.51) * 7127) % 1;
type Critter = Point & {
  species: 'crab' | 'finch' | 'fox' | 'tern' | 'hare';
  x0: number;
  y0: number;
  start: number;
  side: number;
};
export function visitors(): Critter[] {
  const at = (species: Critter['species'], x: number, y: number): Critter => ({
    species,
    x,
    y,
    x0: x,
    y0: y,
    start: -20,
    side: 1,
  });
  return [
    at('finch', 300, 148),
    at('finch', 311, 146),
    at('tern', 73, 262),
    at('tern', 362, 258),
    at('crab', 266, 262),
    at('crab', 152, 258),
    at('hare', 160, 145),
    at('fox', 335, 107),
    at('fox', -260, -230),
    at('finch', 466, -42),
    at('finch', 173, -57),
    at('hare', 526, 17),
    at('hare', -191, 70),
    at('fox', 702, -218),
    at('tern', 431, 266),
  ];
}
export function fauna(
  r: Paint,
  c: CanvasRenderingContext2D,
  p: Point,
  a: Air,
  list: Critter[],
  area: Viewport,
  hasHunted: boolean,
  // The same walkability the player uses: ground animals never step onto a
  // rock face, a side wall, the falls or deep water.
  canWalk: (from: Point, to: Point) => boolean = () => true,
) {
  const { t, season, weather } = a;
  if (!a.animals) return;
  for (const critter of list) {
    const { species, x0, y0 } = critter;
    if (
      x0 < area.x - 65 ||
      x0 > area.x + area.w + 65 ||
      y0 < area.y - 20 ||
      y0 > area.y + area.h + 80
    )
      continue;
    const bird = species === 'finch' || species === 'tern',
      crab = species === 'crab',
      fox = species === 'fox';
    if (
      (bird && weather === 2) ||
      (fox && a.minute > 570 && a.minute < 1040) ||
      (species === 'hare' && hasHunted && a.minute % 120 >= 60)
    )
      continue;
    if (
      a.motion &&
      Math.hypot(p.x - x0, p.y - y0) < (crab ? 22 : 42) &&
      t - critter.start > 7
    ) {
      critter.start = t;
      critter.side = p.x > x0 ? -1 : 1;
    }
    const elapsed = t - critter.start;
    const run =
      elapsed < 1
        ? 1 - (1 - elapsed) ** 2
        : elapsed < 3
          ? 1
          : Math.max(0, 1 - (elapsed - 3) / 3);
    const d =
      run > 0
        ? (elapsed < 3 ? 1 : -1) * critter.side
        : Math.cos(t * 0.74 + x0) >= 0
          ? 1
          : -1;
    const x =
      x0 +
      Math.sin(t * 0.74 + x0) * (fox ? 24 : crab ? 11 : 6) +
      critter.side * run * (bird ? 40 : crab ? 19 : 32);
    const y = y0 + Math.sin(t + x0) * 1.25 - run * (fox ? 6 : crab ? 0 : 3);
    const hop = Math.max(0, Math.sin(t * (run ? 11 : 4) + x0));
    const lift = bird ? run * 41 + hop * 2 : crab ? 0 : hop * (run ? 5 : 2);
    const home = { x: x0, y: y0 };
    if (bird || canWalk(home, { x, y })) {
      critter.x = x;
      critter.y = y;
    } else if (!canWalk(home, critter)) {
      critter.x = x0;
      critter.y = y0;
    }
    const at = { x: critter.x, y: critter.y };
    c.globalAlpha = 0.25;
    r(at.x - 4, at.y, 9, 2, 40);
    c.globalAlpha = 1;
    c.save();
    c.translate(Math.round(at.x), Math.round(at.y - lift));
    c.scale(d, 1);
    if (bird) {
      const white = species === 'tern',
        peck = !run && Math.sin(t * 3 + x0) > 0.62;
      const head = peck ? -3 : -6;
      r(-5, -4, 8, 4, 40);
      r(-4, -4, 7, 3, white ? 35 : 44);
      r(1, head, 4, 4, white ? 33 : 41);
      r(3, head + 1, 1, 1, 0);
      r(5, head + 2, 2, 1, 21);
      r(-7, -4, 3, 1, 38);
      if (run) {
        for (let k = 0; k < 7; k++)
          r(-k, -4 + Math.sin(t * 16) * k, 2, 3, white ? 35 : 38);
      } else {
        r(-4, -4, 4, 2, white ? 31 : 38);
        r(0, -1, 1, 2, 3);
        r(-2, -1, 1, 2, 3);
      }
    } else if (crab) {
      const spread = run ? 3 : Math.round(Math.sin(t * 4));
      r(-3, -3, 7, 3, 19);
      r(-2, -4, 5, 2, 20);
      for (const i of [-1, 1]) {
        r(i * 2, -5, 1, 2, 0);
        r(i * 4, -2, 1, 2, 19);
        r(i * 5, -3 - spread, 2, 2, 20);
        r(i * 5, -2 - spread, 1, 2 + spread, 19);
        r(i * 3, 0, 2, 1, 2);
      }
    } else if (fox) {
      for (let j = 0; j < 7; j++)
        r(-5 - j, -6 + Math.sin(t * 4 + j * 0.5) * 1.6, 2, 4, j > 4 ? 35 : 20);
      r(-6, -8, 12, 7, 1);
      r(-5, -8, 10, 6, 20);
      r(2, -10, 7, 7, 19);
      r(3, -10, 6, 5, 21);
      r(2, -13, 2, 4, 1);
      r(7, -13, 2, 4, 1);
      r(5, -8, 1, 2, 0);
      r(7, -6, 4, 2, 35);
      r(10, -6, 1, 1, 0);
      r(1, -5, 4, 3, 47);
      for (const dir of [-1, 1])
        r(dir * 4 + Math.sin(t * 7) * dir, -3, 2, 3, 0);
    } else {
      const fur = season === 3 ? 35 : 9;
      r(-5, -4, 9, 4, 37);
      r(-4, -6, 7, 5, fur);
      r(-6, -5, 3, 3, 35);
      r(1, -7, 5, 5, fur);
      for (const i of [1, 4]) {
        const perk = run ? 2 : Math.round(Math.sin(t * 5 + i));
        r(i, -11 - perk, 2, 6 + perk, fur);
        r(i, -10 - perk, 1, 3 + perk, 25);
      }
      r(4, -6, 1, 1, 0);
      r(6, -4, 1, 1, 25);
      r(-3, 0, 3, 1, 17);
    }
    c.restore();
  }
}
export function understory(
  r: Paint,
  c: CanvasRenderingContext2D,
  v: Viewport,
  p: Point,
  air: Air,
  trees: Array<Point & { i: number }>,
  moving: boolean,
) {
  const { t, season, weather, minute } = air;
  const winter = season === 3;
  for (const a of trees) {
    const { x, y, i } = a;
    if (x < v.x - 24 || x > v.x + v.w + 24 || y < v.y - 7 || y > v.y + v.h + 55)
      continue;
    const near = Math.hypot(p.x - x, p.y - y) < 16;
    if (near && moving && air.motion) {
      for (let j = 0; j < 7; j++) {
        const f = (t * 1.25 + j / 7) % 1;
        r(
          x + Math.sin(f * 6 + j * 2) * 13,
          y - 36 + 36 * f,
          2,
          2,
          [26, 7, 21, 35][season],
        );
      }
    }
    if (i % 4 === 1) {
      r(x - 11, y - 2, 4, 2, 1);
      r(x - 10, y - 5, 2, 4, 3);
      r(x - 12, y - 6, 6, 2, winter ? 33 : season === 2 ? 20 : 6);
      r(x - 11, y - 7, 3, 1, winter ? 35 : 15);
    }
    if (i % 7 === 3) {
      r(x + 6, y - 3, 7, 3, 54);
      r(x + 8, y - 5, 3, 3, 55);
      r(x + 9, y - 4, 2, 1, 20);
      if (winter) r(x + 7, y - 6, 6, 2, 33);
    }
  }
  if (air.motion && air.animals && season === 1 && minute > 1030) {
    for (let i = 0; i < 27; i++) {
      const x = 93 + noise(i) * 328 + Math.sin(t + i) * 9,
        y = 86 + noise(i + 62) * 136 + Math.cos(i + t) * 5;
      c.globalAlpha = 0.3 + 0.25 * Math.sin(t * 2 + i);
      r(x - 2, y - 2, 5, 5, 12);
      c.globalAlpha = 0.65 + 0.35 * Math.cos(t + i);
      r(x, y, 2, 2, 15);
    }
    c.globalAlpha = 1;
  }
  for (let i = 0; i < 68; i++) {
    const u = 54 + noise(i + 331) * 460,
      y = 85 + noise(i + 51) * 153;
    if (
      Math.hypot((u - 114) / 49, (y - 185) / 27) < 1 ||
      Math.hypot(u - 239, y - 178) < 20
    )
      continue;
    const close = Math.hypot(p.x - u, p.y - y) < 10;
    const wind = air.motion ? Math.sin(t * 1.5 + u * 0.06) * (1 + weather) : 0;
    for (let j = 0; j < 5; j++) {
      const h = 2 + noise(i * 5 + j) * 5;
      const x = u + noise(i * 17 + j) * 9;
      const bend = close ? (p.x < x ? 3 : -3) : wind;
      r(x, y - h * 0.5, 1, h * 0.5, winter ? 37 : 5);
      r(x + bend * 0.5, y - h, 1, h * 0.66, winter ? 37 : 6);
      if (j === 2 || i % 6 === 1) {
        const color = winter
          ? i % 5 === 1
            ? 20
            : 33
          : season === 2
            ? 9
            : [25, 12, 15][i % 3];
        r(x + bend - 1, y - h - 2, 3, 2, color);
        r(x + bend, y - h - 3, 1, 1, winter ? 35 : 47);
      }
    }
  }
}
