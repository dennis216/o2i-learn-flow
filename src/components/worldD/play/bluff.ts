// Round 15: rock as the land makes it. A bluff is a few great blocks leaning
// on one another, each with a top that takes the light (and the grass), a
// front broken along its own cracks and a side in shade: no cobbles, no
// courses, nothing that looks laid by hand.
import type { Px, Ramp } from './pixel';
import { ramp } from './pixel';
import { hash2, soft } from './rock';

export const SLATE = ramp(0x2c2c36, 0x474854, 0x66666f, 0x88878a, 0xaeaaa4), OCHRE = ramp(0x3a2c26, 0x5f493c, 0x84694f, 0xa88966, 0xcdb08a), CHALK = ramp(0x38383c, 0x5a5854, 0x7e7a72, 0xa39d90, 0xc8c0ae);
export const TURF = ramp(0x2f6638, 0x3f7f3c, 0x54963f, 0x6fb04a, 0x93cb60);
export type Block = { x: number; y: number; w: number; h: number; d?: number; green?: number; lean?: number };
/** One block: foot at (x, y), w wide, h high, its top d deep. */
export function block(p: Px, B: Block, R: Ramp, s: number, strata = false) {
  const { x, y, w, h, d = Math.min(12, w * 0.3), green = 0, lean = 0 } = B, H = w / 2;
  const tip = (u: number) => -h + (soft(u / 9 + 50, s, s) - 0.5) * h * 0.2 + Math.max(0, Math.abs(u) - H * 0.62) ** 1.25 * (h / 60) + (hash2(Math.floor(u / 5), 1, s) - 0.5) * 2.4;
  const wide = (j: number, q: number) => H * (0.84 + 0.16 * (1 - j / h)) + (soft(j / 7, q * 9 + s, s + 4) - 0.5) * 5;
  // two or three long cracks run down the front, a little aslant
  const cracks = Array.from({ length: Math.max(1, Math.round(w / 15)) }, (_, i, a = Math.max(1, Math.round(w / 15))) => [((i + 0.5) / a - 0.5) * w * 0.86 + (hash2(i, 3, s) - 0.5) * 7, (hash2(i, 4, s) - 0.5) * 0.34, 0.45 + hash2(i, 5, s) * 0.6] as const);
  for (let u = -Math.ceil(H) - 4; u <= H + 4; u++) {
    const t = tip(u);
    // the top, seen from above: back edge rounded, moss from the back
    const back = d * Math.sqrt(Math.max(0, 1 - (u / (H * 0.92)) ** 2)) + (soft(u / 6, 9, s) - 0.5) * 3;
    if (back > 1) for (let q = 0; q < back; q++) { const X = u + lean * (h + q) / 40, n = soft(u / 8, q / 4, s + 7), g = green > 0 && (q / back + n * 0.7) > 1.25 - green; p.set(x + X, y + t - q, g ? TURF[q > back - 1.6 ? 1 : n > 0.62 ? 4 : n > 0.3 ? 3 : 2] : q > back - 1.2 ? R[2] : n > 0.72 || q < 1 ? R[4] : n < 0.2 ? R[2] : R[3]); }
    for (let j = Math.floor(t); j <= 0; j++) {
      const up = -j, W = wide(up, u < 0 ? -1 : 1); if (Math.abs(u) > W) continue;
      // which face of the front: the cracks part it, each part stands a little in or out
      let k = 0, near = 9; for (const [i, [cx, sl, len]] of cracks.entries()) { const at = cx + (j + h / 2) * sl + (soft(j / 5, i, s + 8) - 0.5) * 5; if (u > at) k = i + 1; if (-j > h * (1 - len) || len > 0.9) near = Math.min(near, Math.abs(u - at)); }
      const v = hash2(k, 11, s), ledge = Math.floor((j + soft(u / 11, k, s + 2) * 9 + k * 7) / 17), lj = ((j + soft(u / 11, k, s + 2) * 9 + k * 7) / 17 - ledge) * 17, e = hash2(k, ledge, s + 5);
      let c = 2.1 - (u / H) * 0.85 + (v - 0.5) * 1.1 + (e - 0.5) * 0.9 + (j - t < 2 ? 1.2 : j - t < 5 ? 0.5 : 0) - (up < h * 0.2 ? 0.7 : 0) - (up < 3 ? 0.8 : 0);
      if (lj < 1.2 && e > 0.36) c += 1; else if (lj > 15.6 && e > 0.36) c -= 1.1; // small ledges
      if (near < 0.7) c -= 1.8; else if (near < 1.8) c += 0.4;
      if (strata) { const z = (j + u * 0.22 + (soft(u / 14, j / 30, s) - 0.5) * 5 + 400) % 9; if (z < 1.1) c -= 1; else if (z < 2.2) c += 0.45; }
      if (W - Math.abs(u) < 1.1) c = u > 0 ? 0 : 1; const n = hash2(u + 90, j >> 1, s); if (n > 0.96) c += 1; else if (n < 0.04) c -= 1;
      p.set(x + u + (lean * up) / 40, y + j, R[Math.max(0, Math.min(4, Math.round(c)))]);
    }
  }
}
/** Blocks from the back to the front. */
export function bluff(p: Px, list: Block[], R: Ramp, s: number, strata = false) { [...list].sort((a, b) => a.y - b.y).forEach((b, i) => block(p, b, R, s + i * 13, strata)); }
/** The hill a bluff breaks out of: turf rising behind the stone, lit from the
 * left, its hem lost in the lawn. */
