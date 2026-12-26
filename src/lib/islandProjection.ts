// Infinity Island: parametric oblique projection.
//
// Buildings and props are described as real 3D structure (walls, roof
// planes, eave slabs, porches, steps, chimneys...) made of convex solids.
// Every screen pixel casts one parallel ray into the structure; whatever it
// hits first is shaded with a material that lives on that surface, so roof
// courses run along each roof plane and windows sit on their wall. Nothing
// is a stretched picture: changing a parameter rebuilds the geometry.
//
// Projection (world units are ground pixels, x right, y toward the viewer,
// z up):  screen x = x * kx + y * sh,  screen y = y * ky - z * kz.
// ky / kz is the true top-down angle: angle = atan2(ky, kz).
//
// This module has no DOM dependency so the game and tests can share it.

export type V3 = [number, number, number];
export type Mat = (u: number, v: number, p: V3) => number;
export type Plane = { n: V3; c: number; mat: Mat; o: V3; u: V3; v: V3 };
export type Solid = {
  planes: Plane[];
  box: [number, number, number, number, number, number];
  layer: number;
  ground: boolean;
};
export type Rect = [number, number, number, number]; // x0, y0, x1, y1 (world)
export type Floor = { r: Rect; h: number };
export type Proj = { kx: number; ky: number; kz: number; sh: number };
export type Light = {
  dir: number; // degrees, the way shadows fall on the ground (0 = right, 90 = toward the viewer)
  len: number; // shadow length per unit of height
  ambient: number;
  sun: number;
  outline: number; // 0..1
  contact: number; // ground contact shadow 0..1
  contactW: number; // its width in world px
};
export type Built = {
  w: number;
  h: number;
  ox: number; // where the object's origin (0,0,0) falls in the image
  oy: number;
  layers: { sort: number; rgba: Uint8ClampedArray }[];
  shadow: Uint8ClampedArray; // alpha only, 0..255, one byte per pixel
  foot: Rect[]; // collision, world units relative to the origin
  floors: Floor[]; // walkable raised surfaces (porch deck, steps)
  height: number; // tallest point, world units
};

// ---------------------------------------------------------------------------
// Small vector helpers

export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
// Stable per-cell noise in 0..1.
export function h2(a: number, b: number) {
  let x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

// A half-space n.p <= c. u runs along the surface (left to right as seen
// from outside), v runs up it; o is where (u, v) = (0, 0).
export function plane(n0: V3, c0: number, mat: Mat, o?: V3, u0?: V3): Plane {
  const l = Math.hypot(n0[0], n0[1], n0[2]);
  const n: V3 = [n0[0] / l, n0[1] / l, n0[2] / l];
  const c = c0 / l;
  const u = u0 ?? (Math.abs(n[2]) > 0.95 ? [1, 0, 0] : unit([n[1], -n[0], 0]));
  const v = unit(cross(u, n));
  return { n, c, mat, o: o ?? [n[0] * c, n[1] * c, n[2] * c], u, v };
}

type Faces = {
  top?: Mat;
  front?: Mat;
  side?: Mat;
  back?: Mat;
  bottom?: Mat;
};
export const plain =
  (c: number): Mat =>
  () =>
    c;

export function box(
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  m: Faces,
  layer = 0,
  extra: Plane[] = [],
): Solid {
  const side = m.side ?? m.front ?? plain(0x888888);
  return {
    planes: [
      plane([0, 1, 0], y1, m.front ?? side, [x0, y1, z0]),
      plane([1, 0, 0], x1, side, [x1, y1, z0]),
      plane([-1, 0, 0], -x0, side, [x0, y0, z0]),
      plane([0, -1, 0], -y0, m.back ?? side, [x1, y0, z0]),
      plane([0, 0, 1], z1, m.top ?? side, [x0, y1, z1]),
      plane([0, 0, -1], -z0, m.bottom ?? side, [x0, y0, z0]),
      ...extra,
    ],
    box: [x0, y0, z0, x1, y1, z1],
    layer,
    ground: z0 <= 0.01,
  };
}

// An n-sided upright prism, optionally flaring out with height (k > 0).
export function prism(
  cx: number,
  cy: number,
  r: number,
  z0: number,
  z1: number,
  n: number,
  side: Mat,
  top: Mat,
  k = 0,
  layer = 0,
): Solid {
  const planes: Plane[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const nx = Math.cos(a),
      ny = Math.sin(a);
    // nx (x - cx) + ny (y - cy) - k (z - z0) <= r
    planes.push(
      plane([nx, ny, -k], r + nx * cx + ny * cy - k * z0, side, [cx, cy, z0]),
    );
  }
  planes.push(plane([0, 0, 1], z1, top, [cx - r, cy, z1]));
  planes.push(plane([0, 0, -1], -z0, side));
  const R = r + Math.max(0, k * (z1 - z0));
  return {
    planes,
    box: [cx - R, cy - R, z0, cx + R, cy + R, z1],
    layer,
    ground: z0 <= 0.01,
  };
}

// ---------------------------------------------------------------------------
// Colour helpers

const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
export function mix(a: number, b: number, t: number) {
  const A = rgb(a),
    B = rgb(b);
  return (
    (Math.round(A[0] + (B[0] - A[0]) * t) << 16) |
    (Math.round(A[1] + (B[1] - A[1]) * t) << 8) |
    Math.round(A[2] + (B[2] - A[2]) * t)
  );
}
export function scale(c: number, f: number) {
  const A = rgb(c);
  const q = (x: number) => Math.max(0, Math.min(255, Math.round(x * f)));
  return (q(A[0]) << 16) | (q(A[1]) << 8) | q(A[2]);
}

// ---------------------------------------------------------------------------
// Materials. Each returns a colour for a point (u, v) on its surface.

export type Tone = { base: number; light: number; dark: number; line: number };
export const ROOFS: Record<string, Tone> = {
  red: { base: 0xb2503a, light: 0xcf6a48, dark: 0x8f3b2e, line: 0x5f2427 },
  slate: { base: 0x5c6a7e, light: 0x76869b, dark: 0x485569, line: 0x2c3444 },
  brown: { base: 0x8d5a3b, light: 0xa8714a, dark: 0x6e432f, line: 0x43271f },
  green: { base: 0x4f7a4f, light: 0x669463, dark: 0x3d613f, line: 0x253b2a },
  teal: { base: 0x3a9673, light: 0x58b48d, dark: 0x2b7559, line: 0x18443a },
};
const WOOD: Tone = {
  base: 0xd59a5c,
  light: 0xe6b173,
  dark: 0xbc8049,
  line: 0x8a5532,
};
const HONEY: Tone = {
  base: 0xdcb065,
  light: 0xefca84,
  dark: 0xbf914c,
  line: 0x80592f,
};
const COBBLE: Tone = {
  base: 0x8f8f8c,
  light: 0xb1b0aa,
  dark: 0x6f6f6e,
  line: 0x3f3d42,
};
const WALL_STONE: Tone = {
  base: 0x847e74,
  light: 0xa29b8e,
  dark: 0x67625a,
  line: 0x38343a,
};
const CHIMNEY: Tone = {
  base: 0x7c7f88,
  light: 0x979aa2,
  dark: 0x60636c,
  line: 0x3c3e46,
};
const WOOD_GREY: Tone = {
  base: 0xa99379,
  light: 0xbca88d,
  dark: 0x8f7a63,
  line: 0x5e4c3e,
};
// Door and shutter paint: [main, dark].
export const ACCENTS: Record<string, [number, number]> = {
  red: [0x9b4632, 0x7a3427],
  green: [0x4f9468, 0x336b49],
  sage: [0x9cbf92, 0x5f8a5c],
  wood: [0xc68b4f, 0x95602f],
  dark: [0x6c4631, 0x4a2e20],
  blue: [0x4f7fa8, 0x355d80],
};
const WALL_TONES: Record<string, Tone> = {};
const STONE: Tone = {
  base: 0x9d978a,
  light: 0xb8b2a3,
  dark: 0x7f796e,
  line: 0x57524b,
};
const FOUND: Tone = {
  base: 0x8a8d96,
  light: 0xa2a5ad,
  dark: 0x6e717b,
  line: 0x4a4c56,
};
const DECK: Tone = {
  base: 0xae7744,
  light: 0xc28b53,
  dark: 0x956236,
  line: 0x5f3a22,
};
Object.assign(WALL_TONES, { wood: WOOD, honey: HONEY, grey: WOOD_GREY });
const TRIM = 0x6b3a2a,
  TRIM_LIGHT = 0x8a4c34,
  CREAM = 0xf0dcae,
  CREAM_DARK = 0xc9b083,
  GLASS = 0x6fa9c6,
  GLASS_LIGHT = 0xa6d6e6,
  GLASS_HI = 0xe8f7fb,
  DOOR = 0x9b4632,
  DOOR_RED = DOOR,
  DOOR_RED_DARK = 0x7a3427,
  BRASS = 0xf2c75c,
  OUTLINE = 0x2a1b1e,
  IRON = 0x4b4a55,
  SOIL = 0x5a3d2c,
  LEAF = 0x4f9a4a,
  LEAF_LIGHT = 0x76bb5c,
  LEAF_DARK = 0x356f3a,
  RED_FLAG = 0xd2463a;

export function shingles(t: Tone, row: number, tab: number): Mat {
  return (u, v) => {
    const k = Math.floor(v / row),
      f = v - k * row;
    const off = (k & 1) * tab * 0.5 + h2(k, 3) * 2;
    const j = Math.floor((u + off) / tab),
      g = u + off - j * tab;
    const r = h2(k * 7 + 1, j);
    if (f > row - 1) return t.line; // shadow under the next course's lip
    if (g < 1 && f < row - 1.6) return t.dark; // gap between tabs
    if (f < 1) return r < 0.55 ? t.light : t.base; // the lit lip
    const c = r < 0.16 ? t.dark : r > 0.86 ? t.light : t.base;
    // Alternate courses differ slightly, as laid tiles do.
    return k & 1 ? mix(c, t.dark, 0.22) : c;
  };
}
function ridgeTiles(t: Tone): Mat {
  return (u) => {
    const g = ((u % 5) + 5) % 5;
    return g < 1 ? t.line : g < 2 ? t.light : t.dark;
  };
}
export function planks(t: Tone, bw: number, vertical = true): Mat {
  return (u, v) => {
    const a = vertical ? u : v,
      b = vertical ? v : u;
    const i = Math.floor(a / bw),
      g = a - i * bw;
    if (g < 1) return t.line;
    const r = h2(i, 11);
    let c = r < 0.3 ? t.dark : r > 0.8 ? t.light : t.base;
    if (g < 2 && vertical) c = mix(c, t.light, 0.35); // the lit edge of each board
    if (h2(i * 13 + 5, Math.floor(b / 3)) < 0.05) c = mix(c, t.line, 0.45); // knots and grain
    return c;
  };
}
// Horizontal lap siding: each board shades its lower edge.
function siding(t: Tone, bh: number): Mat {
  return (u, v) => {
    const i = Math.floor(v / bh),
      f = v - i * bh;
    if (f < 1) return t.line;
    const r = h2(i, Math.floor(u / 23));
    let c = r < 0.3 ? t.dark : r > 0.82 ? t.light : t.base;
    if (f > bh - 1.2) c = mix(c, t.light, 0.4);
    if (h2(i * 5 + 3, Math.floor(u / 2)) < 0.03) c = mix(c, t.line, 0.4);
    return c;
  };
}
// Round logs laid flat: lit on top, shaded underneath, dark seams.
function logs(t: Tone, bh: number): Mat {
  return (u, v) => {
    const i = Math.floor(v / bh),
      f = (v - i * bh) / bh;
    if (f < 0.12) return t.line;
    const r = h2(i, Math.floor(u / 31));
    let c = r < 0.25 ? t.dark : r > 0.85 ? t.light : t.base;
    if (f > 0.72) c = mix(c, t.light, 0.45);
    else if (f < 0.32) c = mix(c, t.dark, 0.4);
    if (h2(i * 9 + 1, Math.floor(u / 2)) < 0.025) c = mix(c, t.line, 0.5);
    return c;
  };
}
// Large rounded field stones in mortar (cells of a jittered grid).
function cobbles(t: Tone, size: number): Mat {
  return (u, v) => {
    const gx = Math.floor(u / size),
      gy = Math.floor(v / (size * 0.8));
    let d1 = 1e9,
      d2 = 1e9,
      id = 0,
      cy = 0;
    for (let j = gy - 1; j <= gy + 1; j++)
      for (let i = gx - 1; i <= gx + 1; i++) {
        const px = (i + 0.2 + h2(i, j * 3 + 1) * 0.6) * size,
          py = (j + 0.2 + h2(i * 5, j + 7) * 0.6) * size * 0.8;
        const d = Math.hypot((u - px) / 1.15, v - py);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          id = i * 131 + j;
          cy = v - py;
        } else if (d < d2) d2 = d;
      }
    if (d2 - d1 < 1.1) return t.line;
    const r = h2(id, 3);
    let c = r < 0.3 ? t.dark : r > 0.75 ? t.light : t.base;
    if (cy > size * 0.18) c = mix(c, t.light, 0.35);
    else if (cy < -size * 0.22) c = mix(c, t.dark, 0.35);
    return c;
  };
}
// Stacked firewood seen end-on, under a dark gap at the top of the bay.
function firewood(h: number): Mat {
  return (u, v) => {
    if (v > h) return 0x3a2a22;
    const r = 2.4,
      row = Math.floor(v / (r * 1.75));
    const off = row & 1 ? r : 0;
    const cx = (Math.floor((u + off) / (r * 2)) + 0.5) * r * 2 - off,
      cy = (row + 0.5) * r * 1.75;
    const d = Math.hypot(u - cx, v - cy);
    if (d > r) return 0x5a3826;
    const k = h2(Math.floor(cx), row);
    if (d > r - 0.8) return k < 0.5 ? 0x8a5a36 : 0x7a4c2e;
    return d < r * 0.35 ? 0xb07a48 : k < 0.3 ? 0xd9a86b : 0xc89558;
  };
}
export function stones(t: Tone, ch = 5): Mat {
  return (u, v) => {
    const k = Math.floor(v / ch),
      f = v - k * ch;
    const w = 6 + Math.floor(h2(k, 1) * 5);
    const off = h2(k, 2) * w;
    const j = Math.floor((u + off) / w),
      g = u + off - j * w;
    if (f < 1 || g < 1) return t.line;
    const r = h2(k * 31 + j, 5);
    let c = r < 0.25 ? t.dark : r > 0.78 ? t.light : t.base;
    if (f > ch - 1.6) c = mix(c, t.light, 0.45);
    else if (f < 2) c = mix(c, t.dark, 0.35);
    return c;
  };
}
function deckTop(t: Tone): Mat {
  return (u, v) => {
    const i = Math.floor(v / 4),
      f = v - i * 4;
    if (f < 1) return t.line;
    const seg = Math.floor((u + h2(i, 9) * 30) / 26),
      g = u + h2(i, 9) * 30 - seg * 26;
    if (g < 1) return t.line;
    const r = h2(i, seg);
    return r < 0.3 ? t.dark : r > 0.8 ? t.light : t.base;
  };
}

