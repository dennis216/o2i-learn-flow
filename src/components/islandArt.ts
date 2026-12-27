// Infinity Island's 2D top-down oblique look. Everything is seen from the
// same raised angle: ground is a flat map, objects show a short front face
// and a large top (roofs, canopies, decks). Light comes from the top left.
// Shapes are irregular, built pixel by pixel; outlines change with the
// material and the light instead of being one heavy black line.
import type { Paint } from './islandPixels';

/** The art palette; painters add it to their colour list at index 200. */
export const ART = [
  '#1e2a14', // 200 generic dark outline
  '#255c1a', // 201 grass deep
  '#367d22', // 202 grass dark
  '#4fa02c', // 203 grass base
  '#64b534', // 204 grass light
  '#85cc45', // 205 grass lighter
  '#a8de5c', // 206 grass tip
  '#8a5524', // 207 dirt rim
  '#c27a33', // 208 dirt dark
  '#dc9640', // 209 dirt base
  '#eeb25a', // 210 dirt light
  '#f6cc7c', // 211 dirt highlight
  '#0f2e16', // 212 leaf outline
  '#174a1f', // 213 leaf deep
  '#22652a', // 214 leaf body
  '#348533', // 215 leaf mid
  '#55a63b', // 216 leaf lit
  '#86c94e', // 217 leaf tip
  '#3e2412', // 218 bark dark
  '#6b3f1f', // 219 bark
  '#965b2e', // 220 bark light
  '#b87a42', // 221 bark highlight
  '#0f3326', // 222 pine outline
  '#1b5a3a', // 223 pine deep
  '#277548', // 224 pine body
  '#3a9255', // 225 pine lit
  '#62b46a', // 226 pine tip
  '#0e2a0c66', // 227 cast shadow (translucent)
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
  // 270.. leaf ramps by season: outline, deep, body, mid, lit, tip.
  '#163d1a',
  '#1f5524',
  '#2e7a2b',
  '#47a03a',
  '#73c24a',
  '#a6dc6a', // 270 spring
  '#3a1a0c',
  '#7a3412',
  '#b5541b',
  '#dc7f2a',
  '#f0a83e',
  '#f8cf72', // 276 autumn
  '#33100e',
  '#6e1d18',
  '#a32d22',
  '#cc4a2e',
  '#e8743d',
  '#f5a35f', // 282 maple red
  '#4a1f33',
  '#94456a',
  '#c86e93',
  '#e596b2',
  '#f5bfd0',
  '#fde3ea', // 288 blossom
  '#3b2a0c',
  '#6e5016',
  '#a37a22',
  '#cfa333',
  '#e8c75a',
  '#f6e195', // 294 golden
  '#7f97a6',
  '#b8cbd6',
  '#e6f0f5',
  '#ffffff', // 300 snow
  // 304.. ground grass by season: deep, dark, base, light, lighter, tip.
  '#3d6e2c',
  '#4b8434',
  '#5c9a3d',
  '#6fad48',
  '#88c05a',
  '#a8d478',
  '#355f28',
  '#427530',
  '#518a38',
  '#619c42',
  '#7bb053',
  '#9cc670',
  '#6b5a1e',
  '#83702a',
  '#9c8634',
  '#b39a40',
  '#c8b055',
  '#dcc674',
  '#8fa9b8',
  '#b3c7d2',
  '#d0dfe6',
  '#e3eef2',
  '#f1f7f9',
  '#ffffff',
  // 328.. cliff rock: outline, deep, dark, body, light, lit.
  '#3a2c26',
  '#56423a',
  '#715a4b',
  '#8c7260',
  '#a88c74',
  '#c4a98c',
  // 334.. water: bank mud, damp sand, shallow, water, deep, deepest, glint, foam.
  '#6f6146',
  '#9a8a64',
  '#6aa5a3',
  '#4b8a96',
  '#336f80',
  '#285a6c',
  '#c4e2d8',
  '#e6f2ea',
  // 342.. weathered brick red: outline, dark, body, light, lit.
  '#3e1d1a',
  '#6a2e27',
  '#8e4234',
  '#ad5a43',
  '#c47657',
  // 347.. warm whitewash: outline, dark, body, light, lit.
  '#5d5248',
  '#a49684',
  '#cfc3ad',
  '#e6dcc6',
  '#f3ecdb',
  // 352.. dressed grey-brown stone: outline, dark, body, light, lit.
  '#3b3530',
  '#5e5650',
  '#7f766c',
  '#a0968a',
  '#bdb3a5',
  // 357.. iron: outline, dark, body, light.
  '#24272a',
  '#3c4348',
  '#5a6469',
  '#7d898c',
  // 361.. lantern glass: dark, body, sheen; lamp glow, lamp core.
  '#2e4a52',
  '#5d8590',
  '#9cc2c4',
  '#ffd98a',
  '#fff6d8',
  // 366.. copper patina: dark, body, light.
  '#2f4d45',
  '#4f7465',
  '#739a83',
  // 369.. weathered timber: dark, body, light.
  '#3a2616',
  '#5b3d24',
  '#7d5633',
  // 372.. slate roof: dark, body, mid, light, sheen.
  '#262f3b',
  '#3b4656',
  '#52607a',
  '#6f7f98',
  '#93a3b8',
  // 377.. lime plaster between timbers: shade, body, light.
  '#b9ab92',
  '#d8ccb3',
  '#ece3cf',
  // 380.. dark brown shakes: dark, body, mid, light.
  '#2e1d14',
  '#4a2f1f',
  '#664129',
  '#855837',
  // 384.. sage painted boards: dark, body, light.
  '#3e5a4b',
  '#5d7f68',
  '#83a487',
  // 387-391 red-brown roof (muted), 392 deep shadow brown
  '#3a1d18',
  '#57291f',
  '#77372a',
  '#955038',
  '#b06c4a',
  '#24140d',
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

/** Grass colour band at a point: irregular patches with clean edges. */
function grassBand(x: number, y: number) {
  const f =
    0.45 * noise(x, y, 34, 1) +
    0.33 * noise(x, y, 12, 2) +
    0.22 * noise(x, y, 6, 3);
  return f < 0.27 ? 1 : f < 0.5 ? 2 : f < 0.75 ? 3 : 4;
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
  // Blades of several shapes, scattered without a grid.
  for (let cy = y0; cy < y0 + hgt; cy += 5)
    for (let cx = x0; cx < x0 + w; cx += 5) {
      const k = h2(cx * 1.3, cy * 0.7);
      if (k > 0.34) continue;
      const u = cx + Math.floor(h2(cy, cx) * 5),
        v = cy + Math.floor(h2(cx + 7, cy * 3) * 5);
      const b = grassBand(u, v),
        dk = GRASS[b - 1],
        lt = GRASS[Math.min(5, b + 1)];
      const kind = Math.floor(h2(u * 3, v) * 5);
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
    }
  // Weed clumps, tiny flowers and pebbles.
  for (let y = y0 + 3; y < y0 + hgt - 2; y += 2)
    for (let x = x0 + 2; x < x0 + w - 2; x += 2) {
      const k = h2(x * 1.7, y * 2.3);
      if (k < 0.004) {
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
      } else if (k < 0.0108) {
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
      let c = f < 0.35 ? 208 : f > 0.68 ? 210 : 209;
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
      if (k > 0.007 || !inside(x - 2, y - 2) || !inside(x + 3, y + 3)) continue;
      if (k < 0.0012) {
        r(x - 1, y, 4, 2, 228);
        r(x - 1, y, 3, 1, 229);
        r(x - 1, y, 1, 1, 230);
        r(x, y + 2, 4, 1, 207);
      } else if (k < 0.004) {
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
  const m = 1;
  for (let j = m; j < size - m; j++)
    for (let i = m; i < size - m; i++) {
      // Ragged edge: trim a pixel here and there along the border.
      const e = Math.min(i - m, j - m, size - m - 1 - i, size - m - 1 - j);
      if (e === 0 && h2(x + i, y + j) < 0.35) continue;
      const f = noise(x + i, y + j, 3, 11);
      let c = f < 0.33 ? dk : f > 0.7 ? lt : body;
      if (e === 0) c = j === m || i === m ? dk : body;
      r(x + i, y + j, 1, 1, c);
    }
  // Clods: lumps lit on top with a shadow beneath.
  for (let k = 0; k < 6; k++) {
    const u = x + 3 + Math.floor(h(x * 0.3 + y + k * 7.1) * (size - 7)),
      v = y + 3 + Math.floor(h(y * 0.7 + x + k * 3.3) * (size - 7));
    r(u, v, 2, 1, lt);
    r(u, v + 1, 2, 1, body);
    r(u, v + 2, 2, 1, dk);
  }
  if (wet) r(x + 3, y + 3, 2, 1, 241);
}

/**
 * One tile of a tilled field. Neighbouring tilled tiles merge into one
 * patch of loose earth; only the outer border of the patch gets a ragged
 * edge, a shaded top under the grass and a lit lower lip.
 */
export function fieldSoil(
  r: Paint,
  x: number,
  y: number,
  size: number,
  wet: boolean,
  open: { n: boolean; s: boolean; e: boolean; w: boolean },
) {
  const [dk, body, lt] = wet ? [242, 243, 240] : [239, 240, 241];
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = x + i,
        v = y + j;
      // Distance to the patch border, counting only open (grass) sides.
      const e = Math.min(
        open.w ? i : 9,
        open.e ? size - 1 - i : 9,
        open.n ? j : 9,
        open.s ? size - 1 - j : 9,
      );
      if (e === 0 && h2(u, v) < 0.45) continue;
      const f = noise(u, v, 4, 11);
      let c = f < 0.36 ? dk : f > 0.68 ? lt : body;
      if (open.n && j <= 1) c = dk;
      else if (open.s && j === size - 1) c = lt;
      else if ((open.w && i === 0) || (open.e && i === size - 1)) c = dk;
      r(u, v, 1, 1, c);
    }
  // Clods lit from the top left, with a dark underside.
  for (let k = 0; k < Math.round(size / 4); k++) {
    const u = x + 2 + Math.floor(h2(x + k * 7, y + 3) * (size - 5)),
      v = y + 3 + Math.floor(h2(y + k * 5, x + 1) * (size - 6));
    r(u, v, 2, 1, lt);
    r(u, v + 1, 2, 1, dk);
  }
}

/** A cast shadow: a ragged ellipse of darker grass. */
let castShadows = true;
/** Paint without cast shadows, for redrawing a sprite over itself. */
export function withoutShadows<T>(paint: () => T): T {
  castShadows = false;
  try {
    return paint();
  } finally {
    castShadows = true;
  }
}

/** Paint keeping only the small contact shadows at the foot (a tree's
 * cast shadow is then drawn per frame from its crown, for the hour's sun). */
let contactOnly = false;
export function contactShadowsOnly<T>(paint: () => T): T {
  contactOnly = true;
  try {
    return paint();
  } finally {
    contactOnly = false;
  }
}

export function shadow(r: Paint, x: number, y: number, rx: number, ry: number) {
  if (!castShadows || (contactOnly && rx >= 14)) return;
  for (let j = -ry; j <= ry; j++) {
    const d = rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry)));
    for (let i = Math.round(-d); i <= Math.round(d); i++) {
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
          (-(v - cy) / ry) * 0.45;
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
  // A knot, bark ridges and roots spreading over the grass.
  const kx = x - 1,
    ky = y - Math.round(tall * 0.55);
  r(kx, ky, 3, 3, 218);
  r(kx + 1, ky + 1, 1, 1, 220);
  for (let j = 2; j < tall - 4; j += 4)
    r(x + Math.floor(w / 2) - 2, y - tall + j, 1, 2, 218);
  for (const d of [-1, 1]) {
    const bx = x + d * (Math.floor(w / 2) + 2);
    r(bx - (d < 0 ? 4 : 0), y - 2, 5, 3, 218);
    r(bx - (d < 0 ? 3 : 0), y - 2, 3, 1, d < 0 ? 221 : 220);
  }
}

/** A broad-leaved tree with an irregular crown. */
export function oak(r: Paint, x: number, y: number, size = 1, seed = 1) {
  const s = size;
  shadow(r, x + 12, y + 2, Math.round(30 * s), Math.round(9 * s));
  shadow(r, x + 2, y, Math.round(9 * s), Math.round(3 * s));
  trunk(r, x, y, Math.round(9 * s), Math.round(24 * s));
  const sp = new Sprite();
  canopy(
    sp,
    x + Math.round((h(seed) - 0.5) * 4),
    y - Math.round(40 * s),
    Math.round(28 * s),
    Math.round(26 * s),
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
  shadow(r, x + 6, y + 2, Math.round(16 * size), Math.round(5 * size));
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
  shadow(r, x + 10, y + 2, Math.round(21 * s), Math.round(7 * s));
  shadow(r, x + 2, y, Math.round(6 * s), Math.round(2 * s));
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
        let l = (-i / d) * 0.75 + (1 - f) * 0.35;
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
  const leaves = stage < 1 ? 2 : stage < 2 ? 4 : 5;
  const len = stage < 1 ? 4 : stage < 2 ? 6 : 7;
  // Back leaves first so the front ones overlap them.
  const order = [...Array(leaves).keys()].map((k) => {
    const a =
      -Math.PI / 2 +
      (k - (leaves - 1) / 2) * (stage < 1 ? 1.1 : 0.75) +
      (h(seed + k) - 0.5) * 0.3;
    return a;
  });
  order.sort((a, b) => Math.sin(a) - Math.sin(b));
  for (const a of order) {
    const sp = new Sprite();
    const ca = Math.cos(a),
      sa = Math.sin(a) * 0.8;
    for (let t = 0; t <= len; t++) {
      const wdt = Math.sin((t / len) * Math.PI) * (stage < 1 ? 1.6 : 2.6);
      const cx = x + ca * t,
        cy = y - 2 + sa * t;
      for (let w = -wdt; w <= wdt; w += 0.5) {
        const px = cx - sa * w,
          py = cy + ca * w;
        sp.set(px, py, w < 0 ? 265 : 264);
      }
      if (t > 0 && t < len) sp.set(cx, cy, 263);
    }
    sp.outline(266, 263);
    sp.flush(r);
  }
  if (stage >= 2) {
    const sp = new Sprite();
    for (let j = -3; j <= 3; j++)
      for (let i = -4; i <= 4; i++)
        if (i * i * 0.6 + j * j <= 9)
          sp.set(x + i, y - 5 + j, i + j < -2 ? 265 : i + j > 2 ? 263 : 264);
    sp.set(x - 1, y - 7, 265);
    sp.set(x, y - 6, 263);
    sp.outline(266, 263);
    sp.flush(r);
  }
}

// ---------------------------------------------------------------- buildings

/**
 * The farmhouse in oblique view: a short log front wall under a deep shingle
 * roof seen from above, a chimney, a woodpile and a plank porch with steps.
 * (x, y) is the left end of the wall's foot; it is 104 wide.
 */
export function farmhouse(r: Paint, x: number, y: number) {
  const W = 104;
  // The house casts its shadow down and to the right: a band along the
  // right wall and a strip under the front, ragged where the eave ends.
  for (let j = -60; j < 6; j++) r(x + W + 6, y + j, 14, 1, 227);
  r(x + 8, y, W - 2, 6, 227);
  r(x + W + 4, y + 6, 16, 4, 227);
  for (let i = 0; i < 14; i++)
    r(x + W + 6 + i, y - 61 - Math.floor(i / 2), 1, Math.floor(i / 2) + 1, 227);
  // Roof: a deep plane of shingle rows, slightly narrower at the ridge.
  const ridge = y - 82,
    eave = y - 34;
  for (let v = ridge; v < eave; v++) {
    const f = (v - ridge) / (eave - ridge);
    const inset = Math.round((1 - f) * 4);
    r(x - 6 + inset, v, W + 12 - inset * 2, 1, 231);
  }
  for (let v = ridge + 1, row = 0; v < eave - 1; v += 4, row++) {
    const f = (v - ridge) / (eave - ridge);
    const inset = Math.round((1 - f) * 4);
    const l = x - 5 + inset,
      wd = W + 10 - inset * 2;
    const [dark, body, lit] =
      f < 0.35 ? [231, 232, 233] : f < 0.7 ? [231, 233, 234] : [232, 233, 234];
    for (let u = l - (row % 2) * 3; u < l + wd; u += 6) {
      const a = Math.max(u, l),
        b = Math.min(u + 6, l + wd);
      if (b - a < 2) continue;
      const worn = h(u * 3.1 + row * 7.7);
      r(a, v, b - a, 4, worn < 0.18 ? dark : body);
      // Rounded lower corners and a lit upper-left edge.
      r(a, v + 3, 1, 1, dark);
      r(b - 1, v + 3, 1, 1, dark);
      r(a + 1, v, Math.min(3, b - a - 1), 1, lit);
      r(a + 1, v + 1, 1, 1, lit);
      r(b - 1, v, 1, 3, dark);
      if (worn > 0.9) r(a + 2, v + 2, 2, 1, 214);
    }
    r(l, v + 4, wd, 1, 231);
  }
  // A front gable over the door: a board face with a round window under
  // its own short roof slopes.
  const gx = x + 54,
    gw = 36,
    gtop = ridge + 8,
    mid = gx + gw / 2;
  for (let v = gtop; v < eave + 2; v++) {
    const f = (v - gtop) / (eave + 2 - gtop),
      d = Math.round((gw / 2 + 4) * f);
    r(mid - d - 2, v, d * 2 + 4, 1, 200);
    // Slopes: five pixels of shingle on each side.
    r(mid - d - 1, v, 6, 1, (v - gtop) % 4 === 3 ? 231 : 233);
    r(mid + d - 4, v, 6, 1, (v - gtop) % 4 === 3 ? 231 : 232);
    r(mid - d - 1, v, 1, 1, 234);
    // Board face between them.
    if (d > 6)
      for (let u = mid - d + 5; u < mid + d - 4; u++)
        r(u, v, 1, 1, (u - mid + 40) % 4 === 0 ? 235 : u < mid ? 238 : 237);
  }
  r(mid - 1, gtop - 2, 3, 3, 235);
  // Round window.
  const wy0 = gtop + 22;
  for (let j = -5; j <= 5; j++)
    for (let i = -5; i <= 5; i++) {
      const d = Math.hypot(i, j);
      if (d > 5.4) continue;
      r(
        mid + i,
        wy0 + j,
        1,
        1,
        d > 4.2 ? 235 : i === 0 || j === 0 ? 236 : i + j < -1 ? 249 : 248,
      );
    }
  // Eave trim under the gable.
  r(mid - gw / 2 - 4, eave - 1, gw + 8, 2, 236);
  r(mid - gw / 2 - 4, eave - 1, gw + 8, 1, 238);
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
  // Round log ends stacked at both corners.
  for (const u of [x - 3, x + W - 3])
    for (let v = eave + 6; v < y - 4; v += 5) {
      r(u, v, 6, 5, 235);
      r(u + 1, v, 4, 5, 236);
      r(u, v + 1, 6, 3, 236);
      r(u + 1, v + 1, 4, 3, 238);
      r(u + 2, v + 2, 2, 1, 237);
    }
  // Lantern beside the door.
  r(x + 82, eave + 12, 1, 3, 235);
  r(x + 80, eave + 15, 5, 7, 200);
  r(x + 81, eave + 16, 3, 5, 245);
  r(x + 81, eave + 16, 1, 2, 244);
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
  // Recess: the frame's top and left inner faces are in shade.
  r(wx, wy, 20, 2, 235);
  r(wx, wy, 2, 15, 236);
  r(wx + 3, wy + 3, 6, 2, 249);
  r(wx + 3, wy + 5, 3, 1, 249);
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
  r(dx, eave + 8, 16, 3, 231);
  for (let u = dx + 3; u < dx + 16; u += 4)
    r(u, eave + 8, 1, y - eave - 11, 231);
  r(dx, eave + 8, 2, y - eave - 11, 268);
  r(dx + 4, eave + 11, 8, 5, 248);
  r(dx + 4, eave + 11, 3, 2, 249);
  r(dx + 12, y - 20, 2, 2, 245);
  // Woodpile against the left wall: round log ends with growth rings.
  r(x - 17, y - 22, 18, 3, 235);
  r(x - 17, y - 22, 18, 1, 237);
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < 4 - (k === 3 ? 1 : 0); i++) {
      const u = x - 16 + i * 4 + (k % 2) * 2,
        v = y - 5 - k * 4;
      r(u, v, 4, 4, 235);
      r(u + 1, v, 2, 4, 236);
      r(u, v + 1, 4, 2, 236);
      r(u + 1, v + 1, 2, 2, 238);
      r(u + 1, v + 1, 1, 1, 237);
    }
  // Porch deck seen from above: a deep plank floor, a thin front face,
  // railings whose tops catch the light, and treads stepping down.
  const px = x + 26,
    pw = W - 20,
    pd = 22;
  r(px - 1, y - 2, pw + 2, pd + 6, 235);
  for (let v = y; v < y + pd; v++) {
    const k = (v - y) % 5;
    r(px, v, pw, 1, k === 4 ? 235 : k === 0 ? 238 : 237);
  }
  for (let v = y; v < y + pd; v += 5)
    for (let u = px + ((v * 7) % 13); u < px + pw; u += 15 + ((u * 3) % 7))
      r(u, v, 1, 4, 236);
  // Shade cast by the wall and the eave onto the back of the deck.
  r(px, y, pw, 3, 227);
  r(px, y + pd, pw, 3, 236);
  r(px, y + pd + 3, pw, 1, 235);
  // Rails along the front edge and down both sides.
  const rail = (a: number, b: number) => {
    r(a, y + pd - 9, b - a, 4, 235);
    r(a, y + pd - 9, b - a, 2, 238);
    for (let u = a; u < b - 2; u += 7) {
      r(u, y + pd - 9, 4, 11, 235);
      r(u, y + pd - 10, 4, 3, 238);
      r(u + 1, y + pd - 7, 2, 8, 236);
      r(u, y + pd + 2, 5, 1, 227);
    }
  };
  rail(px, dx - 3);
  rail(dx + 19, px + pw);
  for (const u of [px, px + pw - 4]) {
    r(u, y - 4, 4, pd - 4, 235);
    r(u, y - 4, 2, pd - 4, 238);
  }
  // Doormat.
  r(dx + 1, y + 2, 14, 6, 256);
  r(dx + 2, y + 3, 12, 4, 255);
  // Treads: each step shows its top.
  for (let k = 0; k < 2; k++) {
    const v = y + pd + 1 + k * 6,
      u = dx - 2 - k * 2,
      wd = 20 + k * 4;
    r(u - 1, v, wd + 2, 7, 235);
    r(u, v, wd, 4, 238);
    r(u, v + 4, wd, 2, 236);
  }
}

/**
 * Farmhouse design B, the stone cottage: a fieldstone base and a plastered,
 * timber-framed upper wall under a hipped slate roof with a dormer; a stone
 * chimney built up the west end; a gabled hood over the door and two stone
 * steps instead of a porch. Same footprint and door as design A: (x, y) is
 * the left end of the wall's foot, 104 wide, door at x + 62.
 */
export function farmhouseB(r: Paint, x: number, y: number) {
  const W = 104,
    eave = y - 40,
    ridge = y - 76;
  const SL = { out: 258, dark: 300, body: 322, lit: 323, cap: 301 };
  const PL = { dark: 251, body: 250, lit: 299 };
  const TB = { out: 242, dark: 243, body: 239, lit: 241 };
  // Shadow down and to the right.
  for (let j = -52; j < 6; j++) r(x + W + 6, y + j, 12, 1, 227);
  r(x + 6, y, W, 5, 227);
  // Hipped roof: the front slope narrows towards a short ridge; the hips
  // run from the ridge ends to the eave corners, lit on the west.
  const inset = (v: number) => Math.round(((eave - v) / (eave - ridge)) * 30);
  for (let v = ridge; v < eave; v++) {
    const i = inset(v),
      l = x - 7 + i,
      w = W + 14 - i * 2,
      row = Math.floor((v - ridge) / 4);
    r(l - 1, v, w + 2, 1, SL.out);
    for (let u = l; u < l + w; u++) {
      const course = (v - ridge) % 4 === 3,
        joint = (u + (row % 2) * 4) % 8 === 0,
        n = h2(u >> 3, row);
      let c = course
        ? SL.dark
        : joint
          ? SL.dark
          : n < 0.25
            ? SL.dark
            : n > 0.8
              ? SL.lit
              : SL.body;
      if (u < l + 2) c = SL.cap; // west hip, in the light
      if (u > l + w - 3) c = SL.out; // east hip, in shade
      r(u, v, 1, 1, c);
    }
  }
  r(x + 23, ridge - 2, W - 46, 3, SL.out);
  r(x + 23, ridge - 2, W - 46, 1, SL.cap);
  // Dormer: a small gable with a window, sitting on the front slope.
  const dx0 = x + 22,
    dtop = ridge + 6;
  for (let v = dtop; v < dtop + 20; v++) {
    const f = (v - dtop) / 20,
      half = Math.round(4 + f * 9);
    r(dx0 + 9 - half - 1, v, half * 2 + 2, 1, SL.out);
    r(dx0 + 9 - half, v, half, 1, SL.cap);
    r(dx0 + 9, v, half, 1, SL.body);
  }
  r(dx0 + 2, dtop + 10, 14, 12, TB.out);
  r(dx0 + 3, dtop + 11, 12, 10, PL.body);
  r(dx0 + 5, dtop + 12, 8, 8, TB.out);
  r(dx0 + 6, dtop + 13, 6, 6, 248);
  r(dx0 + 6, dtop + 13, 2, 2, 249);
  r(dx0 + 8, dtop + 13, 1, 6, TB.dark);
  // Eave and its shadow on the wall.
  r(x - 7, eave, W + 14, 3, TB.out);
  r(x - 7, eave, W + 14, 1, TB.lit);
  r(x, eave + 3, W, 3, 227);
  // Upper wall: plaster between dark timbers; lower wall: fieldstone.
  const stoneTop = y - 15;
  for (let v = eave + 3; v < stoneTop; v++)
    for (let u = x; u < x + W; u++) {
      const n = h2(u, v);
      r(u, v, 1, 1, n < 0.08 ? PL.dark : n > 0.9 ? PL.lit : PL.body);
    }
  for (const u of [x, x + 26, x + 52, x + 78, x + W - 4]) {
    r(u, eave + 3, 4, stoneTop - eave - 3, TB.body);
    r(u, eave + 3, 1, stoneTop - eave - 3, TB.lit);
    r(u + 3, eave + 3, 1, stoneTop - eave - 3, TB.out);
  }
  r(x, eave + 13, W, 3, TB.body);
  r(x, eave + 13, W, 1, TB.lit);
  // Diagonal braces in the end panels.
  for (let j = 0; j < 10; j++) {
    r(x + 4 + j * 2, eave + 13 - j, 2, 1, TB.dark);
    r(x + W - 6 - j * 2, eave + 13 - j, 2, 1, TB.dark);
  }
  for (let v = stoneTop; v < y; v++)
    for (let u = x - 1; u < x + W + 1; u++) {
      const sx = Math.floor((u + ((v - stoneTop) >> 2) * 5) / 9),
        sy = (v - stoneTop) >> 2;
      const edge =
        (u + ((v - stoneTop) >> 2) * 5) % 9 === 0 || (v - stoneTop) % 4 === 0;
      const n = h2(sx, sy);
      r(u, v, 1, 1, edge ? 328 : n < 0.3 ? 330 : n < 0.75 ? 331 : 332);
    }
  r(x - 1, stoneTop, W + 2, 1, 329);
  // Exterior chimney up the west end, its top face showing.
  const cx = x - 12;
  for (let v = ridge - 14; v < y; v++)
    for (let u = cx; u < cx + 12; u++) {
      const n = h2(u >> 2, v >> 2);
      const joint = (v & 3) === 0 || ((u + ((v >> 2) & 1) * 2) & 3) === 0;
      r(
        u,
        v,
        1,
        1,
        u === cx || u === cx + 11 ? 328 : joint ? 329 : n < 0.4 ? 331 : 332,
      );
    }
  r(cx - 1, ridge - 17, 14, 4, 328);
  r(cx, ridge - 17, 12, 2, 333);
  r(cx + 3, ridge - 16, 6, 1, 200);
  // Windows with blue shutters and flower boxes, left of the door.
  for (const wx of [x + 10, x + 34]) {
    const wy = eave + 17;
    r(wx - 5, wy - 1, 4, 13, 258);
    r(wx - 4, wy, 2, 11, 257);
    r(wx + 15, wy - 1, 4, 13, 258);
    r(wx + 16, wy, 2, 11, 257);
    r(wx - 1, wy - 1, 16, 13, TB.out);
    r(wx, wy, 14, 11, 248);
    r(wx, wy, 14, 2, TB.dark);
    r(wx + 2, wy + 3, 4, 2, 249);
    r(wx + 6, wy, 2, 11, TB.body);
    r(wx - 2, wy + 11, 18, 3, TB.body);
    r(wx - 2, wy + 11, 18, 1, TB.lit);
    for (let k = 0; k < 5; k++)
      r(wx - 1 + k * 4, wy + 9, 2, 2, [246, 245, 291, 244, 246][k]);
  }
  // The door under a little gabled hood on brackets.
  const dx = x + 62;
  r(dx - 2, eave + 9, 20, y - eave - 9, TB.out);
  r(dx, eave + 11, 16, y - eave - 11, 236);
  for (let u = dx + 3; u < dx + 16; u += 4)
    r(u, eave + 11, 1, y - eave - 11, 235);
  r(dx, eave + 11, 2, y - eave - 11, 238);
  r(dx + 12, y - 16, 2, 2, 245);
  for (let v = 0; v < 9; v++) {
    const half = 3 + v;
    r(dx + 8 - half - 1, eave + v, half * 2 + 2, 1, SL.out);
    r(dx + 8 - half, eave + v, half, 1, SL.cap);
    r(dx + 8, eave + v, half, 1, SL.body);
  }
  r(dx - 4, eave + 9, 24, 2, TB.body);
  r(dx - 4, eave + 9, 24, 1, TB.lit);
  // Two stone steps, each showing its top.
  for (let k = 0; k < 2; k++) {
    const v = y + k * 5,
      u = dx - 3 - k * 2,
      wd = 22 + k * 4;
    r(u - 1, v, wd + 2, 6, 328);
    r(u, v, wd, 3, 333);
    r(u, v + 3, wd, 2, 331);
  }
  // Doormat, a mailbox on a post by the path, a pot of herbs, a log stack.
  r(dx + 1, y + 11, 14, 4, 256);
  r(dx + 2, y + 12, 12, 2, 255);
  r(x + W + 12, y - 2, 2, 14, TB.dark);
  r(x + W + 8, y - 9, 10, 7, TB.out);
  r(x + W + 9, y - 8, 8, 5, 257);
  r(x + W + 9, y - 8, 8, 1, 259);
  r(x + W + 17, y - 12, 1, 5, 255);
  r(x + 88, y - 7, 8, 7, 277);
  r(x + 88, y - 7, 8, 2, 279);
  r(x + 89, y - 12, 6, 5, 215);
  r(x + 90, y - 13, 3, 2, 217);
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 3 - k; i++) {
      const u = x + W + 2 + i * 4 + k * 2,
        v = y - 5 - k * 4;
      r(u, v, 4, 4, 235);
      r(u + 1, v + 1, 2, 2, 238);
    }
}

/**
 * Farmhouse design C, the two-storey board house: board-and-batten walls
 * painted sage, a steep front gable with an attic window, the side roof
 * planes running back from the gable, a chimney behind, and a full-width
 * veranda under a shed roof on turned posts. Same footprint and door.
 */
export function farmhouseC(r: Paint, x: number, y: number) {
  const W = 104,
    eave = y - 72,
    apex = y - 114,
    mid = x + W / 2,
    depth = 22;
  const SD = { out: 266, dark: 263, body: 264, lit: 265 };
  const RF = { out: 282, dark: 283, body: 284, lit: 285 };
  const TR = { out: 235, body: 302, shade: 301 };
  for (let j = -80; j < 6; j++) r(x + W + 6, y + j, 14, 1, 227);
  r(x + 6, y + 18, W, 5, 227);
  // Side roof planes running back behind the gable: each a band along the
  // gable's rake, shifted up the screen by the roof's depth.
  for (let v = apex - depth; v < eave + 2; v++)
    for (let u = x - 8; u < x + W + 8; u++) {
      const rakeY = (uu: number) =>
        apex + (Math.abs(uu - mid) / (W / 2 + 8)) * (eave - apex);
      const ry = rakeY(u);
      if (v > ry || v < ry - depth) continue;
      const lit = u < mid;
      const course = Math.floor((ry - v) / 4),
        edge = Math.abs(v - (ry - depth)) < 1;
      const n = h2(u >> 2, course);
      r(
        u,
        v,
        1,
        1,
        edge
          ? RF.out
          : (ry - v) % 4 < 1
            ? RF.out
            : lit
              ? n < 0.3
                ? RF.body
                : RF.lit
              : n < 0.3
                ? RF.dark
                : RF.body,
      );
    }
  // Chimney rising through the east plane.
  const cx = x + 74;
  r(cx - 1, apex - 2, 12, 34, 200);
  for (let v = apex - 1; v < apex + 30; v++)
    for (let u = cx; u < cx + 10; u++) {
      const brick =
        ((v - apex) & 3) === 3 || (u + (((v - apex) >> 2) & 1) * 3) % 5 === 0;
      r(u, v, 1, 1, brick ? 283 : u < cx + 3 ? 286 : 285);
    }
  r(cx - 1, apex - 4, 12, 3, 228);
  r(cx, apex - 4, 10, 1, 230);
  // The gable wall and the two storeys below it, in boards and battens.
  for (let v = apex + 2; v < y; v++) {
    const f = v < eave ? (v - apex) / (eave - apex) : 1;
    const half = Math.round((W / 2) * f);
    for (let u = mid - half; u < mid + half; u++) {
      const batten = (u - x) % 8 === 0,
        shade = u > mid + half - 4;
      r(
        u,
        v,
        1,
        1,
        batten
          ? SD.lit
          : shade
            ? SD.dark
            : (u - x) % 8 === 7
              ? SD.dark
              : SD.body,
      );
    }
  }
  // Rake boards and the eave line of the first-floor roof.
  for (let v = apex; v <= eave + 1; v++) {
    const f = (v - apex) / (eave - apex),
      half = Math.round((W / 2 + 8) * f);
    r(mid - half - 2, v, 3, 1, TR.body);
    r(mid + half - 1, v, 3, 1, TR.shade);
    r(mid - half - 3, v, 1, 1, TR.out);
    r(mid + half + 2, v, 1, 1, TR.out);
  }
  r(x - 2, eave, W + 4, 3, TR.body);
  r(x - 2, eave + 3, W + 4, 1, TR.out);
  // Attic window: round, in the gable.
  for (let j = -5; j <= 5; j++)
    for (let i = -5; i <= 5; i++) {
      const d = Math.hypot(i, j);
      if (d > 5.4) continue;
      r(
        mid + i,
        apex + 22 + j,
        1,
        1,
        d > 4.2
          ? TR.body
          : i === 0 || j === 0
            ? TR.shade
            : i + j < -1
              ? 249
              : 248,
      );
    }
  // Upstairs windows, white-framed.
  const win = (wx: number, wy: number) => {
    r(wx - 2, wy - 2, 18, 18, TR.out);
    r(wx - 1, wy - 1, 16, 16, TR.body);
    r(wx + 1, wy + 1, 12, 12, 248);
    r(wx + 1, wy + 1, 12, 2, 258);
    r(wx + 3, wy + 4, 3, 3, 249);
    r(wx + 7, wy + 1, 1, 12, TR.body);
    r(wx + 1, wy + 7, 12, 1, TR.body);
    r(wx - 2, wy + 15, 18, 2, TR.shade);
  };
  win(x + 14, eave + 8);
  win(x + 74, eave + 8);
  // Veranda: a shed roof across the front on posts, a plank deck, rails.
  const vr = y - 40;
  for (let v = vr; v < vr + 8; v++) {
    r(
      x - 6,
      v,
      W + 12,
      1,
      (v - vr) % 3 === 2 ? RF.out : v - vr < 2 ? RF.lit : RF.body,
    );
  }
  r(x - 6, vr + 8, W + 12, 2, TR.body);
  r(x - 6, vr + 10, W + 12, 1, TR.out);
  r(x, vr + 11, W, 3, 227);
  // Ground-floor window and the door.
  win(x + 18, vr + 14);
  const dx = x + 62;
  r(dx - 2, vr + 12, 20, y - vr - 12, TR.out);
  r(dx - 1, vr + 13, 18, y - vr - 13, TR.body);
  r(dx + 1, vr + 15, 14, y - vr - 15, 257);
  r(dx + 1, vr + 15, 2, y - vr - 15, 259);
  r(dx + 4, vr + 18, 8, 5, 248);
  r(dx + 12, y - 8, 2, 2, 245);
  // Deck.
  const pd = 18;
  r(x - 5, y - 1, W + 10, pd + 4, TR.out);
  for (let v = y; v < y + pd; v++) {
    const k = (v - y) % 4;
    r(x - 4, v, W + 8, 1, k === 3 ? 236 : k === 0 ? 238 : 237);
  }
  r(x - 4, y, W + 8, 3, 227);
  r(x - 4, y + pd, W + 8, 2, 236);
  // Posts with lit west faces, and rails left and right of the steps.
  for (const u of [x - 4, x + 22, x + 48, x + 86, x + W + 2]) {
    r(u, vr + 10, 4, y + pd - 8 - vr - 10, TR.out);
    r(u + 1, vr + 10, 2, y + pd - 8 - vr - 10, TR.body);
    r(u + 1, vr + 10, 1, y + pd - 8 - vr - 10, 244);
  }
  const rail = (a: number, b: number) => {
    r(a, y + pd - 10, b - a, 3, TR.out);
    r(a, y + pd - 10, b - a, 1, TR.body);
    for (let u = a + 3; u < b - 1; u += 4) r(u, y + pd - 7, 1, 7, TR.shade);
  };
  rail(x - 4, dx - 2);
  rail(dx + 18, x + W + 6);
  for (let k = 0; k < 2; k++) {
    const v = y + pd + 1 + k * 5,
      u = dx - 2 - k * 2,
      wd = 20 + k * 4;
    r(u - 1, v, wd + 2, 6, 235);
    r(u, v, wd, 3, 238);
    r(u, v + 3, wd, 2, 236);
  }
  // A bench, a lantern, potted plants and a doormat on the deck.
  r(x + 30, y + 4, 22, 3, 236);
  r(x + 30, y + 4, 22, 1, 238);
  r(x + 31, y + 7, 2, 4, 235);
  r(x + 49, y + 7, 2, 4, 235);
  r(dx - 6, vr + 16, 3, 6, 200);
  r(dx - 5, vr + 17, 1, 4, 245);
  for (const u of [x + 4, x + W - 10]) {
    r(u, y + 6, 7, 6, 277);
    r(u, y + 6, 7, 1, 279);
    r(u, y + 1, 7, 5, 215);
    r(u + 2, y, 3, 2, 217);
    r(u + 1, y + 2, 1, 1, 246);
  }
  r(dx + 1, y + 3, 14, 4, 256);
  r(dx + 2, y + 4, 12, 2, 255);
}

// ---------------------------------------------------------------- people

const FARMER = [
  '.....kkkkkk.....',
  '...kkHHHHHhkk...',
  '..kHHHHHHhhhhk..',
  '.kHHHHhhhhhhhdk.',
  '.kHHhhhhhhhhhdk.',
  '.khhhhhhhhhhhdk.',
  '.khhhhhhhhhhddk.',
  '.khhhhhhhhhdddk.',
  '.kdhhsshhhsshdk.',
  '.kdhssssssssddk.',
  '..kssessssessk..',
  '..kssessssessk..',
  '..kSssssssssSk..',
  '...kSssmmsSSk...',
  '....kkSSSSkk....',
  '...krrrRRrrrk...',
  '..krlbrrrrblrk..',
  '.ksrRbbbbbbRrsk.',
  '.kSskbbbbbbkSSk.',
  '..kkbbbbbbbbkk..',
  '...kbbbBBbbbk...',
  '...kbbbkkbbbk...',
  '...kBBBk.kBBk...',
  '...koook.koook..',
  '..kOOOk..kOOOk..',
  '..kkkkk..kkkkk..',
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
  shadow(r, x + 3, y, 9, 3);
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

/**
 * A glass greenhouse, (x, y) the middle of its front wall foot. A stone
 * footing, white-framed glass walls with plants seen through them, and a
 * deep glass roof seen from above, lit on its left slope.
 */
export function greenhouse(r: Paint, x: number, y: number, snow = false) {
  const W = 66,
    L = x - W / 2,
    wall = 20,
    eave = y - 4 - wall,
    ridge = eave - 30;
  const FRAME = 230,
    FRAME_D = 229,
    GLASS = 248,
    GLASS_L = 249,
    OUT = 200;
  // Cast shadow to the lower right, then the footing.
  for (let j = 0; j < 7; j++) r(L + 6 + j, y + j - 2, W + 2, 1, 227);
  r(L - 1, y - 5, W + 2, 6, OUT);
  r(L, y - 4, W, 4, 229);
  r(L, y - 4, W, 1, 230);
  for (let u = L + 3; u < L + W - 2; u += 7) r(u, y - 3, 1, 3, 228);
  // Front glass wall with plants on staging behind it.
  r(L - 1, eave - 1, W + 2, wall + 2, OUT);
  r(L, eave, W, wall, GLASS);
  r(L, eave, W, 3, GLASS_L);
  r(L + 2, y - 14, W - 4, 3, 236);
  r(L + 2, y - 14, W - 4, 1, 237);
  for (let i = 0; i < 12; i++) {
    const u = L + 4 + i * 5;
    if (Math.abs(u - x) < 7) continue;
    r(u, y - 18, 3, 4, i % 2 ? 215 : 214);
    r(u + 1, y - 20, 2, 2, 216);
    if (i % 3 === 0) r(u, y - 19, 1, 1, i % 2 ? 246 : 245);
  }
  for (let u = L; u <= L + W; u += 11) r(u, eave, 2, wall, FRAME);
  r(L, eave + 8, W, 1, FRAME_D);
  // Door: glass in a frame, a handle and a step.
  r(x - 7, eave + 3, 14, wall - 3, OUT);
  r(x - 6, eave + 4, 12, wall - 4, FRAME);
  r(x - 5, eave + 5, 10, wall - 6, GLASS);
  r(x - 5, eave + 5, 10, 2, GLASS_L);
  r(x + 2, y - 11, 2, 1, 228);
  r(x - 8, y - 1, 16, 3, 230);
  r(x - 8, y + 1, 16, 1, 228);
  // Roof: two glass slopes up to a ridge, with glazing bars; the left
  // slope catches the light. Seen from above, it is deeper than the wall.
  for (let v = ridge; v < eave; v++) {
    const k = (v - ridge) / (eave - ridge);
    const inset = Math.round((1 - k) * 4);
    r(L - 2 + inset, v, W + 4 - inset * 2, 1, OUT);
    r(
      L - 1 + inset,
      v,
      Math.floor((W + 2) / 2) - inset,
      1,
      k < 0.15 ? FRAME : GLASS_L,
    );
    r(x, v, Math.ceil((W + 2) / 2) - inset - 1, 1, GLASS);
  }
  for (let u = L + 4; u < L + W - 2; u += 8)
    r(u, ridge + 3, 1, eave - ridge - 3, FRAME);
  for (let v = ridge + 9; v < eave; v += 9) r(L + 1, v, W - 2, 1, FRAME_D);
  r(L - 1, ridge, W + 2, 2, FRAME);
  r(L - 2, eave - 1, W + 4, 2, FRAME);
  // Reflections on the glass.
  for (let k = 0; k < 3; k++) {
    const u = L + 8 + k * 21;
    for (let j = 0; j < 7; j++) r(u + j, ridge + 6 + j, 1, 1, 15);
  }
  if (snow) {
    r(L - 2, ridge - 1, W + 4, 4, 300);
    r(L - 1, ridge + 3, W + 2, 2, 301);
    r(L - 2, eave - 2, W + 4, 2, 300);
  }
  // A vent on the ridge and a little weathervane.
  r(x - 9, ridge - 3, 18, 3, OUT);
  r(x - 8, ridge - 2, 16, 2, FRAME);
}

// ---------------------------------------------------------------- props

/** A wooden mailbox on a post, its top and front visible. */
export function mailbox(r: Paint, x: number, y: number) {
  shadow(r, x + 5, y + 1, 7, 3);
  r(x - 1, y - 12, 3, 12, 235);
  r(x - 1, y - 12, 1, 12, 237);
  r(x - 6, y - 20, 13, 9, 200);
  r(x - 5, y - 19, 11, 3, 237);
  r(x - 5, y - 16, 11, 4, 236);
  r(x - 5, y - 19, 4, 1, 238);
  r(x + 2, y - 15, 3, 2, 235);
  r(x + 6, y - 24, 1, 6, 200);
  r(x + 7, y - 24, 3, 3, 255);
}

/** A storage chest with iron bands. */
export function chest(r: Paint, x: number, y: number) {
  shadow(r, x + 4, y + 1, 12, 3);
  r(x - 9, y - 13, 18, 14, 200);
  r(x - 8, y - 12, 16, 5, 237);
  r(x - 8, y - 12, 16, 1, 238);
  r(x - 8, y - 7, 16, 7, 236);
  r(x - 8, y - 7, 16, 1, 235);
  for (const u of [x - 6, x + 4]) {
    r(u, y - 12, 2, 12, 228);
    r(u, y - 12, 1, 12, 230);
  }
  r(x - 1, y - 8, 3, 3, 245);
  r(x, y - 7, 1, 1, 235);
}

/** A barrel: hoops, staves and a lit top. */
export function barrel(r: Paint, x: number, y: number) {
  shadow(r, x + 4, y + 1, 10, 3);
  r(x - 7, y - 16, 14, 17, 200);
  r(x - 6, y - 15, 12, 4, 237);
  r(x - 5, y - 14, 10, 2, 235);
  for (let u = x - 6; u < x + 6; u++)
    r(u, y - 11, 1, 11, u < x - 3 ? 238 : u < x + 2 ? 237 : 236);
  for (let u = x - 6; u < x + 6; u += 3) r(u, y - 11, 1, 11, 235);
  for (const v of [y - 9, y - 3]) {
    r(x - 6, v, 12, 2, 228);
    r(x - 6, v, 4, 1, 230);
  }
}

/** A tree stump with rings, roots and a tuft of grass. */
export function stump(r: Paint, x: number, y: number) {
  shadow(r, x + 5, y + 1, 12, 4);
  r(x - 8, y - 9, 16, 10, 218);
  r(x - 7, y - 5, 14, 5, 219);
  r(x - 7, y - 5, 4, 5, 220);
  r(x - 7, y - 9, 14, 4, 221);
  r(x - 5, y - 8, 10, 2, 238);
  r(x - 3, y - 8, 6, 2, 237);
  r(x - 1, y - 8, 2, 1, 236);
  r(x - 10, y - 2, 4, 3, 218);
  r(x + 6, y - 2, 4, 3, 218);
  r(x - 10, y - 2, 3, 1, 220);
}

/** A grey boulder, lit on its top left. */
export function rock(r: Paint, x: number, y: number, size = 1) {
  const sp = new Sprite(),
    R = 6 * size;
  for (let j = -R; j <= R * 0.7; j++)
    for (let i = -R * 1.3; i <= R * 1.3; i++) {
      if ((i * i) / (R * R * 1.7) + (j * j) / (R * R) > 1) continue;
      const l = (-i * 0.6 - j) / R;
      sp.set(x + i, y - R * 0.7 + j, l > 0.6 ? 230 : l > -0.2 ? 229 : 228);
    }
  shadow(r, x + 4, y + 1, Math.round(R * 1.6), 3);
  sp.outline(200, 228);
  sp.flush(r);
  r(x - 2, y - R, 2, 1, 214);
}

/** A clay pot of flowers. */
export function pot(r: Paint, x: number, y: number, flower = 246) {
  r(x - 4, y - 7, 9, 8, 200);
  r(x - 3, y - 6, 7, 6, 233);
  r(x - 3, y - 6, 2, 6, 234);
  r(x - 4, y - 7, 9, 2, 232);
  for (const [i, j] of [
    [-3, -10],
    [0, -12],
    [3, -10],
    [-1, -9],
    [2, -9],
  ]) {
    r(x + i, y + j, 2, 2, flower);
    r(x + i, y + j, 1, 1, 244);
  }
  r(x - 2, y - 8, 5, 2, 214);
}

// ---------------------------------------------------------------- seasons

/** Paint through a colour map, e.g. to turn summer leaves autumn red. */
export const recolour =
  (r: Paint, map: Record<number, number>): Paint =>
  (x, y, w, hh, n) =>
    r(x, y, w, hh, map[n] ?? n);

const LEAF = [212, 213, 214, 215, 216, 217];
const ramp = (start: number) =>
  Object.fromEntries(LEAF.map((n, i) => [n, start + i]));
export const LEAVES = {
  spring: ramp(270),
  summer: {} as Record<number, number>,
  autumn: ramp(276),
  red: ramp(282),
  blossom: ramp(288),
  golden: ramp(294),
};

/** A bare winter tree: a trunk forking into branches, snow along the tops. */
export function bare(r: Paint, x: number, y: number, seed = 1, snow = 0) {
  shadow(r, x + 10, y + 2, 20, 6);
  trunk(r, x, y, 8, 22);
  const branch = (
    bx: number,
    by: number,
    a: number,
    len: number,
    w: number,
  ) => {
    let u = bx,
      v = by;
    for (let k = 0; k < len; k++) {
      u += Math.cos(a);
      v += Math.sin(a);
      r(u - w / 2 - 1, v, w + 2, 1, 218);
      r(u - w / 2, v, w, 1, k < len / 2 ? 220 : 219);
      if (snow > 0 && Math.sin(a) < -0.3) r(u - w / 2, v - 1, w, 1, 303);
      if (len > 8 && k === Math.floor(len * 0.6)) {
        const side = h(seed + bx + k) > 0.5 ? 1 : -1;
        branch(u, v, a + side * 0.7, Math.floor(len * 0.5), Math.max(1, w - 1));
      }
    }
  };
  const arms = [-2.2, -1.85, -1.55, -1.25, -0.95];
  arms.forEach((a, k) =>
    branch(
      x,
      y - 20,
      a + (h(seed + k) - 0.5) * 0.3,
      16 + Math.floor(h(seed * 3 + k) * 10),
      3,
    ),
  );
  if (snow > 0.5) for (let i = -10; i <= 10; i += 3) r(x + i, y + 2, 3, 1, 302);
}

/** Snow resting on a pine's tiers: lit caps along the upper left. */
function pineSnow(r: Paint, x: number, y: number, size: number, snow: number) {
  for (let t = 0; t < 5; t++) {
    const base = y - Math.round((12 + t * 13) * size),
      half = Math.round((23 - t * 3.6) * size);
    const caps = Math.round(half * snow);
    for (let i = -caps; i < caps * 0.6; i += 2) {
      const v = base - 2 - Math.round((1 - Math.abs(i) / half) * 3);
      r(x + i, v, 3, 2, i < 0 ? 303 : 302);
      r(x + i, v + 2, 3, 1, 301);
    }
  }
}

export type Kind = 'oak' | 'maple' | 'blossom' | 'fruit' | 'pine';

/**
 * One tree for the world, its foot at (0, 0): six variants of each kind in
 * size and crown shape, coloured for the season, with snow in winter.
 */
export function worldTree(
  r: Paint,
  kind: Kind,
  variant: number,
  season: number,
  snow: number,
) {
  const size = 0.82 + h(variant * 7.3 + kind.length) * 0.22,
    seed = variant * 17 + kind.length * 5 + 3;
  if (kind === 'pine') {
    pine(r, 0, 0, size * 1.05, seed);
    if (season === 3 && snow > 0) pineSnow(r, 0, 0, size * 1.05, snow);
    return;
  }
  if (season === 3) return bare(r, 0, 0, seed, snow);
  const map =
    kind === 'blossom' && season === 0
      ? LEAVES.blossom
      : kind === 'maple' && season === 2
        ? LEAVES.red
        : season === 2
          ? LEAVES.autumn
          : season === 0
            ? LEAVES.spring
            : kind === 'maple'
              ? LEAVES.golden
              : LEAVES.summer;
  oak(recolour(r, map), 0, 0, size, seed);
  if (kind === 'fruit' && season !== 0) {
    const colour = season === 1 ? 255 : 245;
    for (let k = 0; k < 7; k++) {
      const u = Math.round((h(seed + k) - 0.5) * 36 * size),
        v = -Math.round((26 + h(seed * 3 + k) * 26) * size);
      r(u - 1, v - 1, 4, 4, 256);
      r(u, v, 2, 2, colour);
      r(u, v, 1, 1, 244);
    }
  }
}
