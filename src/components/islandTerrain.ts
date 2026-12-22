import { hills, stairs, brink } from '../lib/islandSeasons.ts';
import { lawnBand } from './islandGround.ts';
import type { Paint } from './islandPixels';
import { outposts } from '@/lib/islandAtlas';
import type { Spot } from '@/lib/island';

const hash = (x: number, y: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
const ROCK = {
  out: 328,
  deep: 329,
  dark: 330,
  body: 331,
  light: 332,
  lit: 333,
};
const SHADOW = 227;

export function terrain(
  r: Paint,
  spots: Record<string, Spot>,
  own: (id: string) => boolean,
  season = 1,
) {
  const grass = (k: number) => 304 + season * 6 + k;
  // Each plateau: a grassy top that continues the meadow, an uneven rock
  // face below its lip with vertical cracks, lit on the left and shaded on
  // the right, an overhang shadow under the lip and a contact shadow where
  // the face meets the ground. The lip follows brink(), so walking and the
  // stairs match the picture.
  for (const [k, [x, y, w]] of hills.entries()) {
    for (let i = -w; i <= w; i++) {
      const u = x + i,
        { lip, foot } = brink(k, u),
        top = Math.round(foot - ((foot - lip) / 0.82) * 2);
      const l = Math.round(lip),
        f = Math.round(foot + (hash(i, k) - 0.5) * 2);
      const side = i / w;
      // Top: the meadow's shades, one step lighter, a darker contour line.
      for (let v = top; v < l; v++) {
        const band = lawnBand(u, v);
        r(u, v, 1, 1, grass(Math.min(5, band + (v - top < 2 ? 0 : 1))));
      }
      r(u, top, 1, 1, grass(0));
      // Face.
      const lean = side < -0.35 ? 1 : side > 0.35 ? -1 : 0;
      for (let v = l; v <= f; v++) {
        const depth = (v - l) / Math.max(1, f - l);
        let c = lean > 0 ? ROCK.light : lean < 0 ? ROCK.dark : ROCK.body;
        if (depth > 0.75) c = lean > 0 ? ROCK.body : ROCK.dark;
        // Vertical cracks and the odd ledge.
        if ((i + k * 7 + 400) % 7 === 0 && hash(i, v >> 2) > 0.3) c = ROCK.deep;
        else if ((i + k * 7 + 400) % 7 === 1 && depth < 0.8)
          c = lean < 0 ? ROCK.body : ROCK.lit;
        if (hash(i >> 2, v) < 0.04) c = ROCK.lit;
        r(u, v, 1, 1, c);
      }
      // Under the lip the overhang throws a shadow; a lit edge on the lip.
      r(u, l, 1, 2, ROCK.deep);
      r(u, l - 1, 1, 1, grass(5));
      if (hash(i, k + 3) < 0.35)
        r(u, l, 1, 1 + Math.floor(hash(k, i) * 3), grass(2));
      // The foot: a dark line and a soft contact shadow on the ground.
      r(u, f, 1, 1, ROCK.out);
      r(u, f + 1, 1, 3, SHADOW);
      if (hash(i * 3, k) < 0.04) {
        r(u, f - 1, 3, 2, 229);
        r(u, f - 1, 2, 1, 230);
      }
    }
    // Ends of the face taper into the ground instead of floating.
    for (const d of [-1, 1]) {
      const u = x + d * w,
        { foot } = brink(k, u - d * 2);
      r(u - (d < 0 ? 3 : 0), Math.round(foot) - 2, 4, 3, SHADOW);
    }
  }
  // Stone steps set into each face: treads lit on top, risers in shade,
  // rock cheeks either side, and a worn patch of dirt at the bottom.
  for (const [k, st] of stairs.entries()) {
    const { lip, foot } = brink(k, st.x),
      top = Math.round(lip) - 3,
      base = Math.round(foot) + 2;
    r(st.x - 9, top, 19, base - top + 2, ROCK.out);
    for (let v = top; v < base; v += 4) {
      r(st.x - 7, v, 15, 2, 230);
      r(st.x - 7, v, 4, 1, 230);
      r(st.x - 7, v + 2, 15, 2, 228);
      r(st.x - 7, v + 3, 15, 1, ROCK.deep);
    }
    r(st.x - 9, top, 2, base - top, ROCK.light);
    r(st.x + 8, top, 2, base - top, ROCK.dark);
    r(st.x - 8, base + 1, 17, 3, 68);
    r(st.x - 8, base + 1, 17, 1, 70);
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
