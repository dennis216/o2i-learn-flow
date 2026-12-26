// Props as small solids, drawn in the island's view: a point (x, y, z)
// lands on (x, y - z), tops seen from above, fronts facing the viewer,
// light from the upper left and in front, as for the buildings
// (house.ts). A prop is a list of primitives (boxes, cylinders, balls,
// planks, flat sprites) in world units; each pixel keeps the nearest
// surface, every face is shaded by how it meets the light, and a dark
// outline closes the silhouette. The same prop always comes out the same.
//
// Pure computation (no canvas): the game wraps the pixels.

import { R, shadeHue, type BaseKey, type RGBn } from './palette';
import { h2 } from '@/lib/islandProjection';

type Tone = BaseKey | RGBn;
export type Mat = 'plain' | 'plank' | 'stone' | 'metal' | 'cloth' | 'water' | 'leaf' | 'soil' | 'straw' | 'brick' | 'paper';

export type Prim =
  | { k: 'box'; r: [number, number, number, number, number, number]; tone: Tone; mat?: Mat; top?: Tone }
  | { k: 'cyl'; c: [number, number]; rad: number; z: [number, number]; tone: Tone; mat?: Mat; top?: Tone; ry?: number; hole?: number }
  | { k: 'ball'; c: [number, number, number]; rad: number; tone: Tone; mat?: Mat; ry?: number }
  /** A flat thing standing upright facing the viewer (a sign, a cloth). */
  | { k: 'card'; r: [number, number, number, number]; y: number; px: (i: number, j: number) => number }
  /** A sloping plane from (y0, z0) at the back to (y1, z1) at the front. */
  | { k: 'slope'; x: [number, number]; y: [number, number]; z: [number, number]; tone: Tone; mat?: Mat; stripe?: Tone };

export type PropArt = {
  w: number;
  h: number;
  ox: number; // screen position of the world origin (the prop's foot)
  oy: number;
  rgba: Uint8ClampedArray;
  /** Ground the player cannot cross, relative to the origin. */
  foot: [number, number, number, number] | null;
};

const fl = Math.floor;
const L = (() => {
  const n = Math.hypot(-0.5, 0.35, 1);
  return [-0.5 / n, 0.35 / n, 1 / n];
})();

function texture(mat: Mat | undefined, ramp: RGBn[], u: number, v: number, n: [number, number, number], seed: number): RGBn {
  const up = n[2] > 0.7;
  switch (mat) {
    case 'plank': {
      // boards along x on tops, upright on fronts
      const row = up ? fl(v / 3) : fl(u / 3);
      const seam = up ? v - row * 3 < 0.7 : u - row * 3 < 0.7;
      if (seam) return ramp[1];
      const k = h2(row, seed);
      return k > 0.66 ? ramp[4] : k > 0.25 ? ramp[3] : ramp[2];
    }
    case 'stone': {
      const row = fl(v / 3),
        off = h2(row, seed) * 5,
        col = fl((u + off) / 5);
      if ((u + off) % 5 < 0.7 || v % 3 < 0.6) return ramp[1];
      const k = h2(col, row + seed);
      return k > 0.7 ? ramp[4] : k > 0.3 ? ramp[3] : ramp[2];
    }
    case 'brick': {
      const row = fl(v / 2),
        off = row % 2 ? 2 : 0;
      if ((u + off) % 4 < 0.7 || v % 2 < 0.5) return ramp[1];
      return h2(fl((u + off) / 4), row) > 0.5 ? ramp[3] : ramp[2];
    }
    case 'metal':
      return (u + v) % 6 < 1 ? ramp[4] : ramp[2];
    case 'cloth':
      return fl(u / 3) % 2 ? ramp[3] : ramp[4];
    case 'water': {
      const k = h2(fl(u / 2), fl(v / 1.5) + seed);
      return k > 0.85 ? 0xe8f6f8 : k > 0.55 ? ramp[3] : ramp[2];
    }
    case 'leaf': {
      const k = h2(fl(u / 1.6), fl(v / 1.6) + seed);
      return k > 0.8 ? ramp[4] : k > 0.45 ? ramp[3] : k > 0.15 ? ramp[2] : ramp[1];
    }
    case 'soil': {
      const k = h2(fl(u), fl(v) + seed);
      return k > 0.85 ? ramp[3] : k > 0.4 ? ramp[2] : ramp[1];
    }
    case 'straw': {
      const k = h2(fl(u / 1.2), fl(v * 2) + seed);
      return (u + v * 0.3) % 2 < 0.6 ? ramp[2] : k > 0.5 ? ramp[4] : ramp[3];
    }
    case 'paper':
      return v % 2 < 0.6 && u > 1 ? ramp[2] : ramp[4];
    default:
      return ramp[3];
  }
}

