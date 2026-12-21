import { hills, elevation, stairs, brink } from '../lib/islandSeasons.ts';
import type { Paint } from './islandPixels';
import { outposts } from '@/lib/islandAtlas';
import type { Spot } from '@/lib/island';

export function terrain(
  r: Paint,
  spots: Record<string, Spot>,
  own: (id: string) => boolean,
) {
  // Layered contours have a taller shaded rock face on the downhill side.
  for (const [x, y, w, h] of hills) {
    for (let i = -w; i <= w; i++) {
      const u = i / w,
        f = Math.sqrt(1 - u * u),
        v = Math.round(y + Math.sin(i / 17) * 4 + Math.cos(i / 9) * 2),
        height = Math.round(h * f);
      r(x + i, v - height, 1, height * 2, 1);
      r(x + i, v - height, 1, height * 2 - 2, 2);
      r(
        x + i,
        v - height,
        1,
        height * 2 - 5,
        Math.sin(i * 0.25) > 0.78 ? 2 : 3,
      );
      r(x + i, v - height, 1, height * 1.56, 27);
      r(x + i, v - height, 1, height * 1.28, 4);
      r(x + i, v - height, 1, height * 1.18, 6);
      r(x + i, v - height + 1, 1, height, 7);
      r(x + i, v - height + 2, 1, height * 0.82, 8);
      if (i % 9 === 0) r(x + i, v - 5, 3, 2, 7);
      if (i % 11 === 0 && height > 15) r(x + i, v + height * 0.5, 3, 2, 9);
    }
    // An ascending footpath, a rock-lined crest, and a pair of trail posts.
    for (let k = -w; k <= w; k++) {
      const u = x + k,
        b = y + Math.sin(k * 0.09) * h * 0.13;
      const v = b - elevation(u, b);
      r(u, v - 2, 1, 6, 9);
      r(u, v - 2, 1, 4, 10);
      if (k % 9 === 0) r(u, v + 1, 2, 1, 3);
      if (k % 14 === 0) {
        r(u - 1, v + 6, 4, 2, 6);
        r(u, v + 5, 2, 1, 7);
      }
    }
    for (const d of [-1, 1]) {
      const u = x + d * w * 0.64,
        v = y + 5 - elevation(u, y + 5);
      r(u - 1, v - 11, 3, 12, 2);
      r(u - 1, v - 11, 2, 10, 3);
      r(u - 3, v - 9, 7, 3, 15);
      r(u - 3, v - 8, 7, 1, 20);
    }
  }
  // Stone steps cut into each front face: the only way on or off a plateau.
  for (const [k, st] of stairs.entries()) {
    const { lip, foot } = brink(k, st.x),
      top = Math.round(lip) - 3,
      base = Math.round(foot) + 2;
    r(st.x - 9, top, 19, base - top + 1, 1);
    for (let y = top; y < base; y += 4) {
      r(st.x - 7, y, 15, 4, 16);
      r(st.x - 7, y, 15, 2, 18);
      r(st.x - 7, y + 2, 15, 1, 17);
      r(st.x - 6, y, 2, 1, 15);
    }
    r(st.x - 9, top, 2, base - top, 2);
    r(st.x + 8, top, 2, base - top, 2);
    r(st.x - 9, top, 2, 1, 3);
    r(st.x + 8, top, 2, 1, 3);
    r(st.x - 10, base, 21, 2, 9);
  }
  for (const [i, k] of outposts.entries()) {
    const { x, y } = spots[k],
      b: Paint = (dx, dy, w, h, n) => r(x + dx, y + dy, w, h, n);
    const progress = Array.from({ length: 10 }, (_, j) =>
      own('exp-' + k + j),
    ).filter(Boolean).length;
    const color = [20, 24, 9, 14, 25, 23, 17, 15, 11, 19][i];
    for (let j = 0; j < 3; j++) b(-25 + j * 2, 1 + j, 50 - j * 4, 1, 6);
    b(-19, -18, 3, 19, 2);
    b(16, -18, 3, 19, 1);
    b(-21, -12, 42, 4, 1);
    b(-20, -12, 39, 2, 3);
    if (i === 0 || i === 2 || i === 5) {
      b(-3, -48, 4, 48, 1);
      b(-2, -46, 2, 42, 3);
      for (let j = 0; j < 15; j++)
        b(1 + j, -46 + j * 0.25, 1, 11 - j * 0.6, color);
      if (i === 5) {
        for (let j = 0; j < 20; j++) b(j - 12, -26 - j * 0.65, 2, 7, 16);
        b(7, -41, 5, 9, 14);
      }
    } else if (i === 6) {
      for (let j = 0; j < 24; j++) b(-35 + j * 3, -4 + j * 0.4, 2, 9, 2);
      for (let j = 0; j < 75; j++) {
        b(j - 36, -4 + j * 0.13, 1, 2, 17);
        b(j - 36, 3 + j * 0.13, 1, 1, 1);
      }
    } else if (i === 1 || i === 4 || i === 7) {
      for (let j = 0; j < 8; j++) {
        const u = -27 + j * 7,
          v = -18 + (j % 3) * 3;
        b(u, v, 2, 9, 5);
        b(u - 2, v, 6, 3, color);
        b(u, v, 2, 2, 12);
      }
    } else
      for (let j = 0; j < 8; j++) {
        b(-22 + j * 6, -29, 6, 12, j % 2 ? color : 15);
        b(-22 + j * 6, -18, 5, 3, j % 2 ? color : 15);
      }
    for (let j = 0; j < progress; j++) b(-19 + j * 4, -8, 3, 3, 12);
    if (progress >= 5) {
      b(-26, -12, 6, 12, 2);
      b(-28, -16, 10, 6, 12);
    }
    if (progress === 10)
      for (let j = 0; j < 12; j++)
        b(-24 + j * 4, -39 + Math.sin(j / 3) * 4, 3, 4, j % 2 ? 20 : 12);
  }
}
export function ornaments(
  r: Paint,
  holiday: string,
  x: number,
  y: number,
  time: number,
) {
  if (holiday === 'flag') {
    r(x, y - 39, 2, 40, 1);
    r(x - 1, y - 41, 4, 3, 12);
    const wave = (i: number) =>
      Math.round((Math.sin(time * 2 - i / 7) * i) / 24);
    for (let i = 0; i < 48; i++) {
      for (let j = 0; j < 13; j++)
        r(x + 2 + i, y - 38 + j * 2 + wave(i), 1, 2, j % 2 ? 15 : 19);
      if (i < 20) r(x + 2 + i, y - 38 + wave(i), 1, 14, 0);
    }
    for (let j = 0; j < 9; j++)
      for (let k = 0; k < (j % 2 ? 5 : 6); k++) {
        const i = 1 + k * 3 + (j % 2);
        r(x + 2 + i, y - 37 + Math.round(j * 1.4) + wave(i), 1, 1, 15);
      }
  } else if (holiday === 'snow') {
    r(x - 2, y - 8, 5, 9, 2);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 13; i++) {
        const w = i * (0.55 + 0.13 * j);
        r(x - w, y - 34 + j * 9 + i, w * 2 + 1, 2, i < 4 ? 15 : 5);
      }
    for (let j = 0; j < 12; j++)
      r(
        x + Math.sin(j * 7) * (3 + j * 0.42),
        y - 26 + 2 * j,
        2,
        2,
        (j + Math.floor(time)) % 2 ? 12 : 20,
      );
    r(x - 3, y - 35, 7, 2, 12);
    r(x - 1, y - 37, 3, 6, 12);
    for (let j = 0; j < 3; j++) {
      r(x + j * 8 - 14, y - 4, 7, 6, j % 2 ? 24 : 19);
      r(x + j * 8 - 12, y - 4, 2, 6, 12);
    }
  } else if (holiday === 'pumpkin') {
    r(x - 6, y - 9, 13, 9, 20);
    r(x, y - 12, 2, 4, 5);
    r(x - 3, y - 6, 2, 2, 12);
    r(x + 2, y - 6, 2, 2, 12);
  } else if (holiday === 'newYear') {
    for (let i = 0; i < 4; i++) {
      r(x + i * 7, y - 17, 5, 9, 19);
      r(x + i * 7 + 2, y - 10, 1, 5, 12);
    }
  } else if (holiday === 'earth') {
    for (let i = 0; i < 7; i++) {
      r(x + i * 5, y - 5, 2, 6, 5);
      r(x + i * 5 - 1, y - 6, 4, 3, 25);
    }
  }
}