// Openings drawn on a wall in its own (u, v) frame.
type Opening = {
  u: number;
  v: number;
  w: number;
  h: number;
  kind: 'window' | 'door' | 'round';
  shutters?: boolean;
  paint?: [number, number]; // door or shutter paint
};
function opening(o: Opening, a: number, b: number): number {
  const { w, h } = o;
  if (o.kind === 'round') {
    const cx = w / 2,
      cy = h / 2,
      d = Math.hypot(a - cx, b - cy),
      r = w / 2;
    if (d > r) return -1;
    if (d > r - 1) return TRIM;
    if (d > r - 2) return CREAM;
    if (Math.abs(a - cx) < 0.5 || Math.abs(b - cy) < 0.5) return CREAM;
    return a + (h - b) < w * 0.7 ? GLASS_LIGHT : GLASS;
  }
  if (o.kind === 'window') {
    if (b < 0) {
      if (b >= -1.2 && a >= -1.5 && a <= w + 1.5) return CREAM;
      if (b >= -2.2 && a >= -1.5 && a <= w + 1.5) return CREAM_DARK;
      return -1;
    }
    if (o.shutters && b < h && ((a >= -4 && a < 0) || (a > w && a <= w + 4))) {
      const s = a < 0 ? a + 4 : a - w;
      const [main, dark] = o.paint ?? [DOOR, TRIM];
      if (s < 0.8 || s > 3.2 || b < 0.8 || b > h - 0.8) return dark;
      return Math.floor(b) % 3 === 0 ? mix(main, 0xffffff, 0.18) : main;
    }
    if (a < 0 || a > w || b > h) return -1;
    if (a < 1 || a > w - 1 || b > h - 1) return TRIM;
    if (a < 2 || a > w - 2 || b < 1.2 || b > h - 2) return CREAM;
    if (Math.abs(a - w / 2) < 0.6 || Math.abs(b - h / 2) < 0.5) return CREAM;
    const d = (a + (h - b) * 0.9) % 9;
    if (d < 1.4 && b > h * 0.35) return GLASS_HI;
    return b > h * 0.55 ? GLASS_LIGHT : GLASS;
  }
  // Door: frame, two boards, two panels, a small light and a knob.
  const [DP, DPD] = o.paint ?? [DOOR_RED, DOOR_RED_DARK];
  if (a < -1 || a > w + 1 || b > h + 1 || b < 0) return -1;
  if (a < 0 || a > w || b > h) return TRIM;
  if (a < 1 || a > w - 1 || b > h - 1) return CREAM_DARK;
  const lightTop = h - 3,
    lightBot = h - 3 - Math.max(3, Math.round(h * 0.18));
  if (b < lightTop && b > lightBot && a > 2.5 && a < w - 2.5)
    return b > (lightTop + lightBot) / 2 ? GLASS_LIGHT : GLASS;
  if (Math.abs(a - (w - 3)) < 0.6 && Math.abs(b - h * 0.45) < 0.6) return BRASS;
  const panel =
    a > 2.5 &&
    a < w - 2.5 &&
    ((b > 2.5 && b < h * 0.42) || (b > h * 0.5 && b < lightBot - 1.5));
  if (panel) {
    const edge =
      a < 3.5 ||
      b < 3.5 ||
      (b > h * 0.5 && b < h * 0.5 + 1) ||
      b > lightBot - 2.5;
    return edge ? DPD : DP;
  }
  return Math.floor(a) === Math.floor(w / 2) ? DPD : mix(DP, 0xffffff, 0.06);
}
function withOpenings(base: Mat, list: Opening[]): Mat {
  return (u, v, p) => {
    for (const o of list) {
      const c = opening(o, u - o.u, v - o.v);
      if (c >= 0) return c;
    }
    return base(u, v, p);
  };
}

