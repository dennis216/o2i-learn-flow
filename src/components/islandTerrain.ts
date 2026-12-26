import {
  corners,
  type Corner,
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
import { bush as artBush } from './islandArt.ts';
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
      const slope = edge(k, x + 3) - edge(k, x - 3),
        turn = Number.isFinite(slope)
          ? Math.max(-0.7, Math.min(0.7, -slope * 0.1))
          : 0;
      // A crack running down from the lip here and there.
      const crack =
        hash(x, k + 61) < 0.035 ? 4 + Math.floor(hash(k, x + 3) * 14) : 0;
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
        // Where the edge turns, the face turns with it: towards the west
        // (the light) it brightens, towards the east it falls into shade.
        let c = rock(x, y, k, wall ? (wall.facing > 0 ? 0.6 : -0.3) : turn);
        // Out of the light towards the foot.
        if (j > CLIFF - 8 && c !== ROCK.deep) c = darker(c);
        if (j < 10 && c === ROCK.lit && hash(x, y) < 0.18) c = grass(2);
        if (crack && j > 2 && j < 2 + crack) c = ROCK.deep;
        r(x, y, 1, 1, c);
        if (crack && j > 2 && j < 2 + crack && (j + x) % 3 === 0)
          r(x + 1, y, 1, 1, ROCK.dark);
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
  for (const c of corners) {
    if (c.x < left - 40 || c.x > right + 40) continue;
    dressCorner(r, c, grass);
  }
  for (const st of stairs) flight(r, st, grass, left, right);
}

/**
 * Dressing for a corner, read from its type and variant: bushes, ferns and
 * moss on the vegetated ones, a boulder pile at a run's end, moss at the
 * turn and loose stones at the foot of the rest. Visual only: it stays on
 * the rock or at its foot, inside the cells the terrain data already marks
 * as rock.
 */
function dressCorner(r: Paint, c: Corner, grass: (k: number) => number) {
  const { k, x, side, type, variant } = c;
  const along = (d: number) => (side > 0 ? x : x - 1) + side * d;
  const seed = x * 3 + k * 101;
  const boulder = (u: number, v: number, w: number, h: number) => {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const ex = (i - (w - 1) / 2) / (w / 2),
          ey = (j - (h - 1) / 2) / (h / 2);
        const e = ex * ex + ey * ey;
        if (e > 1.05) continue;
        const col =
          e > 0.7
            ? ROCK.out
            : ex + ey < -0.6
              ? ROCK.lit
              : ex + ey < 0.1
                ? ROCK.light
                : ex + ey < 0.7
                  ? ROCK.body
                  : ROCK.dark;
        r(u + i, v + j, 1, 1, col);
      }
    r(u + 1, v + h, w - 1, 1, SHADOW);
  };
  if (type === 'grassy') {
    // A low bush sitting on the lip at the turn, its leaves in clumps with
    // a dark underside where it overhangs the face; short ferns tumbling
    // over the edge beside it; moss on the rock below.
    const bx = along(3 + variant * 2),
      top = edge(k, bx),
      size = [5, 6, 8][variant];
    artBush(r, bx - 8, top, [0.45, 0.55, 0.7][variant], seed);
    for (let f = 0; f < 2 + variant; f++) {
      const u = along(f * 4 + 1 + (f > 0 ? size : 0)),
        t = edge(k, u),
        len = 3 + Math.floor(hash(u, seed) * 3);
      for (let j = 0; j < len; j++) {
        r(u, t + j, 1, 1, grass(1));
        if (j % 2 === 0) r(u + 1 - (j & 2), t + j, 1, 1, grass(2));
      }
    }
    for (let m = 0; m < 6 + variant * 2; m++) {
      const u = along(Math.floor(hash(m, seed) * 14)),
        t = edge(k, u);
      r(u, t + 3 + Math.floor(hash(seed, m) * 10), 1 + (m % 2), 1, grass(1));
    }
    return;
  }
  if (type === 'endBoulders') {
    const t = edge(k, along(0));
    const n = 2 + variant;
    for (let i = 0; i < n; i++) {
      const w = 6 + Math.floor(hash(i, seed) * 6),
        h = 4 + Math.floor(hash(seed, i) * 4);
      boulder(
        along(i * 5) - (side < 0 ? w : 0),
        t + CLIFF - h + 2 - (i % 2) * 3,
        w,
        h,
      );
    }
    return;
  }
  // Moss where the edge turns, and a few loose stones at the foot.
  const u = along(1),
    t = edge(k, u);
  if (!Number.isFinite(t)) return;
  for (let i = 0; i < 3 + variant; i++)
    r(
      along(i),
      edge(k, along(i)) + 1 + Math.floor(hash(i, seed) * 4),
      1 + (i % 2),
      1,
      grass(2),
    );
  if (type !== 'inner' && variant > 0)
    boulder(
      along(3 + variant * 2) - 2,
      edge(k, along(3)) + CLIFF - 1,
      4 + variant,
      3 + variant,
    );
}

