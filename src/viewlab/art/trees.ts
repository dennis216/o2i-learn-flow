// Trees and bushes for schemes B and C. (The old scheme and A keep the
// island's existing hand-drawn sprite sheet.)
//
// B: hand-drawn leaf clumps (one small drawing) stamped into a crown, dark
//    clumps at the back and lower right first, light ones at the upper left
//    last, over a tapered trunk with a root flare; a pine is tiers of
//    jagged boughs. No light is computed.
// C: the crown is a cluster of spheres whose surface normals are roughened
//    per leaf cell, lit like the buildings, rendered at 3x and pixelised
//    with the same palette reduction as the buildings.
import { h2 } from '@/lib/islandProjection';
import { R, shadeHue, type RGBn } from './palette';
import { spr, sprPx } from './pixels';
import { BAYER, medianCut } from './render';

export type TreeKind = 'oak' | 'pine' | 'bush';
export type TreeImg = {
  w: number;
  h: number;
  ax: number;
  ay: number;
  rgba: Uint8ClampedArray;
};
type Season = 'spring' | 'summer' | 'autumn' | 'winter';

const LEAF: Record<Season, RGBn> = {
  spring: 0x78b455,
  summer: 0x5c9646,
  autumn: 0xc98a3c,
  winter: 0x7d8a78,
};
const PINE: Record<Season, RGBn> = {
  spring: 0x3f7a52,
  summer: 0x3a7050,
  autumn: 0x3d6a4c,
  winter: 0x4a6a5a,
};
const fl = Math.floor;

const CLUMP = spr([
  '....444....',
  '..4455443..',
  '.345544433.',
  '34554443332',
  '34444433322',
  '33443333222',
  '.233332221.',
  '..1222211..',
  '....111....',
]);
const SMALL = spr(['..443..', '.45443.', '3444332', '2333322', '.12221.']);

function img(w: number, h: number) {
  return { w, h, col: new Int32Array(w * h).fill(-1) };
}
type Img = ReturnType<typeof img>;
const put = (im: Img, x: number, y: number, c: number) => {
  x = fl(x);
  y = fl(y);
  if (c >= 0 && x >= 0 && y >= 0 && x < im.w && y < im.h)
    im.col[y * im.w + x] = c;
};

function finish(
  im: Img,
  ax: number,
  ay: number,
  hue: number,
  outline = 0.8,
): TreeImg {
  const { w, h, col } = im;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let c = col[i];
      if (c < 0) continue;
      const empty = (j: number, ok: boolean) => !ok || col[j] < 0;
      if (empty(i + w, y < h - 1) || empty(i + 1, x < w - 1))
        c = shadeHue(c, 1 - 0.55 * outline, hue);
      else if (empty(i - w, y > 0) || empty(i - 1, x > 0))
        c = shadeHue(c, 1 - 0.25 * outline, hue);
      rgba[i * 4] = (c >> 16) & 255;
      rgba[i * 4 + 1] = (c >> 8) & 255;
      rgba[i * 4 + 2] = c & 255;
      rgba[i * 4 + 3] = 255;
    }
  return { w, h, ax, ay, rgba };
}

function trunk(
  im: Img,
  cx: number,
  base: number,
  top: number,
  wBase: number,
  wTop: number,
) {
  const b = R('bark');
  for (let y = top; y <= base; y++) {
    const t = (y - top) / Math.max(1, base - top);
    let hw = wTop + (wBase - wTop) * t;
    if (base - y < 3) hw += 3 - (base - y); // root flare
    for (let x = fl(cx - hw); x < cx + hw; x++) {
      const u = (x - (cx - hw)) / (2 * hw);
      let c = u < 0.25 ? b[4] : u > 0.7 ? b[2] : b[3];
      if (h2(x, fl(y / 3)) < 0.12) c = b[2];
      put(im, x, y, c);
    }
  }
}

