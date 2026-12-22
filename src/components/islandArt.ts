// Infinity Island's 2D top-down oblique look. Everything is seen from the
// same raised angle: ground is a flat map, objects show a short front face
// and a large top (roofs, canopies, decks). Light comes from the top left.
// Shapes are irregular, built pixel by pixel; outlines change with the
// material and the light instead of being one heavy black line.
import type { Paint } from './islandPixels';

/** The art palette; painters add it to their colour list at index 200. */
export const ART = [
  '#1e2a14', // 200 generic dark outline
  '#2e6b1f', // 201 grass deep
  '#3d8a25', // 202 grass dark
  '#4fa02c', // 203 grass base
  '#64b534', // 204 grass light
  '#85cc45', // 205 grass lighter
  '#a8de5c', // 206 grass tip
  '#8a5524', // 207 dirt rim
  '#c27a33', // 208 dirt dark
  '#dc9640', // 209 dirt base
  '#eeb25a', // 210 dirt light
  '#f6cc7c', // 211 dirt highlight
  '#173f1f', // 212 leaf outline
  '#1f5a26', // 213 leaf deep
  '#2d7a2e', // 214 leaf body
  '#3f9636', // 215 leaf mid
  '#5fb240', // 216 leaf lit
  '#8fcf55', // 217 leaf tip
  '#3e2412', // 218 bark dark
  '#6b3f1f', // 219 bark
  '#965b2e', // 220 bark light
  '#b87a42', // 221 bark highlight
  '#0f3326', // 222 pine outline
  '#1b5a3a', // 223 pine deep
  '#277548', // 224 pine body
  '#3a9255', // 225 pine lit
  '#62b46a', // 226 pine tip
  '#2f6a22', // 227 cast shadow on grass
  '#6e7270', // 228 stone dark
  '#a3a8a2', // 229 stone
  '#d4d8cf', // 230 stone light
  '#5a1f18', // 231 roof dark
  '#8c3324', // 232 roof
  '#b5452c', // 233 roof mid
  '#d6623a', // 234 roof lit
  '#4a2a12', // 235 wood dark
  '#8a5428', // 236 wood
  '#b0743a', // 237 wood light
  '#cf9550', // 238 wood highlight
  '#5b3517', // 239 tilled dark
  '#7a4a22', // 240 tilled
  '#93602e', // 241 tilled light
  '#3f2510', // 242 watered dark
  '#56331a', // 243 watered
  '#ffffff', // 244 flower white
  '#ffe066', // 245 flower yellow
  '#ff8fb3', // 246 flower pink
  '#8fb8ff', // 247 flower blue
  '#7fc4e0', // 248 glass
  '#c8eef7', // 249 glass light
  '#f4c49c', // 250 skin
  '#d6926a', // 251 skin shade
  '#7a3e1c', // 252 hair
  '#a85a2a', // 253 hair light
  '#4f2511', // 254 hair dark
  '#c8463a', // 255 shirt
  '#8e2c24', // 256 shirt dark
  '#3d64a8', // 257 overalls
  '#2a4478', // 258 overalls dark
  '#5c85c8', // 259 overalls light
  '#5a3520', // 260 boot
  '#36200f', // 261 boot dark
  '#2a1712', // 262 character outline
  '#2e7d5b', // 263 crop leaf dark
  '#45a376', // 264 crop leaf
  '#7fd19d', // 265 crop leaf light
  '#14412d', // 266 crop outline
  '#a8402c', // 267 door
  '#d45a3a', // 268 door light
  '#24521a', // 269 grass outline (overhang shadow)
];

const h = (n: number) =>
  Math.abs(Math.sin(n * 12.9898 + 78.233) * 43758.5453) % 1;
const h2 = (x: number, y: number) => h(x * 0.73 + y * 157.31);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x: number, y: number) =>
  BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5;

