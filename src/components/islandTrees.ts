// Island trees drawn leaf by leaf: oaks, maples, blossom trees, fruit trees
// and pines, each changing with the season. Deciduous trees drop their
// leaves in winter and hold snow along their branches; pines keep their
// needles and carry snow on every tier. Every tree is painted once into a
// small sprite and reused, so a forest costs one image copy per tree.
type Paint = (x: number, y: number, w: number, h: number, n: number) => void;

import { contactShadowsOnly, worldTree, withoutShadows } from './islandArt.ts';

export type TreeKind = 'oak' | 'maple' | 'blossom' | 'fruit' | 'pine';

export const treeKind = (i: number): TreeKind =>
  i % 5 === 2
    ? 'pine'
    : i % 6 === 0
      ? 'blossom'
      : i % 3 === 0
        ? 'maple'
        : i % 5 === 0
          ? 'fruit'
          : 'oak';

const hash = (a: number, b: number) => {
  const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
};

/** A trunk with flared roots and grooved bark, base at (x, y). */
function trunk(r: Paint, x: number, y: number, h: number) {
  r(x - 4, y - h, 8, h, 1);
  r(x - 3, y - h, 6, h, 2);
  r(x - 3, y - h, 2, h, 3);
  r(x + 1, y - h + 3, 1, h - 6, 1);
  r(x - 1, y - h + 6, 1, h - 12, 1);
  // Roots spread into the ground on both sides.
  r(x - 7, y - 3, 14, 3, 1);
  r(x - 6, y - 3, 12, 2, 2);
  r(x - 6, y - 3, 3, 1, 3);
  r(x - 9, y - 1, 4, 2, 1);
  r(x + 5, y - 1, 4, 2, 1);
  r(x - 8, y - 1, 2, 1, 2);
  r(x + 6, y - 1, 2, 1, 2);
}

type Tones = [
  outline: number,
  lo: number,
  mid: number,
  hi: number,
  glint: number,
];

/**
 * A canopy of overlapping leaf clusters inside a union of circles, lit
 * from the upper left: dark outline, shadowed underside, small leaves
 * laid in staggered rows from the top down so each row overlaps the last.
 */
function canopy(
  r: Paint,
  blobs: [number, number, number][],
  tones: Tones,
  seed: number,
) {
  const [outline, lo, mid, hi, glint] = tones;
  const inside = (x: number, y: number) =>
    blobs.some(([u, v, k]) => (x - u) ** 2 + ((y - v) * 1.08) ** 2 < k * k);
  let x0 = 99,
    x1 = -99,
    y0 = 99,
    y1 = -99;
  for (const [u, v, k] of blobs) {
    x0 = Math.min(x0, u - k);
    x1 = Math.max(x1, u + k);
    y0 = Math.min(y0, v - k);
    y1 = Math.max(y1, v + k);
  }
  const cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2,
    rad = Math.max(x1 - x0, y1 - y0) / 2;
  for (let y = y0 - 1; y <= y1 + 1; y++)
    for (let x = x0 - 1; x <= x1 + 1; x++) {
      if (!inside(x, y)) continue;
      const edge =
        !inside(x - 1, y) ||
        !inside(x + 1, y) ||
        !inside(x, y - 1) ||
        !inside(x, y + 1);
      r(x, y, 1, 1, edge ? outline : lo);
    }
  // Leaf clusters, five pixels wide, staggered rows laid from the top
  // down so each row overlaps the one above; lighter towards the upper left.
  for (let y = y0 + 1, row = 0; y < y1; y += 3, row++)
    for (let x = x0 + (row % 2) * 2 - 1; x < x1; x += 4) {
      const u = x + Math.round((hash(x + seed, y) - 0.5) * 2);
      if (!inside(u, y) || !inside(u + 4, y + 2) || !inside(u, y + 2)) continue;
      const light =
        (-(u - cx) * 0.7 - (y - cy) * 1.1) / rad +
        (hash(u, y + seed) - 0.5) * 0.5;
      const [a, b, c] =
        light > 0.45
          ? [glint, hi, mid]
          : light > -0.1
            ? [hi, mid, lo]
            : light > -0.6
              ? [mid, lo, outline]
              : [lo, lo, outline];
      r(u + 1, y, 2, 1, a);
      r(u, y + 1, 4, 1, b);
      r(u + 1, y + 1, 2, 1, a);
      r(u + 1, y + 2, 2, 1, b);
      r(u + 3, y + 2, 2, 1, c);
    }
}

