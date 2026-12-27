// Natural rock (round I15), for the mine and the hidden caves: broken facets
// that catch the light on their upper left and drop a shadow on the lower
// right. No courses, no joints, so no wall reads as if somebody laid it.
export const hash2 = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 69069) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const soft = (x: number, y: number, s: number) => { const X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash2(X, Y, s) * (1 - u) + hash2(X + 1, Y, s) * u) * (1 - v) + (hash2(X, Y + 1, s) * (1 - u) + hash2(X + 1, Y + 1, s) * u) * v; };
/** Which facet a pixel belongs to, and how far that facet stands out. */
const facet = (x: number, y: number, w: number, h: number, s: number): [number, number] => {
  const px = x + (soft(x / 7, y / 7, s + 3) - 0.5) * 7, py = y + (soft(x / 8, y / 6, s + 5) - 0.5) * 6;
  const X = Math.floor(px / w), Y = Math.floor(py / h);
  let best = 1e9, id = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const a = X + i, b = Y + j, dx = (a + hash2(a, b, s)) * w - px, dy = ((b + hash2(b, a, s + 1)) * h - py) * (w / h), d = dx * dx + dy * dy;
    if (d < best) { best = d; id = a * 7919 + b * 131; }
  }
  return [id, hash2(id, 7, s)];
};
/** A shade 0..4 for a wall pixel: d rows below its lip, up rows above its foot. */
export function crag(x: number, y: number, d: number, up: number, s: number): number {
  if (d <= 0) return 4;
  const [id, h] = facet(x, y, 15, 21, s), [ia, ha] = facet(x - 1.4, y - 1.4, 15, 21, s), [ib, hb] = facet(x + 1.4, y + 1.4, 15, 21, s);
  let t = h > 0.7 ? 3 : h > 0.24 ? 2 : 1;
  if (ia !== id && h > ha) t += 1; // its lit edge
  else if (ib !== id && h > hb) t -= 1; // it overhangs what is below
  else if (ia !== id) t -= 1;
  const n = hash2(x, y >> 1, s + 11); if (n > 0.95) t += 1; else if (n < 0.05) t -= 1;
  if (d === 1) t = Math.max(3, t);
  if (up < 9) t -= up < 4 ? 2 : 1; // the foot of the wall is in the dark
  if (soft(x / 30, y / 40, s + 21) < 0.34) t -= 1;
  return Math.max(0, Math.min(4, t));
}
/** A shade 0..4 for the trodden floor of a cave. */
export function caveFloor(x: number, y: number, s: number): number {
  const m = soft(x / 26, y / 17, s + 2), k = soft(x / 7, y / 5, s + 8), n = hash2(x >> 1, y, s);
  let t = m > 0.64 ? 3 : m < 0.36 ? 1 : 2;
  if (k > 0.8) t += 1; else if (k < 0.17) t -= 1;
  if (n > 0.972) t += 1; else if (n < 0.025) t -= 1;
  // long hairline cracks
  const c = Math.abs(soft(x / 34, y / 22, s + 31) - 0.5); if (c < 0.006) t = 0;
  return Math.max(0, Math.min(4, t));
}
