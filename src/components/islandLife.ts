import { FARM } from './islandHouses.ts';
import { actorScale } from './islandWalker.ts';
import type { Paint } from './islandPixels';
import type { Point } from './islandLandscape';
import type { Viewport } from './islandTracks';
import { elevation } from '../lib/islandSeasons.ts';
const n = (x: number) => Math.abs(Math.sin(x * 31.31 + 12) * 9127) % 1;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
type Forest = Array<Point & { i: number }>;
type Context = CanvasRenderingContext2D;
export type Air = {
  t: number;
  weather: number;
  season: number;
  minute: number;
  motion: boolean;
  animals: boolean;
};
export function daylight(minute: number, season: number) {
  const sun = clamp((minute - 360) / 720);
  const dusk = 1080 + [15, 70, -5, -60][season];
  return {
    shadow: Math.cos(sun * Math.PI),
    warm: Math.max(
      clamp(1 - (minute - 360) / 118),
      clamp(1 - Math.abs(minute - dusk) / 94),
    ),
    dark: clamp((minute - dusk + 25) / 113),
    dusk,
  };
}
export function lantern(
  c: Context,
  pal: string[],
  x: number,
  y: number,
  r: number,
  alpha: number,
  color = 12,
) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, pal[color]);
  g.addColorStop(1, pal[color] + '00');
  c.globalAlpha = alpha;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.globalAlpha = 1;
}
export function light(
  r: Paint,
  c: Context,
  pal: string[],
  v: Viewport,
  p: Point,
  a: Air,
  lamps: Point[],
  torch: boolean,
) {
  const { dark, warm } = daylight(a.minute, a.season);
  const { x, y, w, h } = v;
  if (warm > 0 && a.weather < 2) {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, pal[45]);
    g.addColorStop(0.55, pal[61]);
    g.addColorStop(1, pal[59]);
    c.globalAlpha = warm * 0.16;
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
  }
  if (dark > 0 || a.weather) {
    c.globalAlpha = Math.min(0.52, dark * 0.46 + a.weather * 0.085);
    r(x, y, w, h, 41);
  }
  c.globalAlpha = 1;
  if (dark > 0.08 || a.weather === 2) {
    const amount = Math.max(dark, 0.5);
    for (const l of lamps) {
      if (l.x < x - 40 || l.x > x + w + 40 || l.y < y - 40 || l.y > y + h + 40)
        continue;
      lantern(c, pal, l.x, l.y, 28 + Math.sin(a.t * 4 + l.x) * 2, 0.5 * amount);
      r(l.x - 1, l.y - 1, 3, 3, 47);
    }
    lantern(
      c,
      pal,
      p.x,
      p.y - 10,
      torch ? 78 : 42,
      torch ? 0.19 : 0.12,
      torch ? 46 : 34,
    );
    if (torch) {
      r(p.x + 6, p.y - 10, 4, 6, 1);
      r(p.x + 7, p.y - 9, 2, 4, 12);
    }
  }
}
export function shadows(
  r: Paint,
  c: Context,
  p: Point,
  v: Viewport,
  trees: Forest,
  a: Air,
) {
  const { shadow, dark } = daylight(a.minute, a.season);
  if (dark >= 1) return;
  c.globalAlpha = (1 - dark) * (a.weather ? 0.09 : 0.17);
  const project = (x: number, y: number, size: number) => {
    for (let i = 0; i <= size; i += 2) {
      const d = i / size,
        w = Math.ceil(size * 0.29 * (1 - d * d));
      r(x - w - i * shadow, y + i * 0.3, 2 * w + 1, 2, 38);
    }
  };
  for (const tree of trees)
    if (
      tree.x > v.x - 50 &&
      tree.x < v.x + v.w + 50 &&
      tree.y > v.y - 12 &&
      tree.y < v.y + v.h + 18
    )
      project(tree.x, tree.y, 30);
  project(p.x, p.y - elevation(p.x, p.y), 15 * actorScale);
  c.globalAlpha = 1;
}
export function shore(
  r: Paint,
  c: Context,
  v: Viewport,
  bottom: number,
  _edges: (y: number) => number[],
  a: Air,
  animated: boolean,
) {
  const time = animated ? a.t : 0;
  if (v.y + v.h < bottom - 40 || v.y > bottom + 95) return;
  for (let j = 0; j < 3; j++) {
    const phase = (time * 0.21 + j / 3) % 1;
    c.globalAlpha = Math.sin(phase * Math.PI) * 0.8;
    for (let i = Math.floor(v.x / 5); i < (v.x + v.w) / 5; i++) {
      const x = i * 5,
        y = bottom + 6 + (1 - phase) * 39 + Math.sin(i * 0.33 + time) * 2;
      if (n(i + j) > 0.58) {
        r(x, y, 6, 1, 52);
        r(x + 2, y + 1, 4, 1, 53);
        if (n(i + 3) > 0.6) r(x + 3, y - 1, 3, 1, 35);
      }
    }
  }
  c.globalAlpha = 1;
  for (const x of [78, 315, 452, 694, -185]) {
    const y = bottom + 18 + Math.sin(x) * 8;
    for (let k = 0; k < 3; k++) {
      const u = x + k * 7,
        b = y + Math.sin(k * 8) * 4;
      r(u - 3, b, 16, 2, 49);
      r(u, b - 5, 10, 6, 39);
      r(u + 1, b - 7, 7, 5, 58);
      r(u + 2, b - 8, 5, 2, a.season === 3 ? 33 : 17);
      r(u - 3, b + Math.sin(time * 2 + k), 5, 1, 53);
      r(u + 8, b + 2, 5, 1, 14);
    }
  }
  if (!a.animals) return;
  for (let i = 0; i < 7; i++) {
    const x = 116 + i * 39 + Math.sin(time * 0.7 + i) * 16,
      y = bottom + 36 + Math.sin(i + time * 0.5) * 6;
    r(x - 2, y, 7, 2, 50);
    r(x - 4, y + Math.sin(time * 7 + i), 2, 2, 50);
    if (i === 3) {
      const jump = Math.max(0, Math.sin(time * 1.5)) * 12;
      r(x, y - jump, 6, 3, 48);
      r(x + 1, y - jump, 3, 1, 14);
      if (jump > 0) r(x - 3, y + 3, 12, 1, 53);
    }
  }
}
export function pond(r: Paint, c: Context, p: Point, a: Air) {
  const t = a.t,
    ice = a.season === 3;
  const close = Math.hypot(p.x - 114, p.y - 185) < 45;
  if (ice) {
    for (let i = -33; i <= 33; i++) {
      const h = Math.sqrt(1 - (i * i) / 1089) * 15;
      r(114 + i, 185 - h, 1, h * 2, 31);
      r(114 + i, 185 - h + 2, 1, h * 1.55, 34);
      if (i % 11 < 3 && i > 0) r(114 + i, 181 - i * 0.12, 1, 8, 33);
    }
    for (let i = 0; i < 22; i++) {
      r(90 + i, 183 + Math.sin(i * 0.34) * 2, 1, 1, 37);
      if (i > 9) r(100 + i, 184 + (i - 10) * 0.7, 1, 1, 35);
    }
    for (let i = 0; i < 6; i++) r(121 + i * 2, 175 + i, 4, 1, 35);
  } else {
    for (let j = 0; j < 4; j++) {
      const f = (t * 0.34 + j * 0.27) % 1,
        x = 99 + n(j) * 26,
        y = 178 + n(11 + j) * 12;
      c.globalAlpha = 1 - f;
      r(x - f * 7, y - f * 3, 14 * f, 1, 14);
      r(x - f * 7, y + f * 3, 14 * f, 1, 14);
    }
    c.globalAlpha = 1;
    if (a.animals)
      for (let i = 0; i < 3; i++) {
        const x =
            114 +
            (close ? 24 : 13) * Math.sin(t * (close ? 1.9 : 0.62) + i * 3),
          y = 186 + Math.cos(t * 0.8 + i * 4) * 7;
        r(x, y, 6, 2, i % 2 ? 21 : 46);
        r(x - 2, y + Math.sin(t * 8), 2, 2, 20);
        r(x + 4, y, 1, 1, 0);
      }
  }
  for (let j = 0; j < 18; j++) {
    const x = 114 + Math.cos(j * 0.53) * 37,
      y = 185 + Math.sin(j * 0.53) * 18;
    if (j % 3 === 0) continue;
    const wind = Math.sin(t * 2 + j) * 0.8;
    r(x, y - 7, 1, 8, ice ? 3 : 5);
    r(x + wind, y - 11, 2, 5, ice ? 2 : 9);
    r(x - 2, y - 3, 2, 4, ice ? 9 : 6);
    if (ice) r(x - 1 + wind, y - 12, 4, 2, 35);
  }
}
export function yard(
  r: Paint,
  c: Context,
  home: Point,
  a: Air,
  snow: number,
  near: boolean,
) {
  // The farmhouse is drawn one pixel above the spot.
  const x = home.x,
    y = home.y - 1,
    { t, minute, season, weather } = a;
  const winter = season === 3;
  const smoke = { x: x + FARM.chimney.x, y: y + FARM.chimney.y };
  for (let j = 0; j < 7; j++) {
    const f = (j * 0.145 + t * 0.22) % 1;
    c.globalAlpha = 0.48 * (1 - f);
    const u = smoke.x + Math.sin(t + f * 5) * 4 + (weather * 9 + 3) * f;
    const v = smoke.y - 4 - f * 36;
    r(u - f * 5, v, 4 + f * 10, 4 + f * 6, 34);
    r(u + 2, v - 2, 4 + f * 4, 3 + f * 5, 35);
  }
  c.globalAlpha = 1;
  facade(r, home, a, snow, near);
}