// ---------------------------------------------------------------------------
// Parameters

export type BuildingParams = {
  width: number;
  depth: number;
  wallH: number;
  ridgeAxis: number; // 0 = ridge runs left-right, 1 = runs front-back (gable faces you)
  rise: number; // ridge height above the wall top
  ridgePos: number; // 0..1, where the ridge sits across the roof
  backDrop: number; // how much lower the second slope's eave is (saltbox)
  hip: number; // 0 = straight gable ends, 1 = full hip
  eaveFront: number;
  eaveSide: number;
  eaveBack: number;
  eaveThick: number;
  course: number; // roof course length along the slope
  top: number; // this building's own depth multiplier (1 = the shared view)
  tall: number; // its own height multiplier
  door: number; // door size multiplier
  window: number; // window size multiplier
  doorX: number; // 0..1 along the front wall
  windows: number; // front windows
  shutters: number; // 0 / 1
  gableWin: number; // 0 / 1: a window in the gable (front-gable roofs)
  porchDepth: number;
  porchWidth: number;
  porchRoof: number; // 0 none, 1 lean-to, 2 small gable
  deckH: number;
  steps: number;
  stepRun: number;
  chimX: number; // 0..1 across the house, < 0 = no chimney
  chimY: number; // 0..1 from front to back
  chimH: number; // above the roof where it stands
  chimW: number;
  annex: number; // 0 none, 1 shed on the left, 2 on the right
  annexW: number;
  annexH: number;
  annexD: number; // shed depth as a share of the house depth
  annexOpen: number; // 0 walled shed, 1 open woodshed full of firewood
  porchAlign: number; // 0 centred on the door, 1 along the whole front
  winShape: number; // 0 square front windows, 1 round
  style: number; // 0 timber, 1 stone
  siding: number; // timber: 0 vertical boards, 1 lap siding, 2 logs; stone: 0 blocks, 1 field stones
  wallTone: string; // timber colour: wood, honey, grey
  doorColor: string; // key of ACCENTS
  shutterColor: string; // key of ACCENTS
  roof: string; // key of ROOFS
  contact: number; // ground contact shadow strength
  scale: number;
};

export type PropParams = {
  w: number;
  h: number;
  d: number;
  top: number;
  tall: number;
  anchor: number;
  shadow: number;
  scale: number;
  extra: number; // per-kind: tree trunk length, fence spacing...
};

export type ViewParams = {
  kx: number;
  ky: number;
  kz: number;
  sh: number;
  angleLink: number; // 0 = the angle changes kz (wall height), 1 = changes ky
  zoom: number;
  intZoom: number; // 1 = whole-number zoom only
  follow: number;
  charScale: number;
  buildScale: number;
  propTop: number;
  propTall: number;
  sunDir: number;
  sunLen: number;
  shadow: number;
  ambient: number;
  sun: number;
  outline: number;
  contactW: number;
};

export type LabParams = {
  version: 1;
  name: string;
  view: ViewParams;
  house: BuildingParams;
  stone: BuildingParams;
  cabin: BuildingParams;
  props: Record<PropKind, PropParams>;
  // The art round (src/viewlab/art): drawing scheme and style, and the
  // three newly designed buildings. Filled in by the lab (art/params.ts).
  art?: Record<string, unknown>;
  kit?: Record<string, Record<string, unknown>>;
};
export const BUILDINGS = ['house', 'stone', 'cabin'] as const;
export type BuildingKey = (typeof BUILDINGS)[number];

export const PROP_KINDS = [
  'player',
  'pet',
  'reeva',
  'tree',
  'bush',
  'fence',
  'mailbox',
  'barrel',
  'crate',
  'table',
  'chair',
  'pot',
  'stairs',
  'stonewall',
  'crop',
  'bridgeWood',
  'bridgeStone',
] as const;
export type PropKind = (typeof PROP_KINDS)[number];

export const angleOf = (v: { ky: number; kz: number }) =>
  (Math.atan2(v.ky, v.kz) * 180) / Math.PI;

// ---------------------------------------------------------------------------
// The renderer

export function project(p: V3, q: Proj): [number, number] {
  return [p[0] * q.kx + p[1] * q.sh, p[1] * q.ky - p[2] * q.kz];
}

export function hit(
  solids: Solid[],
  o: V3,
  d: V3,
  skip: number,
  eps: number,
): { t: number; s: number; k: number } | null {
  let best: { t: number; s: number; k: number } | null = null;
  for (let s = 0; s < solids.length; s++) {
    if (s === skip) continue;
    const P = solids[s].planes;
    let t0 = -Infinity,
      t1 = Infinity,
      k = -1,
      miss = false;
    for (let i = 0; i < P.length; i++) {
      const n = P[i].n;
      const dn = n[0] * d[0] + n[1] * d[1] + n[2] * d[2];
      const num = P[i].c - (n[0] * o[0] + n[1] * o[1] + n[2] * o[2]);
      if (Math.abs(dn) < 1e-9) {
        if (num < 0) {
          miss = true;
          break;
        }
        continue;
      }
      const t = num / dn;
      if (dn < 0) {
        if (t > t0) {
          t0 = t;
          k = i;
        }
      } else if (t < t1) t1 = t;
      if (t0 > t1) {
        miss = true;
        break;
      }
    }
    if (miss || t1 < eps) continue;
    const t = Math.max(t0, eps);
    if (!best || t < best.t) best = { t, s, k };
  }
  return best;
}