/** Rasterise a prop. `seed` varies grain and knots. */
export function paintProp(prims: Prim[], seed = 1, outline = true): PropArt {
  // bounds
  let x0 = 0,
    x1 = 0,
    Y0 = 0,
    Y1 = 0;
  const grow = (x: number, Y: number) => {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    Y0 = Math.min(Y0, Y);
    Y1 = Math.max(Y1, Y);
  };
  let fx0 = Infinity,
    fx1 = -Infinity,
    fy0 = Infinity,
    fy1 = -Infinity;
  const foot = (a: number, b: number, c: number, d: number, zlow: number) => {
    if (zlow > 3) return;
    fx0 = Math.min(fx0, a);
    fx1 = Math.max(fx1, c);
    fy0 = Math.min(fy0, b);
    fy1 = Math.max(fy1, d);
  };
  for (const p of prims) {
    if (p.k === 'box') {
      grow(p.r[0], p.r[1] - p.r[5]);
      grow(p.r[3], p.r[4] - p.r[2]);
      foot(p.r[0], p.r[1], p.r[3], p.r[4], p.r[2]);
    } else if (p.k === 'cyl') {
      const ry = p.ry ?? p.rad;
      grow(p.c[0] - p.rad, p.c[1] - ry - p.z[1]);
      grow(p.c[0] + p.rad, p.c[1] + ry - p.z[0]);
      foot(p.c[0] - p.rad, p.c[1] - ry, p.c[0] + p.rad, p.c[1] + ry, p.z[0]);
    } else if (p.k === 'ball') {
      const ry = p.ry ?? p.rad;
      grow(p.c[0] - p.rad, p.c[1] - p.c[2] - ry);
      grow(p.c[0] + p.rad, p.c[1] - p.c[2] + ry + p.rad);
    } else if (p.k === 'card') {
      grow(p.r[0], p.y - p.r[3]);
      grow(p.r[2], p.y - p.r[1]);
    } else {
      grow(p.x[0], p.y[0] - p.z[0]);
      grow(p.x[1], p.y[1] - p.z[1]);
      grow(p.x[1], p.y[1] - p.z[0]);
    }
  }
  const M = 2;
  const ox = Math.ceil(-x0) + M,
    oy = Math.ceil(-Y0) + M;
  const W = Math.ceil(x1 - x0) + 2 * M + 1,
    H = Math.ceil(Y1 - Y0) + 2 * M + 1;
  const N = W * H;
  const col = new Int32Array(N).fill(-1);
  const dep = new Float32Array(N).fill(-1e9);
  const put = (x: number, Y: number, d: number, c: number) => {
    const X = fl(x + ox),
      YY = fl(Y + oy);
    if (X < 0 || YY < 0 || X >= W || YY >= H || c < 0) return;
    const i = YY * W + X;
    if (d < dep[i] - 1e-4) return;
    dep[i] = d;
    col[i] = c;
  };
  const shade = (c: RGBn, n: [number, number, number]) => {
    const ln = Math.hypot(n[0], n[1], n[2]) || 1;
    const f = (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / ln;
    let k = 0.74 + 0.36 * Math.max(0, f);
    k = Math.round(k / 0.06) * 0.06;
    return shadeHue(c, k);
  };
  for (const p of prims) {
    if (p.k === 'box') {
      const [a, b, z0, c, d, z1] = p.r;
      const ramp = R(p.tone),
        topR = R(p.top ?? p.tone);
      // top
      for (let x = a; x < c; x += 0.5)
        for (let y = b; y < d; y += 0.5) {
          let cc = texture(p.mat, topR, x - a, y - b, [0, 0, 1], seed);
          if (y > d - 1) cc = topR[5] ?? topR[4]; // lit front lip
          put(x, y - z1, y, shade(cc, [0, 0, 1]));
        }
      // front
      for (let x = a; x < c; x += 0.5)
        for (let z = z0; z < z1; z += 0.5) {
          let cc = texture(p.mat, ramp, x - a, z - z0, [0, 1, 0], seed);
          if (z < z0 + 0.6) cc = ramp[1];
          put(x, d - z, d + 0.01, shade(cc, [0, 1, 0]));
        }
    } else if (p.k === 'cyl') {
      const [cx, cy] = p.c,
        r = p.rad,
        ry = p.ry ?? r;
      const ramp = R(p.tone),
        topR = R(p.top ?? p.tone);
      // side: the front half, lit on the left
      for (let x = cx - r; x <= cx + r; x += 0.5) {
        const t = (x - cx) / r,
          yy = cy + ry * Math.sqrt(Math.max(0, 1 - t * t));
        const n: [number, number, number] = [t, Math.sqrt(Math.max(0, 1 - t * t)) * 0.9, 0];
        for (let z = p.z[0]; z < p.z[1]; z += 0.5) {
          let cc = texture(p.mat, ramp, (t + 1) * r * 1.6, z - p.z[0], [0, 1, 0], seed);
          if (z < p.z[0] + 0.6) cc = ramp[1];
          put(x, yy - z, yy, shade(cc, n));
        }
      }
      // top
      for (let x = cx - r; x <= cx + r; x += 0.5)
        for (let y = cy - ry; y <= cy + ry; y += 0.5) {
          const e = ((x - cx) / r) ** 2 + ((y - cy) / ry) ** 2;
          if (e > 1 || (p.hole && e < (p.hole / r) ** 2)) continue;
          let cc = texture(p.mat, topR, x - cx + r, y - cy + ry, [0, 0, 1], seed);
          if (e > 0.72) cc = e > 0.9 && y > cy ? topR[5] ?? topR[4] : topR[4];
          put(x, y - p.z[1], y, shade(cc, [0, 0, 1]));
        }
    } else if (p.k === 'ball') {
      const [cx, cy, cz] = p.c,
        r = p.rad,
        ry = p.ry ?? r;
      const ramp = R(p.tone);
      for (let x = cx - r; x <= cx + r; x += 0.5)
        for (let Y = -ry; Y <= ry; Y += 0.5) {
          const u = (x - cx) / r,
            v = Y / ry;
          const e = u * u + v * v;
          if (e > 1) continue;
          const nz = Math.sqrt(1 - e);
          const n: [number, number, number] = [u, -v * 0.5 + nz * 0.3, nz];
          const cc = texture(p.mat, ramp, x - cx + r, Y + ry, n, seed);
          put(x, cy - cz + Y, cy + nz * r, shade(cc, n));
        }
    } else if (p.k === 'card') {
      const [a, z0, c, z1] = p.r;
      const w = Math.round(c - a),
        hgt = Math.round(z1 - z0);
      for (let j = 0; j < hgt; j++)
        for (let i = 0; i < w; i++) {
          const cc = p.px(i, j);
          if (cc < 0) continue;
          put(a + i, p.y - (z1 - j - 0.5), p.y + 0.02, shade(cc, [0, 1, 0]));
        }
    } else {
      const ramp = R(p.tone),
        st = p.stripe ? R(p.stripe) : null;
      const [ya, yb] = p.y,
        [za, zb] = p.z;
      const k = (zb - za) / Math.max(0.01, yb - ya);
      const n: [number, number, number] = [0, -k, 1];
      for (let x = p.x[0]; x < p.x[1]; x += 0.5)
        for (let y = ya; y <= yb; y += 0.25) {
          const z = za + (y - ya) * k;
          let cc = texture(p.mat, ramp, x - p.x[0], y - ya, n, seed);
          if (st && fl((x - p.x[0]) / 3) % 2) cc = st[3];
          if (y > yb - 0.6) cc = shadeHue(cc, 0.8);
          put(x, y - z, y, shade(cc, n));
        }
    }
  }
  // outline: an empty pixel next to a filled one takes a dark edge of it
  const out = new Int32Array(col);
  if (outline)
    for (let Y = 0; Y < H; Y++)
      for (let X = 0; X < W; X++) {
        const i = Y * W + X;
        if (col[i] >= 0) continue;
        let near = -1;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const xx = X + dx,
            yy = Y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const c = col[yy * W + xx];
          if (c >= 0) near = c;
        }
        if (near >= 0) out[i] = shadeHue(near, 0.42);
      }
  const rgba = new Uint8ClampedArray(N * 4);
  for (let i = 0; i < N; i++) {
    const c = out[i];
    if (c < 0) continue;
    rgba[i * 4] = (c >> 16) & 255;
    rgba[i * 4 + 1] = (c >> 8) & 255;
    rgba[i * 4 + 2] = c & 255;
    rgba[i * 4 + 3] = 255;
  }
  return {
    w: W,
    h: H,
    ox,
    oy,
    rgba,
    foot: fx0 < Infinity ? [fx0, fy0, fx1, fy1] : null,
  };
}
