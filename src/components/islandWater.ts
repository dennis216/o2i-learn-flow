import { lakes, lakeDepth } from '../lib/islandLayout.ts';
import type { Paint } from './islandPixels';

type Oval = (x: number, y: number, rx: number, ry: number, n: number) => void;
const hash = (n: number) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1;

// Colours: grass shade, bank mud, wet sand, shallow, mid, deep, glint.
const BANK = 70,
  SAND = 69,
  SHADE = 5,
  SHALLOW = 13,
  MID = 11,
  DEEP = 49,
  GLINT = 14;
const ICE = [32, 34, 33];

/** Paint every lake into the terrain: banks, depth bands, pads and reeds. */
export function paintLakes(
  r: Paint,
  oval: Oval,
  season: number,
  frozen: boolean,
) {
  lakes.forEach((lake, k) => {
    const [cx, cy, w, h] = lake;
    const x0 = Math.floor(cx - w * 1.3),
      x1 = Math.ceil(cx + w * 1.3),
      y0 = Math.floor(cy - h * 1.3),
      y1 = Math.ceil(cy + h * 1.3);
    const depth = (x: number, y: number) => lakeDepth(k, x, y);
    for (let y = y0; y <= y1; y++) {
      let run = -1,
        from = x0;
      const flush = (to: number) => {
        if (run >= 0) r(from, y, to - from, 1, run);
      };
      for (let x = x0; x <= x1 + 1; x++) {
        const d = x > x1 ? 9 : depth(x, y);
        let n = -1;
        if (d < 1.08) {
          // The far (north) bank throws a shadow line over the water.
          const above = depth(x, y - 3);
          // Soft, dithered edges between depth bands instead of contours.
          const jitter = (hash(x * 7 + y * 13) - 0.5) * 0.06;
          const e = d + jitter;
          if (d >= 0.985) n = d > 1.035 ? SHADE : BANK;
          else if (d >= 0.94) n = frozen ? ICE[2] : SAND;
          else if (above >= 0.94 && d > 0.75) n = frozen ? ICE[0] : MID;
          else if (frozen)
            n = ICE[hash(x * 3 + y * 29) > 0.97 ? 2 : e > 0.6 ? 1 : 0];
          else n = e > 0.86 ? SHALLOW : e > 0.3 ? MID : DEEP;
        }
        if (n !== run) {
          flush(x);
          run = n;
          from = x;
        }
      }
    }
    if (frozen) {
      // Cracks and snow drifts on the ice.
      for (let i = 0; i < 9; i++) {
        const x = cx + (hash(k * 31 + i) - 0.5) * w * 1.2,
          y = cy + (hash(k * 17 + i) - 0.5) * h * 1.1;
        if (depth(x, y) > 0.8) continue;
        for (let j = 0; j < 7; j++)
          r(x + j * 2, y + Math.round(Math.sin(i + j) * 2), 2, 1, 37);
        oval(x - 12, y + 9, 7, 2, 35);
      }
    } else {
      // Glints across the open water.
      for (let i = 0; i < Math.round((w * h) / 260); i++) {
        const x = cx + (hash(k * 101 + i) - 0.5) * w * 1.7,
          y = cy + (hash(k * 57 + i * 3) - 0.5) * h * 1.6;
        if (depth(x, y) > 0.82) continue;
        r(x, y, 3 + Math.round(hash(i) * 4), 1, GLINT);
      }
      // Lily pads in spring and summer, some in flower.
      if (season < 2)
        for (let i = 0; i < Math.round(w / 9); i++) {
          const a = hash(k * 13 + i) * Math.PI * 2,
            rr = 0.55 + hash(k * 7 + i * 5) * 0.3;
          const x = Math.round(cx + Math.cos(a) * w * rr),
            y = Math.round(cy + Math.sin(a) * h * rr);
          if (depth(x, y) > 0.86) continue;
          oval(x, y, 4, 2, 5);
          oval(x, y - 1, 3, 2, 29);
          r(x + 1, y - 2, 2, 1, MID);
          if (i % 4 === 0) {
            r(x - 1, y - 3, 3, 2, 25);
            r(x, y - 3, 1, 1, 15);
          }
        }
    }
    // Reeds and cattails crowd the south and west banks.
    for (let i = 0; i < Math.round(w / 3); i++) {
      const a = Math.PI * (0.15 + hash(k * 3 + i) * 1.2),
        x = Math.round(cx + Math.cos(a) * w * 0.96),
        y = Math.round(cy + Math.sin(a) * h * 0.96);
      if (Math.abs(depth(x, y) - 0.96) > 0.08) continue;
      const tall = 7 + Math.round(hash(i * 9 + k) * 6);
      for (const dx of [-2, 0, 2]) {
        const t = tall - Math.abs(dx) * 2;
        r(x + dx, y - t, 1, t, frozen ? 27 : dx ? 6 : 5);
      }
      if (season < 3 && i % 2 === 0) r(x, y - tall - 3, 1, 4, 2);
      if (frozen) r(x - 1, y - tall, 3, 1, 35);
    }
    // A few bank stones.
    for (let i = 0; i < 6; i++) {
      const a = hash(k * 41 + i) * Math.PI * 2,
        x = Math.round(cx + Math.cos(a) * w * 1.0),
        y = Math.round(cy + Math.sin(a) * h * 1.0);
      if (depth(x, y) < 0.95) continue;
      oval(x, y + 1, 5, 2, 4);
      oval(x, y - 1, 4, 3, 17);
      r(x - 2, y - 3, 3, 1, 18);
    }
  });
}