export function render(
  solids: Solid[],
  q0: Proj,
  light: Light,
  extra: { foot: Rect[]; floors: Floor[]; sorts: number[] },
): Built {
  const q: Proj = {
    kx: Math.max(0.2, q0.kx),
    ky: Math.max(0.05, q0.ky),
    kz: Math.max(0.05, q0.kz),
    sh: q0.sh,
  };
  const a = (light.dir * Math.PI) / 180;
  const sx = Math.cos(a) * light.len,
    sy = Math.sin(a) * light.len;
  const toSun: V3 = [-sx, -sy, 1];
  const S = unit(toSun);
  // Image bounds: every solid's corners and their shadows on the ground.
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity,
    top = 0;
  const grow = (p: V3) => {
    const [X, Y] = project(p, q);
    x0 = Math.min(x0, X);
    y0 = Math.min(y0, Y);
    x1 = Math.max(x1, X);
    y1 = Math.max(y1, Y);
  };
  for (const s of solids) {
    const [a0, b0, c0, a1, b1, c1] = s.box;
    top = Math.max(top, c1);
    for (const X of [a0, a1])
      for (const Y of [b0, b1])
        for (const Z of [c0, c1]) {
          grow([X, Y, Z]);
          grow([X + Z * sx, Y + Z * sy, 0]);
        }
  }
  const m = Math.ceil(light.contactW) + 3;
  const ox = Math.ceil(-x0) + m,
    oy = Math.ceil(-y0) + m;
  const w = Math.ceil(x1 - x0) + 2 * m,
    h = Math.ceil(y1 - y0) + 2 * m;
  const N = w * h;
  const col = new Int32Array(N).fill(-1);
  const id = new Int32Array(N).fill(-1);
  const depth = new Float32Array(N);
  const lay = new Int8Array(N);
  const sha = new Uint8ClampedArray(N);
  // Ray direction: the direction that projects to a single point.
  const dc: V3 = [-q.sh / q.kx, 1, q.ky / q.kz];
  const T = 600;
  const dir: V3 = [-dc[0], -dc[1], -dc[2]];
  // Screen boxes per solid, to skip most ray tests.
  const sbox = solids.map((s) => {
    let a0 = Infinity,
      b0 = Infinity,
      a1 = -Infinity,
      b1 = -Infinity;
    const [p0, q0_, r0, p1, q1, r1] = s.box;
    for (const X of [p0, p1])
      for (const Y of [q0_, q1])
        for (const Z of [r0, r1]) {
          const [A, B] = project([X, Y, Z], q);
          a0 = Math.min(a0, A);
          b0 = Math.min(b0, B);
          a1 = Math.max(a1, A);
          b1 = Math.max(b1, B);
        }
    return [a0 + ox - 1, b0 + oy - 1, a1 + ox + 1, b1 + oy + 1];
  });
  const grounded = solids.filter((s) => s.ground).map((s) => s.box);
  const brightness = new Map<string, number>();
  for (let py = 0; py < h; py++)
    for (let px = 0; px < w; px++) {
      const X = px + 0.5 - ox,
        Y = py + 0.5 - oy;
      const gy = Y / q.ky,
        gx = (X - gy * q.sh) / q.kx;
      const i = py * w + px;
      const near: Solid[] = [];
      const map: number[] = [];
      for (let s = 0; s < solids.length; s++) {
        const b = sbox[s];
        if (
          px + 0.5 >= b[0] &&
          px + 0.5 <= b[2] &&
          py + 0.5 >= b[1] &&
          py + 0.5 <= b[3]
        ) {
          near.push(solids[s]);
          map.push(s);
        }
      }
      const o: V3 = [gx + T * dc[0], gy + T * dc[1], T * dc[2]];
      const r = near.length ? hit(near, o, dir, -1, -Infinity) : null;
      if (r) {
        const s = map[r.s],
          P = solids[s].planes[r.k];
        const p: V3 = [
          o[0] + dir[0] * r.t,
          o[1] + dir[1] * r.t,
          o[2] + dir[2] * r.t,
        ];
        const rel: V3 = [p[0] - P.o[0], p[1] - P.o[1], p[2] - P.o[2]];
        const base = P.mat(dot(rel, P.u), dot(rel, P.v), p);
        const diff = Math.max(0, dot(P.n, S));
        const lit =
          diff > 0 &&
          !hit(
            solids,
            [p[0] + P.n[0] * 0.02, p[1] + P.n[1] * 0.02, p[2] + P.n[2] * 0.02],
            toSun,
            s,
            1e-3,
          );
        // Quantised so one face never shows a gradient.
        const key = s + ':' + r.k + ':' + (lit ? 1 : 0);
        let f = brightness.get(key);
        if (f === undefined) {
          f =
            Math.round((light.ambient + light.sun * (lit ? diff : 0)) * 32) /
            32;
          brightness.set(key, f);
        }
        col[i] = scale(base, f);
        id[i] = s * 64 + r.k;
        depth[i] = r.t;
        lay[i] = solids[s].layer;
      } else {
        // Ground: cast shadow, then a soft contact band round the footprint.
        let al = 0;
        if (light.len > 0 && hit(solids, [gx, gy, 0.01], toSun, -1, 1e-3))
          al = 255;
        else if (light.contact > 0) {
          let dmin = Infinity;
          for (const b of grounded) {
            const dx = Math.max(b[0] - gx, 0, gx - b[3]),
              dy = Math.max(b[1] - gy, 0, gy - b[4]);
            dmin = Math.min(dmin, Math.hypot(dx, dy));
          }
          if (dmin < light.contactW)
            al = Math.round(
              255 * light.contact * (1 - dmin / light.contactW) * 0.8,
            );
        }
        sha[i] = al;
      }
    }
  // Outlines: the object's silhouette, then edges where a nearer surface
  // overlaps a farther one, then softer creases between faces of one solid.
  const out = new Int32Array(col);
  const nb = [-1, 1, -w, w];
  for (let py = 1; py < h - 1; py++)
    for (let px = 1; px < w - 1; px++) {
      const i = py * w + px;
      if (col[i] < 0) continue;
      let edge = 0;
      for (const d of nb) {
        const j = i + d;
        if (col[j] < 0) {
          edge = 3;
          break;
        }
        if (id[j] !== id[i]) {
          if (depth[j] < depth[i] - 0.75) edge = Math.max(edge, 2);
          else if (id[j] < id[i] && Math.abs(depth[j] - depth[i]) <= 0.75)
            edge = Math.max(edge, id[j] >> 6 === id[i] >> 6 ? 1 : 2);
        }
      }
      if (edge === 3) out[i] = mix(col[i], OUTLINE, 0.25 + 0.6 * light.outline);
      else if (edge === 2)
        out[i] = mix(col[i], OUTLINE, 0.12 + 0.3 * light.outline);
      else if (edge === 1) out[i] = scale(col[i], 1 - 0.1 * light.outline);
    }
  const layers = extra.sorts.map((sort, L) => {
    const rgba = new Uint8ClampedArray(N * 4);
    for (let i = 0; i < N; i++) {
      if (out[i] < 0 || lay[i] !== L) continue;
      rgba[i * 4] = (out[i] >> 16) & 255;
      rgba[i * 4 + 1] = (out[i] >> 8) & 255;
      rgba[i * 4 + 2] = out[i] & 255;
      rgba[i * 4 + 3] = 255;
    }
    return { sort, rgba };
  });
  return {
    w,
    h,
    ox,
    oy,
    layers,
    shadow: sha,
    foot: extra.foot,
    floors: extra.floors,
    height: top,
  };
}

// ---------------------------------------------------------------------------
// Builders

export type Out = {
  solids: Solid[];
  foot: Rect[];
  floors: Floor[];
  sorts: number[];
};

export function slab(
  P: { n: V3; c: number }, // top: n.p <= c, with n[2] = 1 before normalising
  others: { n: V3; c: number }[],
  t: number,
  rect: [number, number, number, number],
  top: Mat,
  edge: Mat,
  layer: number,
  o: V3,
  u: V3 | undefined,
  zmax: number,
): Solid {
  const [xl, yb, xr, yf] = rect;
  const planes: Plane[] = [
    plane(P.n, P.c, top, o, u),
    plane([-P.n[0], -P.n[1], -P.n[2]], -(P.c - t), edge),
    plane([1, 0, 0], xr, edge, [xr, yf, 0]),
    plane([-1, 0, 0], -xl, edge, [xl, yb, 0]),
    plane([0, 1, 0], yf, edge, [xl, yf, 0]),
    plane([0, -1, 0], -yb, edge, [xr, yb, 0]),
  ];
  // Only where this plane is the lowest of the roof.
  for (const Q of others) {
    const a = Q.n[0] - P.n[0],
      b = Q.n[1] - P.n[1];
    if (Math.abs(a) + Math.abs(b) < 1e-9) continue;
    // P.c - P.n.(x,y) <= Q.c - Q.n.(x,y)  <=>  (Q.n - P.n).(x,y) <= Q.c - P.c
    planes.push(plane([a, b, 0], Q.c - P.c, top));
  }
  return { planes, box: [xl, yb, 0, xr, yf, zmax], layer, ground: false };
}

// Height of the plane n.p <= c (n[2] = 1) at (x, y).
export const zAt = (P: { n: V3; c: number }, x: number, y: number) =>
  P.c - P.n[0] * x - P.n[1] * y;

