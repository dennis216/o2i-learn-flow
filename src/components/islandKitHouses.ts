// Draw the island's kit buildings (islandKitDesigns.ts) in the game: each is
// rendered once by the hand-pixel renderer, kept as a sprite with its
// ground shadow, and placed so its origin (the middle of the front wall's
// foot) sits on the point the game draws the building at. Everything the
// game hangs on a house (lit windows, smoke, roof snow, the open door,
// holiday lights) is read from the same spec, so it lines up.

import { kitSolids } from '@/viewlab/art/kit';
import { renderArt } from '@/viewlab/art/render';
import { ART_DEFAULT } from '@/viewlab/art/params';
import type { Built } from '@/lib/islandProjection';
import { KIT_BUILDINGS, type KitBuilding } from './islandKitDesigns';

type Ctx = CanvasRenderingContext2D;
type Win = { x: number; y: number; w: number; h: number };
export type KitSprite = {
  img: HTMLCanvasElement;
  shadow: HTMLCanvasElement;
  ox: number;
  oy: number;
  /** Ground under the walls, relative to the origin: x0, y0, x1, y1. */
  foot: [number, number, number, number][];
  /** Raised floors (porch decks, steps), relative to the origin. */
  floors: { r: [number, number, number, number]; h: number }[];
  anchors: {
    door: number;
    doorTop: number;
    doorWidth: number;
    doorHeight: number;
    window: Win;
    gableWindow: Win;
    extra: Win[];
    chimney: { x: number; y: number };
    peak: number;
    eave: number;
    half: number;
    left: number;
    right: number;
    porch: number;
    steps: { x: number; y: number };
    flag: number;
    yard: { x: number; y: number };
  };
  /** Roof pixels: 0 at the top of a slope, 1 at its eave; -1 off the roof. */
  mask: (u: number, v: number) => number;
  /** The plain sprite's pixels and its roof pixels (for the snow cover). */
  rgba: Uint8ClampedArray;
  roof: Uint8Array;
  frac: Float32Array;
  /** Top of the whole sprite, relative to the origin (for occlusion). */
  top: number;
  /** Wall blocks for the cast shadow: ground rect, wall top, ridge. */
  blocks: ShadowBlock[];
  /** Volume houses (islandHouseArt.ts): the porch's front layer (rails,
   * front posts, steps, porch roof), where walkers stop being behind it
   * and behind the house itself, the winter version, and the ground
   * shadow for a sun leaning (sx, sy) per unit of height. */
  front?: HTMLCanvasElement;
  frontFoot?: number;
  /** Columns of the house with where their nearest wall stands. */
  strips?: { x0: number; x1: number; foot: number }[];
  bodyFoot?: number;
  winter?: () => KitSprite;
  /** The same house lit by another sun (lx: + morning, - evening). */
  lit?: (lx: number) => KitSprite;
  shadowFor?: (
    sx: number,
    sy: number,
    colour: string,
  ) => { cv: HTMLCanvasElement; x0: number; y0: number };
};
export type ShadowBlock = {
  r: [number, number, number, number];
  h: number;
  rise: number;
  axis: 'x' | 'y';
  at: number;
};

const VIEW = { kx: 1, ky: 1, kz: 1, sh: 0 };
const light = (contact: number) => ({
  dir: -35,
  len: 0.4,
  ambient: 0.8,
  sun: 0.34,
  outline: 0.85,
  contact,
  contactW: 5,
});

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
}

function flatten(b: Built) {
  const rgba = new Uint8ClampedArray(b.w * b.h * 4);
  for (const l of b.layers)
    for (let i = 0; i < b.w * b.h; i++)
      if (l.rgba[i * 4 + 3]) {
        rgba[i * 4] = l.rgba[i * 4];
        rgba[i * 4 + 1] = l.rgba[i * 4 + 1];
        rgba[i * 4 + 2] = l.rgba[i * 4 + 2];
        rgba[i * 4 + 3] = l.rgba[i * 4 + 3];
      }
  return rgba;
}

function toCanvas(w: number, h: number, rgba: Uint8ClampedArray) {
  const c = canvas(w, h);
  c.getContext('2d')!.putImageData(new ImageData(rgba, w, h), 0, 0);
  return c;
}

const cache = new Map<string, KitSprite>();

/**
 * The sprite of one building. winter puts the roof under a white cover
 * (the game adds drifts on top with the roof mask).
 */