/** Bare winter branches with snow lying along their upper edges. */
function bare(r: Paint, seed: number, snow: number) {
  trunk(r, 0, 0, 30);
  const limbs: [number, number, number, number, number][] = [];
  const grow = (
    x: number,
    y: number,
    a: number,
    len: number,
    w: number,
    depth: number,
  ) => {
    const ex = x + Math.cos(a) * len,
      ey = y + Math.sin(a) * len;
    limbs.push([x, y, ex, ey, w]);
    if (depth === 0) return;
    const spread = 0.5 + hash(seed + depth, x) * 0.3;
    grow(ex, ey, a - spread, len * 0.68, Math.max(1, w - 1), depth - 1);
    grow(ex, ey, a + spread, len * 0.62, Math.max(1, w - 1), depth - 1);
  };
  grow(0, -26, -Math.PI / 2 - 0.15 + (hash(seed, 1) - 0.5) * 0.2, 12, 3, 3);
  grow(-1, -20, -Math.PI / 2 - 0.9, 9, 2, 2);
  grow(1, -18, -Math.PI / 2 + 0.85, 9, 2, 2);
  for (const pass of [0, 1, 2])
    for (const [x, y, ex, ey, w] of limbs) {
      const n = Math.ceil(Math.hypot(ex - x, ey - y));
      for (let k = 0; k <= n; k++) {
        const u = Math.round(x + ((ex - x) * k) / n),
          v = Math.round(y + ((ey - y) * k) / n);
        if (pass === 0) r(u - 1, v - 1, w + 2, w + 2, 1);
        else if (pass === 1) {
          r(u, v, w, w, 2);
          if (w > 1) r(u, v, 1, w, 3);
        } else if (
          snow > 0 &&
          Math.abs(ex - x) > 1.5 &&
          hash(u, v) < 0.35 + snow * 0.2
        )
          r(u - 1, v - 1, w + 1, 1, 15);
      }
    }
}

/** A pine of four drooping tiers, snow on each tier in winter. */
function pine(r: Paint, season: number, seed: number, snow: number) {
  trunk(r, 0, 0, 14);
  const autumn = season === 2;
  const [outline, lo, mid, hi] = autumn ? [0, 55, 56, 57] : [0, 54, 55, 29];
  for (let t = 0; t < 4; t++) {
    const top = -56 + t * 10,
      h = 13 + t,
      half = 7 + t * 4;
    for (let d = 0; d < h; d++) {
      const w = Math.round(1 + (half * (d + 1)) / h);
      r(-w - 1, top + d, w * 2 + 3, 1, outline);
      r(-w, top + d, w * 2 + 1, 1, mid);
      r(-w, top + d, Math.ceil(w * 0.6), 1, hi);
      r(Math.floor(w * 0.45), top + d, Math.ceil(w * 0.55) + 1, 1, lo);
      // Needle strokes: slanting down and out from the centre.
      if (d % 3 === 1)
        for (let k = 2; k < w; k += 4) {
          r(-k, top + d + 1, 2, 1, lo);
          r(k - 1, top + d + 1, 2, 1, outline);
        }
    }
    // Ragged tips along the bottom of the tier.
    const w = 1 + half;
    for (let k = -w; k <= w; k += 4) {
      r(k, top + h, 3, 1, outline);
      r(k + 1, top + h, 1, 2, k < 0 ? mid : lo);
    }
    if (snow > 0) {
      const depth = 1 + Math.round(snow * 2);
      for (let d = 0; d < Math.min(h, 6); d++) {
        const ww = Math.round(1 + (half * (d + 1)) / h);
        if (d < depth + 1) r(-ww, top + d, ww * 2 + 1, 1, d < depth ? 15 : 34);
      }
      for (let k = -w + 2; k < w - 1; k += 5)
        if (hash(k + seed, t) < 0.5 + snow * 0.3) r(k, top + h - 3, 3, 1, 15);
    }
    if (autumn && t > 0)
      for (let k = 0; k < 2; k++)
        r(
          Math.round((hash(seed + k, t) - 0.5) * half * 1.4),
          top + h - 4,
          2,
          3,
          2,
        );
  }
  r(-1, -60, 2, 4, outline);
  r(0, -59, 1, 3, snow > 0 ? 15 : hi);
}

