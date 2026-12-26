import {
  coverAt,
  elevation,
  sites,
  phaseAt,
  keyOf,
  icons,
} from '../lib/islandSeasons.ts';
import { stamp } from '../lib/islandDecor.ts';
import type { Paint } from './islandPixels';
import type { IslandSave, Job } from '../lib/island';
const rng = (n: number) => Math.abs(Math.sin(n * 8.633 + 2) * 11839) % 1;
export function drawGround(
  r: Paint,
  s: IslandSave,
  season: number,
  job: Job | undefined,
  t: number,
) {
  for (const [i, [x, y]] of sites.entries()) {
    const depth = coverAt(s, season, i);
    const level = phaseAt(s, season, i);
    const working = job?.spot === 'field' + i;
    const amount = depth * (working && job.seasonal?.clear ? 1 - t : 1);
    const z = keyOf(season, i);
    for (let k = 0; k < amount * 6; k++) {
      const a = (rng(i * 778 + k) - 0.5) * 42,
        b = (rng(k + 29) - 0.5) * 17;
      const u = x + a,
        v = y + b - elevation(x + a, y + b);
      if (season === 3) {
        const size = 2 + Math.floor(amount / 4);
        r(u - size - 1, v, 2 * size + 2, 2, 17);
        r(u - size, v - 1, size * 2, 2, 18);
        r(u - size, v - size, size * 2, size, 15);
      } else if (season === 1) {
        const h = 2 + Math.floor(rng(k + 81) * amount * 0.65);
        r(u, v - h, 1, h, 5);
        r(u + 1, v - h + 1, 1, 2, 6);
        if (k % 7 === 0) r(u - 1, v - h, 3, 2, 12);
      } else {
        const n = (season === 2 ? [21, 20, 9, 19] : [15, 25, 26, 24])[k % 4];
        r(u, v, 3, 1, n);
        r(u + (k % 2), v - 1, 2, 1, n);
        if (k % 4 === 0) r(u + 3, v, 1, 1, 3);
      }
    }
    // Lasting signs of the five local repairs survive later storms.
    for (let k = 0; k < Math.min(5, level); k++) {
      const u = x - 24 + k * 12,
        b = y - 11 - (k % 2) * 4;
      stamp(r, icons[z * 5 + k], u, b - elevation(u, b), k === 4 ? 2 : 1);
    }
    if (working)
      for (let k = 0; k < 13; k++) {
        const f = (t * 2 + k * 0.12) % 1,
          u = x + k * 0.8 + 18 * f,
          v = y - elevation(x, y) - Math.sin(f * Math.PI) * 13;
        r(u, v, 2, 2, [25, 5, 21, 15][season]);
      }
  }
}
export function snowCap(
  r: Paint,
  x: number,
  y: number,
  depth: number,
  conifer: boolean,
) {
  if (!depth) return;
  const d = Math.min(6, Math.ceil(depth * 0.5)),
    sag = Math.floor(depth / 4);
  for (const [dx, dy, w] of conifer
    ? [
        [0, -48, 3],
        [0, -34, 5],
        [0, -22, 8],
      ]
    : [
        [-2, -46, 6],
        [9, -33, 6],
        [-10, -32, 7],
        [1, -22, 6],
      ]) {
    const width = w + d * 0.48;
    for (let j = -Math.floor(width); j <= width; j++) {
      const lift = Math.round(((j * j) / (width * width)) * 3);
      r(x + dx + j, y + dy + lift + sag - d, 1, d + 2, 18);
      r(x + dx + j, y + dy + lift + sag - d, 1, d + 1, 15);
    }
    if (depth >= 9) r(x + dx + w - 1, y + dy + sag, 1, 4, 14);
  }
}
export function weatherMotion(
  r: Paint,
  s: IslandSave,
  season: number,
  time: number,
  wind: number,
) {
  for (const [i, [x, y]] of sites.entries()) {
    const amount = coverAt(s, season, i);
    const high = elevation(x, y);
    if (season === 3 && amount >= 6) {
      const u = x - 16;
      r(u, y - 8 - high, 1, 8, 2);
      r(u - 1, y - 8 - high, 4, 2, 20);
      if (amount >= 9) r(u - 1, y - 4 - high, 3, 1, 20);
    }
    if (phaseAt(s, season, i) >= 5) {
      const zone = keyOf(season, i);
      const u = x + 24,
        v = y - 11 - elevation(x + 24, y - 11);
      const wave = Math.sin(time * 2 + zone);
      if ([14, 18, 19].includes(zone)) {
        const color = wave > 0.25 ? 12 : 9;
        r(u - 3, v - 11, 7, 4, color);
        r(u - 1, v - 12, 3, 5, 15);
        if (zone === 19)
          for (let k = 1; k < 7; k++) r(u + k * 3, v - 11 + k * wave, 2, 1, 12);
      } else if ([1, 4, 9, 16].includes(zone)) {
        const dx = u + wave * 14,
          dy = v - 14 - Math.sin(time * 3) * 5;
        const flap = Math.sin(time * 12) * 2;
        r(dx - 2, dy, 5, 2, 15);
        r(dx - 4, dy + flap, 3, 1, 2);
        r(dx + 2, dy + flap, 3, 1, 2);
        r(dx + 3, dy, 1, 1, 9);
      } else if ([2, 7, 12, 17].includes(zone)) {
        const cy = y - 24,
          cx = x - 58;
        const offset = wave * 9;
        r(cx + offset - 5, cy, 11, 1, 14);
        r(cx + offset - 3, cy + 2, 7, 1, 15);
        if (zone === 2) {
          const jump = cy - 8 * Math.max(0, wave);
          r(cx + offset - 3, jump - 3, 6, 4, 5);
          r(cx + offset - 2, jump - 4, 1, 1, 0);
          r(cx + offset + 1, jump - 4, 1, 1, 0);
        } else if (zone === 12) {
          r(cx + offset - 3, cy - 2, 7, 2, 9);
          r(cx + offset, cy - 5, 2, 3, 15);
        }
      } else if ([3, 0, 8, 13].includes(zone)) {
        for (let j = 0; j < 3; j++) {
          const bx = u + Math.sin(time * 2 + j * 2) * 10,
            by = v - 12 + Math.cos(time * 3 + j * 5) * 5;
          r(bx, by, 3, 2, 1);
          r(bx + 1, by, 1, 2, 12);
          r(bx, by - 1, 2, 1, 15);
        }
      } else if (zone === 15) {
        for (let j = 0; j < 4; j++)
          r(
            u + Math.sin(time + j) * 2,
            v - 12 - ((time * 5 + j * 4) % 16),
            3,
            2,
            18,
          );
      } else if (zone === 11) {
        const dx = u + wave * 8;
        r(dx - 4, v - 5, 3, 5, 2);
        r(dx - 1, v - 3, 5, 3, 3);
        r(dx + 3, v - 4, 2, 2, 2);
        r(dx + 4, v - 4, 1, 1, 0);
      } else {
        r(u, v - 16, 1, 10, 2);
        for (let j = 0; j < 7; j++)
          r(
            u + j,
            v - 16 + Math.sin(time * 3 + j / 3) * 1.5,
            1,
            4,
            zone === 10 ? 20 : 12,
          );
      }
    }
    if (!amount) continue;
    for (let j = 0; j < Math.min(6, amount); j++) {
      const f = (time * (0.21 + wind * 0.12) + rng(21 * i + j)) % 1;
      const u =
        x +
        Math.sin(time * 1.5 + j * 4 + i) * 6 +
        rng(j + 11) * 23 -
        12 +
        wind * (f - 0.5) * 12;
      const v = y - high - (1 - f) * 42;
      if (season === 1) {
        const h = 4 + Math.sin(time * 2 + j) * 2;
        r(u, v, 2, 2, 12);
        r(u + 1, v - h, 1, 2, 15);
      } else {
        r(u, v, season === 3 ? 1 : 3, 2, [25, 12, j % 2 ? 20 : 9, 15][season]);
        if (season === 2) r(u + 1, v - 1, 1, 1, 3);
      }
    }
  }
}
