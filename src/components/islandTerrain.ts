import {
  tiers,
  edge,
  stairs,
  stairWidth,
  CLIFF,
  SIDE,
  sideWall,
  waterAt,
} from '../lib/islandLand.ts';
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
 * One pixel of rock: irregular boulders, the nearest of a jittered set of
 * centres owning each pixel; the seams between them are cracks, and each
 * boulder is lit on its upper left. `tone` shifts the whole surface darker
 * (positive) or lighter (negative), for walls turned away from the light.
 */
function rock(x: number, y: number, k: number, tone: number) {
  const gx = Math.floor(x / 12),
    gy = Math.floor(y / 10);
  let d1 = 1e9,
    d2 = 1e9,
    cx = 0,
    cy = 0;
  for (let b = gy - 1; b <= gy + 1; b++)
    for (let a = gx - 1; a <= gx + 1; a++) {
      const px = a * 12 + 2 + hash(a, b + k * 31) * 8,
        py = b * 10 + 1 + hash(b + 9, a + k * 17) * 8;
      const d = Math.hypot((x - px) * 0.85, y - py);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        cx = px;
        cy = py;
      } else if (d < d2) d2 = d;
    }
  if (d2 - d1 < 1.2) return ROCK.deep;
  const lean = (-(x - cx) * 0.5 - (y - cy) * 0.9) / 6 - tone * 0.45;
  if (lean > 0.55) return ROCK.lit;
  if (lean > 0.1) return ROCK.light;
  if (lean > -0.45) return ROCK.body;
  return ROCK.dark;
}
const darker = (c: number) =>
  c === ROCK.lit ? ROCK.light : c === ROCK.light ? ROCK.body : ROCK.dark;

/**
 * The cliff tileset, drawn from the terrain data. Front faces two tiles
 * high, with grass hanging over the lip and a dark foot with fallen stones;
 * side walls SIDE px wide where a run steps, lit when they face west and in
 * shade when they face east; outer corners rounded where a face turns into
 * a side; inner corners where a face runs into the next run's side wall.
 */
