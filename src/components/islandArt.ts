// The island's new look: chunky 3/4-view pixel art with dark outlines,
// light from the top left, deep shade bottom right and soft cast shadows,
// in a bright, saturated palette of its own (indices from 200 up).
import type { Paint } from './islandPixels';

/** The art palette; painters add it to their colour list at index 200. */
export const ART = [
  '#1d2b16',
  '#2f6e1f',
  '#3f8a26',
  '#5aa62d',
  '#78c03a',
  '#a3d957',
  '#9a5a24',
  '#d98f35',
  '#eaa846',
  '#f5c66a',
  '#1c4f25',
  '#2c752c',
  '#3f9933',
  '#66bb3c',
  '#9ad458',
  '#4a2814',
  '#7a4622',
  '#a8683a',
  '#17462c',
  '#236b3a',
  '#33894a',
  '#5aab5a',
  '#2a5a1a',
  '#8a8f8a',
  '#c9ccc4',
];
const O = 200,
  G = { deep: 201, dark: 202, base: 203, light: 204, tip: 205 },
  D = { rim: 206, dark: 207, base: 208, light: 209 },
  L = { deep: 210, body: 211, mid: 212, lit: 213, tip: 214 },
  B = { dark: 215, body: 216, light: 217 },
  P = { deep: 218, body: 219, lit: 220, tip: 221 },
  SHADE = 222,
  STONE = [223, 224];

const h = (n: number) =>
  Math.abs(Math.sin(n * 12.9898 + 78.233) * 43758.5453) % 1;
const h2 = (x: number, y: number) => h(x * 0.73 + y * 157.31);

/** Clean grass: a flat base, a few big soft patches, crisp tufts. */
export function grass(
  r: Paint,
  x0: number,
  y0: number,
  w: number,
  hgt: number,
) {
  r(x0, y0, w, hgt, G.base);
  // Big lighter meadow patches with a clean edge.
  for (let y = y0; y < y0 + hgt; y += 4)
    for (let x = x0; x < x0 + w; x += 4) {
      const f =
        Math.sin(x * 0.03 + Math.sin(y * 0.025) * 2) +
        Math.sin(y * 0.04 + x * 0.01);
      if (f > 0.9) r(x, y, 4, 4, G.light);
      else if (f < -1.15) r(x, y, 4, 4, G.dark);
    }
  // Crisp tufts on a loose grid: a dark V with a lit centre blade.
  for (let y = y0 + 6; y < y0 + hgt; y += 11)
    for (let x = x0 + ((y * 5) % 13); x < x0 + w; x += 13) {
      if (h2(x, y) > 0.55) continue;
      const u = x + Math.floor(h2(y, x) * 6),
        v = y + Math.floor(h2(x + 3, y) * 5);
      r(u, v, 1, 3, G.deep);
      r(u + 4, v, 1, 3, G.deep);
      r(u + 1, v + 1, 1, 3, G.deep);
      r(u + 3, v + 1, 1, 3, G.deep);
      r(u + 2, v - 1, 1, 5, G.dark);
      r(u + 2, v - 1, 1, 1, G.tip);
    }
}

/** Open dirt: flat warm orange, a dark rim, a few clean pebbles. */
export function dirt(r: Paint, x: number, y: number, w: number, hgt: number) {
  r(x - 2, y - 1, w + 4, hgt + 3, D.rim);
  r(x, y, w, hgt, D.base);
  r(x, y, w, 3, D.dark);
  for (let i = 0; i < (w * hgt) / 260; i++) {
    const u = x + 3 + Math.floor(h(i * 7 + y) * (w - 8)),
      v = y + 5 + Math.floor(h(i * 5 + x) * (hgt - 9));
    if (h(i * 11) > 0.5) {
      r(u, v, 4, 3, D.rim);
      r(u, v, 4, 2, STONE[0]);
      r(u, v, 2, 1, STONE[1]);
    } else {
      r(u, v, 3, 1, D.light);
      r(u + 1, v + 1, 3, 1, D.dark);
    }
  }
}

/** A soft cast shadow on the grass. */
export function shadow(r: Paint, x: number, y: number, rx: number, ry: number) {
  for (let j = -ry; j <= ry; j++) {
    const d = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry)));
    r(x - d, y + j, d * 2, 1, SHADE);
  }
}

/** One round lobe of leaves in clean bands: outline, shade, body, light. */
function lobe(r: Paint, cx: number, cy: number, rad: number, seed: number) {
  const disc = (ox: number, oy: number, rr: number, c: number) => {
    for (let j = -rr; j <= rr; j++) {
      const d = Math.round(Math.sqrt(Math.max(0, rr * rr - j * j)));
      r(cx + ox - d, cy + oy + j, d * 2 + 1, 1, c);
    }
  };
  disc(0, 0, rad + 1, O);
  disc(0, 0, rad, L.deep);
  disc(-1, -1, rad - 1, L.body);
  disc(-2, -2, Math.round(rad * 0.7), L.mid);
  disc(-3, -4, Math.round(rad * 0.35), L.lit);
  // A few distinct leaf clusters: a lit cap with a shadow under it.
  for (let k = 0; k < 3; k++) {
    const a = Math.PI * (1.05 + h(seed + k) * 0.9),
      d = rad * 0.55;
    const u = Math.round(cx + Math.cos(a) * d),
      v = Math.round(cy + Math.sin(a) * d);
    r(u - 2, v, 5, 1, L.tip);
    r(u - 3, v + 1, 7, 1, L.lit);
    r(u - 2, v + 2, 5, 1, L.body);
  }
}

