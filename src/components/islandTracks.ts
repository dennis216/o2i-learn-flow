import { actorScale } from './islandWalker.ts';
import type { Paint } from './islandPixels';
import { elevation, onStairs, sites } from '../lib/islandSeasons.ts';

export type Surface =
  | 'sand'
  | 'turf'
  | 'mud'
  | 'wood'
  | 'water'
  | 'stone'
  | 'ice';
type Print = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  side: number;
  at: number;
  surface: Surface;
  season: number;
  wet: boolean;
};
export type SnowState = {
  age: number;
  marks: Record<number, [number, number]>;
};
export const freshSnow = (): SnowState => ({ age: 0, marks: {} });
const seed = (n: number) => Math.abs(Math.sin(n * 18.31) * 9321.773) % 1;
export const cell = (x: number, y: number) =>
  Math.floor(x / 9) + Math.floor(y / 9) * 512;
export function tread(s: SnowState, x: number, y: number) {
  const id = cell(x, y),
    p = s.marks[id];
  s.marks[id] = [
    Math.round(s.age * 10) / 10,
    Math.min(4, p && s.age - p[0] < 45 ? p[1] + 1 : 1),
  ];
}
export function settleSnow(s: SnowState, seconds: number) {
  const last = s.age;
  s.age += seconds;
  if (Math.floor(last / 5) === Math.floor(s.age / 5)) return;
  const list = Object.keys(s.marks).map(Number);
  for (const k of list) if (s.age - s.marks[k][0] > 100) delete s.marks[k];
  if (list.length > 1024) {
    list.sort((a, b) => (s.marks[a]?.[0] ?? 0) - (s.marks[b]?.[0] ?? 0));
    for (const k of list.slice(0, -900)) delete s.marks[k];
  }
}
export function clearDrift(s: SnowState, zone: number) {
  const [x, y] = sites[zone];
  for (let i = -26; i <= 26; i += 5)
    for (let j = -12; j <= 12; j += 5) s.marks[cell(x + i, y + j)] = [s.age, 4];
}
export function depth(s: SnowState, x: number, y: number) {
  const k = cell(x, y),
    mark = s.marks[k];
  const settled = Math.min(1, ((s.age + 4) / 62) * (0.68 + seed(k) * 0.72));
  if (!mark) return settled;
  return Math.min(
    settled,
    Math.max(0, (s.age - mark[0] - mark[1] * 2) / (21 + mark[1] * 18)),
  );
}
export function material(x: number, y: number, wintry: boolean, pier: boolean) {
  const river = Math.abs(x - 36 - 27 * Math.sin((y + 259) / 57));
  if (y >= -259 && y < 257 && river < 12)
    return Math.abs(y - 123) <= 10 || Math.abs(y + 190) <= 10
      ? 'wood'
      : 'water';
  if (Math.hypot((x - 114) / 42, (y - 185) / 21) < 1)
    return wintry ? 'ice' : 'water';
  if (pier && x >= 359 && x <= 385 && y >= 238 && y <= 295) return 'wood';
  if (
    Math.hypot((x - 546) / 32, (y - 248) / 13) < 1 ||
    Math.hypot((x + 212) / 32, (y - 183) / 14) < 1
  )
    return 'mud';
  if (y > 253 && y < 285) return 'sand';
  if (onStairs({ x, y })) return 'stone';
  return 'turf';
}
export class Tracks {
  prints: Print[] = [];
  time = 0;
  distance = 0;
  next = 0;
  wetUntil = 0;
  side = 1;
  update(
    x: number,
    y: number,
    dx: number,
    dy: number,
    season: number,
    pier: boolean,
    rain: boolean,
    step: number,
    snow: SnowState,
  ) {
    const d = Math.hypot(dx, dy);
    if (!d) return;
    this.distance += d;
    while (this.distance >= this.next) {
      const part = 1 - (this.distance - this.next) / d;
      const u = x + dx * part,
        v = y + dy * part;
      this.next += step;
      this.side *= -1;
      const surface = material(u, v, season === 3, pier);
      if (surface === 'water' || surface === 'mud')
        this.wetUntil = this.time + 2;
      const a = dx / d,
        b = dy / d;
      const ax = u - b * 1.95 * actorScale * this.side,
        ay = v + a * 1.95 * actorScale * this.side;
      if (season === 3 && (surface === 'turf' || surface === 'stone'))
        tread(snow, ax, ay);
      this.prints.push({
        x: ax,
        y: ay,
        dx: a,
        dy: b,
        side: this.side,
        at: this.time,
        surface,
        season,
        wet: rain || this.time < this.wetUntil,
      });
      if (this.prints.length > 180) this.prints.shift();
    }
  }
}
export type Viewport = { x: number; y: number; w: number; h: number };
export function powder(
  r: Paint,
  view: Viewport,
  s: SnowState,
  ground: Set<number>,
  spark: boolean,
) {
  const u = Math.floor(view.x / 9),
    v = Math.floor(view.y / 9);
  for (let i = u - 1; i < u + view.w / 9 + 2; i++)
    for (let j = v - 1; j < v + view.h / 9 + 5; j++) {
      const k = i + j * 512;
      if (!ground.has(k)) continue;
      const x = i * 9 + 2 + seed(k) * 5,
        y = j * 9 + 2 + seed(k + 21) * 5;
      const bank =
        0.56 +
        0.26 * Math.sin(x / 17 + y / 11) +
        0.18 * Math.cos(y / 13 - x / 12);
      const d = depth(s, x, y) * bank,
        w = Math.floor(d * (4 + seed(k + 65) * 7));
      if (!w) continue;
      const b = y - elevation(x, y),
        h = Math.ceil(d * 3);
      r(x - w, b, w * 2 + 1, 1, 32);
      r(x - w, b - h, w * 2, h, 33);
      r(x - w * 0.6, b - h - 1, w * 1.2, 2, 33);
      r(x - w * 0.5, b - h - 1, w * 0.8, 1, 35);
      if (d > 0.62) {
        r(x + 2, b - h - 2, w * 0.6, h + 1, 33);
        r(x - w - 3, b - 1, 6, 1, 33);
      }
      if (spark && d > 0.58 && Math.sin(k * 913 + s.age * 1.6) > 0.999) {
        r(x, b - h - 3, 1, 5, 35);
        r(x - 2, b - h - 1, 5, 1, 35);
      }
    }
}
export function trailArt(
  r: Paint,
  c: CanvasRenderingContext2D,
  path: Tracks,
  season: number,
  s: SnowState,
  fx: boolean,
) {
  for (const q of path.prints) {
    if (q.season !== season) continue;
    const { dx, dy, side, surface } = q;
    const winter = season === 3 && surface === 'turf';
    const t = path.time - q.at;
    const x = q.x,
      y = q.y - elevation(q.x, q.y);
    const liquid = surface === 'water';
    const life = liquid
      ? 0.6
      : surface === 'sand'
        ? 8
        : surface === 'mud'
          ? 12
          : surface === 'wood'
            ? 0.65
            : winter
              ? 36
              : q.wet
                ? 4
                : season === 2
                  ? 5
                  : 1.25;
    if (t >= life) continue;
    c.globalAlpha = (1 - t / life) * (winter ? 0.95 : 0.68);
    if (liquid || surface === 'ice') {
      const size = 2 + 9 * t;
      if (surface === 'ice') r(x - dx * 4, y - dy * 3, 3, 1, 35);
      else {
        r(x - size * 0.5, y - size * 0.36, size, 1, 14);
        r(x - size, y, 2, 1, 35);
        r(x + size, y, 2, 1, 35);
        r(x - size * 0.5, y + size * 0.35, size, 1, 35);
      }
    } else if (surface !== 'wood' || q.wet) {
      if (winter) {
        c.globalAlpha *= 1 - depth(s, q.x, q.y);
        r(x - 4, y - 1, 8, 3, 32);
        r(x - 3, y - 2, 6, 3, 31);
        r(x - 2, y + 2, 4, 1, 35);
      }
      const color = winter
        ? 37
        : surface === 'sand' || surface === 'mud'
          ? 2
          : q.wet
            ? 4
            : 6;
      r(x - dx, y - dy, 2, 2, color);
      r(
        x + dx * 1.7,
        y + dy * 1.7,
        Math.abs(dx) > 0.5 ? 2 : 3,
        Math.abs(dx) > 0.5 ? 3 : 2,
        color,
      );
      if (surface === 'sand' || winter)
        r(x + dy * side * 2, y - dx * side * 2, 2, 1, winter ? 35 : 10);
    }
    if (fx && t < 0.32 && surface !== 'wood') {
      const a = t / 0.32;
      c.globalAlpha = 1 - a;
      const color = liquid
        ? 14
        : surface === 'sand'
          ? 9
          : surface === 'mud'
            ? 3
            : winter
              ? 35
              : [25, 7, 21, 34][season];
      for (const d of [-1, 1])
        r(
          x - dx * a * 6 + d * a * 4,
          y - dy * a * 5 - 6 * Math.sin(a * Math.PI),
          2,
          1 + d * 0.5,
          color,
        );
      if (season === 2 || season === 0)
        r(x + side * a * 10, y - 10 * Math.sin(a * 3), 3, 2, color);
    }
  }
  c.globalAlpha = 1;
}