/**
 * What lies on the farmhouse rather than beside it: roof snow, lit windows,
 * the flower box and the open door. Drawn again whenever the house is
 * redrawn over someone walking behind it.
 */
export function facade(
  r: Paint,
  home: Point,
  a: Air,
  snow: number,
  near: boolean,
) {
  const x = home.x,
    y = home.y - 1,
    { t, minute, season } = a;
  const winter = season === 3;
  const smoke = { x: x + FARM.chimney.x, y: y + FARM.chimney.y };
  if (winter) {
    const deep = Math.min(1, snow / 30);
    if (FARM.roof === 'front') {
      // A steep gable seen from the front: snow lies along the top of each
      // side plane and on the veranda roof.
      const apex = y + FARM.peak,
        eave = y + FARM.eave,
        mid = x,
        reach = FARM.half + 6,
        thick = 2 + Math.round(deep * 3);
      for (let u = mid - reach; u <= mid + reach; u++) {
        const top = Math.round(
          apex - 22 + (Math.abs(u - mid) / reach) * (eave - apex),
        );
        r(u, top, 1, thick, 35);
        r(u, top + thick, 1, 1, 34);
        if (n(u * 1.7) > 0.55) r(u, top + thick + 4, 1, 1, 35);
      }
      for (let i = -FARM.half - 4; i <= FARM.half + 4; i += 3)
        r(
          x + i,
          y - 41 + (n(i + 40) > 0.6 ? 1 : 0),
          3,
          2 + (deep > 0.4 ? 1 : 0),
          35,
        );
    } else {
      // Snow lies along each row of shingles, thicker toward the ridge.
      const hip = FARM.roof === 'hip';
      for (let v = FARM.peak; v < FARM.eave - 1; v += 4) {
        const f = (v - FARM.peak) / (FARM.eave - FARM.peak),
          inset = hip ? Math.round((1 - f) * 30) : Math.round((1 - f) * 4);
        const l = x - FARM.half + 1 + inset,
          w = FARM.half * 2 - 2 - inset * 2;
        r(l, y + v, w, 2, 35);
        if (deep > 0.4 || f < 0.5) r(l, y + v + 2, w, 1, 34);
      }
      for (let i = -FARM.half; i <= FARM.half; i += 3)
        r(x + i, y + FARM.eave - 1 + (n(i + 40) > 0.6 ? 1 : 0), 3, 2, 35);
    }
    r(smoke.x - 7, smoke.y - 1, 15, 3, 35);
  }
  // Windows: sky reflections by day, warm light after dusk.
  const lit = minute >= daylight(minute, season).dusk - 25;
  for (const win of [FARM.window, FARM.gableWindow, ...FARM.extra]) {
    const u = x + win.x - win.w / 2,
      v = y + win.y;
    if (lit) {
      r(u, v, win.w, win.h, 47);
      r(u, v + win.h / 2, win.w, win.h / 2, 12);
      r(x + win.x, v, 1, win.h, 2);
      r(u, v + Math.floor(win.h / 2) - 1, win.w, 1, 2);
    }
  }
  // Flowers nodding in the window box.
  if (FARM.box)
    for (let i = 0; i < 5; i++)
      r(
        x + FARM.window.x - 9 + i * 4,
        y + FARM.window.y + 12 + Math.sin(t + i) * 0.6,
        2,
        2,
        winter ? 35 : [25, 12, 20, 34][season],
      );
  // The door stands open when someone is on the porch.
  if (near) {
    const d = x + FARM.door - FARM.doorWidth / 2;
    r(d, y + FARM.doorTop, FARM.doorWidth, FARM.doorHeight, 40);
    r(d, y + FARM.doorTop, 3, FARM.doorHeight, 46);
    r(d + 3, y + FARM.doorTop + FARM.doorHeight - 1, FARM.doorWidth - 3, 1, 45);
  }
}
export function firelight(r: Paint, c: Context, a: Air) {
  for (let j = 0; j < 10; j++) {
    const x = 240 + Math.cos(j * 0.63) * 11,
      y = 171 + Math.sin(j * 0.63) * 6;
    r(x - 1, y - 1, 4, 3, 16);
    r(x, y - 2, 3, 2, 17);
  }
  for (const d of [-1, 1])
    for (let i = -6; i <= 6; i++) r(240 + i, 170 + i * 0.35 * d, 2, 3, 2);
  for (let k = 0; k < 5; k++) {
    const x = 235 + k * 2,
      y = 166 - Math.sin(a.t * 9 + k * 1.7) * 3;
    r(x, y, 4, 172 - y, 20);
    r(x + 1, y + 2, 2, 170 - y, 12);
    const f = (a.t * 0.7 + k / 5) % 1;
    c.globalAlpha = 1 - f;
    r(
      x + Math.sin(a.t * 4 + k) * 3 + f * a.weather * 6,
      167 - 18 * f,
      1,
      2,
      46,
    );
  }
  c.globalAlpha = 1;
}