export function kitSprite(kind: KitBuilding, winter = false): KitSprite {
  const key = kind + (winter ? ':w' : '');
  const hit = cache.get(key);
  if (hit) return hit;
  const params = KIT_BUILDINGS[kind];
  const draw = (roofTone: string) => {
    const b = { ...params, roofTone };
    const out = kitSolids(b, 1, true);
    return {
      out,
      built: renderArt(
        out.solids,
        VIEW,
        light(b.contact),
        out,
        ART_DEFAULT,
        'H',
      ),
    };
  };
  const { out, built } = draw(winter ? 'white' : params.roofTone);
  const rgba = flatten(built);
  // The roof is where a second rendering with another roof colour differs.
  const alt = flatten(
    draw(params.roofTone === 'roofTeal' ? 'roofRed' : 'roofTeal').built,
  );
  const base = flatten(draw(params.roofTone).built);
  const W = built.w,
    H = built.h;
  const roof = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++)
    if (
      base[i * 4 + 3] &&
      (Math.abs(base[i * 4] - alt[i * 4]) > 12 ||
        Math.abs(base[i * 4 + 1] - alt[i * 4 + 1]) > 12 ||
        Math.abs(base[i * 4 + 2] - alt[i * 4 + 2]) > 12)
    )
      roof[i] = 1;
  // Per column, how far down its roof run each roof pixel lies.
  const frac = new Float32Array(W * H).fill(-1);
  for (let x = 0; x < W; x++) {
    let y = 0;
    while (y < H) {
      if (!roof[y * W + x]) {
        y++;
        continue;
      }
      const y0 = y;
      while (y < H && roof[y * W + x]) y++;
      const n = y - y0;
      for (let k = y0; k < y; k++)
        frac[k * W + x] = n > 1 ? (k - y0) / (n - 1) : 0.5;
    }
  }
  const shadowRgba = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    shadowRgba[i * 4] = 24;
    shadowRgba[i * 4 + 1] = 34;
    shadowRgba[i * 4 + 2] = 52;
    shadowRgba[i * 4 + 3] = Math.round(built.shadow[i] * 0.3);
  }
  const sp = out.spec;
  const main = sp.blocks[0];
  const fronts = sp.opens.filter((o) => o.side === 'S');
  const door = fronts.find((o) => o.kind === 'door') ?? fronts[0];
  const wins: Win[] = fronts
    .filter((o) => o.kind !== 'door')
    .map((o) => ({
      x: Math.round(o.px),
      y: Math.round(o.py - o.z - o.h) + 1,
      w: Math.max(2, Math.round(o.w) - 2),
      h: Math.max(2, Math.round(o.h) - 2),
    }));
  const none: Win = { x: 0, y: 0, w: 0, h: 0 };
  const chim = sp.chimneys[0];
  let peak = 0;
  for (const bl of sp.blocks) {
    const [, y0, , y1] = bl.r;
    const ridge =
      bl.roof.axis === 'x'
        ? y0 + (y1 - y0) * (bl.roof.ridgeAt ?? 0.5)
        : (y0 + y1) / 2;
    peak = Math.min(peak, ridge - bl.h - bl.roof.rise);
  }
  const W2 = (main.r[2] - main.r[0]) / 2;
  const deckFront = sp.deck ? sp.deck.r[3] : 0;
  const sprite: KitSprite = {
    img: toCanvas(W, H, rgba),
    shadow: toCanvas(W, H, shadowRgba),
    ox: built.ox,
    oy: built.oy,
    foot: built.foot.map((r) => [r[0], r[1], r[2], r[3]]),
    floors: built.floors.map((f) => ({
      r: [f.r[0], f.r[1], f.r[2], f.r[3]],
      h: f.h,
    })),
    anchors: {
      door: Math.round(door ? door.px : 0),
      doorTop: Math.round(door ? door.py - door.z - door.h : -22),
      doorWidth: Math.round(door ? door.w : 13),
      doorHeight: Math.round(door ? door.h : 22),
      window: wins[0] ?? none,
      gableWindow: none,
      extra: wins.slice(1),
      chimney: chim
        ? {
            x: Math.round((chim.r[0] + chim.r[2]) / 2),
            y: Math.round((chim.r[1] + chim.r[3]) / 2 - chim.z1),
          }
        : { x: 0, y: Math.round(peak) },
      peak: Math.round(peak),
      eave: Math.round(main.r[3] - main.h),
      half: Math.round(W2),
      left: Math.round(main.r[0]),
      right: Math.round(main.r[2]),
      porch: Math.round(deckFront),
      steps: { x: Math.round(sp.door[0]), y: Math.round(sp.door[1]) },
      flag: Math.round(W2 * 0.5),
      yard: { x: Math.round(main.r[0]) + 4, y: Math.round(deckFront) + 16 },
    },
    mask: (u, v) => {
      const x = Math.round(u) + built.ox,
        y = Math.round(v) + built.oy;
      if (x < 0 || y < 0 || x >= W || y >= H) return -1;
      return frac[y * W + x];
    },
    rgba,
    roof,
    frac,
    top: -built.oy,
    blocks: sp.blocks
      .filter((bl) => !bl.open)
      .map((bl) => ({
        r: [bl.r[0], bl.r[1], bl.r[2], bl.r[3]],
        h: bl.h,
        rise: bl.roof.rise,
        axis: bl.roof.axis,
        at: bl.roof.ridgeAt ?? 0.5,
      })),
  };
  cache.set(key, sprite);
  return sprite;
}