/** Smooth value noise in 0..1. */
export function noise(x: number, y: number, cell: number, seed = 0) {
  const gx = Math.floor(x / cell),
    gy = Math.floor(y / cell),
    fx = x / cell - gx,
    fy = y / cell - gy;
  const s = (t: number) => t * t * (3 - 2 * t);
  const g = (i: number, j: number) => h(i * 374.1 + j * 91.7 + seed * 13.3);
  const a = g(gx, gy),
    b = g(gx + 1, gy),
    c = g(gx, gy + 1),
    d = g(gx + 1, gy + 1),
    u = s(fx),
    v = s(fy);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function rng(seed: number) {
  let s = Math.floor(seed * 9973) % 2147483647 || 1;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

/** A pixel buffer for building irregular shapes before painting them. */
class Sprite {
  px = new Map<number, number>();
  key = (x: number, y: number) => (y + 8192) * 16384 + (x + 8192);
  set(x: number, y: number, c: number) {
    this.px.set(this.key(Math.round(x), Math.round(y)), c);
  }
  has(x: number, y: number) {
    return this.px.has(this.key(x, y));
  }
  get(x: number, y: number) {
    return this.px.get(this.key(x, y));
  }
  /** Outline the outside of the shape; light-side edges use `soft`. */
  outline(hard: number, soft = hard) {
    const add: [number, number, number][] = [];
    for (const k of this.px.keys()) {
      const x = (k % 16384) - 8192,
        y = Math.floor(k / 16384) - 8192;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        if (!this.has(x + dx, y + dy))
          add.push([x + dx, y + dy, dx < 0 || dy < 0 ? soft : hard]);
    }
    for (const [x, y, c] of add) if (!this.has(x, y)) this.set(x, y, c);
  }
  flush(r: Paint) {
    for (const [k, c] of this.px)
      r((k % 16384) - 8192, Math.floor(k / 16384) - 8192, 1, 1, c);
  }
}

// ---------------------------------------------------------------- ground

const GRASS = [201, 202, 203, 204, 205, 206];

/** Grass colour band at a point, with dithered, irregular transitions. */
function grassBand(x: number, y: number) {
  const f =
    0.55 * noise(x, y, 26, 1) +
    0.3 * noise(x, y, 11, 2) +
    0.15 * noise(x, y, 5, 3) +
    dither(x, y) * 0.1;
  return f < 0.36 ? 1 : f < 0.5 ? 2 : f < 0.64 ? 3 : 4;
}

/** Textured grass: patchy shades, blades, weeds, flowers and pebbles. */
export function grass(
  r: Paint,
  x0: number,
  y0: number,
  w: number,
  hgt: number,
) {
  for (let y = y0; y < y0 + hgt; y++)
    for (let x = x0; x < x0 + w; x++) r(x, y, 1, 1, GRASS[grassBand(x, y)]);
  // Blades: short strokes one shade darker with a lit tip.
  for (let y = y0 + 2; y < y0 + hgt; y++)
    for (let x = x0; x < x0 + w; x++) {
      const k = h2(x, y);
      if (k > 0.075) continue;
      const b = grassBand(x, y);
      const tall = 2 + Math.floor(h2(y, x) * 2);
      r(x, y - tall + 1, 1, tall, GRASS[b - 1]);
      if (k < 0.03) r(x, y - tall, 1, 1, GRASS[Math.min(5, b + 1)]);
      if (k < 0.012) {
        r(x - 1, y - 1, 1, 2, GRASS[b - 1]);
        r(x + 1, y - 1, 1, 2, GRASS[b - 1]);
      }
    }
  // Weed clumps, tiny flowers and pebbles.
  for (let y = y0 + 3; y < y0 + hgt - 2; y += 2)
    for (let x = x0 + 2; x < x0 + w - 2; x += 2) {
      const k = h2(x * 1.7, y * 2.3);
      if (k < 0.006) {
        const c = [244, 245, 246, 247][Math.floor(h2(y, x * 3) * 4)];
        r(x, y, 1, 1, 202);
        r(x - 1, y - 1, 3, 1, c);
        r(x, y - 2, 1, 3, c);
        r(x, y - 1, 1, 1, 245);
      } else if (k < 0.01) {
        r(x - 2, y, 5, 1, 201);
        r(x - 1, y - 2, 1, 2, 202);
        r(x + 1, y - 3, 1, 3, 202);
        r(x, y - 2, 1, 2, 204);
        r(x + 1, y - 3, 1, 1, 206);
      } else if (k < 0.0125) {
        r(x, y, 3, 2, 228);
        r(x, y, 2, 1, 230);
        r(x, y + 2, 3, 1, 201);
      }
    }
}

/**
 * Dirt over an area given by a signed distance (negative inside). The edge
 * is ragged; grass hangs over it and casts a thin shadow onto the dirt.
 */
export function dirt(
  r: Paint,
  x0: number,
  y0: number,
  w: number,
  hgt: number,
  dist: (x: number, y: number) => number,
) {
  const inside = (x: number, y: number) =>
    dist(x, y) + (noise(x, y, 7, 9) - 0.5) * 7 + (h2(x, y) - 0.5) * 1.2 < 0;
  for (let y = y0; y < y0 + hgt; y++)
    for (let x = x0; x < x0 + w; x++) {
      if (!inside(x, y)) continue;
      const f = noise(x, y, 9, 5) * 0.7 + noise(x, y, 4, 6) * 0.3;
      let c = f + dither(x, y) * 0.12 < 0.35 ? 208 : f > 0.68 ? 210 : 209;
      // Grass above casts a shadow; the dirt's own rim is darker.
      if (!inside(x, y - 1) || !inside(x, y - 2)) c = 207;
      else if (!inside(x, y - 3)) c = 208;
      else if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y + 1))
        c = 208;
      r(x, y, 1, 1, c);
      // Grass blades poking over the top and side edges.
      if (!inside(x, y - 1) && h2(x, y) < 0.35) {
        const b = grassBand(x, y - 1);
        r(x, y, 1, 1 + Math.floor(h2(y, x) * 2), GRASS[b]);
        r(x, y + 1, 1, 1, 269);
      }
    }
  // Ruts, small stones and crumbs.
  for (let y = y0 + 2; y < y0 + hgt - 2; y++)
    for (let x = x0 + 2; x < x0 + w - 2; x++) {
      const k = h2(x * 2.1, y * 1.3);
      if (k > 0.02 || !inside(x - 2, y - 2) || !inside(x + 3, y + 3)) continue;
      if (k < 0.004) {
        r(x - 1, y, 4, 2, 228);
        r(x - 1, y, 3, 1, 229);
        r(x - 1, y, 1, 1, 230);
        r(x, y + 2, 4, 1, 207);
      } else if (k < 0.012) {
        r(x, y, 2, 1, 211);
        r(x + 1, y + 1, 2, 1, 208);
      } else {
        r(x, y, 3, 1, 208);
      }
    }
}