function cliffs(r: Paint, season: number, left: number, right: number) {
  const grass = (k: number) => 304 + season * 6 + k;
  for (let k = 0; k < tiers.length; k++) {
    for (let x = Math.max(left, -1504); x < Math.min(right, 2032); x++) {
      const top = edge(k, x);
      if (top === -Infinity) continue;
      const wall = sideWall(k, x);
      // Side wall above the face.
      if (wall) {
        const { from, to, facing, depth } = wall;
        for (let y = Math.max(from, top - 420); y < to; y++) {
          if (waterAt(x, y)[1] > 0) continue;
          // The outer edge bulges and draws in with the boulders, and the
          // grass on top wanders, so the wall is no ruled frame: outline,
          // rock, a shaded band, then the plateau's grass curling over.
          const bulge = Math.max(
              0,
              Math.min(
                2,
                Math.round(
                  1 +
                    Math.sin(y / 7 + from) * 0.8 +
                    Math.sin(y / 3.3 + from * 2) * 0.5,
                ),
              ),
            ),
            lip = SIDE - 2 + Math.round(Math.sin(y / 6 + from * 3) * 0.8);
          if (depth < bulge) continue;
          let c: number;
          if (depth === bulge) c = ROCK.out;
          else if (depth > lip) c = grass(0);
          else if (depth === lip)
            c = hash(x, y >> 1) < 0.5 ? grass(1) : grass(0);
          else if (depth === lip - 1) c = ROCK.deep;
          else {
            c = rock(x, y, k, facing > 0 ? 0.9 : -0.5);
            if (depth === bulge + 1) c = facing < 0 ? ROCK.lit : ROCK.dark;
          }
          r(x, y, 1, 1, c);
          if (depth === bulge) {
            if (facing > 0) r(x + 1, y, 4, 1, SHADOW);
            else r(x - 1, y, 1, 1, SHADOW);
          }
        }
        // Grass curls over the top of the wall where it meets the run
        // behind it.
        if (from > top - 420) r(x, from - 1, 1, 2, grass(1));
      }
      // Front face.
      for (let j = 0; j < CLIFF; j++) {
        const y = top + j;
        if (waterAt(x, y)[0] === 'falls' || inLake(x, y + 2)) continue;
        // An outer corner: the face turns into the side wall, rounded at
        // its foot.
        if (wall) {
          const e = wall.depth,
            low = CLIFF - 1 - j;
          if (e * e + low * low < 10 && e < 3) continue;
          if (e === 0 || (e < 2 && low < 2)) {
            r(x, y, 1, 1, ROCK.out);
            continue;
          }
        }
        let c = rock(x, y, k, wall ? (wall.facing > 0 ? 0.6 : -0.3) : 0);
        // Out of the light towards the foot.
        if (j > CLIFF - 8 && c !== ROCK.deep) c = darker(c);
        if (j < 10 && c === ROCK.lit && hash(x, y) < 0.18) c = grass(2);
        r(x, y, 1, 1, c);
      }
      if (waterAt(x, top)[0] === 'falls') continue;
      // Grass hangs over the lip.
      r(x, top - 1, 1, 1, grass(1));
      r(x, top, 1, 1, grass(0));
      const drip = Math.floor(hash(x, k + 7) * 5) - 2;
      if (drip > 0) r(x, top + 1, 1, drip, grass(1 + (x % 2)));
      r(x, top + 1 + Math.max(0, drip), 1, 1, ROCK.deep);
      // Where the foot stands in water the rock is wet and dark; elsewhere
      // it meets the ground with a dark line and a soft shadow.
      if (waterAt(x, top + CLIFF)[1] > 0) {
        if (waterAt(x, top + CLIFF - 1)[0] !== 'falls') {
          r(x, top + CLIFF - 3, 1, 1, ROCK.dark);
          r(x, top + CLIFF - 2, 1, 2, ROCK.deep);
        }
        continue;
      }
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
    }
  }
  // Steps cut into the face: a recess in the rock, its back wall in shade,
  // its walls either side, and a flight of steps climbing it. Each step is a
  // lit horizontal tread with a bright nose, then a dark vertical riser down
  // to the next, running the full width, so the flight reads as height. The
  // cut reaches back into the plateau so the top step meets the path there.
  for (const st of stairs) {
    const top = edge(st.tier, st.x),
      half = stairWidth + 1,
      x0 = st.x - half,
      x1 = st.x + half,
      wall = 5,
      from = top - 10,
      to = top + CLIFF + 2;
    if (x0 - wall > right || x1 + wall < left) continue;
    const steps = 6,
      rise = (to - from) / steps;
    for (let n = 0; n < steps; n++) {
      const y = Math.round(from + n * rise),
        h = Math.round(from + (n + 1) * rise) - y,
        tread = 4,
        // Lower steps are nearer the light falling down the cut.
        far = n < 2;
      for (let u = x0; u <= x1; u++) {
        const lip = hash(u >> 2, n + st.x) < 0.3 ? 1 : 0;
        // Tread: the flat top of the step, the lightest stone.
        r(u, y, 1, tread, far ? ROCK.light : ROCK.lit);
        if (hash(u, y + 1) < 0.18) r(u, y + 1 + (u % 2), 1, 1, ROCK.light);
        // The nose of the step catches the light.
        r(u, y + tread - 1 + lip, 1, 1, 333);
        // Riser: the vertical front, in shade, with the rock's grain.
        for (let v = tread + lip; v < h; v++)
          r(
            u,
            y + v,
            1,
            1,
            v === tread + lip
              ? ROCK.deep
              : hash(u >> 1, y + v) < 0.2
                ? ROCK.deep
                : ROCK.dark,
          );
      }
      // The left wall of the cut throws a shadow across the treads.
      r(x0, y, 3, tread, SHADOW);
      if (hash(n, st.x) < 0.5)
        r(
          x1 - 4 - Math.floor(hash(st.x, n) * 6),
          y + tread - 1,
          2,
          1,
          grass(1),
        );
    }
    // The walls of the cut: rock, the left one facing east in shade, the
    // right one facing west in the light, each with an outline.
    for (let y = from - 1; y < to; y++)
      for (let i = 1; i <= wall; i++) {
        const lx = x0 - i,
          rx = x1 + i;
        r(lx, y, 1, 1, i === wall ? ROCK.out : rock(lx, y, st.tier + 3, -0.6));
        r(rx, y, 1, 1, i === wall ? ROCK.out : rock(rx, y, st.tier + 5, 0.9));
      }
    // Grass curls over the top of the cut's walls.
    r(x0 - wall - 1, from - 2, wall + 2, 2, grass(1));
    r(x1 - 1, from - 2, wall + 2, 2, grass(1));
    r(x0 - wall, from - 1, 1, 1, grass(0));
    r(x1 + wall, from - 1, 1, 1, grass(0));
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