// Crown outlines, three of each. Lobes are ellipses (dx, dy, rx, ry) in
// pixels from the crown centre; together they make an irregular mass, and
// each lobe is shaded on its own, so the crown has inner layers.
type Lobe = [number, number, number, number];
const OAKS: {
  W: number;
  H: number;
  trunk: number;
  lean: number;
  lobes: Lobe[];
}[] = [
  // broad, lumpy, a little flat on top
  {
    W: 58,
    H: 66,
    trunk: 24,
    lean: 0,
    lobes: [
      [0, 2, 17, 12],
      [-12, 6, 10, 8],
      [12, 5, 11, 9],
      [-6, -8, 10, 8],
      [7, -9, 11, 8],
      [0, 12, 13, 6],
    ],
  },
  // tall, leaning, two-headed
  {
    W: 50,
    H: 72,
    trunk: 28,
    lean: 3,
    lobes: [
      [-3, 4, 13, 12],
      [6, -12, 11, 10],
      [-8, -6, 8, 8],
      [9, 6, 9, 8],
      [1, 14, 11, 5],
    ],
  },
  // wide and low, heavy to one side
  {
    W: 62,
    H: 60,
    trunk: 20,
    lean: -2,
    lobes: [
      [-4, 2, 15, 10],
      [-16, 5, 9, 7],
      [13, 0, 13, 9],
      [4, -8, 10, 7],
      [21, 6, 6, 5],
      [-2, 10, 15, 5],
    ],
  },
];
const BUSHES: { W: number; H: number; lobes: Lobe[] }[] = [
  {
    W: 28,
    H: 22,
    lobes: [
      [0, 0, 10, 7],
      [-6, 2, 6, 5],
      [6, 1, 7, 6],
    ],
  },
  {
    W: 34,
    H: 20,
    lobes: [
      [-7, 1, 8, 6],
      [6, 0, 9, 6],
      [0, -3, 7, 5],
      [13, 3, 4, 3],
    ],
  },
  {
    W: 24,
    H: 26,
    lobes: [
      [0, 2, 8, 7],
      [-2, -6, 6, 6],
      [3, -3, 6, 5],
    ],
  },
];
const PINES: {
  tiers: number;
  half: number;
  step: number;
  ht: number;
  lean: number;
  gap: number;
}[] = [
  { tiers: 5, half: 15, step: 2.6, ht: 15, lean: 0, gap: -1 }, // full cone
  { tiers: 6, half: 11, step: 1.6, ht: 13, lean: 1, gap: -1 }, // tall, slim
  { tiers: 4, half: 17, step: 3.6, ht: 16, lean: -1, gap: 2 }, // broad, one bough short
];

const inLobe = (
  x: number,
  y: number,
  l: Lobe,
  cx: number,
  cy: number,
  wob: number,
) => {
  const dx = (x - cx - l[0]) / l[2],
    dy = (y - cy - l[1]) / l[3];
  return dx * dx + dy * dy <= 1 + wob;
};

/** Scheme B tree; the seed picks the outline and varies the leaves. */
export function treeB(
  kind: TreeKind,
  season: Season,
  seed: number,
  hue = 0.8,
): TreeImg {
  if (kind === 'pine') return pineB(season, seed, hue);
  const big = kind === 'oak';
  const v = Math.abs(fl(seed)) % 3;
  const shape = big ? OAKS[v] : BUSHES[v];
  const W = shape.W,
    H = shape.H;
  const im = img(W, H);
  const cx = W / 2,
    base = H - 3;
  const oak = big ? OAKS[v] : null;
  const ccx = cx + (oak ? oak.lean : 0),
    ccy = big ? base - oak!.trunk - 8 : base - 9;
  const leaf = R(LEAF[season]);
  const bark = R('bark');
  const winterBare = season === 'winter' && big;
  if (oak) {
    trunk(im, cx, base, base - oak.trunk, 3.4, 2.2);
    // Limbs into the crown, seen through gaps.
    for (const [dx, dy] of [
      [-10, -12],
      [9, -14],
      [-3, -20],
      [6, -6],
      [-7, -4],
    ])
      for (let t = 0; t < 1; t += 0.04) {
        const x = cx + (oak.lean + dx) * t,
          y = base - oak.trunk + 2 + dy * t;
        put(im, x, y, bark[2]);
        if (t < 0.6) put(im, x + 1, y, bark[3]);
      }
  }
  // Leaf mass: each pixel belongs to the front-most (lowest) lobe that
  // covers it; tone from its place in that lobe, lit from the upper left.
  const lobes = [...shape.lobes].sort((a, b) => a[1] - b[1]);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const wob = (h2(fl(x / 2), fl(y / 2) + seed) - 0.5) * 0.35;
      let hit = -1;
      for (let k = 0; k < lobes.length; k++)
        if (inLobe(x, y, lobes[k], ccx, ccy, wob)) hit = k;
      if (hit < 0) continue;
      const l = lobes[hit];
      const dx = (x - ccx - l[0]) / l[2],
        dy = (y - ccy - l[1]) / l[3];
      // Gaps in the leaves near the middle let the limbs show.
      const gap =
        big &&
        !winterBare &&
        hit <= 1 &&
        Math.abs(dx) < 0.5 &&
        dy > 0.2 &&
        dy < 0.7 &&
        h2(fl(x / 3) + seed, fl(y / 2)) < 0.25;
      if (winterBare && h2(fl(x / 2), fl(y / 2) + seed) < 0.72) continue;
      const lit = -dx * 0.7 - dy;
      let t =
        lit > 0.95 ? 5 : lit > 0.4 ? 4 : lit > -0.2 ? 3 : lit > -0.75 ? 2 : 1;
      // The crown's own shade: its underside and right side are darker,
      // a deep core where it meets the trunk.
      const gx = (x - ccx) / (W / 2),
        gy = (y - ccy) / (H / 4);
      if (gx * 0.45 + gy > 0.55) t = Math.max(1, t - 1);
      if (gy > 0.9) t = Math.max(0, t - 1);
      if (gap) t = 0;
      // Leaf texture: little two-pixel leaves breaking the bands.
      const n = h2(x + seed * 7, y);
      if (n < 0.14) t = Math.max(1, t - 1);
      else if (n > 0.9 && t < 5) t++;
      put(im, x, y, gap && h2(x, y) < 0.35 ? bark[1] : leaf[t]);
    }
  // Lobe edges on the lit side get a hand-drawn leaf fringe.
  for (const l of lobes) {
    const n = big ? 7 : 3;
    for (let k = 0; k < n; k++) {
      const a = -Math.PI * (0.35 + 0.7 * h2(k, seed + l[0]));
      const x = ccx + l[0] + Math.cos(a) * l[2] * 0.82,
        y = ccy + l[1] + Math.sin(a) * l[3] * 0.82;
      if (winterBare) continue;
      for (let j = 0; j < SMALL.h; j++)
        for (let i = 0; i < SMALL.w; i++)
          put(im, x - 3 + i, y - 2 + j, sprPx(SMALL, i, j, leaf, 1));
    }
  }
  // Roots: flare, a few grass tufts over the foot.
  if (big) {
    const gr = R(LEAF[season === 'winter' ? 'winter' : 'summer']);
    for (let k = 0; k < 6; k++) {
      const x = cx - 7 + h2(k, seed) * 14,
        y = base - h2(k + 4, seed) * 1.5;
      put(im, x, y, gr[2]);
      put(im, x + 1, y - 1, gr[3]);
      put(im, x - 1, y - 1, gr[3]);
    }
  }
  return finish(im, cx, base, hue);
}