/** A tilled soil tile, flush with the ground; darker when watered. */
export function tilled(r: Paint, x: number, y: number, wet = false, size = 16) {
  const [dk, body, lt] = wet ? [242, 243, 240] : [239, 240, 241];
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const edge = i === 0 || j === 0 || i === size - 1 || j === size - 1;
      const corner = (i === 0 || i === size - 1) && (j === 0 || j === size - 1);
      if (corner) continue;
      const row = j % 4;
      let c = row === 3 ? dk : row === 0 ? lt : body;
      if (edge) c = j === 0 ? dk : c === lt ? body : c;
      if (h2(x + i, y + j) < 0.08) c = c === dk ? body : dk;
      r(x + i, y + j, 1, 1, c);
    }
}

/** A cast shadow: a ragged ellipse of darker grass. */
export function shadow(r: Paint, x: number, y: number, rx: number, ry: number) {
  for (let j = -ry; j <= ry; j++) {
    const d = rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry)));
    for (let i = Math.round(-d); i <= Math.round(d); i++) {
      const e = Math.abs(i) / Math.max(1, d);
      if (e > 0.82 && dither(x + i, y + j) > 0) continue;
      r(x + i, y + j, 1, 1, 227);
    }
  }
}

// ---------------------------------------------------------------- plants

