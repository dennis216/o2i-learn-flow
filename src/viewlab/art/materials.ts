// Surface materials of the art round. Each returns a colour for a point on
// a face: u runs along the face (left to right as seen from outside), v up
// it, p is the world point. Unlike the first lab's materials, every piece
// (shingle, board, log, stone) gets its own tone, its own light edge and its
// own shadow edge, and the shading follows the ramps in palette.ts.
import { h2, type Mat } from '@/lib/islandProjection';
import { BASE, mixC, R, type BaseKey, type RGBn } from './palette';

const fl = Math.floor;
const pick = (r: RGBn[], x: number) =>
  x < 0.18 ? r[2] : x > 0.86 ? r[4] : r[3];

export type Weather = { grime: number; moss: number; seed: number };

/** Roof shingles: staggered courses, uneven tabs, a light butt edge with a
 * shadow line above it, a little moss low down when weathered. */
export function shingleMat(
  tone: BaseKey,
  row: number,
  tab: number,
  w: Weather,
  kind: 'shingle' | 'slate' | 'shake' = 'shingle',
): Mat {
  const r = R(tone),
    m = R('roofMoss');
  return (u, v) => {
    const k = fl(v / row),
      fv = v - k * row;
    const off = h2(k, w.seed) * tab;
    const uu = u + off;
    // Shakes have uneven widths; slates are even.
    const tw =
      kind === 'slate' ? tab : tab * (0.8 + 0.5 * h2(k * 7, fl(uu / tab)));
    const t = fl(uu / tw),
      fu = uu - t * tw;
    const hv = h2(t * 13 + 5, k * 7 + w.seed);
    if (fv > row - 1) return r[1]; // shadow under the next course's butt
    if (fv < 1) return fu < 1 ? r[2] : r[4]; // light butt edge
    if (fu < 1 && fv < row * 0.75) return r[1]; // gap between tabs
    let c = pick(r, hv);
    if (kind === 'shake' && h2(fl(uu), k * 3 + fl(fv)) < 0.12) c = r[2];
    if (fu > tw - 1.2 && fv > 1) c = r[2]; // right side of a tab turns away
    // Moss gathers on low, shaded courses.
    if (w.moss > 0 && h2(t * 3, k + 91) < w.moss * Math.max(0, 1 - v / 30))
      c = mixC(c, h2(t, k) < 0.5 ? m[3] : m[2], 0.7);
    return c;
  };
}

/** The ridge cap: a row of rounded cap tiles. */
export function ridgeMat(tone: BaseKey): Mat {
  const r = R(tone);
  return (u, v) => {
    const fu = ((u % 5) + 5) % 5;
    if (fu < 1) return r[1];
    return v > 1 ? r[4] : r[3];
  };
}

/** Vertical boards (board-and-batten): each board its own tone and grain,
 * a dark seam, knots, grime splashed up from the ground. */
export function boardsMat(tone: BaseKey, bw: number, w: Weather): Mat {
  const r = R(tone);
  return (u, v, p) => {
    const b = fl(u / bw),
      fu = u - b * bw;
    const hb = h2(b * 31 + w.seed, 7);
    if (fu < 1) return r[1];
    if (fu > bw - 1) return r[2];
    let c = hb < 0.3 ? r[2] : hb > 0.8 ? r[4] : r[3];
    if (fu < 2 && hb > 0.5) c = r[4];
    // Grain: short darker streaks.
    if (h2(b * 5 + fl(fu), fl(p[2] / 4) + w.seed) < 0.13)
      c = mixC(c, r[2], 0.6);
    // A knot now and then.
    if (h2(b, fl(p[2] / 9)) < 0.05 && fu > 1.5 && fu < 3) c = r[1];
    return grime(c, p[2], r, w);
  };
}

/** Horizontal lap siding: a shadow under each board's lower edge. */
export function lapMat(tone: BaseKey, ch: number, w: Weather): Mat {
  const r = R(tone);
  return (u, v, p) => {
    const z = p[2];
    const k = fl(z / ch),
      fz = z - k * ch;
    const joint = (u + h2(k, 3) * 40) % 40;
    if (fz > ch - 1) return r[1];
    if (fz < 1) return r[4];
    if (joint < 1) return r[2];
    let c = h2(k * 9, fl((u + h2(k, 3) * 40) / 40)) < 0.35 ? r[2] : r[3];
    if (h2(fl(u / 3), k * 11 + w.seed) < 0.08) c = mixC(c, r[4], 0.5);
    return grime(c, z, r, w);
  };
}