/**
 * Draw the building with its foot at (x, y). Its cast shadow is not baked
 * in: it follows the sun through the day (castShadows), like the trees'.
 */
// ---------------------------------------------------------------------------
// Snow on the roofs. It lies along the shingle courses: each roof pixel
// turns to snow by how light it was, so the course lines still show as
// faint blue grooves; thin cover leaves the steep low courses bare first,
// and the lower edge of the cover gets a cold shadow line.

let snowDeep = 0;
/** How deep the snow on the roofs is now, 0 (none) to 1. */
export function setKitSnow(deep: number) {
  snowDeep = Math.max(0, Math.min(1, deep));
}
const snowCache = new WeakMap<KitSprite, Map<number, HTMLCanvasElement>>();
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    fx = x - xi,
    fy = y - yi;
  const h = (a: number, b: number) => {
    const t = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return t - Math.floor(t);
  };
  const sx = fx * fx * (3 - 2 * fx),
    sy = fy * fy * (3 - 2 * fy);
  const a = h(xi, yi) + (h(xi + 1, yi) - h(xi, yi)) * sx,
    b = h(xi, yi + 1) + (h(xi + 1, yi + 1) - h(xi, yi + 1)) * sx;
  return a + (b - a) * sy;
};

export function kitSnow(sp: KitSprite, deep: number) {
  const step = Math.max(1, Math.round(deep * 6));
  let byDeep = snowCache.get(sp);
  if (!byDeep) snowCache.set(sp, (byDeep = new Map()));
  const hit = byDeep.get(step);
  if (hit) return hit;
  const W = sp.img.width,
    H = sp.img.height;
  const out = new Uint8ClampedArray(W * H * 4);
  const d = step / 6;
  const snowy = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!sp.roof[i]) continue;
      const f = sp.frac[i];
      const n = vnoise(x / 7, y / 4) * 0.6 + vnoise(x / 2.5, y / 2) * 0.4;
      // Thick along the ridge, thinner toward the eave.
      if (n * 0.55 + d * 0.75 + (f < 0.2 ? 0.25 : 0) - f * 0.25 > 0.42)
        snowy[i] = 1;
    }
  // Shade the snow by how lit the roof was there, so slopes facing the
  // sun stay bright and the others go cold blue; the darkest pixels are
  // outlines and ridges, which stay as they are to keep the roof's form.
  const lumOf = (i: number) =>
    (sp.rgba[i * 4] * 0.3 +
      sp.rgba[i * 4 + 1] * 0.59 +
      sp.rgba[i * 4 + 2] * 0.11) /
    255;
  let lo = 1,
    hi = 0;
  for (let i = 0; i < W * H; i++)
    if (sp.roof[i]) {
      const l = lumOf(i);
      lo = Math.min(lo, l);
      hi = Math.max(hi, l);
    }
  const span = Math.max(0.05, hi - lo);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!snowy[i]) continue;
      const t = (lumOf(i) - lo) / span;
      // The roof's own outline stays; dark lines inside it are grooves.
      const edge =
        !sp.roof[i - 1] ||
        !sp.roof[i + 1] ||
        !sp.roof[i - W] ||
        !sp.roof[i + W];
      if (t < 0.12 && edge) continue;
      const k = Math.pow(Math.max(0, Math.min(1, (t - 0.12) / 0.7)), 0.8);
      let c = [0, 1, 2].map((j) =>
        Math.round(
          [150, 168, 204][j] + ([252, 253, 255][j] - [150, 168, 204][j]) * k,
        ),
      );
      // The cover's lower edge: a cold shadow where the snow stops.
      const below = y + 1 < H ? snowy[i + W] || !sp.roof[i + W] : 1;
      if (!below) c = [140, 158, 196];
      out.set([c[0], c[1], c[2], 255], i * 4);
    }
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  cv.getContext('2d')!.putImageData(new ImageData(out, W, H), 0, 0);
  byDeep.set(step, cv);
  return cv;
}