/** An irregular leafy canopy made of overlapping, scalloped clusters. */
function canopy(
  sp: Sprite,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
) {
  const rnd = rng(seed + 1);
  const clumps: [number, number, number, number][] = [];
  const n = Math.max(6, Math.round((rx * ry) / 22));
  for (let k = 0; clumps.length < n && k < n * 8; k++) {
    const u = (rnd() * 2 - 1) * rx * 0.78,
      v = (rnd() * 2 - 1) * ry * 0.74;
    if ((u * u) / (rx * rx) + (v * v) / (ry * ry) > 0.62) continue;
    clumps.push([cx + u, cy + v, 5 + rnd() * 4.5, rnd() * 6.28]);
  }
  clumps.sort((a, b) => a[1] - b[1]);
  for (const [u, v, R, ph] of clumps)
    for (let j = Math.floor(-R - 2); j <= R + 2; j++)
      for (let i = Math.floor(-R - 2); i <= R + 2; i++) {
        const a = Math.atan2(j, i),
          edge = R * (0.86 + 0.14 * Math.cos(a * 5 + ph));
        const d = Math.hypot(i, j);
        if (d > edge) continue;
        const x = Math.round(u + i),
          y = Math.round(v + j);
        // Local light from the top left, plus a whole-crown gradient.
        const l =
          (-(i * 0.55) - j * 0.85) / R +
          (-(u - cx) / rx) * 0.35 +
          (-(v - cy) / ry) * 0.45 +
          dither(x, y) * 0.35;
        let c = l > 0.6 ? 216 : l > 0.05 ? 215 : l > -0.55 ? 214 : 213;
        // The lower rim of each cluster is shaded, so clusters read apart.
        if (d > edge - 2.2 && j > R * 0.05) c = d > edge - 1 ? 212 : 213;
        else if (d < R * 0.35 && i + j < 0 && l > 0.3) c = 217;
        sp.set(x, y, c);
      }
  // Leaf texture: little lit leaves on the sunny parts.
  for (const [u, v, R] of clumps)
    for (let k = 0; k < 4; k++) {
      const a = 3.6 + h(u * 3 + v + k) * 1.8,
        d = R * (0.25 + h(v * 7 + k) * 0.45);
      const x = Math.round(u + Math.cos(a) * d),
        y = Math.round(v + Math.sin(a) * d);
      if (!sp.has(x, y) || (sp.get(x, y) ?? 0) < 215) continue;
      sp.set(x, y, 217);
      sp.set(x + 1, y, 216);
      sp.set(x - 1, y + 1, 216);
      sp.set(x, y + 1, 214);
    }
  sp.outline(212, 213);
}

/** A trunk with roots and bark, lit on the left. */
function trunk(r: Paint, x: number, y: number, w: number, tall: number) {
  for (let j = 0; j < tall; j++) {
    const flare = j > tall - 5 ? Math.round((j - (tall - 5)) * 0.8) : 0;
    const l = x - Math.floor(w / 2) - flare,
      wd = w + flare * 2;
    r(l - 1, y - tall + j, 1, 1, 218);
    r(l + wd, y - tall + j, 1, 1, 218);
    for (let i = 0; i < wd; i++) {
      const f = i / wd;
      let c = f < 0.25 ? 221 : f < 0.5 ? 220 : f < 0.8 ? 219 : 218;
      if (h2(x + i, y + j * 3) < 0.12 && f > 0.2) c = 218;
      r(l + i, y - tall + j, 1, 1, c);
    }
  }
  r(x - Math.floor(w / 2) - 5, y, w + 10, 1, 218);
}

/** A broad-leaved tree with an irregular crown. */
export function oak(r: Paint, x: number, y: number, size = 1, seed = 1) {
  const s = size;
  shadow(r, x + 6, y + 1, Math.round(26 * s), Math.round(7 * s));
  trunk(r, x, y, Math.round(9 * s), Math.round(34 * s));
  const sp = new Sprite();
  canopy(
    sp,
    x + Math.round((h(seed) - 0.5) * 4),
    y - Math.round(54 * s),
    Math.round(27 * s),
    Math.round(24 * s),
    seed,
  );
  sp.flush(r);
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
  shadow(r, x + 3, y + 1, Math.round(14 * size), Math.round(4 * size));
  const sp = new Sprite();
  canopy(
    sp,
    x,
    y - Math.round(9 * size),
    Math.round(14 * size),
    Math.round(10 * size),
    seed,
  );
  sp.flush(r);
  if (fruit >= 0)
    for (let i = 0; i < 7; i++) {
      const u = x - 10 + Math.floor(h(seed + i) * 20),
        v = y - 16 + Math.floor(h(seed * 3 + i) * 12);
      r(u, v, 2, 2, fruit);
      r(u, v, 1, 1, 244);
    }
}

