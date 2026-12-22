type Paint = (x: number, y: number, w: number, h: number, n: number) => void;

// Ground-only palette slots, filled per season from --isle-ground-N.
export const TUFT = 66,
  TIP = 67,
  DIRT = 68,
  DIRT_LIGHT = 69,
  DIRT_DARK = 70,
  PATCH = 71;

const hash = (x: number, y: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
};

/** Smooth, low-frequency field in 0..1 for meadow patches. */
const field = (x: number, y: number) =>
  0.5 +
  0.22 * Math.sin(x / 41 + Math.sin(y / 67)) +
  0.18 * Math.sin(y / 33 + x / 97) +
  0.1 * Math.sin((x - y) / 19);

/** A three-blade grass tuft, about 4 px wide. */
export function tuft(r: Paint, x: number, y: number, tall = 0) {
  r(x, y - 1, 1, 2, TUFT);
  r(x + 1, y - 3 - tall, 1, 4 + tall, TUFT);
  r(x + 2, y - 2, 1, 3, TUFT);
  r(x + 3, y - 1, 1, 2, TUFT);
  r(x + 1, y - 3 - tall, 1, 1, TIP);
}

/**
 * Textured grass over the whole island: darker meadow patches with dithered
 * edges, scattered blade tufts, light tips and, outside winter, a few tiny
 * wildflowers. Drawn once into the cached terrain, under everything else.
 */
export function meadow(
  r: Paint,
  land: (x: number, y: number) => boolean,
  box: [number, number, number, number],
  season: number,
) {
  const [x0, y0, x1, y1] = box;
  // Patches of deeper grass on a 2 px grid, their edges broken by noise.
  for (let y = y0; y < y1; y += 2)
    for (let x = x0; x < x1; x += 2) {
      const f = field(x, y) + (hash(x, y) - 0.5) * 0.06;
      if (f > 0.64 && land(x, y)) r(x, y, 2, 2, PATCH);
    }
  for (let y = y0; y < y1; y += 3)
    for (let x = x0 + (y % 6 ? 0 : 1); x < x1; x += 3) {
      if (!land(x, y)) continue;
      const f = field(x, y),
        h = hash(x, y);
      if (h < 0.05 + Math.max(0, f - 0.5) * 0.35)
        tuft(r, x, y + 2, h < 0.02 ? 1 : 0);
      else if (h > 0.93) r(x + 1, y + 1, 1, 1, TIP);
      else if (h > 0.9) r(x, y + 1, 2, 1, TUFT);
      else if (season !== 3 && h > 0.885 && h < 0.8875)
        r(x + 1, y + 1, 1, 1, [15, 12, 25, 23][Math.floor(h * 1e4) % 4]);
    }
}

/**
 * Grass creeping over a dirt road's edge: a tuft every few steps on each
 * side, pointing out from the road's centre line.
 */
export function roadside(
  r: Paint,
  road: { x: number; y: number; w: number }[],
  skip: (x: number, y: number) => boolean,
) {
  for (let i = 1; i < road.length - 1; i += 3) {
    const a = road[i - 1],
      b = road[i + 1],
      q = road[i];
    const dx = b.x - a.x,
      dy = b.y - a.y,
      len = Math.hypot(dx, dy);
    if (!len || len > 8 || skip(q.x, q.y)) continue;
    for (const side of [-1, 1]) {
      if (hash(i, side) > 0.55) continue;
      const nx = (-dy / len) * side,
        ny = (dx / len) * side;
      const u = q.x + nx * (q.w - 1) - 2,
        v = q.y + ny * (q.w * 0.6 - 1) + 1;
      tuft(r, Math.round(u), Math.round(v), hash(i, 3) < 0.3 ? 1 : 0);
    }
  }
}

/** Worn dirt: warm fill with lighter wheel ruts and dark grit. */
export function dirt(
  r: Paint,
  oval: (x: number, y: number, w: number, h: number, n: number) => void,
  road: { x: number; y: number; w: number }[],
  skip: (x: number, y: number) => boolean,
) {
  for (const q of road)
    if (!skip(q.x, q.y)) oval(q.x, q.y, q.w + 1, q.w * 0.6 + 1, DIRT_DARK);
  for (const q of road)
    if (!skip(q.x, q.y)) oval(q.x, q.y, q.w, q.w * 0.6, DIRT);
  for (const [i, q] of road.entries()) {
    if (skip(q.x, q.y)) continue;
    oval(q.x, q.y - 1, q.w - 3, q.w * 0.6 - 2, DIRT_LIGHT);
    const h = hash(q.x, q.y);
    if (i % 5 === 0)
      r(
        q.x + (h - 0.5) * q.w * 1.4,
        q.y + (hash(i, 7) - 0.5) * 5,
        1,
        1,
        DIRT_DARK,
      );
    if (i % 11 === 0)
      r(q.x + (hash(i, 9) - 0.5) * q.w, q.y + 1, 2, 1, DIRT_DARK);
    if (q.w > 6 && i % 17 === 0) {
      const u = q.x + (hash(i, 5) - 0.5) * q.w;
      r(u, q.y, 3, 2, 17);
      r(u, q.y, 2, 1, 18);
    }
  }
}