const W = {
  mud: 334,
  sand: 335,
  shallow: 336,
  water: 337,
  deep: 338,
  deepest: 339,
  glint: 340,
  foam: 341,
};
const n2 = (x: number, y: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
/** Smooth value noise, for banks that wander instead of tracing a curve. */
function wobble(x: number, y: number, cell: number) {
  const gx = Math.floor(x / cell),
    gy = Math.floor(y / cell),
    fx = x / cell - gx,
    fy = y / cell - gy;
  const s = (t: number) => t * t * (3 - 2 * t);
  const a = n2(gx, gy),
    b = n2(gx + 1, gy),
    c = n2(gx, gy + 1),
    d = n2(gx + 1, gy + 1);
  return (
    a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy)
  );
}

/**
 * Natural water inside a box: `inside(x, y)` is how far (x, y) lies inside
 * the water in pixels (negative outside). Banks wander with noise: a dark
 * line of wet grass, damp sand and mud, a pale shallow margin, then the
 * water darkening towards the deepest middle, with a few glints.
 */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function water(
  r: Paint,
  box: [number, number, number, number],
  inside: (x: number, y: number) => number,
  grassDark: number,
) {
  const [x0, y0, x1, y1] = box;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const raw = inside(x, y);
      const d = raw + (wobble(x, y, 6) - 0.5) * 3.2;
      if (d < -3) continue;
      // Depth bands are drawn with a light 4x4 ordered dither just at each
      // boundary, and the deep water is pushed about by broad noise, so the
      // pool shades from its banks without hard concentric rings.
      const bayer = BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47;
      const deep = d * (0.7 + wobble(x >> 2, y >> 2, 4) * 0.6) + bayer * 1.1;
      let c: number;
      if (d < -1.5) c = grassDark;
      else if (d < 0) c = n2(x, y) < 0.5 ? W.mud : W.sand;
      else if (d < 1) c = W.mud;
      else if (deep < 3) c = W.shallow;
      else if (deep < 7) c = W.water;
      else if (deep < 12) c = W.deep;
      else c = W.deepest;
      // The far bank throws a thin shadow on the water below it.
      if (c >= W.shallow && inside(x, y - 2) < 1) c = W.deep;
      if (c === W.water && n2(x >> 2, y) < 0.035) c = W.glint;
      r(x, y, 1, 1, c);
    }
}
/** Distance inside an ellipse whose rim wanders by `rough` of its size. */
export const pool =
  (cx: number, cy: number, rx: number, ry: number, rough = 0.16) =>
  (x: number, y: number) => {
    const a = Math.atan2((y - cy) / ry, (x - cx) / rx);
    const k =
      1 + rough * (Math.sin(a * 3 + cx) * 0.6 + Math.sin(a * 5 + cy) * 0.4);
    const e = Math.hypot((x - cx) / rx, (y - cy) / ry) / k;
    return (1 - e) * Math.min(rx, ry) * 1.2;
  };
export const WATER = W;