/** A big leafy tree: rooted trunk, a crown of overlapping lobes, a shadow. */
export function oak(r: Paint, x: number, y: number, size = 1, seed = 1) {
  const s = size;
  shadow(r, x + 5, y + 1, Math.round(24 * s), Math.round(6 * s));
  const tw = Math.round(9 * s),
    th = Math.round(30 * s);
  r(x - tw / 2 - 1, y - th, tw + 2, th + 1, O);
  r(x - tw / 2, y - th, tw, th, B.body);
  r(x - tw / 2, y - th, 2, th, B.light);
  r(x + tw / 2 - 3, y - th, 3, th, B.dark);
  for (let v = y - th + 3; v < y - 2; v += 5)
    r(x - 1 + (v % 2), v, 1, 3, B.dark);
  for (const d of [-1, 1]) {
    r(x + d * (tw / 2 + 2) - (d < 0 ? 3 : 0), y - 3, 5, 4, O);
    r(
      x + d * (tw / 2 + 1) - (d < 0 ? 3 : 0),
      y - 2,
      4,
      2,
      d < 0 ? B.light : B.body,
    );
  }
  const top = y - th - Math.round(10 * s);
  const lobes: [number, number, number][] = [
    [-15, -3, 11],
    [14, -2, 11],
    [0, -15, 13],
    [-9, 7, 11],
    [10, 8, 11],
    [0, 1, 13],
  ];
  for (const [dx, dy, rad] of lobes)
    lobe(
      r,
      x + Math.round(dx * s),
      top + Math.round(dy * s),
      Math.round(rad * s),
      seed + dx * 7 + dy,
    );
}

/** A tall pine: clean tiers, lit on the left, dark on the right. */
export function pine(r: Paint, x: number, y: number, size = 1, seed = 1) {
  const s = size;
  void seed;
  shadow(r, x + 4, y + 1, Math.round(15 * s), Math.round(4 * s));
  const tt = Math.round(14 * s);
  r(x - 3, y - tt, 7, tt + 1, O);
  r(x - 2, y - tt, 5, tt, B.body);
  r(x - 2, y - tt, 1, tt, B.light);
  r(x + 1, y - tt, 2, tt, B.dark);
  for (let t = 4; t >= 0; t--) {
    const base = y - Math.round((10 + t * 11) * s),
      half = Math.round((20 - t * 3) * s),
      tall = Math.round(17 * s);
    for (let v = 0; v < tall; v++) {
      const d = Math.round((half * v) / tall) + 1,
        row = base - tall + v;
      r(x - d - 1, row, d * 2 + 3, 1, O);
      r(x - d, row, d * 2 + 1, 1, P.body);
      r(x - d, row, Math.ceil(d * 0.6), 1, P.lit);
      r(x + Math.floor(d * 0.45), row, Math.ceil(d * 0.55) + 1, 1, P.deep);
    }
    // Drooping scalloped hem, dark underneath.
    for (let i = -half; i <= half - 2; i += 5) {
      r(x + i, base - 2, 4, 2, i < 0 ? P.body : P.deep);
      r(x + i, base, 4, 1, O);
    }
    r(x - Math.round(half * 0.6), base - Math.round(tall * 0.55), 3, 1, P.tip);
  }
}

/** A round bush, optionally with berries or blossoms (a colour index). */
export function bush(
  r: Paint,
  x: number,
  y: number,
  size = 1,
  seed = 1,
  fruit = -1,
) {
  shadow(r, x + 3, y + 1, Math.round(12 * size), Math.round(3 * size));
  lobe(
    r,
    x - Math.round(6 * size),
    y - Math.round(6 * size),
    Math.round(6 * size),
    seed,
  );
  lobe(
    r,
    x + Math.round(6 * size),
    y - Math.round(6 * size),
    Math.round(6 * size),
    seed + 5,
  );
  lobe(r, x, y - Math.round(10 * size), Math.round(7 * size), seed + 9);
  if (fruit >= 0)
    for (let i = 0; i < 6; i++) {
      const u = x - 8 + Math.floor(h(seed + i) * 16),
        v = y - 15 + Math.floor(h(seed * 3 + i) * 10);
      r(u, v, 2, 2, fruit);
      r(u, v, 1, 1, 15);
    }
}

/** A post-and-rail fence run with shaded posts. */
export function fence(r: Paint, x: number, y: number, len: number) {
  r(x, y - 10, len, 3, O);
  r(x, y - 9, len, 1, B.light);
  r(x, y - 5, len, 3, O);
  r(x, y - 4, len, 1, B.body);
  for (let u = x; u <= x + len - 4; u += 12) {
    r(u, y - 14, 6, 15, O);
    r(u + 1, y - 13, 4, 13, B.body);
    r(u + 1, y - 13, 1, 13, B.light);
    r(u + 4, y - 13, 1, 13, B.dark);
    r(u + 1, y - 14, 4, 1, B.light);
    r(u, y + 1, 7, 1, SHADE);
  }
}