/** A tall pine: ragged tiers of needles with dark undersides. */
export function pine(r: Paint, x: number, y: number, size = 1, seed = 1) {
  const s = size;
  shadow(r, x + 5, y + 1, Math.round(17 * s), Math.round(5 * s));
  trunk(r, x, y, Math.round(6 * s), Math.round(16 * s));
  const sp = new Sprite();
  const tiers = 5;
  for (let t = 0; t < tiers; t++) {
    const base = y - Math.round((12 + t * 13) * s),
      half = Math.round((23 - t * 3.6) * s),
      tall = Math.round((20 - t * 0.5) * s);
    for (let v = 0; v < tall; v++) {
      const f = v / tall,
        row = base - tall + v;
      const jag = Math.round((h(row * 1.3 + seed) - 0.5) * 3);
      const d = Math.max(1, Math.round(half * Math.pow(f, 0.85)) + jag);
      for (let i = -d; i <= d; i++) {
        let l = (-i / d) * 0.75 + (1 - f) * 0.35 + dither(x + i, row) * 0.3;
        // Needle strokes slanting down and out from the middle.
        if ((Math.abs(i) - v * 0.7 + seed * 3 + 40) % 5 < 1) l -= 0.45;
        let c = l > 0.55 ? 225 : l > 0 ? 224 : 223;
        if (v > tall - 3) c = 223;
        sp.set(x + i, row, c);
      }
    }
    // Drooping, ragged hem.
    for (let i = -half; i <= half; i++) {
      const drop = (i + 40 + t) % 6 < 3 ? 2 : (i + 40 + t) % 6 < 4 ? 1 : 0;
      for (let k = 0; k < drop; k++) sp.set(x + i, base + k, 223);
    }
    for (let k = 0; k < 3; k++) {
      const u = x - Math.round(half * (0.2 + h(seed + t * 5 + k) * 0.5)),
        v = base - Math.round(tall * (0.3 + h(seed * 2 + t + k) * 0.4));
      sp.set(u, v, 226);
      sp.set(u + 1, v + 1, 225);
    }
  }
  sp.outline(222, 223);
  sp.flush(r);
}

/** A leafy crop in a tile: low leaves at first, a full head when ripe. */
export function crop(r: Paint, x: number, y: number, stage: number, seed = 1) {
  const sp = new Sprite();
  const leaves = stage < 1 ? 2 : stage < 2 ? 4 : 6;
  const reach = stage < 1 ? 3 : stage < 2 ? 5 : 7;
  for (let k = 0; k < leaves; k++) {
    const a = -Math.PI / 2 + (k / leaves) * Math.PI * 2 + h(seed + k) * 0.6;
    const lx = x + Math.cos(a) * reach * 0.8,
      ly = y - reach + Math.sin(a) * reach * 0.55;
    const R = stage < 1 ? 2 : 3 + (stage > 1 ? 1 : 0);
    for (let j = -R; j <= R; j++)
      for (let i = -R; i <= R; i++) {
        if (i * i + j * j * 1.6 > R * R) continue;
        const l = (-i - j) / R + dither(lx + i, ly + j) * 0.4;
        sp.set(lx + i, ly + j, l > 0.6 ? 265 : l > -0.4 ? 264 : 263);
      }
  }
  if (stage >= 2)
    for (let j = -3; j <= 3; j++)
      for (let i = -3; i <= 3; i++)
        if (i * i + j * j <= 9)
          sp.set(x + i, y - reach - 1 + j, i + j < -1 ? 265 : 264);
  for (let j = 0; j < reach; j++) sp.set(x, y - j, 263);
  sp.outline(266, 263);
  sp.flush(r);
}

// ---------------------------------------------------------------- buildings

/**
 * The farmhouse in oblique view: a short log front wall under a deep shingle
 * roof seen from above, a chimney, a woodpile and a plank porch with steps.
 * (x, y) is the left end of the wall's foot; it is 104 wide.
 */