export function building(b: BuildingParams, global: number): Out {
  const s = b.scale * global;
  const W = b.width * s,
    D = b.depth * s,
    H = b.wallH * s,
    R = Math.max(1, b.rise * s),
    t = Math.max(0.8, b.eaveThick * s);
  const ef = b.eaveFront * s,
    es = b.eaveSide * s,
    eb = b.eaveBack * s,
    bd = b.backDrop * s;
  const x0 = -W / 2,
    x1 = W / 2,
    y0 = -D,
    y1 = 0;
  const xl = x0 - es,
    xr = x1 + es,
    yb = y0 - eb,
    yf = y1 + ef;
  const roofTone = ROOFS[b.roof] ?? ROOFS.red;
  const row = Math.max(2, b.course * s);
  const stone = b.style === 1;
  const wallTone = stone ? STONE : (WALL_TONES[b.wallTone] ?? WOOD);
  const wallMat = stone
    ? b.siding === 1
      ? cobbles(COBBLE, 8 * s)
      : stones(STONE, 5 * s)
    : b.siding === 2
      ? logs(wallTone, 5 * s)
      : b.siding === 1
        ? siding(wallTone, 4 * s)
        : planks(wallTone, 4 * s);
  const doorPaint = ACCENTS[b.doorColor] ?? ACCENTS.red;
  const shutterPaint = ACCENTS[b.shutterColor] ?? ACCENTS.red;
  const fasc: Mat = (u, v) => (v > t - 1 ? TRIM_LIGHT : TRIM);
  const solids: Solid[] = [];
  const top = H + t;
  // Roof planes as z <= c - n.(x, y).
  const roof: { n: V3; c: number; o: V3; u: V3 }[] = [];
  const hipZ = (run: number, sl: number) =>
    top + (1 - b.hip) * (R + run * sl + 2);
  if (b.ridgeAxis === 0) {
    const runF = Math.max(2, D * b.ridgePos),
      runB = Math.max(2, D - runF);
    const sf = R / runF,
      sb = (R + bd) / runB;
    roof.push({
      n: [0, sf, 1],
      c: top + sf * y1,
      o: [xl, yf, 0],
      u: [1, 0, 0],
    });
    roof.push({
      n: [0, -sb, 1],
      c: top - bd - sb * y0,
      o: [xr, yb, 0],
      u: [-1, 0, 0],
    });
    const zh = hipZ(es, sf);
    roof.push({
      n: [sf, 0, 1],
      c: zh + sf * x1,
      o: [xr, yf, 0],
      u: [0, -1, 0],
    });
    roof.push({
      n: [-sf, 0, 1],
      c: zh - sf * x0,
      o: [xl, yb, 0],
      u: [0, 1, 0],
    });
  } else {
    const runL = Math.max(2, W * b.ridgePos),
      runR = Math.max(2, W - runL);
    const sl = R / runL,
      sr = (R + bd) / runR;
    roof.push({
      n: [-sl, 0, 1],
      c: top - sl * x0,
      o: [xl, yb, 0],
      u: [0, 1, 0],
    });
    roof.push({
      n: [sr, 0, 1],
      c: top - bd + sr * x1,
      o: [xr, yf, 0],
      u: [0, -1, 0],
    });
    const zh = hipZ(ef, sl);
    roof.push({ n: [0, sl, 1], c: zh + sl * y1, o: [xl, yf, 0], u: [1, 0, 0] });
    roof.push({
      n: [0, -sl, 1],
      c: zh - sl * y0,
      o: [xr, yb, 0],
      u: [-1, 0, 0],
    });
  }
  // Shift each texture origin onto its plane at the eave.
  for (const P of roof) P.o = [P.o[0], P.o[1], zAt(P, P.o[0], P.o[1])];
  const peak = top + R + 2;
  const shingle = shingles(roofTone, row, Math.max(3, 6 * s));
  roof.forEach((P, i) =>
    solids.push(
      slab(
        P,
        roof.filter((_, j) => j !== i),
        t,
        [xl, yb, xr, yf],
        shingle,
        fasc,
        0,
        P.o,
        P.u,
        peak,
      ),
    ),
  );
  // Ridge cap: a raised strip that follows the roof's top line.
  {
    const cap = 1.4 * s,
      cw = 1.6 * s;
    const planes: Plane[] = roof.map((P) =>
      plane(P.n, P.c + cap, ridgeTiles(roofTone), [xl, yf, 0], P.u),
    );
    const ridge = b.ridgeAxis === 0 ? y1 - D * b.ridgePos : x0 + W * b.ridgePos;
    const axisN: V3 = b.ridgeAxis === 0 ? [0, 1, 0] : [1, 0, 0];
    planes.push(plane(axisN, ridge + cw, ridgeTiles(roofTone)));
    planes.push(
      plane([-axisN[0], -axisN[1], 0], -(ridge - cw), ridgeTiles(roofTone)),
    );
    planes.push(plane([0, 0, -1], -(top + R - 1.5 * s), ridgeTiles(roofTone)));
    planes.push(plane([1, 0, 0], xr, ridgeTiles(roofTone)));
    planes.push(plane([-1, 0, 0], -xl, ridgeTiles(roofTone)));
    planes.push(plane([0, 1, 0], yf, ridgeTiles(roofTone)));
    planes.push(plane([0, -1, 0], -yb, ridgeTiles(roofTone)));
    solids.push({
      planes,
      box: [xl, yb, top, xr, yf, peak + cap],
      layer: 0,
      ground: false,
    });
  }
  // Walls, cut by the underside of the roof so gables follow the slopes.
  const fh = 4 * s;
  const doorW = 11 * b.door * s,
    doorH = 20 * b.door * s;
  const porch = b.porchDepth > 0;
  const pd = porch ? b.porchDepth * s : 0;
  const dh = porch ? b.deckH * s : 0;
  const doorU = W * b.doorX;
  const openings: Opening[] = [
    {
      u: doorU - doorW / 2,
      v: Math.max(dh, fh - 1),
      w: doorW,
      h: doorH,
      kind: 'door',
      paint: doorPaint,
    },
  ];
  const winW = 10 * b.window * s,
    winH = 10 * b.window * s;
  const doorTop = Math.max(dh, fh - 1) + doorH;
  const winV = Math.max(fh + 3, doorTop - winH);
  const gap = 4 * s + (b.shutters ? 4 : 0);
  const spans: [number, number][] = [
    [3 * s + (b.shutters ? 4 : 0), doorU - doorW / 2 - gap],
    [doorU + doorW / 2 + gap, W - 3 * s - (b.shutters ? 4 : 0)],
  ];
  const lens = spans.map(([a, c]) => Math.max(0, c - a));
  const nL = Math.round((b.windows * lens[0]) / Math.max(1, lens[0] + lens[1]));
  const counts = [nL, b.windows - nL];
  spans.forEach(([a], k) => {
    const n = counts[k];
    if (n <= 0 || lens[k] < winW) return;
    const step = lens[k] / n;
    for (let i = 0; i < n; i++)
      openings.push({
        u: a + step * (i + 0.5) - winW / 2,
        v: winV,
        w: winW,
        h: winH,
        kind: b.winShape ? 'round' : 'window',
        shutters: !!b.shutters,
        paint: shutterPaint,
      });
  });
  if (b.gableWin && b.ridgeAxis === 1) {
    const g = 7 * b.window * s;
    openings.push({
      u: W * b.ridgePos - g / 2,
      v: top + R * 0.28,
      w: g,
      h: g,
      kind: 'round',
    });
  }
  const front = withOpenings(wallMat, openings);
  const under = roof.map((P) => plane(P.n, P.c - t, wallMat));
  solids.push(
    box(
      x0,
      y0,
      0,
      x1,
      y1,
      peak,
      { front, side: wallMat, top: plain(TRIM) },
      0,
      under,
    ),
  );
  // Foundation: a stone plinth one pixel proud of the walls.
  solids.push(
    box(x0 - 1, y0 - 1, 0, x1 + 1, y1 + 1, fh, {
      side: stones(FOUND, 3 * s),
      top: plain(FOUND.light),
    }),
  );
  const foot: Rect[] = [[x0, y0, x1, y1]];
  const floors: Floor[] = [];
  // Chimney.
  if (b.chimX >= 0) {
    const cw = b.chimW * s,
      cx = x0 + W * b.chimX,
      cy = y1 - D * b.chimY;
    const roofZ = Math.min(...roof.map((P) => zAt(P, cx, cy)));
    const zt = roofZ + b.chimH * s;
    const mat = stones(stone ? STONE : CHIMNEY, 3 * s);
    solids.push(
      box(cx - cw / 2, cy - cw / 2, 0, cx + cw / 2, cy + cw / 2, zt - 2.5 * s, {
        side: mat,
        top: plain(IRON),
      }),
    );
    solids.push(
      box(
        cx - cw / 2 - 1,
        cy - cw / 2 - 1,
        zt - 2 * s,
        cx + cw / 2 + 1,
        cy + cw / 2 + 1,
        zt,
        {
          side: (u, v) => (v < 0.9 ? FOUND.line : FOUND.base),
          top: (u, v) => {
            const a = u - 1,
              c = v - 1;
            const m = 1.8 * s;
            return a > m && a < cw - m && c > m && c < cw - m
              ? 0x3a3034
              : FOUND.dark;
          },
        },
      ),
    );
  }
  // Side shed (asymmetry): a lower box with a lean-to roof.
  if (b.annex) {
    const aw = b.annexW * s,
      ah = b.annexH * s,
      ad = D * Math.max(0.2, Math.min(1, b.annexD));
    const left = b.annex === 1;
    const ax0 = left ? x0 - aw : x1,
      ax1 = left ? x0 : x1 + aw;
    const ay0 = y1 - ad,
      ay1 = y1 - 2 * s;
    const k = (5 * s) / aw; // rises toward the main wall
    const P = left
      ? { n: [-k, 0, 1] as V3, c: ah + t - k * ax0 }
      : { n: [k, 0, 1] as V3, c: ah + t + k * ax1 };
    const rl = left ? ax0 - es : ax0,
      rr = left ? ax1 : ax1 + es;
    const shedWall = b.annexOpen
      ? firewood(Math.max(4, ah - 4 * s))
      : withOpenings(stone ? wallMat : planks(WOOD_GREY, 4 * s), [
          {
            u: aw / 2 - 4 * s,
            v: fh,
            w: 8 * s,
            h: 7 * s,
            kind: 'window',
            paint: shutterPaint,
          },
        ]);
    solids.push(
      box(
        ax0,
        ay0,
        0,
        ax1,
        ay1,
        peak,
        { front: shedWall, side: planks(WOOD_GREY, 4 * s) },
        0,
        [plane(P.n, P.c - t, wallMat)],
      ),
    );
    solids.push(
      slab(
        P,
        [],
        t,
        [rl, ay0 - eb * 0.5, rr, ay1 + ef * 0.8],
        shingle,
        fasc,
        0,
        [left ? rl : rr, ay1, zAt(P, left ? rl : rr, ay1)],
        undefined,
        ah + t + aw * k + 2,
      ),
    );
    foot.push([ax0, ay0, ax1, ay1]);
  }
  // Porch deck, steps, posts and porch roof.
  const sorts = [y1];
  if (porch) {
    const dx = x0 + doorU;
    const aw = b.annex ? b.annexW * s : 0;
    const full = b.porchAlign >= 1;
    const px0 = full
        ? x0 - (b.annex === 1 ? aw : 0)
        : dx - (b.porchWidth * s) / 2,
      px1 = full ? x1 + (b.annex === 2 ? aw : 0) : dx + (b.porchWidth * s) / 2;
    const pw = px1 - px0;
    const wood = stone ? STONE : DECK;
    const topMat = stone ? stones(STONE, 4 * s) : deckTop(wood);
    const sideMat = stone ? stones(STONE, 3 * s) : planks(wood, 3 * s);
    if (dh > 0) {
      solids.push(
        box(px0, y1 - 1, 0, px1, y1 + pd, dh, { top: topMat, side: sideMat }),
      );
      floors.push({ r: [px0, y1, px1, y1 + pd], h: dh });
    }
    const n = Math.max(0, Math.round(b.steps));
    const run = b.stepRun * s;
    const sw = Math.min(pw, doorW + 10 * s);
    for (let k = 1; k <= n && dh > 0; k++) {
      const z = (dh * k) / (n + 1);
      const ya = y1 + pd,
        yz = ya + (n - k + 1) * run;
      solids.push(
        box(
          dx - sw / 2,
          ya - 1,
          0,
          dx + sw / 2,
          yz,
          z,
          { top: topMat, side: sideMat },
          1,
        ),
      );
      floors.push({ r: [dx - sw / 2, yz - run, dx + sw / 2, yz], h: z });
    }
    sorts.push(y1 + pd);
    if (b.porchRoof) {
      const po = 3 * s;
      const za = Math.min(H - 2 * s, dh + doorH + 9 * s);
      const postH = (y: number, P: { n: V3; c: number }) =>
        zAt(P, (px0 + px1) / 2, y) - t;
      let P0: { n: V3; c: number } = { n: [0, 0, 1], c: za };
      let zmax: number;
      if (b.porchRoof === 1) {
        const k = (6 * s) / Math.max(4, pd);
        P0 = { n: [0, k, 1], c: za + t + k * y1 };
        zmax = za + t + 2;
        solids.push(
          slab(
            P0,
            [],
            t,
            [px0 - po, y1 - 1, px1 + po, y1 + pd + po],
            shingle,
            fasc,
            1,
            [px0 - po, y1 + pd + po, zAt(P0, 0, y1 + pd + po)],
            [1, 0, 0],
            zmax,
          ),
        );
      } else {
        const ze = za - 4 * s,
          k = (8 * s) / (pw / 2);
        const L = { n: [-k, 0, 1] as V3, c: ze + t - k * (px0 - po) };
        const Rr = { n: [k, 0, 1] as V3, c: ze + t + k * (px1 + po) };
        zmax = ze + t + k * (pw / 2 + po) + 2;
        // Reaches back until it meets the main roof.
        const back = y1 - 2 - (zmax - top) / Math.max(0.2, roof[0].n[1] || 1);
        const rect: [number, number, number, number] = [
          px0 - po,
          Math.min(y1 - 1, back),
          px1 + po,
          y1 + pd + po,
        ];
        solids.push(
          slab(
            L,
            [Rr],
            t,
            rect,
            shingle,
            fasc,
            1,
            [px0 - po, rect[3], zAt(L, px0 - po, 0)],
            [0, 1, 0],
            zmax,
          ),
        );
        solids.push(
          slab(
            Rr,
            [L],
            t,
            rect,
            shingle,
            fasc,
            1,
            [px1 + po, rect[1], zAt(Rr, px1 + po, 0)],
            [0, -1, 0],
            zmax,
          ),
        );
        // Pediment over the porch front.
        solids.push(
          box(
            px0,
            y1 + pd - 2 * s,
            ze - 3 * s,
            px1,
            y1 + pd - 0.5 * s,
            zmax,
            { front: wallMat, side: wallMat },
            1,
            [plane(L.n, L.c - t, wallMat), plane(Rr.n, Rr.c - t, wallMat)],
          ),
        );
        P0 = { n: [0, 0, 1], c: ze };
      }
      for (const x of [px0 + 1.5 * s, px1 - 1.5 * s]) {
        const z1 = b.porchRoof === 2 ? P0.c : postH(y1 + pd, P0);
        solids.push(
          box(
            x - 1.5 * s,
            y1 + pd - 3 * s,
            dh,
            x + 1.5 * s,
            y1 + pd,
            z1,
            {
              side: planks(stone ? WOOD : DECK, 3 * s),
              top: plain(TRIM),
            },
            1,
          ),
        );
        foot.push([x - 1.5 * s, y1 + pd - 3 * s, x + 1.5 * s, y1 + pd]);
      }
    }
  }
  return { solids, foot, floors, sorts };
}