/** Stacked logs: round tops catch the light, dark chinking between. */
export function logsMat(tone: BaseKey, lh: number, w: Weather): Mat {
  const r = R(tone);
  return (u, v, p) => {
    const z = p[2];
    const k = fl(z / lh),
      fz = z - k * lh;
    if (fz < 1) return r[0];
    if (fz < 2) return r[2];
    if (fz > lh - 1.5) return r[4];
    let c = r[3];
    if (h2(fl(u / 2), k * 13 + w.seed) < 0.14) c = r[2];
    if (h2(fl(u / 7), k * 5) < 0.06 && fz > 2.5) c = r[1]; // checks in the log
    return grime(c, z, r, w);
  };
}

/** Field stone: irregular stones in mortar, each lit on its upper left. */
export function fieldStoneMat(
  tone: BaseKey,
  size: number,
  w: Weather,
  mortar = 'mortar' as BaseKey,
): Mat {
  const r = R(tone),
    mo = R(mortar);
  return (u, v) => {
    const gx = fl(u / size),
      gy = fl(v / (size * 0.75));
    let d1 = 1e9,
      d2 = 1e9,
      cx = 0,
      cy = 0,
      id = 0;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const X = gx + i,
          Y = gy + j;
        const px = (X + 0.15 + 0.7 * h2(X, Y + w.seed)) * size,
          py = (Y + 0.15 + 0.7 * h2(X + 77, Y)) * size * 0.75;
        // Stones are wider than tall.
        const d = ((u - px) / 1.25) ** 2 + (v - py) ** 2;
        if (d < d1) {
          d2 = d1;
          d1 = d;
          cx = px;
          cy = py;
          id = X * 131 + Y;
        } else if (d < d2) d2 = d;
      }
    const e = Math.sqrt(d2) - Math.sqrt(d1);
    if (e < 0.9) return mo[2];
    const ht = h2(id, 5);
    let i = ht < 0.25 ? 2 : ht > 0.8 ? 4 : 3;
    const dx = u - cx,
      dy = v - cy;
    if (e < 2)
      i = dx + -dy * 0.8 > 0 ? i - 1 : i + 1; // rounded edge: lit upper left
    else if (dy > size * 0.12 && dx < 0) i += 1;
    return r[Math.max(1, Math.min(5, i))];
  };
}

/** Coursed ashlar: rows of cut blocks of uneven length. */
export function ashlarMat(tone: BaseKey, ch: number, w: Weather): Mat {
  const r = R(tone),
    mo = R('mortar');
  return (u, v, p) => {
    const z = p[2];
    const k = fl(z / ch),
      fz = z - k * ch;
    const len = ch * (1.6 + h2(k, 9) * 0.8);
    const uu = u + h2(k, 4) * len;
    const b = fl(uu / len),
      fu = uu - b * len;
    if (fz < 1 || fu < 1) return mo[2];
    const hb = h2(b * 17, k + w.seed);
    let i = hb < 0.3 ? 2 : hb > 0.8 ? 4 : 3;
    if (fz > ch - 1.5) i += 1;
    else if (fu > len - 1.5) i -= 1;
    return grime(r[Math.max(1, Math.min(5, i))], z, r, w);
  };
}

