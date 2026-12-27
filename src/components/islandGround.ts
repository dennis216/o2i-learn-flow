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

// ---------------------------------------------------------------- new lawn

const LATTICE = (() => {
  const t = new Float32Array(256 * 256);
  for (let i = 0; i < t.length; i++) t[i] = hash(i % 256, Math.floor(i / 256));
  return t;
})();
/** Fast smooth value noise in 0..1 from a fixed lattice. */
function smooth(x: number, y: number, cell: number, seed: number) {
  const fx = x / cell + seed * 31,
    fy = y / cell + seed * 17;
  const gx = Math.floor(fx),
    gy = Math.floor(fy),
    u = fx - gx,
    v = fy - gy;
  const a = LATTICE[(gx & 255) + (gy & 255) * 256],
    b = LATTICE[((gx + 1) & 255) + (gy & 255) * 256],
    c = LATTICE[(gx & 255) + ((gy + 1) & 255) * 256],
    d = LATTICE[((gx + 1) & 255) + ((gy + 1) & 255) * 256];
  const su = u * u * (3 - 2 * u),
    sv = v * v * (3 - 2 * v);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}

/** Which of the season's four grass shades a ground pixel gets. */
export function lawnBand(x: number, y: number) {
  const f =
    0.45 * smooth(x, y, 34, 1) +
    0.33 * smooth(x, y, 12, 2) +
    0.22 * smooth(x, y, 6, 3);
  return f < 0.27 ? 1 : f < 0.5 ? 2 : f < 0.75 ? 3 : 4;
}