/**
 * Paint one tree with its base at (0, 0). `snow` runs from 0 (none) to 1
 * (heavy) and only matters in winter.
 */
export function paintTree(
  r: Paint,
  kind: TreeKind,
  variant: number,
  season: number,
  snow: number,
) {
  const winter = season === 3;
  if (kind === 'pine') return pine(r, season, variant, winter ? snow : 0);
  if (winter) return bare(r, variant, snow);
  const j = (k: number) => Math.round((hash(variant, k) - 0.5) * 4);
  trunk(r, 0, 0, kind === 'maple' ? 30 : 26);
  const blobs: [number, number, number][] =
    kind === 'maple'
      ? [
          [j(1), -31, 11],
          [-8 + j(2), -27, 8],
          [8 + j(3), -28, 8],
          [-5, -41, 9],
          [5 + j(4), -42, 9],
          [j(5), -50, 8],
        ]
      : kind === 'fruit'
        ? [
            [0, -30, 13],
            [-9 + j(2), -25, 8],
            [9 + j(3), -26, 8],
            [j(4), -40, 10],
          ]
        : [
            [j(1), -30, 14],
            [-11 + j(2), -25, 9],
            [11 + j(3), -26, 9],
            [-6 + j(4), -40, 10],
            [7 + j(5), -40, 9],
            [j(6), -47, 8],
          ];
  const seasonal: Tones = [4, 5, 6, 7, 8];
  const tones: Tones =
    kind === 'blossom' && season === 0
      ? [22, 24, 25, 26, 15]
      : kind === 'maple' && season === 2
        ? [1, 19, 20, 21, 12]
        : kind === 'maple' && season !== 2
          ? [0, 28, 29, 30, 8]
          : seasonal;
  canopy(r, blobs, tones, variant * 13);
  // Fruit in summer and autumn, white blossom on fruit trees in spring.
  if (kind === 'fruit' || (kind === 'blossom' && season === 1)) {
    const colour = season === 1 ? 20 : season === 2 ? 19 : 15;
    for (let k = 0; k < (season === 0 ? 9 : 5); k++) {
      const u = Math.round((hash(variant, k + 20) - 0.5) * 22),
        v = -26 - Math.round(hash(variant, k + 40) * 18);
      if (season === 0) r(u, v, 2, 2, 15);
      else {
        r(u - 1, v - 1, 4, 4, 1);
        r(u, v - 1, 2, 3, colour);
        r(u - 1, v, 4, 2, colour);
        r(u, v - 1, 1, 1, 15);
        r(u + 1, v - 2, 1, 1, 5);
      }
    }
  }
}

/** Sprites for each tree, rebuilt when the season's palette changes. */
/** Tree sprites are this big, with the foot this far in from the corner. */
export const TREE_BOX = { w: 112, h: 104, x: 50, y: 92 };

export function treeSprites(pal: string[]) {
  const cache = new Map<string, HTMLCanvasElement>();
  return (
    kind: TreeKind,
    variant: number,
    season: number,
    snow: number,
    flat = false,
  ) => {
    const level = season === 3 ? Math.min(3, Math.round(snow * 3)) : 0;
    const key = `${kind}|${variant % 6}|${season}|${level}|${flat}`;
    let sprite = cache.get(key);
    if (!sprite) {
      sprite = document.createElement('canvas');
      sprite.width = TREE_BOX.w;
      sprite.height = TREE_BOX.h;
      const g = sprite.getContext('2d')!;
      const paint: Paint = (x, y, w, h, n) => {
        g.fillStyle = pal[n];
        g.fillRect(
          Math.round(x) + TREE_BOX.x,
          Math.round(y) + TREE_BOX.y,
          Math.round(w),
          Math.round(h),
        );
      };
      if (flat)
        withoutShadows(() =>
          worldTree(paint, kind, variant % 6, season, level / 3),
        );
      else
        contactShadowsOnly(() =>
          worldTree(paint, kind, variant % 6, season, level / 3),
        );
      cache.set(key, sprite);
    }
    return sprite;
  };
}