function pineB(season: Season, seed: number, hue: number): TreeImg {
  const P = PINES[Math.abs(fl(seed)) % 3];
  const W = 40,
    H = 70;
  const im = img(W, H);
  const cx = W / 2,
    base = H - 3;
  trunk(im, cx, base, base - 14, 2.4, 2);
  const g = R(PINE[season]);
  for (let t = 0; t < P.tiers; t++) {
    const yb = base - 10 - t * (P.ht - 4),
      ht = P.ht;
    const half = P.half - t * P.step - (t === P.gap ? 3 : 0);
    const tx = cx + P.lean * t * 0.6;
    // Each tier's hem is uneven: boughs of different length.
    const hemL = 1 + h2(t, seed) * 3,
      hemR = 1 + h2(t + 9, seed) * 3;
    for (let y = yb - ht; y <= yb; y++) {
      const f = (y - (yb - ht)) / ht;
      for (let x = fl(tx - half - 2); x < tx + half + 2; x++) {
        const side = x < tx ? hemL : hemR;
        const hw = (half + side * f - side) * f + 0.5;
        if (Math.abs(x - tx) > hw) continue;
        // Jagged hem: needle tufts at the bottom of each tier.
        if (y >= yb - 1 && (x + t + fl(h2(x, t) * 2)) % 3 === 0) continue;
        const u = (x - tx) / Math.max(1, hw);
        let i = u < -0.45 ? 4 : u < 0.1 ? 3 : u < 0.6 ? 2 : 1;
        if (y > yb - 4) i = Math.max(1, i - 1);
        if (h2(x, y + seed) < 0.1) i = Math.min(5, i + 1);
        else if (h2(x + 3, y + seed) < 0.08) i = Math.max(1, i - 1);
        put(
          im,
          x,
          y,
          season === 'winter' && y < yb - ht + 3 + f * 2 && u < 0.3
            ? 0xeef2f4
            : g[i],
        );
      }
    }
  }
  return finish(im, cx, base, hue);
}