/**
 * A flight of steps in a cut through the face. The treads are deep and the
 * risers short, so in this view the flight reads as a climb rather than a
 * wall: each tread has a shaded back under the nose of the step above, a
 * lit top and a bright nose; each riser is a two-pixel dark band. The cut's
 * walls are rough rock of uneven width, the shaded one on the west; worn
 * ground at both ends runs into the paths; the last step throws a contact
 * shadow on the ground. Three builds: dressed stone slabs, rough natural
 * rock, and timber risers holding back packed earth.
 */
function flight(
  r: Paint,
  st: (typeof stairs)[number],
  grass: (k: number) => number,
  left: number,
  right: number,
) {
  const top = edge(st.tier, st.x),
    half = stairWidth + 1,
    x0 = st.x - half,
    x1 = st.x + half,
    from = top - 10,
    to = top + CLIFF + 2,
    seed = st.x * 7 + st.tier;
  if (x0 - 8 > right || x1 + 8 < left) return;
  const kind = st.kind;
  const WOOD = { out: 200, dark: 235, wood: 236, light: 237, top: 238 };
  // Worn ground where the paths arrive, ragged at the edges.
  for (let u = x0 - 2; u <= x1 + 2; u++) {
    const reach = 2 + Math.floor(hash(u, seed) * 4),
      fade = u < x0 || u > x1 ? 2 : 0;
    for (let v = 1; v <= reach - fade; v++) {
      r(
        u,
        from - v,
        1,
        1,
        v === reach - fade && hash(u, v + seed) < 0.5 ? grass(1) : 68,
      );
      r(
        u,
        to + v,
        1,
        1,
        v === reach - fade && hash(v, u + seed) < 0.5 ? grass(1) : 68,
      );
    }
  }
  const steps = 6,
    rise = (to - from) / steps;
  for (let n = 0; n < steps; n++) {
    const y = Math.round(from + n * rise),
      h = Math.round(from + (n + 1) * rise) - y;
    // Where joints fall across this tread.
    const cut1 = x0 + 4 + Math.floor(hash(n, seed) * 8),
      cut2 = cut1 + 7 + Math.floor(hash(seed, n) * 6);
    for (let u = x0; u <= x1; u++) {
      // Natural rock: the front edge of each tread wanders.
      const lip =
        kind === 'natural' ? Math.round((hash(u >> 2, n + seed) - 0.5) * 2) : 0;
      const riser =
          (kind === 'wood' ? 3 : 2) +
          (kind === 'natural' && hash(u >> 3, n) < 0.3 ? 1 : 0),
        tread = h - riser + lip,
        joint = (u === cut1 || u === cut2) && kind !== 'wood';
      for (let v = 0; v < h + (n === steps - 1 ? 0 : lip); v++) {
        const yy = y + v;
        let c: number;
        if (v >= tread) {
          // Riser.
          if (kind === 'wood')
            c =
              v === tread
                ? WOOD.top
                : v === h - 1 || (u + n * 5) % 9 === 0
                  ? WOOD.dark
                  : WOOD.light;
          else c = v === tread ? ROCK.dark : ROCK.deep;
        } else if (kind === 'wood') {
          // Packed earth behind the timber, worn paler in the middle.
          c =
            v === 0
              ? 70
              : Math.abs(u - st.x) < 5 && hash(u, yy) < 0.6
                ? 69
                : 68;
        } else if (joint) c = v === tread - 1 ? ROCK.dark : ROCK.body;
        else if (v === 0)
          c = ROCK.body; // shade under the step above
        else if (v === tread - 1)
          c = ROCK.lit; // the nose
        else {
          c = ROCK.light;
          if (Math.abs(u - st.x) < 5 && hash(u, yy) < 0.5) c = ROCK.lit;
          if (hash(u * 3, yy) < 0.06) c = ROCK.body;
        }
        r(u, yy, 1, 1, c);
      }
      if (kind === 'natural' && hash(u, n + seed) < 0.06)
        r(u, y + 1, 1, 1, grass(1));
    }
    if (kind === 'wood') {
      // Stakes holding each timber, and its end grain.
      r(x0 + 1, y + h - 3, 2, 3, WOOD.out);
      r(x1 - 2, y + h - 3, 2, 3, WOOD.out);
      r(x0 + 1, y + h - 3, 1, 1, WOOD.light);
      r(x1 - 2, y + h - 3, 1, 1, WOOD.light);
    }
    if (hash(n, seed + 3) < 0.4)
      r(x1 - 3 - Math.floor(hash(seed, n + 3) * 7), y + 1, 2, 1, grass(1));
  }
  // The walls of the cut: rough rock of wandering width, each side its own
  // shape; the west wall faces east into shade and shades the treads, the
  // east wall faces west into the light.
  for (let y = from - 1; y < to; y++) {
    const wl =
        3 +
        Math.round(
          (Math.sin(y / 4 + seed) + 1) * 1.2 + hash(y >> 2, seed) * 1.4,
        ),
      wr =
        3 +
        Math.round(
          (Math.sin(y / 5.3 + seed * 2) + 1) * 1.1 + hash(seed, y >> 2) * 1.4,
        );
    for (let i = 1; i <= wl; i++) {
      const u = x0 - i;
      r(
        u,
        y,
        1,
        1,
        i === wl
          ? ROCK.out
          : i === 1
            ? ROCK.dark
            : rock(u, y, st.tier + 3, -0.6),
      );
    }
    for (let i = 1; i <= wr; i++) {
      const u = x1 + i;
      r(
        u,
        y,
        1,
        1,
        i === wr
          ? ROCK.out
          : i === 1
            ? ROCK.light
            : rock(u, y, st.tier + 5, 0.9),
      );
    }
    // The west wall's shadow across the steps, ragged.
    r(x0, y, 1 + Math.round(hash(y >> 1, seed + 1) * 2), 1, SHADOW);
    if (hash(y, seed + 9) < 0.07) r(x0 - 2, y, 1, 1, grass(1));
    if (hash(seed + 9, y) < 0.07) r(x1 + 2, y, 1, 1, grass(2));
  }
  // Grass curls over the tops of the walls.
  for (let u = x0 - 7; u <= x1 + 7; u++) {
    if (u >= x0 && u <= x1) continue;
    r(u, from - 2, 1, 1 + Math.round(hash(u, seed + 5)), grass(1));
  }
  // The bottom step's contact shadow on the ground.
  r(x0 - 1, to, x1 - x0 + 3, 1, SHADOW);
  for (let u = x0; u <= x1; u++)
    if (hash(u, seed + 2) < 0.5) r(u, to + 1, 1, 1, SHADOW);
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
    // A fir in three tiers: each a cone lit from the front-left, darker
    // round its far side, with ragged branch tips along its lower edge and
    // snow lying on its upper face, thinning toward the shaded side.
    r(x - 2, y - 8, 5, 9, 2);
    r(x + 1, y - 8, 2, 9, 1);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 13; i++) {
        const w = Math.round(i * (0.55 + 0.13 * j)),
          row = y - 34 + j * 9 + i;
        for (let u = -w; u <= w; u++) {
          const f = w ? u / w : 0;
          // Ragged tips: the lowest row only every other pixel.
          if (i === 12 && (u + j) % 2 !== 0) continue;
          let c = f < -0.45 ? 6 : f > 0.35 ? 4 : 5;
          if (i === 12 || Math.abs(f) > 0.92) c = 4;
          if ((u * 7 + i * 3 + j) % 11 === 0 && f < 0.3) c = 6;
          // Snow on the upper face, thinner on the right.
          if (i < 3 + (f < 0 ? 1 : 0) && !(i === 2 && (u + j) % 3 === 0))
            c = f > 0.4 ? 32 : 15;
          r(x + u, row, 1, i === 12 ? 1 : 2, c);
        }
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
    // Presents: boxes with a lit lid, a shaded side and a ribbon.
    for (let j = 0; j < 3; j++) {
      const bx = x + j * 8 - 14,
        c = j % 2 ? 24 : 19;
      r(bx, y - 5, 7, 6, c);
      r(bx, y - 6, 7, 2, j % 2 ? 25 : 20);
      r(bx + 6, y - 5, 1, 6, 1);
      r(bx + 2, y - 6, 2, 7, 12);
      r(bx, y + 1, 8, 1, 38);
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