let sunLx = 0;
/** Where the sun stands this frame, for houses lit by it. */
export function setKitSun(lx: number) {
  sunLx = lx;
}
const lit = (sp: KitSprite) => (sp.lit ? sp.lit(sunLx) : sp);

export function drawKit(c: Ctx, sp0: KitSprite, x: number, y: number) {
  const sp = lit(sp0);
  const v = snowDeep > 0.02 && sp.winter ? sp.winter() : sp;
  const X = Math.round(x) - v.ox,
    Y = Math.round(y) - v.oy;
  c.drawImage(v.img, X, Y);
  if (v.front) c.drawImage(v.front, X, Y);
  if (snowDeep > 0.02 && !sp.winter && !sp.front)
    c.drawImage(kitSnow(sp, snowDeep), X, Y);
}

/** Only the house body, within world columns x0..x1 (for occlusion). */
export function drawKitBody(
  c: Ctx,
  sp: KitSprite,
  x: number,
  y: number,
  x0: number,
  x1: number,
) {
  sp = lit(sp);
  const v = snowDeep > 0.02 && sp.winter ? sp.winter() : sp;
  const X = Math.round(x) - v.ox,
    Y = Math.round(y) - v.oy;
  const a = Math.max(0, Math.round(x0) - X),
    b = Math.min(v.img.width, Math.round(x1) - X);
  if (b > a)
    c.drawImage(
      v.img,
      a,
      0,
      b - a,
      v.img.height,
      X + a,
      Y,
      b - a,
      v.img.height,
    );
}

/** Only the porch's front layer (drawn again over someone on the porch). */
export function drawKitFront(c: Ctx, sp: KitSprite, x: number, y: number) {
  sp = lit(sp);
  const v = snowDeep > 0.02 && sp.winter ? sp.winter() : sp;
  if (v.front) c.drawImage(v.front, Math.round(x) - v.ox, Math.round(y) - v.oy);
}

/** Lower hull and upper hull: the convex outline of a set of points. */
function hull(pts: [number, number][]) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: [number, number][] = [],
    hi: [number, number][] = [];
  for (const q of p) {
    while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0)
      lo.pop();
    lo.push(q);
  }
  for (const q of p.reverse()) {
    while (hi.length > 1 && cross(hi[hi.length - 2], hi[hi.length - 1], q) <= 0)
      hi.pop();
    hi.push(q);
  }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}

/**
 * The shadow the building throws on the ground for a sun whose shadow runs
 * (sx, sy) per unit of height: each wall block's footprint, its wall top
 * and its ridge, dropped along the sun and wrapped in one outline. One fill
 * per building, so overlapping blocks do not darken twice.
 */
export function castShadow(
  c: Ctx,
  sp: KitSprite,
  x: number,
  y: number,
  sx: number,
  sy: number,
) {
  if (sp.shadowFor) {
    // Round the sun so the shadow is worked out a few times a day.
    const q = (v: number) => Math.round(v * 20) / 20;
    const m = sp.shadowFor(q(sx), q(sy), String(c.fillStyle));
    c.drawImage(m.cv, Math.round(x + m.x0), Math.round(y + m.y0));
    return;
  }
  // Box shadows are one flat tone; volume shadows carry levels up to full
  // strength at the walls' foot, so these keep their old weight.
  const was = c.globalAlpha;
  c.globalAlpha = was * 0.66;
  c.beginPath();
  for (const b of sp.blocks) {
    const [x0, y0, x1, y1] = b.r,
      top = b.h + b.rise;
    const at = (u: number, v: number, z: number): [number, number] => [
      x + u + sx * z,
      y + v + sy * z,
    ];
    const ym = y0 + (y1 - y0) * b.at,
      xm = (x0 + x1) / 2;
    const pts = [
      at(x0, y0, 0),
      at(x1, y0, 0),
      at(x0, y1, 0),
      at(x1, y1, 0),
      at(x0, y0, b.h),
      at(x1, y0, b.h),
      at(x0, y1, b.h),
      at(x1, y1, b.h),
      ...(b.axis === 'x'
        ? [at(x0, ym, top), at(x1, ym, top)]
        : [at(xm, y0, top), at(xm, y1, top)]),
    ];
    const h = hull(pts);
    c.moveTo(h[0][0], h[0][1]);
    for (const q of h.slice(1)) c.lineTo(q[0], q[1]);
    c.closePath();
  }
  c.fill('nonzero');
  c.globalAlpha = was;
}

/** Collision rows for the building standing at (x, y), in world units. */
export function kitFoot(sp: KitSprite, x: number, y: number) {
  return sp.foot.map(([x0, y0, x1, y1]) => ({
    x0: x + x0,
    y0: y + y0,
    x1: x + x1,
    y1: y + y1,
  }));
}