/** Lime plaster between dark timbers: posts, rails and corner braces. */
export function halfTimberMat(
  tone: BaseKey,
  z0: number,
  z1: number,
  width: number,
  w: Weather,
): Mat {
  const pl = R(tone),
    tb = R('woodDark');
  const gap = Math.max(14, width / Math.max(1, Math.round(width / 18)));
  return (u, v, p) => {
    const z = p[2];
    const beam = (d: number) => (d < 1 ? tb[4] : d < 2.5 ? tb[3] : -1);
    // Sill and wall plate.
    if (z - z0 < 3) return z - z0 < 1 ? tb[1] : tb[3];
    if (z1 - z < 3) return z1 - z < 1 ? tb[4] : tb[3];
    // Posts.
    const fu = ((u % gap) + gap) % gap;
    if (fu < 3 || u > width - 3) return fu < 1 ? tb[4] : tb[2];
    // A brace in every other bay.
    const bay = fl(u / gap);
    if (bay % 2 === 0) {
      const t = (z - z0) / Math.max(1, z1 - z0);
      const d = Math.abs(fu - 3 - t * (gap - 6));
      const c = beam(d);
      if (c >= 0) return c;
    }
    let c = pl[3];
    const n = h2(fl(u), fl(z));
    if (n < 0.06) c = pl[2];
    else if (n > 0.95) c = pl[4];
    if (z - z0 < 6 && n < 0.25 + w.grime * 0.3) c = mixC(c, pl[2], 0.5);
    return c;
  };
}

export function brickMat(tone: BaseKey, w: Weather): Mat {
  const r = R(tone),
    mo = R('plaster');
  return (u, v, p) => {
    const z = p[2];
    const k = fl(z / 3),
      fz = z - k * 3;
    const uu = u + (k % 2) * 3.5;
    const b = fl(uu / 7),
      fu = uu - b * 7;
    if (fz < 1 || fu < 1) return mo[1];
    return grime(pick(r, h2(b, k + w.seed)), z, r, w);
  };
}

/** Deck boards running along x (top face: v runs north). */
export function deckMat(tone: BaseKey, w: Weather): Mat {
  const r = R(tone);
  return (u, v) => {
    const k = fl(v / 4),
      fv = v - k * 4;
    const uu = u + h2(k, 2) * 30;
    const j = fl(uu / 30),
      fu = uu - j * 30;
    if (fv < 1) return r[1];
    if (fu < 1) return r[2];
    let c = pick(r, h2(j * 3, k + w.seed));
    if (fv > 3) c = r[4];
    if ((fu > 1.5 && fu < 2.5) || (fu > 27 && fu < 28))
      if (fv > 1.5 && fv < 2.5) c = r[1];
    return c;
  };
}

/** Vertical slats with dark gaps: deck skirts, fences, shed fronts. */
export function slatsMat(tone: BaseKey, sw: number): Mat {
  const r = R(tone);
  return (u) => {
    const fu = ((u % sw) + sw) % sw;
    if (fu < 1) return r[0];
    return fu < 2 ? r[4] : pick(r, h2(fl(u / sw), 1));
  };
}

/** Plain trim with a light top/left edge. */
export function trimMat(tone: BaseKey | RGBn): Mat {
  const r = R(tone);
  return (u, v) => (v < 1 ? r[2] : u < 1 ? r[4] : r[3]);
}

/** Ends of a stacked firewood pile. */
export function firewoodMat(h: number): Mat {
  const r = R('woodHoney'),
    b = R('woodDark');
  return (u, v, p) => {
    const z = p[2];
    if (z > h) return b[0];
    const k = fl(z / 4),
      uu = u + (k % 2) * 2;
    const fu = (((uu % 4) + 4) % 4) - 2,
      fz = z - k * 4 - 2;
    const d = fu * fu + fz * fz;
    if (d > 3.6) return b[1];
    if (d > 2) return b[3];
    return h2(fl(uu / 4), k) < 0.3 ? r[2] : d < 0.6 ? r[2] : r[4];
  };
}

/** Field stones of a chimney or a plinth. */
export const plinthMat = (tone: BaseKey, w: Weather) =>
  fieldStoneMat(tone, 6, w);

function grime(c: RGBn, z: number, r: RGBn[], w: Weather) {
  if (w.grime <= 0 || z > 8) return c;
  const t = (1 - z / 8) * w.grime;
  return t > 0.15 ? mixC(c, r[1], Math.min(0.5, t * 0.55)) : c;
}

// ---------------------------------------------------------------------------
// Openings, painted onto the wall face under their frames.

export type OpenKind = 'door' | 'window' | 'round';
export type OpenPaint = {
  kind: OpenKind;
  u0: number; // left, along the face
  z0: number; // bottom
  w: number;
  h: number;
  color: BaseKey;
  curtain: boolean;
  glazed: boolean; // a door with a small window
};