// --- Props -----------------------------------------------------------------

function crate(p: PropParams, s: number): Out {
  const w = p.w * s,
    d = p.d * s,
    h = p.h * s;
  const face: Mat = (u, v) => {
    const fw = 1.6;
    if (u < fw || v < fw || u > w - fw || v > h - fw)
      return u < 1 || v < 1 ? DECK.line : DECK.dark;
    const i = Math.floor(v / 3);
    if (v - i * 3 < 1) return DECK.line;
    return h2(i, 2) < 0.4 ? DECK.base : DECK.light;
  };
  const topF: Mat = (u, v) => {
    if (u < 1.6 || v < 1.6 || u > w - 1.6 || v > d - 1.6) return DECK.dark;
    return Math.floor(u / 3) % 2 ? DECK.light : DECK.base;
  };
  return {
    solids: [
      box(-w / 2, -d, 0, w / 2, 0, h, { front: face, side: face, top: topF }),
    ],
    foot: [[-w / 2, -d, w / 2, 0]],
    floors: [],
    sorts: [0],
  };
}

function barrel(p: PropParams, s: number): Out {
  const r = (p.w / 2) * s,
    h = p.h * s,
    cy = -r;
  const staves: Mat = (_u, v, q) => {
    const ang = Math.atan2(q[1] - cy, q[0]);
    const a = ang * r;
    const i = Math.floor(a / 2.6);
    if (
      (v > 1.5 && v < 3) ||
      (v > h - 3.5 && v < h - 2) ||
      Math.abs(v - h / 2) < 0.8
    )
      return IRON;
    if (a - i * 2.6 < 0.8) return DECK.line;
    return h2(i, 4) < 0.5 ? DECK.base : DECK.light;
  };
  const lid: Mat = (_u, _v, q) => {
    const d = Math.hypot(q[0], q[1] - cy);
    if (d > r - 1) return IRON;
    return Math.floor(q[0] + 50) % 3 === 0 ? DECK.line : DECK.base;
  };
  return {
    solids: [prism(0, cy, r, 0, h, 12, staves, lid)],
    foot: [[-r, cy - r, r, 0]],
    floors: [],
    sorts: [0],
  };
}

function mailbox(p: PropParams, s: number): Out {
  const h = p.h * s,
    bw = p.w * s,
    bd = p.d * s;
  const post = planks(DECK, 2 * s);
  const bodyC = 0x3d6aa8,
    bodyD = 0x2e5187;
  const body: Mat = (u, v) => (v < 1 ? bodyD : u < 1 ? bodyD : bodyC);
  const solids = [
    box(-1 * s, -bd / 2 - 1 * s, 0, 1 * s, -bd / 2 + 1 * s, h, {
      side: post,
      top: plain(DECK.dark),
    }),
    box(
      -bw / 2,
      -bd,
      h,
      bw / 2,
      0,
      h + 4 * s,
      {
        front: (u, v) =>
          Math.abs(u - bw / 2) < 1.2 && v > 1
            ? 0x1f2b44
            : body(u, v, [0, 0, 0]),
        side: body,
        top: plain(0x5d8bc4),
      },
      0,
      [
        plane([1, 0, 1], bw / 2 + h + 4 * s - 1.5 * s, plain(0x5d8bc4)),
        plane([-1, 0, 1], bw / 2 + h + 4 * s - 1.5 * s, plain(0x5d8bc4)),
      ],
    ),
    box(
      bw / 2,
      -bd * 0.6,
      h + 1 * s,
      bw / 2 + 1,
      -bd * 0.6 + 1.2 * s,
      h + 7 * s,
      { side: plain(RED_FLAG), top: plain(RED_FLAG) },
    ),
  ];
  return {
    solids,
    foot: [[-1.5 * s, -bd / 2 - 1.5 * s, 1.5 * s, -bd / 2 + 1.5 * s]],
    floors: [],
    sorts: [0],
  };
}

// One fence bay: a post at x = 0 and rails to the next post.
function fence(p: PropParams, s: number, postOnly = false): Out {
  const h = p.h * s,
    len = p.extra * s,
    pw = 1.6 * s;
  const wood = planks(WOOD, 2 * s);
  const solids: Solid[] = [
    box(
      -pw,
      -pw,
      0,
      pw,
      pw * 0.4,
      h,
      { side: wood, top: plain(WOOD.light) },
      0,
      [
        plane([1, 0, 1], h - 0.5 * s, plain(WOOD.light)),
        plane([-1, 0, 1], h - 0.5 * s, plain(WOOD.dark)),
      ],
    ),
  ];
  if (!postOnly)
    for (const z of [h * 0.32, h * 0.68])
      solids.push(
        box(pw, -0.8 * s, z, len - pw, 0.6 * s, z + 2.2 * s, {
          side: planks(WOOD, 9 * s, false),
          top: plain(WOOD.light),
        }),
      );
  return {
    solids,
    foot: postOnly ? [[-pw, -2, pw, 1]] : [[-pw, -2, len, 1]],
    floors: [],
    sorts: [0],
  };
}

function table(p: PropParams, s: number): Out {
  const w = p.w * s,
    d = p.d * s,
    h = p.h * s;
  const leg = planks(DECK, 2 * s);
  const solids: Solid[] = [
    box(-w / 2, -d, h - 2 * s, w / 2, 0, h, {
      top: deckTop(DECK),
      side: plain(DECK.dark),
    }),
  ];
  for (const x of [-w / 2 + 1.5 * s, w / 2 - 1.5 * s])
    for (const y of [-d + 1.5 * s, -1.5 * s])
      solids.push(
        box(x - 1 * s, y - 1 * s, 0, x + 1 * s, y + 1 * s, h - 2 * s, {
          side: leg,
        }),
      );
  return { solids, foot: [[-w / 2, -d, w / 2, 0]], floors: [], sorts: [0] };
}

