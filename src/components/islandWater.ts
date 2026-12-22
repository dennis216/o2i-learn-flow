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
