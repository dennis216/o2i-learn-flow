import { hills, elevation } from '../lib/islandSeasons.ts';
import type { Paint } from './islandPixels';
type Point = { x: number; y: number };
type Box = Point & { w: number; h: number };
const noise = (n: number) => Math.abs(Math.sin(n * 435.8) * 9821) % 1;
export function surfLine(x: number, bottom: number) {
  return (
    bottom -
    6 -
    5 * Math.sin(x / 24) -
    3 * Math.cos(x / 11) -
    1.6 * Math.sin(x / 5.7)
  );
}
// Project the actual outline onto the whole bay including the curved headlands.
export function bay(bottom: number, edges: (y: number) => number[]) {
  const profile = new Map<number, number>();
  for (let y = bottom - 66; y <= bottom; y++) {
    const [l, h] = edges(y);
    for (let x = l; x <= h; x++) profile.set(x, y);
  }
  return (x: number) => {
    const y = profile.get(Math.round(x));
    if (y === undefined) return undefined;
    return Math.round(
      y + Math.min(1, (y - bottom + 66) / 22) * (surfLine(x, bottom) - bottom),
    );
  };
}
export function strand(
  r: Paint,
  ctx: CanvasRenderingContext2D,
  bottom: number,
  rim: (x: number) => number | undefined,
) {
  for (let x = -1039; x < 1559; x++) {
    const line = rim(x);
    if (line === undefined) continue;
    ctx.clearRect(x, line, 1, bottom + 30 - line);
    if (line > bottom - 17)
      r(x, bottom - 17, 1, Math.max(0, line - bottom + 4), 8);
    for (let k = -17; k <= 11; k++) {
      const d = noise(x * 31 + k);
      if (k < -14 && d < 0.54) continue;
      if (k > 0)
        ctx.globalAlpha = Math.max(0, (1 - k / 12) * (0.74 + 0.26 * d));
      const n =
        k < -12
          ? 10
          : k < -6
            ? d > 0.93
              ? 10
              : 9
            : k < -3
              ? d > 0.82
                ? 9
                : 27
              : k < 0
                ? d > 0.65
                  ? 47
                  : 9
                : k === 0
                  ? d > 0.28
                    ? 53
                    : 14
                  : k < 4
                    ? 14
                    : k < 8
                      ? 13
                      : 51;
      r(x, line + k, 1, 1, n);
    }
    ctx.globalAlpha = 1;
    if (noise(x) > 0.944) {
      r(x, line - 9, 3, 1, 3);
      r(x + 1, line - 10, 2, 1, 47);
    }
    if (noise(x - 3) > 0.986) {
      r(x, line - 14, 4, 1, 2);
      r(x + 1, line - 16, 1, 2, 24);
      r(x + 2, line - 15, 1, 1, 25);
    }
  }
}
export function breakers(
  r: Paint,
  c: CanvasRenderingContext2D,
  v: Box,
  bottom: number,
  edges: (y: number) => number[],
  time: number,
  storm: boolean,
  fauna: boolean,
  rim: (x: number) => number | undefined,
) {
  if (v.y + v.h >= bottom - 85 && v.y < bottom + 25)
    for (let x = Math.floor(v.x / 2) * 2; x < v.x + v.w; x += 2) {
      const y = rim(x);
      if (y === undefined) continue;
      const t = time * (storm ? 1.8 : 1) + x * 0.043;
      const wave = Math.sin(t) * 2 + Math.sin(t * 0.68 + x * 0.12) * 1.3;
      c.globalAlpha = 0.34 + 0.09 * wave;
      r(x, y + wave - 2, 2, 4, 53);
      c.globalAlpha = 0.8;
      if (Math.sin(x * 0.22 + t) > 0.1) r(x, y + wave - 2, 2, 1, 35);
      if (noise(x) > 0.78) r(x, y + wave + 1, 1, 1, 14);
      const d = (time * 0.26 + x * 0.001 + 20) % 1;
      c.globalAlpha = Math.sin(d * Math.PI) * 0.65;
      if (noise(x - 4) > 0.31) r(x, y + (1 - d) * 14 + wave, 3, 1, 53);
      c.globalAlpha = 1;
      if (fauna && x % 86 === 0 && noise(x + 1) > 0.25) {
        const u = x + Math.round(Math.sin(time * 0.8 + x) * 7),
          b = (rim(u) ?? y) - 7;
        const walk = Math.round(Math.sin(time * 8));
        r(u - 3, b, 7, 2, 1);
        r(u - 2, b - 1, 5, 2, 20);
        for (const s of [-1, 1]) {
          r(u + s * 3, b + 1 + walk * s, 1, 1, 19);
          r(u + s * 4, b - 2 + walk, 2, 2, 20);
          r(u + s, b - 2, 1, 1, 0);
        }
      }
    }
  for (
    let y = Math.floor(v.y / 2) * 2;
    y < Math.min(bottom - 61, v.y + v.h) && y > -1200;
    y += 2
  ) {
    const pair = edges(y);
    for (const side of [0, 1]) {
      const x = pair[side],
        dir = side ? -1 : 1;
      if (x < v.x - 25 || x > v.x + v.w + 25) continue;
      const f = Math.sin(y * 0.07 + time * 1.6) + Math.sin(y * 0.24 - time);
      c.globalAlpha = 0.45;
      r(x + dir * f - 2, y, 4, 2, 14);
      if (f > 0.4) r(x + dir * f, y, 1, 2, 35);
      if (noise(y + side) > 0.63) r(x - dir * (10 + f), y, 2, 1, 53);
      c.globalAlpha = 1;
    }
  }
}
export function ledge(a: Point, b: Point) {
  for (const [x, y, w, h] of hills) {
    const lip = y + h * 0.29;
    if (a.y < lip === b.y < lip) continue;
    const u = a.x + ((b.x - a.x) * (lip - a.y)) / (b.y - a.y);
    if (Math.abs(u - x) > w * 0.63) continue;
    return {
      down: b.y > a.y,
      lip,
      landing: y + h * 1.04,
      left: x - w * 0.72,
      right: x + w * 0.72,
    };
  }
}
export type Hop = { from: Point; to: Point; elapsed: number; duration: number };
export function hopFrame(j: Hop) {
  const t = Math.min(1, j.elapsed / j.duration),
    f = t * t * (3 - 2 * t),
    x = j.from.x + (j.to.x - j.from.x) * f,
    y = j.from.y + (j.to.y - j.from.y) * f;
  const h = elevation(j.from.x, j.from.y);
  return {
    x,
    y,
    t,
    altitude: (1 - f) * h + Math.sin(t * Math.PI) * (8 + 0.21 * h),
  };
}
export function shower(r: Paint, p: Point, t: number, kind: number) {
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9 + t * 1.6;
    const color = [12, 14, 25, 30][kind % 4];
    const x =
      p.x +
      (kind % 4 === 1 ? Math.sin(i * 77) * 24 : Math.cos(a) * (7 + t * 21));
    const y =
      p.y -
      13 +
      (kind % 4 === 1
        ? (i % 5) * 3 - 38 * t
        : Math.sin(a) * (6 + t * 18) - 12 * t);
    const k = Math.round((1 - t) * 2);
    if (kind % 4 === 2) {
      r(x, y, k + 1, k + 1, i % 2 ? color : 12);
      r(x + 1, y + 1, 1, 1, 35);
    } else if (kind % 4 === 3) {
      r(x, y, k + 2, 1, color);
      r(x + 1, y - 1, k + 2, 1, 8);
    } else {
      r(x - k, y, 1 + 2 * k, 1, color);
      r(x, y - k, 1, 1 + 2 * k, i % 2 ? 35 : color);
    }
  }
}