function chair(p: PropParams, s: number): Out {
  const w = p.w * s,
    d = p.d * s,
    h = p.h * s,
    seat = h * 0.5;
  const wood = planks(DECK, 2.5 * s);
  const solids: Solid[] = [
    box(-w / 2, -d, seat - 1.5 * s, w / 2, 0, seat, {
      top: deckTop(DECK),
      side: plain(DECK.dark),
    }),
  ];
  for (const x of [-w / 2 + 1 * s, w / 2 - 1 * s])
    for (const y of [-d + 1 * s, -1 * s])
      solids.push(
        box(
          x - 0.8 * s,
          y - 0.8 * s,
          0,
          x + 0.8 * s,
          y + 0.8 * s,
          seat - 1.5 * s,
          { side: wood },
        ),
      );
  solids.push(
    box(-w / 2, -d, seat, w / 2, -d + 1.6 * s, h, {
      // Top rail, then slats with dark gaps between them.
      front: (u, v) =>
        v > h - seat - 2 * s || Math.floor(u / (2.5 * s)) % 2
          ? DECK.base
          : DECK.line,
      side: plain(DECK.dark),
      top: plain(DECK.light),
    }),
  );
  return { solids, foot: [[-w / 2, -d, w / 2, 0]], floors: [], sorts: [0] };
}

function pot(p: PropParams, s: number): Out {
  const r = (p.w / 2) * s,
    h = p.h * s,
    cy = -r;
  const clay = 0xb8643e,
    clayL = 0xd17d4e,
    clayD = 0x8f4a2f;
  const side: Mat = (_u, v) =>
    v > h - 2.2 * s ? clayL : v < 1.5 ? clayD : clay;
  const soil: Mat = () => SOIL;
  const leaf: Mat = (u, v, q) => {
    const k = h2(Math.floor(q[0] * 1.3 + 40), Math.floor(q[2] * 1.3 + q[1]));
    return k < 0.12
      ? 0xf5d26b
      : k < 0.2
        ? 0xe86f8b
        : k < 0.45
          ? LEAF_DARK
          : k < 0.85
            ? LEAF
            : LEAF_LIGHT;
  };
  const solids: Solid[] = [prism(0, cy, r * 0.78, 0, h, 10, side, soil, 0.25)];
  // A rounded clump of leaves: a cut cube (14 planes).
  const bx = 0,
    by = cy,
    bz = h + r * 0.55,
    br = r * 0.95;
  const planes: Plane[] = [];
  for (const n of [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
    [1, 1, 1],
    [1, -1, 1],
    [-1, 1, 1],
    [-1, -1, 1],
    [1, 1, -1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, -1],
  ] as V3[]) {
    const u = unit(n);
    const k =
      Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) > 1 ? br * 1.18 : br;
    planes.push(plane(u, k + u[0] * bx + u[1] * by + u[2] * bz, leaf));
  }
  solids.push({
    planes,
    box: [
      bx - br * 1.2,
      by - br * 1.2,
      bz - br * 1.2,
      bx + br * 1.2,
      by + br * 1.2,
      bz + br * 1.2,
    ],
    layer: 0,
    ground: false,
  });
  return { solids, foot: [[-r, cy - r, r, 0]], floors: [], sorts: [0] };
}

function stairs(p: PropParams, s: number): Out {
  const w = p.w * s,
    n = Math.max(1, Math.round(p.extra)),
    rise = p.h * s,
    run = p.d * s;
  const H = rise * n,
    land = 14 * s;
  const topM = stones(STONE, 3 * s),
    sideM = stones(STONE, 3 * s);
  const solids: Solid[] = [
    box(-w / 2 - 3 * s, -land, 0, w / 2 + 3 * s, 0, H, {
      top: topM,
      side: sideM,
    }),
  ];
  const floors: Floor[] = [{ r: [-w / 2, -land, w / 2, 0], h: H }];
  for (let k = 1; k < n; k++) {
    const z = rise * k,
      y1 = (n - k) * run;
    solids.push(box(-w / 2, -1, 0, w / 2, y1, z, { top: topM, side: sideM }));
    floors.push({ r: [-w / 2, y1 - run, w / 2, y1], h: z });
  }
  // Cheek walls on both sides of the flight.
  for (const x of [-w / 2 - 3 * s, w / 2])
    solids.push(
      box(
        x,
        -1,
        0,
        x + 3 * s,
        (n - 1) * run,
        H,
        { top: plain(STONE.light), side: sideM },
        0,
        [plane([0, H / Math.max(1, (n - 1) * run), 1], H, plain(STONE.light))],
      ),
    );
  return {
    solids,
    foot: [
      [-w / 2 - 3 * s, -land - 1, -w / 2, (n - 1) * run],
      [w / 2, -land - 1, w / 2 + 3 * s, (n - 1) * run],
      [-w / 2 - 3 * s, -land - 2, w / 2 + 3 * s, -land],
    ],
    floors,
    sorts: [0],
  };
}

// Dry-stone wall segment: field stones under a flat cap course. `along`
// = 'x' runs left-right, 'y' runs front-back.
function stonewall(p: PropParams, s: number, along: 'x' | 'y' = 'x'): Out {
  const L = p.w * s,
    T = p.d * s,
    h = p.h * s;
  const [w, d] = along === 'x' ? [L, T] : [T, L];
  const cap = Math.min(2.5 * s, h * 0.3);
  const solids: Solid[] = [
    box(-w / 2, -d, 0, w / 2, 0, h - cap, { side: cobbles(WALL_STONE, 5 * s) }),
    box(-w / 2 - 0.5, -d - 0.5, h - cap, w / 2 + 0.5, 0.5, h, {
      side: (u) => {
        const g = ((u % (6 * s)) + 6 * s) % (6 * s);
        return g < 1 ? 0x5a554e : 0x9b968a;
      },
      top: (u, v) => {
        const k = Math.floor(v / (3.5 * s));
        const g = (((u + k * 3 * s) % (7 * s)) + 7 * s) % (7 * s);
        if (g < 1) return 0x6e695f;
        return h2(Math.floor((u + k * 3 * s) / (7 * s)), k) < 0.5
          ? 0xb2ab9b
          : 0xa39c8c;
      },
    }),
  ];
  return { solids, foot: [[-w / 2, -d, w / 2, 0]], floors: [], sorts: [0] };
}
export const stonewallV = (p: PropParams, s: number) => stonewall(p, s, 'y');

export const PROP_BUILDERS: Partial<
  Record<PropKind, (p: PropParams, s: number) => Out>
> = {
  crate,
  barrel,
  mailbox,
  fence,
  table,
  chair,
  pot,
  stairs,
  stonewall: (p, s) => stonewall(p, s),
};
export const fencePost = (p: PropParams, s: number) => fence(p, s, true);

// ---------------------------------------------------------------------------
// Defaults and presets