/** Colour of an opening at (u, z), or -1 outside it. */
export function openingColor(o: OpenPaint, u: number, z: number): number {
  const a = u - o.u0,
    b = z - o.z0;
  if (o.kind === 'round') {
    const R0 = o.w / 2;
    const dx = a - R0,
      dy = b - R0;
    const d = Math.hypot(dx, dy);
    if (d > R0) return -1;
    const fr = R('cream');
    if (d > R0 - 1.4) return dx - dy < 0 ? fr[4] : fr[2];
    if (Math.abs(dx) < 0.6 || Math.abs(dy) < 0.6) return fr[3];
    return glass(dx + R0, dy + R0, o.w, o.w);
  }
  if (a < 0 || b < 0 || a >= o.w || b >= o.h) return -1;
  if (o.kind === 'window') {
    if (o.curtain && b > o.h * 0.35 && (a < 2.5 || a > o.w - 2.5))
      return a < 1.5 || a > o.w - 1.5 ? 0xd8b8a0 : 0xf0d8c4;
    if (Math.abs(a - o.w / 2) < 0.55 || Math.abs(b - o.h * 0.55) < 0.55)
      return R('cream')[3];
    return glass(a, b, o.w, o.h);
  }
  // Door: two raised panels, a small window, a brass knob.
  const r = R(o.color);
  if (o.glazed && b > o.h * 0.66 && b < o.h - 2 && a > 2 && a < o.w - 2)
    return Math.abs(a - o.w / 2) < 0.55
      ? r[2]
      : glass(a - 2, b - o.h * 0.66, o.w - 4, o.h * 0.34 - 2);
  if (Math.abs(a - (o.w - 2.5)) < 0.8 && Math.abs(b - o.h * 0.45) < 0.8)
    return 0xe0b850;
  const inPanel = (x0: number, x1: number, y0: number, y1: number) =>
    a >= x0 && a < x1 && b >= y0 && b < y1;
  const pw = o.w / 2 - 2.5;
  for (const [x0, y0, y1] of [
    [1.8, 2, o.h * 0.42],
    [o.w / 2 + 0.7, 2, o.h * 0.42],
    [1.8, o.h * 0.48, o.h * (o.glazed ? 0.6 : 0.9)],
    [o.w / 2 + 0.7, o.h * 0.48, o.h * (o.glazed ? 0.6 : 0.9)],
  ]) {
    if (inPanel(x0, x0 + pw, y0, y1)) {
      if (b > y1 - 1) return r[1];
      if (a < x0 + 1) return r[2];
      if (b < y0 + 1 || a > x0 + pw - 1) return r[4];
      return r[3];
    }
  }
  return b > o.h - 1 ? r[2] : a < 1 ? r[4] : r[3];
}

function glass(a: number, b: number, w: number, h: number) {
  const g = R('glass');
  // A pale sky reflection across the upper left, deep blue lower down.
  const t = (a / w + (h - b) / h) / 2;
  const streak = Math.abs(a - (h - b) * 0.6 - w * 0.25) < 1.1;
  if (streak && t < 0.65) return g[5];
  if (b > h * 0.7) return g[4];
  return t < 0.45 ? g[3] : t < 0.75 ? g[2] : g[1];
}

/** A wall face with its openings painted on. */
export function withOpen(base: Mat, list: OpenPaint[]): Mat {
  if (!list.length) return base;
  return (u, v, p) => {
    for (const o of list) {
      const c = openingColor(o, u, p[2]);
      if (c >= 0) return c;
    }
    return base(u, v, p);
  };
}

/** Flowers in a window box (top face). */
export function flowersMat(seed: number): Mat {
  const cols = [0xe06a6a, 0xf0c860, 0xf4f0e8, 0xc080d0];
  const lf = R('leaf');
  return (u, v) => {
    const hx = h2(fl(u), fl(v) + seed);
    if (hx < 0.3) return cols[fl(h2(fl(u / 2), seed) * 4)];
    return hx < 0.65 ? lf[3] : lf[2];
  };
}

export const SOLID =
  (c: RGBn): Mat =>
  () =>
    c;
export { BASE };