const hex = (c: string) => {
  const n = parseInt(c.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/**
 * The island's grass, written straight into the terrain's pixels: soft,
 * irregular shades with no hard patches, then scattered blades of several
 * shapes, the odd weed, flower and pebble. `ox`, `oy` turn world into
 * canvas coordinates.
 */
export function lawn(
  ctx: CanvasRenderingContext2D,
  r: Paint,
  pal: string[],
  land: (x: number, y: number) => boolean,
  box: [number, number, number, number],
  season: number,
  ox: number,
  oy: number,
) {
  const start = 304 + season * 6;
  const shades = [0, 1, 2, 3, 4, 5].map((i) => hex(pal[start + i]));
  const [x0, y0, x1, y1] = box;
  const cx0 = Math.max(0, Math.floor(x0 + ox)),
    cy0 = Math.max(0, Math.floor(y0 + oy)),
    cx1 = Math.min(ctx.canvas.width, Math.ceil(x1 + ox)),
    cy1 = Math.min(ctx.canvas.height, Math.ceil(y1 + oy));
  if (cx1 <= cx0 || cy1 <= cy0) return;
  const img = ctx.getImageData(cx0, cy0, cx1 - cx0, cy1 - cy0);
  const d = img.data,
    w = cx1 - cx0;
  for (let j = 0; j < cy1 - cy0; j++)
    for (let i = 0; i < w; i++) {
      const x = cx0 + i - ox,
        y = cy0 + j - oy;
      if (!land(x, y)) continue;
      const [cr, cg, cb] = shades[lawnBand(x, y)];
      const k = (j * w + i) * 4;
      d[k] = cr;
      d[k + 1] = cg;
      d[k + 2] = cb;
      d[k + 3] = 255;
    }
  ctx.putImageData(img, cx0, cy0);
  const g = (n: number) => start + n;
  // Blades of several shapes, scattered without a grid.
  for (let cy = y0; cy < y1; cy += 5)
    for (let cx = x0; cx < x1; cx += 5) {
      const k = hash(cx * 1.3, cy * 0.7);
      if (k > 0.3) continue;
      const u = cx + Math.floor(hash(cy, cx) * 5),
        v = cy + Math.floor(hash(cx + 7, cy * 3) * 5);
      if (!land(u, v)) continue;
      const b = lawnBand(u, v),
        dk = g(b - 1),
        lt = g(Math.min(5, b + 1));
      const kind = Math.floor(hash(u * 3, v) * 5);
      if (kind === 0) {
        r(u, v - 1, 1, 2, dk);
        r(u + 1, v - 2, 1, 2, dk);
        r(u + 1, v - 2, 1, 1, lt);
      } else if (kind === 1) {
        r(u, v - 2, 1, 3, dk);
        r(u + 2, v - 1, 1, 2, dk);
        r(u, v - 2, 1, 1, lt);
      } else if (kind === 2) {
        r(u - 1, v - 1, 1, 2, dk);
        r(u, v - 3, 1, 4, dk);
        r(u + 1, v - 1, 1, 2, dk);
        r(u, v - 3, 1, 1, lt);
      } else if (kind === 3) {
        r(u, v, 2, 1, dk);
        r(u + 1, v - 1, 1, 1, lt);
      } else {
        r(u, v - 1, 1, 2, lt);
        r(u + 1, v, 1, 1, dk);
      }
      // Now and then a flower, a weed clump or a pebble.
      const e = hash(u * 2.7, v * 1.9);
      if (e < 0.025 && season !== 3) {
        const c = [244, 245, 246, 247][Math.floor(hash(v, u * 3) * 4)];
        r(u + 2, v + 1, 1, 1, g(1));
        r(u + 1, v, 3, 1, c);
        r(u + 2, v - 1, 1, 3, c);
        r(u + 2, v, 1, 1, 245);
      } else if (e < 0.04) {
        r(u + 2, v + 2, 3, 2, 228);
        r(u + 2, v + 2, 2, 1, 230);
        r(u + 2, v + 4, 3, 1, g(0));
      }
    }
}

// ---------------------------------------------------------- grass, take two

/** Which ground a pixel of grass belongs to; each grows its own way. */
export const Zone = {
  Meadow: 0,
  Forest: 1,
  Farm: 2,
  Bank: 3,
  Verge: 4,
} as const;
export type Zone = (typeof Zone)[keyof typeof Zone];
export type GrassDensity = 'low' | 'mid' | 'high' | 'old';

/**
 * How thick the grass texture is. Low, mid and high can be compared in a
 * development build (localStorage 'isle-grass'); 'old' is the previous lawn,
 * kept for before-and-after shots. Players get 'mid'.
 */
export const grassDensity: GrassDensity = (() => {
  try {
    const env = (import.meta as unknown as { env?: { DEV?: boolean } }).env;
    if (!env?.DEV || typeof localStorage === 'undefined') return 'mid';
    const v = localStorage.getItem('isle-grass');
    return v === 'low' || v === 'high' || v === 'old' ? v : 'mid';
  } catch {
    return 'mid';
  }
})();

// Per zone: base tone on the season's six-step ramp (fractional), how much
// grows there, how tall it grows.
const ZONES: Record<Zone, { tone: number; grow: number; tall: number }> = {
  [Zone.Meadow]: { tone: 3, grow: 1, tall: 3 },
  [Zone.Forest]: { tone: 2, grow: 1.1, tall: 4 },
  [Zone.Farm]: { tone: 3.3, grow: 0.55, tall: 2 },
  [Zone.Bank]: { tone: 2.6, grow: 1.25, tall: 5 },
  [Zone.Verge]: { tone: 3.45, grow: 0.5, tall: 2 },
};
const LEVELS = {
  low: { cell: 12, chance: 0.5, rest: 0.42, blades: 2 },
  mid: { cell: 9, chance: 0.62, rest: 0.33, blades: 3 },
  high: { cell: 6, chance: 0.78, rest: 0.2, blades: 4 },
};

/**
 * The island's grass: one calm base green that drifts only a quarter step
 * at a time over large areas, never in hard patches, then small clusters of
 * blades that leave open, quiet ground between them. Forest floor is darker
 * and ferny, the farm short and tidy, riverbanks lush with reeds, road
 * verges thin and dusty.
 */
export function grass(
  ctx: CanvasRenderingContext2D,
  r: Paint,
  pal: string[],
  land: (x: number, y: number) => boolean,
  zoneOf: (x: number, y: number) => Zone,
  box: [number, number, number, number],
  season: number,
  ox: number,
  oy: number,
  level: 'low' | 'mid' | 'high',
) {
  const start = 304 + season * 6;
  const ramp = [0, 1, 2, 3, 4, 5].map((i) => hex(pal[start + i]));
  const [x0, y0, x1, y1] = box;
  // Zones are looked up on a 4 px grid; edges are frayed by a jitter.
  const G = 4,
    gw = Math.ceil((x1 - x0) / G) + 2,
    gh = Math.ceil((y1 - y0) / G) + 2,
    zones = new Int8Array(gw * gh).fill(-1);
  const zone = (x: number, y: number): Zone => {
    const i = Math.max(0, Math.min(gw - 1, Math.floor((x - x0) / G))),
      j = Math.max(0, Math.min(gh - 1, Math.floor((y - y0) / G))),
      k = i + j * gw;
    if (zones[k] < 0) zones[k] = zoneOf(x0 + i * G + 2, y0 + j * G + 2);
    return zones[k] as Zone;
  };
  const frayed = (x: number, y: number) =>
    zone(
      x + Math.floor((hash(x * 0.9, y * 1.3) - 0.5) * 10),
      y + Math.floor((hash(y * 1.1, x * 0.7) - 0.5) * 8),
    );
  // Tone: the zone's base plus slow drift; quantised to quarter steps.
  const toneAt = (x: number, y: number) =>
    ZONES[frayed(x, y)].tone +
    (smooth(x, y, 96, 1) - 0.5) * 1.2 +
    (smooth(x, y, 28, 2) - 0.5) * 0.35 +
    (smooth(x, y, 4, 3) - 0.5) * 0.18;
  const colour = (t: number) => {
    const q = Math.max(0, Math.min(4.75, Math.round(t * 4) / 4)),
      a = Math.floor(q),
      f = q - a,
      [r0, g0, b0] = ramp[a],
      [r1, g1, b1] = ramp[Math.min(5, a + 1)];
    return [r0 + (r1 - r0) * f, g0 + (g1 - g0) * f, b0 + (b1 - b0) * f];
  };
  const cx0 = Math.max(0, Math.floor(x0 + ox)),
    cy0 = Math.max(0, Math.floor(y0 + oy)),
    cx1 = Math.min(ctx.canvas.width, Math.ceil(x1 + ox)),
    cy1 = Math.min(ctx.canvas.height, Math.ceil(y1 + oy));
  if (cx1 <= cx0 || cy1 <= cy0) return;
  const img = ctx.getImageData(cx0, cy0, cx1 - cx0, cy1 - cy0);
  const d = img.data,
    w = cx1 - cx0;
  for (let j = 0; j < cy1 - cy0; j++)
    for (let i = 0; i < w; i++) {
      const x = cx0 + i - ox,
        y = cy0 + j - oy;
      if (!land(x, y)) continue;
      const [cr, cg, cb] = colour(toneAt(x, y));
      const k = (j * w + i) * 4;
      d[k] = cr;
      d[k + 1] = cg;
      d[k + 2] = cb;
      d[k + 3] = 255;
    }
  ctx.putImageData(img, cx0, cy0);
  const g = (n: number) => start + Math.max(0, Math.min(5, n));
  const L = LEVELS[level];
  for (let cy = y0; cy < y1; cy += L.cell)
    for (let cx = x0; cx < x1; cx += L.cell) {
      const u = Math.round(cx + hash(cy * 0.31, cx * 0.17) * L.cell),
        v = Math.round(cy + hash(cx * 0.23, cy * 0.41) * L.cell);
      if (!land(u, v)) continue;
      const z = zone(u, v),
        Z = ZONES[z];
      // Quiet ground: no clusters where the rest field is low.
      if (smooth(u, v, 52, 7) < L.rest) continue;
      if (hash(u * 1.7, v * 2.3) > L.chance * Z.grow) continue;
      const base = Math.floor(toneAt(u, v)),
        // Some clusters catch the light: lit blades on a dark root.
        sunny = hash(v * 0.7, u * 1.9) < 0.35,
        dk = g(base - 1),
        lt = g(base + 1),
        body = sunny ? lt : dk;
      const n = L.blades + Math.floor(hash(v * 3.1, u) * 2);
      // A cluster: blades fanning out from one root, the middle tallest.
      for (let b = 0; b < n; b++) {
        const off = b - (n - 1) / 2,
          hgt = Math.max(
            1,
            Math.round(
              Z.tall * (1 - Math.abs(off) / n) * (0.7 + hash(u + b, v) * 0.5),
            ),
          ),
          bx = u + Math.round(off * (1 + hash(u, v * 0.3) * 0.8));
        // Roots are staggered so a cluster never reads as a dash.
        const root = v + (hash(bx * 2.1, v + b * 5) > 0.5 ? 1 : 0);
        r(bx, root - hgt + 1, 1, hgt, body);
        if (sunny) r(bx, root, 1, 1, dk);
        else if (hgt > 2 && hash(bx, v + b) > 0.45)
          r(bx, root - hgt + 1, 1, 1, lt);
        // Outer blades lean outwards.
        if (hgt > 2 && Math.abs(off) >= 1)
          r(bx + Math.sign(off), root - hgt + 1, 1, 1, body);
      }
      const e = hash(u * 2.7, v * 1.9);
      if (z === Zone.Forest) {
        if (e < 0.12) {
          // A fern: a dark fan with lit tips.
          r(u - 3, v - 2, 7, 1, g(base - 2));
          r(u - 2, v - 3, 5, 1, dk);
          r(u - 1, v - 4, 3, 1, dk);
          r(u - 3, v - 2, 1, 1, lt);
          r(u + 3, v - 2, 1, 1, lt);
        } else if (e < 0.18) r(u + 3, v, 2, 1, g(base - 2));
      } else if (z === Zone.Bank) {
        if (e < 0.14 && season !== 3) {
          // A reed with a brown head.
          r(u + 2, v - 7, 1, 8, dk);
          r(u + 2, v - 8, 1, 3, 236);
          r(u + 2, v - 8, 1, 1, 238);
        }
      } else if (z === Zone.Farm) {
        if (e < 0.08) r(u + 2, v, 2, 1, lt);
      } else if (z === Zone.Verge) {
        if (e < 0.16) {
          r(u + 2, v + 1, 2, 1, 69);
          r(u + 3, v, 1, 1, 68);
        } else if (e < 0.2) {
          r(u + 2, v + 1, 3, 2, 228);
          r(u + 2, v + 1, 2, 1, 230);
        }
      } else if (e < 0.03 && season !== 3) {
        const c = [244, 245, 246, 247][Math.floor(hash(v, u * 3) * 4)];
        r(u + 3, v - 2, 3, 1, c);
        r(u + 4, v - 3, 1, 3, c);
        r(u + 4, v - 2, 1, 1, 245);
      }
    }
}

/**
 * Give dirt a natural edge once roads and paths are down: grass along the
 * upper edge throws a thin shadow onto the dirt, and the border is nibbled
 * by grass here and there so it never runs as a smooth line.
 */
export function dirtEdges(
  ctx: CanvasRenderingContext2D,
  pal: string[],
  box: [number, number, number, number],
  season: number,
  ox: number,
  oy: number,
) {
  const dirtShades = [DIRT, DIRT_LIGHT, DIRT_DARK].map((n) => hex(pal[n]));
  const grass = [0, 1, 2, 3, 4, 5].map((i) => hex(pal[304 + season * 6 + i]));
  const [x0, y0, x1, y1] = box;
  const cx0 = Math.max(0, Math.floor(x0 + ox)),
    cy0 = Math.max(0, Math.floor(y0 + oy)),
    cx1 = Math.min(ctx.canvas.width, Math.ceil(x1 + ox)),
    cy1 = Math.min(ctx.canvas.height, Math.ceil(y1 + oy));
  if (cx1 <= cx0 || cy1 <= cy0) return;
  const w = cx1 - cx0,
    hgt = cy1 - cy0;
  const img = ctx.getImageData(cx0, cy0, w, hgt);
  const d = img.data;
  const kind = new Uint8Array(w * hgt); // 1 dirt, 2 grass
  for (let k = 0; k < w * hgt; k++) {
    const r0 = d[k * 4],
      g0 = d[k * 4 + 1],
      b0 = d[k * 4 + 2];
    if (dirtShades.some(([a, b, c]) => a === r0 && b === g0 && c === b0))
      kind[k] = 1;
    else if (grass.some(([a, b, c]) => a === r0 && b === g0 && c === b0))
      kind[k] = 2;
  }
  const at = (i: number, j: number) =>
    i < 0 || j < 0 || i >= w || j >= hgt ? 0 : kind[j * w + i];
  const set = (i: number, j: number, [a, b, c]: number[]) => {
    const k = (j * w + i) * 4;
    d[k] = a;
    d[k + 1] = b;
    d[k + 2] = c;
  };
  const [dr, dg, db] = dirtShades[2];
  const shade = [
    Math.round(dr * 0.86),
    Math.round(dg * 0.82),
    Math.round(db * 0.82),
  ];
  for (let j = 0; j < hgt; j++)
    for (let i = 0; i < w; i++) {
      if (at(i, j) !== 1) continue;
      const x = cx0 + i - ox,
        y = cy0 + j - oy;
      const edge =
        at(i - 1, j) === 2 ||
        at(i + 1, j) === 2 ||
        at(i, j - 1) === 2 ||
        at(i, j + 1) === 2;
      if (edge && smooth(x, y, 3, 7) > 0.62) {
        set(i, j, grass[lawnBand(x, y)]);
        continue;
      }
      if (at(i, j - 1) === 2 || at(i, j - 2) === 2) set(i, j, shade);
      else if (at(i, j - 3) === 2) set(i, j, dirtShades[2]);
    }
  ctx.putImageData(img, cx0, cy0);
}