/** Scheme C tree: sphere cluster, lit, rendered at 3x, pixelised. */
export function treeC(
  kind: TreeKind,
  season: Season,
  seed: number,
  hue = 0.8,
  colors = 14,
  dither = 0.35,
): TreeImg {
  const S = 3;
  const big = kind !== 'bush';
  const W = kind === 'pine' ? 34 : big ? 52 : 26,
    H = big ? 66 : 22;
  const w = W * S,
    h = H * S;
  const col = new Int32Array(w * h).fill(-1);
  const cx = W / 2,
    base = H - 3;
  const leafBase = kind === 'pine' ? PINE[season] : LEAF[season];
  // Spheres in world units (x right, y toward viewer, z up), ground at
  // the tree's foot (y = 0).
  const sph: [number, number, number, number][] = [];
  if (kind === 'pine')
    for (let t = 0; t < 6; t++) {
      const r = 11 - t * 1.6;
      sph.push([0, 0, 12 + t * 8, r]);
      sph.push(
        [-r * 0.4, 1, 10 + t * 8, r * 0.7],
        [r * 0.45, 0, 10 + t * 8, r * 0.7],
      );
    }
  else {
    const n = big ? 11 : 5;
    const zc = big ? 40 : 7,
      rx = big ? 13 : 6;
    sph.push([0, -2, zc, big ? 13 : 6]);
    for (let i = 0; i < n; i++) {
      const a = h2(i, seed) * Math.PI * 2,
        k = 0.5 + 0.5 * h2(i + 7, seed);
      sph.push([
        Math.cos(a) * rx * k,
        Math.sin(a) * 4,
        zc + Math.sin(a * 1.7) * rx * 0.5 * k,
        (big ? 8 : 4) + h2(i + 20, seed) * (big ? 3 : 2),
      ]);
    }
  }
  const sun = [0.35, 0.45, 0.82];
  const leaf = R(leafBase);
  const bark = R('bark');
  for (let py = 0; py < h; py++)
    for (let px = 0; px < w; px++) {
      const X = (px + 0.5) / S - cx,
        Y = (py + 0.5) / S - base;
      // Points on this pixel's line: (X, Y + t, t).
      let best = -Infinity,
        nrm: number[] | null = null,
        isBark = false;
      if (
        big &&
        Math.abs(X) < (kind === 'pine' ? 2.2 : 3) &&
        -Y < (kind === 'pine' ? 16 : 30) &&
        -Y > -1
      ) {
        best = -Y; // trunk at y = 0
        nrm = [X / 3, 0.6, 0];
        isBark = true;
      }
      for (const [sx, sy, sz, r] of sph) {
        const a = Y - sy;
        const k = r * r - (X - sx) ** 2;
        if (k <= 0) continue;
        const B = a - sz,
          C = a * a + sz * sz - k;
        const disc = B * B - 2 * C;
        if (disc < 0) continue;
        const t = (-B + Math.sqrt(disc)) / 2;
        if (t > best) {
          best = t;
          nrm = [(X - sx) / r, (Y + t - sy) / r, (t - sz) / r];
          isBark = false;
          // Winter oaks: most of the crown is bare.
          if (
            season === 'winter' &&
            kind === 'oak' &&
            h2(fl(px / 4), fl(py / 4)) < 0.55
          )
            best = -Infinity;
        }
      }
      if (best === -Infinity || !nrm) continue;
      if (!isBark) {
        // Leaf cells: roughen the normal per cell.
        const cxl = fl(px / 5),
          cyl = fl(py / 5);
        nrm = [
          nrm[0] + (h2(cxl, cyl + seed) - 0.5) * 0.9,
          nrm[1],
          nrm[2] + (h2(cxl + 9, cyl) - 0.5) * 0.9,
        ];
      }
      const l = Math.hypot(nrm[0], nrm[1], nrm[2]) || 1;
      const diff = Math.max(
        0,
        (-nrm[0] * sun[0] + nrm[1] * sun[1] + nrm[2] * sun[2]) / l,
      );
      const f = 0.55 + 0.6 * diff;
      col[py * w + px] = shadeHue(isBark ? bark[3] : leaf[3], f, hue);
    }
  // Down to game pixels, then a palette of its own.
  const im = img(W, H);
  const avg: number[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let r = 0,
        g = 0,
        b = 0,
        n = 0;
      for (let j = 0; j < S; j++)
        for (let i = 0; i < S; i++) {
          const c = col[(y * S + j) * w + x * S + i];
          if (c < 0) continue;
          r += (c >> 16) & 255;
          g += (c >> 8) & 255;
          b += c & 255;
          n++;
        }
      if (n * 2 >= S * S) {
        const c = (fl(r / n) << 16) | (fl(g / n) << 8) | fl(b / n);
        im.col[y * W + x] = c;
        avg.push(c);
      }
    }
  const pal = medianCut(avg, colors);
  const spread = 34 * dither;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = im.col[y * W + x];
      if (c < 0) continue;
      const t = BAYER[(y & 3) * 4 + (x & 3)] * spread;
      let bd = Infinity,
        bc = c;
      for (const p of pal) {
        const dr = ((p >> 16) & 255) - (((c >> 16) & 255) + t),
          dg = ((p >> 8) & 255) - (((c >> 8) & 255) + t),
          db = (p & 255) - ((c & 255) + t);
        const d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
        if (d < bd) {
          bd = d;
          bc = p;
        }
      }
      im.col[y * W + x] = bc;
    }
  return finish(im, cx, base, hue, 0.6);
}