export function farmhouse(r: Paint, x: number, y: number) {
  const W = 104;
  // Shadow on the ground to the right and under the porch.
  for (let j = -54; j < 16; j++)
    r(x + W + 3, y + j, 7 - Math.max(0, j) / 3, 1, 227);
  // Roof: a deep plane of shingle rows, slightly narrower at the ridge.
  const ridge = y - 82,
    eave = y - 34;
  for (let v = ridge; v < eave; v++) {
    const f = (v - ridge) / (eave - ridge);
    const inset = Math.round((1 - f) * 4);
    r(x - 6 + inset, v, W + 12 - inset * 2, 1, 231);
  }
  for (let v = ridge + 1, row = 0; v < eave - 1; v += 5, row++) {
    const f = (v - ridge) / (eave - ridge);
    const inset = Math.round((1 - f) * 4);
    const l = x - 5 + inset,
      wd = W + 10 - inset * 2;
    for (let u = l - (row % 2) * 4; u < l + wd; u += 8) {
      const a = Math.max(u, l),
        b = Math.min(u + 8, l + wd);
      if (b - a < 2) continue;
      const tone = h(u * 3.1 + row * 7.7) < 0.3 ? 232 : 233;
      r(a, v, b - a, 4, tone);
      r(a, v, Math.min(3, b - a), 1, f > 0.3 ? 234 : 233);
      r(a, v + 4, b - a, 1, 231);
      r(a, v, 1, 4, 231);
    }
  }
  // Ridge cap and barge boards.
  r(x - 2, ridge - 2, W + 4, 3, 235);
  r(x - 2, ridge - 2, W + 4, 1, 237);
  for (let v = ridge; v < eave; v++) {
    const f = (v - ridge) / (eave - ridge);
    const inset = Math.round((1 - f) * 4);
    r(x - 7 + inset, v, 2, 1, 236);
    r(x + W + 5 - inset, v, 2, 1, 235);
  }
  // Chimney standing on the roof, its top face visible.
  const cx = x + 74;
  r(cx - 1, ridge - 16, 14, 30, 200);
  for (let v = ridge - 15; v < ridge + 13; v++)
    for (let u = cx; u < cx + 12; u++) {
      const brick =
        ((v - ridge) & 3) === 3 || (u + (((v - ridge) >> 2) & 1) * 3) % 6 === 0;
      r(u, v, 1, 1, brick ? 228 : u < cx + 4 ? 230 : 229);
    }
  r(cx - 1, ridge - 19, 14, 4, 228);
  r(cx, ridge - 19, 12, 2, 230);
  r(cx + 3, ridge - 18, 6, 1, 200);
  r(cx, ridge + 13, 12, 2, 231);
  // Fascia and the eave's shadow on the wall.
  r(x - 6, eave, W + 12, 3, 235);
  r(x - 6, eave, W + 12, 1, 237);
  r(x, eave + 3, W, 3, 235);
  // Log wall.
  for (let v = eave + 6; v < y - 3; v++) {
    const row = (v - eave - 6) % 5;
    r(x, v, W, 1, row === 4 ? 235 : row === 0 ? 238 : row < 3 ? 237 : 236);
  }
  for (let v = eave + 8; v < y - 3; v += 5)
    for (let u = x + 6; u < x + W - 4; u += 17 + ((v * 3) % 7))
      r(u, v, 2, 1, 236);
  for (const u of [x, x + W - 6]) {
    r(u, eave + 3, 6, y - eave - 3, 236);
    r(u, eave + 3, 2, y - eave - 3, 238);
    r(u + 5, eave + 3, 1, y - eave - 3, 235);
  }
  // Stone footing.
  for (let u = x; u < x + W; u += 6) {
    r(u, y - 3, 6, 3, 228);
    r(u, y - 3, 5, 2, 229);
    r(u, y - 3, 2, 1, 230);
  }
  // Window with shutters and a flower box.
  const wx = x + 16,
    wy = eave + 9;
  r(wx - 7, wy - 1, 6, 16, 235);
  r(wx - 6, wy, 4, 14, 215);
  r(wx + 21, wy - 1, 6, 16, 235);
  r(wx + 22, wy, 4, 14, 214);
  r(wx - 1, wy - 1, 22, 17, 235);
  r(wx, wy, 20, 15, 248);
  r(wx + 1, wy + 1, 6, 2, 249);
  r(wx + 1, wy + 3, 3, 2, 249);
  r(wx + 9, wy, 2, 15, 237);
  r(wx, wy + 7, 20, 2, 237);
  r(wx - 2, wy + 15, 24, 4, 236);
  r(wx - 2, wy + 15, 24, 1, 238);
  for (let k = 0; k < 6; k++) {
    r(wx + k * 4 - 1, wy + 13, 3, 2, 214);
    r(wx + k * 4, wy + 13, 1, 1, [246, 245, 244][k % 3]);
  }
  // Door.
  const dx = x + 62;
  r(dx - 2, eave + 6, 20, y - eave - 9, 235);
  r(dx, eave + 8, 16, y - eave - 11, 267);
  for (let u = dx + 3; u < dx + 16; u += 4)
    r(u, eave + 8, 1, y - eave - 11, 231);
  r(dx, eave + 8, 2, y - eave - 11, 268);
  r(dx + 4, eave + 11, 8, 5, 248);
  r(dx + 4, eave + 11, 3, 2, 249);
  r(dx + 12, y - 20, 2, 2, 245);
  // Woodpile against the left wall.
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 3 - (k === 2 ? 1 : 0); i++) {
      const u = x - 14 + i * 5 + (k % 2) * 2,
        v = y - 6 - k * 5;
      r(u, v, 5, 5, 235);
      r(u + 1, v + 1, 3, 3, 238);
      r(u + 2, v + 2, 1, 1, 236);
    }
  // Porch deck seen from above, with an edge face and two steps.
  const px = x + 34,
    pw = 62;
  r(px - 1, y - 1, pw + 2, 16, 235);
  for (let v = y; v < y + 11; v++)
    r(px, v, pw, 1, (v - y) % 4 === 3 ? 235 : (v - y) % 4 === 0 ? 238 : 237);
  for (let v = y; v < y + 11; v += 4)
    for (let u = px + ((v * 5) % 11); u < px + pw; u += 13 + ((u * 3) % 5))
      r(u, v, 1, 3, 235);
  r(px, y + 11, pw, 3, 236);
  r(px, y + 14, pw, 1, 235);
  for (const u of [px, px + pw - 3]) {
    r(u, y - 1, 3, 15, 236);
    r(u, y - 1, 1, 15, 238);
  }
  r(dx - 2, y + 14, 20, 3, 237);
  r(dx - 2, y + 17, 20, 1, 235);
  r(dx - 4, y + 18, 24, 3, 236);
  r(dx - 4, y + 18, 24, 1, 238);
  r(dx - 4, y + 21, 24, 1, 235);
}