const HOUSE_BASE: BuildingParams = {
  width: 84,
  depth: 52,
  wallH: 46,
  ridgeAxis: 0,
  rise: 30,
  ridgePos: 0.5,
  backDrop: 0,
  hip: 0.45,
  eaveFront: 5,
  eaveSide: 5,
  eaveBack: 4,
  eaveThick: 3,
  course: 4,
  top: 1,
  tall: 1,
  door: 1.4,
  window: 1.25,
  doorX: 0.4,
  windows: 2,
  shutters: 1,
  gableWin: 1,
  porchDepth: 12,
  porchWidth: 46,
  porchRoof: 0,
  deckH: 6,
  steps: 2,
  stepRun: 5,
  chimX: 0.78,
  chimY: 0.35,
  chimH: 9,
  chimW: 8,
  annex: 1,
  annexW: 18,
  annexH: 26,
  annexD: 0.62,
  annexOpen: 0,
  porchAlign: 0,
  winShape: 0,
  style: 0,
  siding: 0,
  wallTone: 'wood',
  doorColor: 'red',
  shutterColor: 'red',
  roof: 'red',
  contact: 0.55,
  scale: 1,
};
const STONE_BASE: BuildingParams = {
  ...HOUSE_BASE,
  window: 1.15,
  door: 1.35,
  width: 58,
  depth: 46,
  wallH: 40,
  ridgeAxis: 1,
  rise: 26,
  ridgePos: 0.5,
  hip: 0,
  eaveFront: 4,
  eaveSide: 4,
  eaveBack: 3,
  doorX: 0.5,
  windows: 2,
  shutters: 0,
  gableWin: 1,
  porchDepth: 8,
  porchWidth: 26,
  porchRoof: 0,
  deckH: 4,
  steps: 1,
  stepRun: 5,
  chimX: 0.22,
  chimY: 0.6,
  chimH: 8,
  chimW: 7,
  annex: 0,
  style: 1,
  roof: 'slate',
};
// A small log cabin with a front gable (second reference set).
const CABIN_BASE: BuildingParams = {
  ...HOUSE_BASE,
  width: 70,
  depth: 46,
  wallH: 40,
  ridgeAxis: 1,
  rise: 36,
  ridgePos: 0.5,
  hip: 0,
  eaveFront: 5,
  eaveSide: 5,
  eaveBack: 3,
  course: 5,
  door: 1.35,
  window: 1.15,
  doorX: 0.55,
  windows: 1,
  winShape: 1,
  shutters: 0,
  gableWin: 0,
  porchDepth: 6,
  porchWidth: 30,
  porchAlign: 0,
  deckH: 3,
  steps: 0,
  chimX: 0.76,
  chimY: 0.55,
  chimH: 10,
  chimW: 8,
  annex: 0,
  siding: 2,
  wallTone: 'honey',
  doorColor: 'green',
  roof: 'teal',
};
const PROP = (o: Partial<PropParams>): PropParams => ({
  w: 10,
  h: 10,
  d: 8,
  top: 1,
  tall: 1,
  anchor: 0,
  shadow: 1,
  scale: 1,
  extra: 0,
  ...o,
});
const PROPS_BASE: Record<PropKind, PropParams> = {
  player: PROP({}),
  pet: PROP({}),
  reeva: PROP({}),
  tree: PROP({ extra: 1 }),
  bush: PROP({}),
  fence: PROP({ h: 14, extra: 16 }),
  mailbox: PROP({ w: 6, h: 11, d: 9 }),
  barrel: PROP({ w: 11, h: 14 }),
  crate: PROP({ w: 13, h: 11, d: 11 }),
  table: PROP({ w: 22, h: 12, d: 14 }),
  chair: PROP({ w: 9, h: 14, d: 9 }),
  pot: PROP({ w: 9, h: 7 }),
  stairs: PROP({ w: 18, h: 4, d: 5, extra: 4 }),
  stonewall: PROP({ w: 16, h: 9, d: 7 }),
  crop: PROP({}),
  bridgeWood: PROP({ w: 76, d: 26, h: 5, extra: 10 }),
  bridgeStone: PROP({ w: 84, d: 28, h: 10, extra: 10 }),
};
export const VIEW_BASE: ViewParams = {
  kx: 1,
  ky: 1,
  kz: 1,
  sh: 0,
  angleLink: 0,
  zoom: 4,
  intZoom: 1,
  follow: 0.18,
  charScale: 1,
  buildScale: 1,
  propTop: 1,
  propTall: 1,
  sunDir: -35,
  sunLen: 0.55,
  shadow: 0.32,
  ambient: 0.76,
  sun: 0.34,
  outline: 0.7,
  contactW: 5,
};

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
function preset(
  name: string,
  view: Partial<ViewParams>,
  house: Partial<BuildingParams>,
  stone: Partial<BuildingParams> = {},
  cabin: Partial<BuildingParams> = {},
  props: Partial<Record<PropKind, Partial<PropParams>>> = {},
): LabParams {
  const pr = clone(PROPS_BASE);
  for (const k of Object.keys(props) as PropKind[])
    pr[k] = { ...pr[k], ...props[k] };
  return {
    version: 1,
    name,
    view: { ...VIEW_BASE, ...view },
    house: { ...HOUSE_BASE, ...house },
    stone: { ...STONE_BASE, ...stone },
    cabin: { ...CABIN_BASE, ...cabin },
    props: pr,
  };
}

// Earlier views rebuilt with this structure. Their screen proportions
// (wall height, roof height, how much of the back slope shows) match the
// old sprites; the drawing itself is the new structural one.
export const PRESETS: LabParams[] = [
  preset(
    '最早的旧版游戏视角（比例近似）',
    { kz: 1.15 },
    {
      wallH: 34,
      depth: 40,
      rise: 14,
      hip: 0,
      porchRoof: 0,
      annex: 0,
      windows: 2,
      shutters: 0,
      door: 1.25,
      window: 1.1,
      doorX: 0.5,
      eaveFront: 3,
      eaveSide: 3,
    },
  ),
  preset(
    '第六轮低视角（比例近似）',
    {},
    {
      wallH: 38,
      depth: 44,
      rise: 20,
      hip: 0.4,
      porchRoof: 2,
      annex: 0,
      doorX: 0.5,
      windows: 2,
      shutters: 0,
      door: 1.25,
      window: 1.1,
    },
  ),
  preset(
    '第七轮中视角（比例近似）',
    {},
    {
      wallH: 34,
      depth: 36,
      rise: 25,
      hip: 0.55,
      porchRoof: 2,
      annex: 0,
      doorX: 0.5,
      windows: 2,
      shutters: 0,
      door: 1.25,
      window: 1.1,
      top: 1,
    },
  ),
  preset(
    '第七轮高视角（比例近似）',
    {},
    {
      wallH: 30,
      depth: 30,
      rise: 29,
      hip: 0.7,
      porchRoof: 2,
      annex: 0,
      doorX: 0.5,
      windows: 2,
      shutters: 0,
      door: 1.25,
      window: 1.1,
    },
  ),
  preset('参考重建 A：侧坡屋顶（默认）', {}, {}),
  preset(
    '参考重建 B：山墙朝前（参考 176 结构）',
    {},
    {
      ridgeAxis: 1,
      width: 76,
      depth: 62,
      rise: 36,
      wallH: 44,
      hip: 0,
      gableWin: 1,
      porchRoof: 0,
      porchWidth: 72,
      porchDepth: 14,
      doorX: 0.62,
      windows: 1,
      annex: 1,
      chimX: 0.75,
      chimY: 0.7,
    },
  ),
  // Second reference set: a farmhouse with a front gable, an open woodshed
  // and a deck along the whole front; a log cabin with a teal roof; a
  // field-stone cottage with a brown roof. Proportions measured against
  // the player (about 1.6 tiles tall): the farmhouse wall is about 1.8
  // player heights, the gable about 1.6, the whole house about 9 tiles.
  preset(
    '参考重建 C：两张新截图（默认）',
    { sunLen: 0.4, shadow: 0.28, outline: 0.85, ambient: 0.8 },
    {
      width: 92,
      depth: 46,
      wallH: 46,
      ridgeAxis: 1,
      rise: 40,
      ridgePos: 0.5,
      hip: 0,
      eaveFront: 4,
      eaveSide: 4,
      eaveBack: 3,
      course: 4,
      door: 1.35,
      window: 1.2,
      doorX: 0.62,
      windows: 1,
      shutters: 1,
      shutterColor: 'sage',
      doorColor: 'wood',
      gableWin: 1,
      porchDepth: 14,
      porchAlign: 1,
      deckH: 10,
      steps: 2,
      stepRun: 5,
      porchRoof: 0,
      chimX: 0.8,
      chimY: 0.5,
      chimH: 12,
      chimW: 9,
      annex: 1,
      annexW: 50,
      annexH: 34,
      annexD: 0.85,
      annexOpen: 1,
    },
    {
      width: 66,
      depth: 50,
      wallH: 42,
      rise: 34,
      roof: 'brown',
      siding: 1,
      doorX: 0.42,
      windows: 1,
      gableWin: 0,
      doorColor: 'dark',
      porchDepth: 10,
      porchWidth: 46,
      deckH: 5,
      steps: 1,
      chimX: 0.25,
      chimY: 0.6,
    },
    {},
    { fence: { h: 16, extra: 16 } },
  ),
  preset('自定义视角', {}, {}),
];

// The art round's sample area: preset C's view at the 2x zoom the owner
// chose. The drawing scheme and the new buildings are filled in by the lab.
{
  const c = PRESETS.find((p) => p.name.startsWith('参考重建 C'))!;
  PRESETS.unshift({
    ...clone(c),
    name: '第二轮样板区（默认）：方案 B 手绘像素为主',
    view: { ...clone(c.view), zoom: 2 },
  });
}
// The sample-area preset added just above is first; found by place, not
// by name, so renaming it cannot break the lab's start.
export const DEFAULT_INDEX = 0;
export const DEFAULT_PARAMS = (): LabParams => clone(PRESETS[DEFAULT_INDEX]);

// Fill any missing keys (an older or hand-edited JSON) from the defaults.
export function normalise(x: unknown): LabParams {
  const d = DEFAULT_PARAMS();
  if (!x || typeof x !== 'object') return d;
  const o = x as Partial<LabParams>;
  const merge = <T extends object>(base: T, v: unknown): T => {
    if (!v || typeof v !== 'object') return base;
    const out = { ...base };
    for (const k of Object.keys(base)) {
      const val = (v as Record<string, unknown>)[k];
      if (typeof val === typeof (base as Record<string, unknown>)[k])
        (out as Record<string, unknown>)[k] = val;
    }
    return out;
  };
  const props = { ...d.props };
  for (const k of PROP_KINDS) props[k] = merge(d.props[k], o.props?.[k]);
  return {
    version: 1,
    name: typeof o.name === 'string' ? o.name : d.name,
    view: merge(d.view, o.view),
    house: merge(d.house, o.house),
    stone: merge(d.stone, o.stone),
    cabin: merge(d.cabin, o.cabin),
    props,
    ...(o.art && typeof o.art === 'object' ? { art: { ...o.art } } : {}),
    ...(o.kit && typeof o.kit === 'object'
      ? { kit: JSON.parse(JSON.stringify(o.kit)) }
      : {}),
  };
}

// Build one object with the shared view and its own projection multipliers.
export function buildObject(
  out: Out,
  view: ViewParams,
  top: number,
  tall: number,
  contact: number,
): Built {
  return render(
    out.solids,
    { kx: view.kx, ky: view.ky * top, kz: view.kz * tall, sh: view.sh },
    {
      dir: view.sunDir,
      len: view.sunLen,
      ambient: view.ambient,
      sun: view.sun,
      outline: view.outline,
      contact,
      contactW: view.contactW,
    },
    out,
  );
}