export function knoll(p: Px, cx: number, cy: number, rx: number, ry: number, s: number) {
  for (let y = -ry; y <= ry * 0.6; y++) for (let x = -rx - 3; x <= rx + 3; x++) {
    const e = Math.hypot(x / rx, y / ry) + (soft(x / 13, y / 9, s) - 0.5) * 0.22; if (e > 1 || (y > 0 && e > 0.8 + hash2(x >> 1, 3, s) * 0.2)) continue;
    const l = -x / rx * 0.8 - y / ry * 0.7 + (soft(x / 17, y / 11, s + 3) - 0.5) * 0.7, tuft = hash2(Math.floor(x / 3), Math.floor(y / 4), s) > 0.9 && (y & 3) < 2;
    p.set(cx + x, cy + y, TURF[Math.max(0, Math.min(4, (e > 0.93 && x > 0 ? 1 : l > 0.5 ? 3 : l > -0.35 ? 2 : 1) + (tuft ? 1 : 0)))]);
  }
}
/** Turf and creepers over a lip: longer here, shorter there. */
export function drape(p: Px, x0: number, x1: number, top: (x: number) => number, s: number, long = 7) {
  for (let x = x0; x <= x1; x++) { const n = 1 + soft(x / 6, 1, s) * long * 0.8 + hash2(x, 5, s) * 3; if (soft(x / 11, 4, s) < 0.24) continue; for (let j = -2; j < n; j++) p.set(x, top(x) + j, TURF[j < 0 ? 4 : j > n - 1.5 ? 0 : hash2(x, j, s) > 0.6 ? 3 : 2]); }
}
/** Loose stones: one rounded top, one shaded side. */
export function stones(p: Px, list: [number, number, number][], R: Ramp, s = 1) {
  for (const [i, [x, y, r]] of list.entries()) for (let j = -r; j <= 0.35 * r; j++) for (let u = -r; u <= r; u++) { const e = (u / r) ** 2 + (j < 0 ? (j / (r * 0.86)) ** 2 : (j / (r * 0.35)) ** 2); if (e > 1 + (hash2(u, j, s + i) - 0.6) * 0.16) continue; const l = -u / r * 0.8 - j / r - 0.2; p.set(x + u, y + j, R[e > 0.8 && l < 0.2 ? 0 : l > 0.75 ? 4 : l > 0.25 ? 3 : l > -0.35 ? 2 : 1]); }
}
/** A dark way in: an uneven opening, light on its near floor. */
export function maw(p: Px, cx: number, y1: number, w: number, h: number, s: number, floor: [number, number] = [0x6a5238, 0x46362a]) {
  for (let y = -h; y <= 0; y++) { const t = -y / h, lw = w / 2 * (t < 0.6 ? 1 - t * 0.12 : 0.93 * Math.sqrt(Math.max(0, 1 - ((t - 0.6) / 0.4) ** 2))), a = -lw + (soft(y / 6, 1, s) - 0.5) * 5, b = lw + (soft(y / 5, 7, s) - 0.5) * 5 - t * 3; for (let x = Math.round(a); x <= b; x++) { const e = Math.min(x - a, b - x); p.set(cx + x, y1 + y, y > -3 ? floor[0] : y > -7 ? floor[1] : e < 1.4 ? 0x3a3438 : t < 0.42 ? (e < 4 ? 0x241e22 : 0x1e1a20) : 0x120f15); } }
}