// ---------------------------------------------------------------- people

const FARMER = [
  '......kkkkk.....',
  '....kkHHHhhkk...',
  '...kHHHhhhhhhk..',
  '..kHHhhhhhhhhdk.',
  '..khhhhhhhhhhdk.',
  '..khhhhhhhhhddk.',
  '..khhsshhhsshdk.',
  '..khsssssssssdk.',
  '..kdssessssessk.',
  '...kssessssessk.',
  '...kSsssssssSk..',
  '....kSssmmssSk..',
  '.....kSSSSSSk...',
  '....kkrrRRrrkk..',
  '...krrlbrrblrrk.',
  '..krrRlbbbblRrrk',
  '..ksrRbbbbbbRrsk',
  '..kssRbbbbbbRssk',
  '..kSskbbbbbbkSSk',
  '...kkbbbbbbbbkk.',
  '....kbbbbBbbbk..',
  '....kbbbbBbbbk..',
  '....kbbbBkBbbk..',
  '....kbbbk.kbbk..',
  '....kbbbk.kbbk..',
  '....kBBBk.kBBk..',
  '....koook.koook.',
  '...koOOOk.kOOok.',
  '...kkkkk..kkkkk.',
];
const FARMER_COLOURS: Record<string, number> = {
  k: 262,
  H: 253,
  h: 252,
  d: 254,
  s: 250,
  S: 251,
  e: 262,
  m: 251,
  r: 255,
  R: 256,
  l: 259,
  b: 257,
  B: 258,
  o: 260,
  O: 261,
};

/** The farmer, about two tiles tall, standing at (x, y). */
export function farmer(r: Paint, x: number, y: number) {
  shadow(r, x, y, 7, 2);
  FARMER.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      const c = FARMER_COLOURS[ch];
      if (c !== undefined) r(x - 8 + i, y - FARMER.length + j, 1, 1, c);
    }),
  );
}

/** A post-and-rail fence run, the rails' tops visible. */
export function fence(r: Paint, x: number, y: number, len: number) {
  for (const v of [y - 11, y - 5]) {
    r(x, v - 1, len, 4, 235);
    r(x, v, len, 1, 238);
    r(x, v + 1, len, 1, 237);
  }
  for (let u = x; u <= x + len - 4; u += 14) {
    r(u - 1, y - 16, 7, 17, 235);
    r(u, y - 16, 5, 3, 238);
    r(u, y - 13, 5, 13, 236);
    r(u, y - 13, 2, 13, 237);
    r(u + 1, y + 1, 7, 2, 227);
  }
}
