import {
  tiers,
  edge,
  stairs,
  stairWidth,
  CLIFF,
} from '../lib/islandSeasons.ts';
import { inLake } from '../lib/islandLayout.ts';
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

/**
 * The rock face of each plateau tier, tile by tile. Boulders are laid in
 * staggered courses of uneven width with rounded corners, lit from the top
 * left; the face darkens towards its foot; grass hangs over the lip; the
 * ends of a run turn a corner with an outline; steps are cut into the rock.
 */
function cliffs(r: Paint, season: number, left: number, right: number) {
  const grass = (k: number) => 304 + season * 6 + k;
  for (let k = 0; k < tiers.length; k++) {
    for (let x = Math.max(left, -1504); x < Math.min(right, 2032); x++) {
      const top = edge(k, x);
      if (top === -Infinity) continue;
      const prev = edge(k, x - 1),
        next = edge(k, x + 1);
      for (let j = 0; j < CLIFF; j++) {
        const y = top + j;
        if (inLake(x, y + 2)) continue;
        // Irregular boulders: the nearest of a jittered set of centres owns
        // each pixel; the seams between them are cracks, and each boulder
        // is lit on its upper left and shaded on its lower right.
        const gx = Math.floor(x / 12),
          gy = Math.floor(j / 10);
        let d1 = 1e9,
          d2 = 1e9,
          cx = 0,
          cy = 0;
        for (let b = gy - 1; b <= gy + 1; b++)
          for (let a = gx - 1; a <= gx + 1; a++) {
            const px = a * 12 + 2 + hash(a, b + k * 31) * 8,
              py = b * 10 + 1 + hash(b + 9, a + k * 17) * 8;
            const d = Math.hypot((x - px) * 0.85, y - top - py);
            if (d < d1) {
              d2 = d1;
              d1 = d;
              cx = px;
              cy = py;
            } else if (d < d2) d2 = d;
          }
        const lean = (-(x - cx) * 0.5 - (j - cy) * 0.9) / 6;
        let c: number;
        if (d2 - d1 < 1.2) c = ROCK.deep;
        else if (lean > 0.55) c = ROCK.lit;
        else if (lean > 0.1) c = ROCK.light;
        else if (lean > -0.45) c = ROCK.body;
        else c = ROCK.dark;
        // Out of the light towards the foot.
        if (j > CLIFF - 8 && c !== ROCK.deep)
          c =
            c === ROCK.lit
              ? ROCK.light
              : c === ROCK.light
                ? ROCK.body
                : ROCK.dark;
        if (j < 10 && c === ROCK.lit && hash(x, y) < 0.18) c = grass(2);
        r(x, y, 1, 1, c);
      }
      // Grass hangs over the lip.
      r(x, top - 1, 1, 1, grass(1));
      r(x, top, 1, 1, grass(0));
      const drip = Math.floor(hash(x, k + 7) * 5) - 2;
      if (drip > 0) r(x, top + 1, 1, drip, grass(1 + (x % 2)));
      r(x, top + 1 + Math.max(0, drip), 1, 1, ROCK.deep);
      // The foot meets the ground with a dark line and a soft shadow.
      r(x, top + CLIFF - 1, 1, 1, ROCK.out);
      r(x, top + CLIFF, 1, 3, SHADOW);
      // Fallen stones at the foot.
      if (hash(x, k + 41) < 0.05 && !inLake(x, top + CLIFF + 2)) {
        const big = hash(k, x) < 0.4;
        r(x - 1, top + CLIFF - 1, big ? 5 : 3, big ? 4 : 3, ROCK.out);
        r(x, top + CLIFF - 1, big ? 3 : 2, big ? 2 : 1, ROCK.light);
        r(x, top + CLIFF + (big ? 1 : 0), big ? 3 : 2, 1, ROCK.dark);
        r(x + (big ? 4 : 2), top + CLIFF + 1, 2, 2, SHADOW);
      }
      // Where the run steps, the face turns a corner.
      for (const [other, side] of [
        [prev, -1],
        [next, 1],
      ] as const) {
        if (other === top) continue;
        const from = other === -Infinity ? top : Math.max(top, other + CLIFF),
          to = top + CLIFF;
        if (from < to) {
          r(x, from, 1, to - from, ROCK.out);
          r(x - side, from, 1, to - from, side < 0 ? ROCK.lit : ROCK.deep);
        }
        // The plateau's side edge, seen from above, where it is higher.
        if (other > top) {
          r(x, top - 1, 1, 1, ROCK.out);
        } else if (other !== -Infinity) {
          for (let y = other + CLIFF; y < top; y++) {
            r(x, y, 1, 1, ROCK.out);
            r(x - side, y, 1, 1, ROCK.light);
            r(x - 2 * side, y, 1, 1, ROCK.body);
          }
        }
      }
    }
  }
  // Steps: treads lit on top, risers in shade, rock cheeks, worn ground at
  // both ends where the paths arrive.
  for (const st of stairs) {
    const top = edge(st.tier, st.x),
      x0 = st.x - stairWidth - 2,
      w = stairWidth * 2 + 5;
    if (x0 > right || x0 + w < left) continue;
    r(x0 + 1, top - 4, w - 2, 4, 68);
    for (let y = top - 1; y < top + CLIFF + 1; y += 4) {
      r(x0 + 2, y, w - 4, 2, 230);
      r(x0 + 2, y + 2, w - 4, 1, 229);
      r(x0 + 2, y + 3, w - 4, 1, 228);
      r(x0 + 2, y, 3, 1, 333);
    }
    r(x0, top - 1, 2, CLIFF + 2, ROCK.light);
    r(x0 + w - 2, top - 1, 2, CLIFF + 2, ROCK.dark);
    r(x0 - 1, top - 1, 1, CLIFF + 2, ROCK.out);
    r(x0 + w, top - 1, 1, CLIFF + 2, ROCK.out);
    r(x0 + 1, top + CLIFF + 1, w - 2, 5, 68);
    r(x0 + 1, top + CLIFF + 1, w - 2, 1, 229);
  }
}

export function terrain(
  r: Paint,
  spots: Record<string, Spot>,
  own: (id: string) => boolean,
  season = 1,
  left = -1504,
  right = 2032,
) {
  cliffs(r, season, left, right);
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
