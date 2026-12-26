import { box, castShadow } from './islandBuild.ts';
// Pixel sprites for the farm: tilled and watered soil, every crop at every
// stage, produce, seed packets, fertilizer bags, the scarecrow and tools.
import type { Paint } from './islandPixels';
import { fieldSoil } from './islandArt.ts';
import {
  crop,
  fertilizer,
  parseItem,
  ripe,
  stageOf,
  stagesOf,
  type Crop,
  type Plot,
} from '../lib/islandFarm.ts';

const h = (n: number) => Math.abs(Math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1;
const LEAF = [5, 6, 7] as const;

/** Tilled soil, darker when watered, with a fertilizer speckle. */
export function soil(
  r: Paint,
  x: number,
  y: number,
  size: number,
  wet: boolean,
  fert: string | undefined,
  seed: number,
  open = { n: true, s: true, e: true, w: true },
) {
  fieldSoil(r, x, y, size, wet, open);
  if (fert) {
    const tone = fertilizer(fert)?.wet ? 11 : fertilizer(fert)?.speed ? 29 : 18;
    for (let i = 0; i < 5; i++)
      r(
        x + 2 + Math.floor(h(seed * 7 + i) * (size - 4)),
        y + 2 + Math.floor(h(seed * 5 + i * 3) * (size - 4)),
        1,
        1,
        tone,
      );
  }
}

function leaves(
  r: Paint,
  x: number,
  y: number,
  n: number,
  spread: number,
  tall: number,
  seed: number,
  dark = 5,
) {
  for (let i = 0; i < n; i++) {
    const a = -1 + (2 * i) / Math.max(1, n - 1);
    const u = Math.round(x + a * spread),
      len = Math.max(2, Math.round(tall * (0.7 + 0.3 * h(seed + i))));
    for (let k = 0; k < len; k++) {
      const v = y - k,
        w = k > len * 0.3 && k < len * 0.85 ? 2 : 1;
      r(
        u + Math.round(a * k * 0.4) - (w > 1 && a < 0 ? 1 : 0),
        v,
        w,
        1,
        k === len - 1 ? 7 : k % 3 ? 6 : dark,
      );
    }
  }
}
/** A leafy clump: overlapping leaves inside a half-ellipse, lit from the top left. */
function clump(
  r: Paint,
  x: number,
  y: number,
  w: number,
  tall: number,
  n: number,
  seed: number,
  [dark, mid, light]: readonly number[] = [5, 6, 7],
) {
  for (let i = 0; i < n; i++) {
    const a = h(seed * 3 + i) * Math.PI,
      d = 0.35 + 0.65 * h(seed * 5 + i * 7);
    const u = Math.round(x + Math.cos(a) * w * d),
      v = Math.round(y - Math.sin(a) * (tall - 2) * d) - 1;
    r(u - 1, v, 3, 2, mid);
    r(u - 1, v + 1, 1, 1, dark);
    r(u + 1, v + 1, 1, 1, dark);
    r(u - (i % 2), v - 1, 2, 1, i % 3 ? mid : light);
    if (v < y - tall * 0.5) r(u, v - 1, 1, 1, light);
  }
}
const dot = (
  r: Paint,
  x: number,
  y: number,
  [m, l, d]: readonly number[],
  s = 2,
) => {
  r(x, y, s, s, m);
  r(x, y, 1, 1, l);
  if (s > 2) r(x + s - 1, y + s - 1, 1, 1, d);
};
function stake(r: Paint, x: number, y: number, tall: number) {
  r(x - 4, y - tall, 1, tall, 2);
  r(x + 3, y - tall, 1, tall, 2);
  r(x - 4, y - tall, 8, 1, 27);
  r(x - 4, y - Math.round(tall / 2), 8, 1, 27);
  r(x - 4, y - tall + 1, 1, tall - 1, 27);
}

/** One crop on its tile; (x, y) is the middle of the tile's bottom edge. */
export function plant(
  r: Paint,
  x: number,
  y: number,
  p: Plot,
  seed: number,
  t = 0,
) {
  const k = crop(p.crop ?? '');
  if (!k) return;
  const stage = stageOf(p),
    last = stagesOf(k, p.fert).length,
    done = ripe(p),
    sway = Math.round(Math.sin(t * 1.6 + seed) * 0.6);
  y -= 2;
  if (p.dead) {
    for (let i = -2; i <= 2; i++)
      r(x + i, y - 2 - (Math.abs(i) % 2) * 2, 1, 3 + (i % 2 ? 0 : 2), 27);
    r(x - 3, y, 7, 1, 2);
    return;
  }
  if (stage === 0) {
    // Seeds just under the soil.
    for (let i = 0; i < 3; i++) r(x - 3 + i * 3, y - 1 + (i % 2), 1, 1, 9);
    return;
  }
  if (stage === 1 && !p.harvested) {
    leaves(r, x + sway, y, 2, 1, 3, seed);
    return;
  }
  const grow = p.harvested
    ? 0.9
    : Math.min(1, (stage - 1) / Math.max(1, last - 1));
  drawShape(r, k, x + sway, y, grow, done, seed);
}

function drawShape(
  r: Paint,
  k: Crop,
  x: number,
  y: number,
  g: number,
  done: boolean,
  seed: number,
) {
  const [m, l, d] = k.tint;
  switch (k.shape) {
    case 'root':
      leaves(r, x, y, 3 + Math.round(g * 2), 1 + g * 2, 4 + g * 5, seed);
      if (done) {
        r(x - 2, y - 2, 5, 3, d);
        r(x - 2, y - 2, 4, 2, m);
        r(x - 1, y - 2, 2, 1, l);
      }
      break;
    case 'leaf':
      leaves(r, x, y, 4 + Math.round(g * 3), 1 + g * 3, 3 + g * 5, seed, 28);
      if (done) {
        r(x - 2, y - 6, 5, 6, m);
        r(x - 1, y - 6, 1, 6, l);
        r(x + 1, y - 7, 2, 5, 30);
      }
      break;
    case 'head': {
      leaves(r, x, y, 5 + Math.round(g * 2), 2 + g * 3, 3 + g * 4, seed);
      if (g > 0.5) {
        const s = done ? 3 : 2;
        r(x - s, y - 4 - s, s * 2 + 1, s + 2, done ? m : 30);
        r(x - s + 1, y - 4 - s, s, 1, done ? l : 8);
        if (done) r(x + s - 1, y - 3, 2, 1, d);
      }
      break;
    }
    case 'bush': {
      const w = Math.round(2 + g * 3),
        tall = Math.round(4 + g * 8);
      r(x, y - tall + 3, 1, tall - 3, 5);
      clump(r, x, y - 1, w, tall, 5 + Math.round(g * 9), seed);
      if (done)
        for (let i = 0; i < 6; i++)
          dot(
            r,
            x - w + Math.floor(h(seed + i) * (w * 2)),
            y - 3 - Math.floor(h(seed * 2 + i) * (tall - 4)),
            k.tint,
          );
      else if (g > 0.6)
        for (let i = 0; i < 3; i++)
          r(x - w + 1 + i * w, y - tall + 3 + i * 2, 1, 1, 15);
      break;
    }
    case 'stalk': {
      const tall = Math.round(6 + g * 14);
      r(x, y - tall, 1, tall, 5);
      r(x + 1, y - tall, 1, tall, 6);
      for (let v = 2; v < tall; v += 3) {
        const side = (v / 3) % 2 ? 1 : -1;
        for (let i = 0; i < 4; i++)
          r(
            x + side * (1 + i),
            y - v - Math.floor(i / 2),
            1,
            1,
            i === 3 ? 7 : 6,
          );
      }
      if (g > 0.8) r(x, y - tall - 2, 1, 2, 9);
      if (done)
        for (const side of [-1, 1]) {
          const u = x + (side < 0 ? -3 : 2),
            v = y - tall + 6 + (side < 0 ? 0 : 3);
          r(u, v, 3, 5, m);
          r(u, v, 1, 4, l);
          r(u + (side < 0 ? 2 : 0), v + 1, 1, 4, 7);
        }
      break;
    }
    case 'vine': {
      const tall = 16;
      stake(r, x, y, tall);
      const reach = Math.round(3 + g * (tall - 3));
      for (let v = 0; v < reach; v++) {
        const u = x + Math.round(Math.sin(v * 0.8 + seed) * 2.5);
        r(u, y - v, 1, 1, 5);
        if (v % 2 === 0) r(u + (v % 4 ? 1 : -2), y - v, 2, 1, v % 3 ? 6 : 7);
      }
      if (done)
        for (let i = 0; i < 4; i++) {
          const u = x - 3 + (i % 2) * 4,
            v = y - 5 - Math.floor(i / 2) * 5;
          if (k.id === 'bean') {
            r(u, v, 1, 4, m);
            r(u + 1, v + 1, 1, 3, d);
          } else dot(r, u, v, k.tint, 3);
        }
      break;
    }
    case 'flower': {
      const tall = Math.round(4 + g * (k.id === 'sunflower' ? 14 : 7));
      r(x, y - tall, 1, tall, 5);
      leaves(r, x, y, 2, 2, Math.min(5, tall - 1), seed);
      if (done) {
        const s = k.id === 'sunflower' ? 3 : 2;
        r(x - s, y - tall - s, s * 2 + 1, s * 2 + 1, m);
        r(x - s + 1, y - tall - s, s * 2 - 1, 1, l);
        r(x - s, y - tall - s + 1, 1, s * 2 - 1, l);
        r(x, y - tall, 1, 1, k.id === 'sunflower' ? 2 : d);
        if (k.id === 'sunflower') r(x - 1, y - tall - 1, 3, 3, 2);
      } else if (g > 0.6) r(x - 1, y - tall - 1, 3, 2, 30);
      break;
    }
    case 'grain': {
      const tall = Math.round(4 + g * 9);
      const tone = done ? m : g > 0.7 ? 8 : 6;
      for (let i = -3; i <= 3; i += 2) {
        const top = tall - Math.abs(i);
        r(x + i, y - top, 1, top, done ? d : 6);
        if (g > 0.5) r(x + i - (i < 0 ? 1 : 0), y - top - 2, 2, 3, tone);
        if (done) r(x + i, y - top - 2, 1, 1, l);
      }
      break;
    }
    case 'gourd': {
      leaves(r, x, y, 4, 4, 3 + g * 2, seed);
      for (let i = -4; i <= 4; i++) r(x + i, y - 1, 1, 1, 5);
      if (done) {
        r(x - 4, y - 7, 9, 7, d);
        r(x - 4, y - 7, 8, 6, m);
        r(x - 2, y - 7, 1, 6, d);
        r(x + 1, y - 7, 1, 6, d);
        r(x - 3, y - 6, 1, 3, l);
        r(x, y - 9, 1, 2, 5);
      } else if (g > 0.5) {
        r(x - 2, y - 4, 4, 3, 8);
        r(x - 2, y - 4, 1, 1, 15);
      }
      break;
    }
    case 'cactus': {
      const tall = Math.round(4 + g * 7);
      r(x - 2, y - tall, 4, tall, 28);
      r(x - 1, y - tall, 1, tall, 29);
      r(x - 2, y - tall, 4, 1, 30);
      if (g > 0.5) {
        r(x - 5, y - tall + 3, 3, 2, 28);
        r(x - 5, y - tall + 1, 2, 3, 28);
        r(x + 2, y - tall + 4, 3, 2, 28);
        r(x + 3, y - tall + 2, 2, 3, 29);
      }
      if (done) {
        dot(r, x - 2, y - tall - 2, k.tint, 3);
        dot(r, x + 3, y - tall + 1, k.tint, 2);
      }
      break;
    }
    case 'tea': {
      const w = Math.round(2 + g * 4),
        tall = Math.round(3 + g * 7);
      clump(r, x, y - 1, w, tall, 5 + Math.round(g * 10), seed, [28, 29, 30]);
      if (done)
        for (let i = 0; i < 4; i++)
          r(
            x - w + Math.floor(h(seed + i) * w * 2),
            y - tall + Math.floor(h(seed * 3 + i) * 3),
            2,
            1,
            30,
          );
      break;
    }
    case 'pineapple': {
      leaves(r, x, y, 5, 3 + g, 3 + g * 4, seed, 28);
      if (done) {
        r(x - 2, y - 9, 5, 7, d);
        r(x - 2, y - 9, 4, 6, m);
        for (let v = 0; v < 6; v += 2)
          r(x - 2 + (v % 4 ? 1 : 0), y - 9 + v, 1, 1, l);
        leaves(r, x, y - 9, 3, 1, 3, seed, 28);
      }
      break;
    }
  }
}

/** A crop's produce on its own, about 8 px, for the bag and the bin. */
export function produce(r: Paint, id: string, x: number, y: number) {
  const { base, q } = parseItem(id);
  const k = crop(base);
  if (!k) return;
  const [m, l, d] = k.tint;
  switch (k.shape) {
    case 'root':
      r(x + 2, y + 3, 4, 5, d);
      r(x + 2, y + 3, 3, 4, m);
      r(x + 3, y + 3, 1, 3, l);
      r(x + 3, y + 8, 1, 1, d);
      leaves(r, x + 4, y + 2, 3, 1, 3, 3);
      break;
    case 'head':
    case 'leaf':
      r(x + 1, y + 2, 6, 6, k.shape === 'leaf' ? 30 : 6);
      r(x + 2, y + 1, 4, 5, m);
      r(x + 2, y + 1, 2, 1, l);
      r(x + 5, y + 4, 1, 2, d);
      break;
    case 'stalk':
      r(x + 2, y + 1, 4, 7, m);
      r(x + 2, y + 1, 1, 6, l);
      r(x + 1, y + 3, 1, 5, 6);
      r(x + 6, y + 2, 1, 6, 7);
      break;
    case 'grain':
      for (let i = 0; i < 3; i++) {
        r(x + 2 + i * 2, y + 3, 1, 5, d);
        r(x + 1 + i * 2, y + 1, 2, 3, m);
        r(x + 1 + i * 2, y + 1, 1, 1, l);
      }
      break;
    case 'flower':
      r(x + 4, y + 4, 1, 4, 5);
      r(x + 2, y + 1, 5, 4, m);
      r(x + 2, y + 1, 4, 1, l);
      r(x + 4, y + 2, 1, 1, k.id === 'sunflower' ? 2 : d);
      break;
    case 'gourd':
      r(x + 1, y + 2, 7, 6, d);
      r(x + 1, y + 2, 6, 5, m);
      r(x + 3, y + 2, 1, 5, d);
      r(x + 2, y + 3, 1, 2, l);
      r(x + 4, y + 1, 1, 1, 5);
      break;
    case 'tea':
      r(x + 1, y + 3, 6, 3, 28);
      r(x + 2, y + 2, 4, 2, 29);
      r(x + 3, y + 2, 2, 1, 30);
      break;
    case 'pineapple':
      r(x + 2, y + 3, 5, 5, d);
      r(x + 2, y + 3, 4, 4, m);
      r(x + 3, y + 4, 1, 1, l);
      leaves(r, x + 4, y + 3, 3, 1, 3, 2, 28);
      break;
    default:
      if (k.id === 'bean') {
        r(x + 2, y + 1, 2, 7, m);
        r(x + 4, y + 2, 2, 6, d);
        r(x + 2, y + 1, 1, 6, l);
      } else {
        dot(r, x + 1, y + 3, k.tint, 3);
        dot(r, x + 4, y + 4, k.tint, 3);
        dot(r, x + 3, y + 1, k.tint, 3);
        r(x + 4, y, 1, 2, 5);
      }
  }
  if (q) {
    // A silver or gold star in the corner.
    const tone = q === 2 ? 12 : 18;
    r(x + 6, y + 6, 3, 1, tone);
    r(x + 7, y + 5, 1, 3, tone);
  }
}

/** A paper seed packet with the crop on its face. */
export function packet(r: Paint, id: string, x: number, y: number) {
  const k = crop(id);
  r(x, y, 9, 10, 0);
  r(x + 1, y + 1, 7, 8, 10);
  r(x + 1, y + 1, 7, 2, 9);
  r(x + 1, y + 8, 7, 1, 9);
  if (k) {
    const [m, l] = k.tint;
    r(x + 2, y + 4, 5, 3, m);
    r(x + 2, y + 4, 2, 1, l);
    r(x + 4, y + 3, 1, 1, 6);
  }
}
export function sack(r: Paint, id: string, x: number, y: number) {
  const f = fertilizer(id);
  const tone = f?.wet
    ? 11
    : f?.speed
      ? 29
      : f?.quality && f.quality > 0.2
        ? 22
        : 27;
  r(x + 1, y + 1, 7, 8, 0);
  r(x + 2, y + 2, 5, 7, tone);
  r(x + 2, y + 2, 5, 1, 15);
  r(x + 3, y + 5, 3, 2, 15);
  r(x + 3, y, 3, 2, 2);
}
export function scarecrow(r: Paint, x: number, y: number, t = 0) {
  const lean = Math.round(Math.sin(t * 0.7) * 0.6);
  r(x, y - 14, 1, 14, 2);
  r(x - 5 + lean, y - 11, 11, 1, 2);
  r(x - 3 + lean, y - 11, 7, 6, 11);
  r(x - 3 + lean, y - 11, 7, 1, 14);
  r(x - 5 + lean, y - 10, 2, 2, 9);
  r(x + 4 + lean, y - 10, 2, 2, 9);
  r(x - 2 + lean, y - 17, 5, 5, 10);
  r(x - 1 + lean, y - 15, 1, 1, 0);
  r(x + 1 + lean, y - 15, 1, 1, 0);
  r(x - 4 + lean, y - 18, 9, 1, 12);
  r(x - 2 + lean, y - 21, 5, 3, 12);
  r(x - 2 + lean, y - 21, 5, 1, 9);
}

export type Tool = 'hoe' | 'can' | 'scythe';
/** Tool icons for the toolbar, drawn in a 10 px box. */
export function tool(r: Paint, id: Tool, x: number, y: number) {
  if (id === 'hoe') {
    for (let i = 0; i < 7; i++) r(x + 2 + i, y + 8 - i, 1, 1, i % 2 ? 27 : 2);
    r(x + 7, y + 1, 3, 2, 17);
    r(x + 9, y + 1, 1, 4, 18);
  } else if (id === 'can') {
    r(x + 2, y + 3, 6, 5, 11);
    r(x + 2, y + 3, 6, 1, 14);
    r(x + 7, y + 4, 3, 1, 13);
    r(x + 9, y + 3, 1, 1, 13);
    r(x + 3, y + 1, 4, 1, 13);
    r(x + 3, y + 1, 1, 2, 13);
    r(x + 6, y + 1, 1, 2, 13);
  } else {
    for (let i = 0; i < 6; i++) r(x + 2 + i, y + 9 - i, 1, 1, 2);
    r(x + 4, y + 1, 5, 1, 17);
    r(x + 3, y + 2, 2, 1, 17);
    r(x + 8, y + 2, 1, 2, 18);
  }
}

/** Any farm item: seeds, fertilizer, scarecrow or produce. */
export function farmItem(r: Paint, id: string, x: number, y: number) {
  if (id.startsWith('seed:')) packet(r, id.slice(5), x, y);
  else if (id.startsWith('fert:')) sack(r, id.slice(5), x, y);
  else if (id === 'scarecrow') scarecrow(r, x + 5, y + 10);
  else produce(r, id, x, y);
}

/** A lidded wooden shipping bin; (x, y) is the middle of its front foot. */
export function shippingBin(r: Paint, x: number, y: number, open = false) {
  // A plank crate as a real box: front and lid top in the house's light,
  // planks running across (never upright on the lid), a lid that overhangs
  // by a pixel all round with its own lit lip, iron corner straps, feet.
  const W = [235, 236, 237, 238];
  castShadow(r, x, y, [
    [-12, -6, 0],
    [12, -6, 0],
    [12, 8, 0],
    [-12, 8, 0],
    [12, -6, 13],
    [12, 8, 13],
  ]);
  // Two short feet under the front corners, a dark gap between.
  box(r, x, y, -11, 11, -5, 7, 0, 1.5, {
    front: (s) => (s < 3 || s > 19 ? W[0] : 357),
    side: () => 357,
    top: () => W[0],
  });
  box(r, x, y, -11, 11, -5, 7, 1.5, 11, {
    front: (s, t) =>
      s < 1.5 || s > 20.5
        ? 357 // iron strap at each corner
        : Math.abs(s - 11) < 2 && Math.abs(t - 6.5) < 1.5
          ? 358 // the hasp
          : t % 3.2 < 0.8
            ? W[0]
            : t > 8
              ? W[2]
              : W[1],
    side: (s, t) => (s < 1.2 ? 357 : t % 3.2 < 0.8 ? W[0] : W[1]),
    top: () => W[1],
  });
  if (open)
    // The lid swung up against the back edge, the inside dark.
    box(r, x, y, -12, 12, 7, 8.5, 11, 22, {
      front: (s, t) => (t % 3.2 < 0.8 ? W[0] : W[2]),
      side: () => W[0],
      top: () => W[3],
    });
  else
    box(r, x, y, -12, 12, -6, 8, 11, 13, {
      front: (s) => (s < 1 || s > 23 ? 357 : W[2]), // the lip, lit
      side: () => W[0],
      top: (s, t) =>
        t < 1.2
          ? W[2] // the back edge
          : t % 4.6 < 0.9
            ? W[1] // gaps between planks that run across
            : s < 1.2 || s > 22.8
              ? 357 // the straps over the lid
              : W[3],
    });
  if (open)
    box(r, x, y, -10, 10, -4, 6, 10.9, 11, {
      front: () => 200,
      side: () => 200,
      top: () => 200,
    });
}
/** A small stall with seed packets on a shelf and an awning. */
export function seedStand(r: Paint, x: number, y: number) {
  r(x - 14, y + 1, 29, 2, 5);
  for (const u of [-12, 11]) {
    r(x + u, y - 24, 2, 25, 1);
    r(x + u, y - 24, 1, 24, 2);
  }
  r(x - 13, y - 10, 27, 10, 0);
  r(x - 12, y - 9, 25, 9, 3);
  r(x - 12, y - 9, 25, 1, 9);
  for (let i = 0; i < 5; i++) {
    const u = x - 11 + i * 5;
    r(u, y - 14, 4, 5, 0);
    r(u, y - 14, 4, 4, 10);
    r(u + 1, y - 12, 2, 2, [20, 12, 6, 22, 25][i]);
  }
  for (let i = 0; i < 7; i++) {
    r(x - 15 + i * 4, y - 29, 4, 5, i % 2 ? 15 : 19);
    r(x - 15 + i * 4, y - 25, 4, 1, i % 2 ? 18 : 1);
  }
  r(x - 15, y - 30, 29, 1, 0);
}
