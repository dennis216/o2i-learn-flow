// The farmhouse drawn as real volumes (src/viewlab/art/house.ts), wrapped
// as the sprite the game already knows how to place, collide with and
// draw over walkers (islandKitHouses.ts KitSprite), plus what is new:
// the porch's front layer, a winter version with real snow, and a ground
// shadow worked out from the house's shape for wherever the sun stands.

import { paintHouse, type HouseArt } from '@/viewlab/art/house';
import type { House } from '@/viewlab/art/house';
import { LOOK } from '@/viewlab/art/palette';
import {
  barn,
  greenhouse,
  HOUSE_SCHEMES,
  type SchemeId,
  type Tier,
} from '@/viewlab/art/houseDesigns';
import type { KitSprite } from './islandKitHouses';
import { TOWN, type TownId } from '@/viewlab/art/townDesigns';
import { coop, FARM_DESIGNS } from '@/viewlab/art/farmDesigns';

function toCanvas(w: number, h: number, rgba: Uint8ClampedArray) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d')!.putImageData(new ImageData(rgba, w, h), 0, 0);
  return c;
}

const cache = new Map<string, KitSprite>();

/** Split the house into columns; each is in front of whoever stands behind
 * its own nearest wall, so a walker beside a projecting wing is not
 * hidden by it. */
function strips(hs: ReturnType<(typeof HOUSE_SCHEMES)['A']>, art: HouseArt) {
  const L = -art.ox,
    Rr = art.w - art.ox;
  const xs = new Set<number>([L, Rr]);
  for (const v of hs.vols) {
    xs.add(v.r[0]);
    xs.add(v.r[2]);
  }
  const cuts = [...xs].filter((x) => x >= L && x <= Rr).sort((a, b) => a - b);
  const main = hs.vols[0].r[3];
  const out: { x0: number; x1: number; foot: number }[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i],
      b = cuts[i + 1],
      m = (a + b) / 2;
    let foot = -Infinity;
    for (const v of hs.vols)
      if (m > v.r[0] && m < v.r[2]) foot = Math.max(foot, v.r[3]);
    out.push({ x0: a, x1: b, foot: foot === -Infinity ? main : foot });
  }
  return out;
}

/** The sun across the sky, in three steps a day: morning (east), noon,
 * evening (west). The house is lit, and shades itself, for each. */
export function sunStep(lean: number) {
  return lean > 0.33 ? 0.7 : lean < -0.33 ? -0.7 : 0;
}

export function houseSprite(
  scheme: SchemeId,
  tier: Tier,
  winter = false,
  lx = 0,
): KitSprite {
  return volumeSprite(
    `${scheme}${tier}`,
    () => HOUSE_SCHEMES[scheme](tier),
    winter,
    lx,
    true,
  );
}

/** The greenhouse, a volume of glass on a brick knee wall. */
export function greenhouseSprite(winter = false) {
  return volumeSprite('greenhouse', greenhouse, winter, 0, false);
}

/** The barn: drawn once into the ground layer, so lit by the noon sun. */
export function barnSprite(winter = false) {
  return volumeSprite('barn', barn, winter, 0, false);
}

/** A farm building drawn in farmDesigns.ts (round H), by world id. */
export function farmSprite(id: string, winter = false) {
  const build = FARM_DESIGNS[id];
  return build ? volumeSprite(`farm-${id}`, build, winter, 0, false) : null;
}

/** The coop (farmDesigns.ts, round G). */
export function coopSprite(winter = false) {
  return volumeSprite('coop', coop, winter, 0, false);
}

/** A town building (townDesigns.ts), lit through the day like the house. */
export function townSprite(id: TownId, winter = false, lx = 0) {
  return volumeSprite(`town-${id}`, TOWN[id], winter, lx, true);
}

/** Paintings made ahead of time, off the main thread; taken once. */
const stock = new Map<string, HouseArt>();
/** Shadows for more places of the sun, worked out off the main thread. */
const casts = new Map<string, ReturnType<HouseArt['shadow']>>();
export const stockCast = (name: string, sun: [number, number], cast: ReturnType<HouseArt['shadow']>) => void casts.set(`${name}|${sun}`, cast);
export const hasCast = (name: string, sx: number, sy: number) => casts.has(`${name}|${[sx, sy]}`);
export function stockArt(
  name: string,
  winter: boolean,
  lx: number,
  art: Omit<HouseArt, 'shadow'>,
  cast: {
    sun: [number, number];
    cast: ReturnType<HouseArt['shadow']>;
  } | null,
) {
  stock.set(`${name}${winter ? 'w' : ''}${lx}${LOOK.tag}`, {
    ...art,
    shadow: (sx, sy) => {
      if (cast && cast.sun[0] === sx && cast.sun[1] === sy) return cast.cast;
      const more = casts.get(`${name}|${[sx, sy]}`);
      if (more) return more;
      throw new Error('no shadow for this sun');
    },
  });
}

export function volumeSprite(
  name: string,
  build: () => House,
  winter: boolean,
  lx: number,
  hourly: boolean,
): KitSprite {
  const key = `${name}${winter ? 'w' : ''}${lx}${LOOK.tag}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const hs = build();
  const made = stock.get(key);
  const art: HouseArt = made ?? paintHouse(hs, winter, lx);
  stock.delete(key);
  let full: HouseArt | null = null;
  const shadowOf: HouseArt['shadow'] = (sx, sy) => {
    if (!made) return art.shadow(sx, sy);
    try {
      return art.shadow(sx, sy);
    } catch {
      return (full ??= paintHouse(hs, winter, lx)).shadow(sx, sy);
    }
  };
  const door =
    art.opens.find((o) => o.kind === 'door') ??
    art.decors?.find((o) => o.kind === 'double');
  const wins = art.opens.filter((o) => o.kind === 'window');
  const none = { x: 0, y: 0, w: 0, h: 0 };
  const main = hs.vols[0];
  const half = Math.round((main.r[2] - main.r[0]) / 2);
  const shadows = new Map<
    string,
    { cv: HTMLCanvasElement; x0: number; y0: number }
  >();
  const sp: KitSprite = {
    img: toCanvas(art.w, art.h, art.body),
    front: toCanvas(art.w, art.h, art.front),
    frontFoot: art.frontFoot,
    strips: strips(hs, art),
    bodyFoot: art.bodyFoot,
    shadow: toCanvas(1, 1, new Uint8ClampedArray(4)),
    ox: art.ox,
    oy: art.oy,
    foot: art.solids.map((r) => [r[0], r[1], r[2], r[3]]),
    floors: art.floors.map((f) => ({
      r: [f.r[0], f.r[1], f.r[2], f.r[3]],
      h: f.h,
    })),
    anchors: {
      door: door ? door.x + door.w / 2 : 0,
      doorTop: door ? door.y : -26,
      doorWidth: door ? door.w : 14,
      doorHeight: door ? door.h : 26,
      window: wins[0] ?? none,
      gableWindow: none,
      extra: wins.slice(1),
      chimney: art.chims[0] ?? { x: 0, y: art.peak },
      peak: art.peak,
      eave: art.eave,
      half,
      left: art.left,
      right: art.right,
      porch: art.porchFront,
      steps: art.steps,
      flag: Math.round(half * 0.5),
      yard: { x: art.left + 4, y: art.porchFront + 16 },
    },
    mask: () => -1,
    rgba: art.body,
    roof: new Uint8Array(art.w * art.h),
    frac: new Float32Array(art.w * art.h),
    top: -art.oy,
    blocks: [],
    winter: winter
      ? undefined
      : () => volumeSprite(name, build, true, lx, hourly),
    lit: hourly
      ? (l) => (l === lx ? sp : volumeSprite(name, build, winter, l, hourly))
      : undefined,
    shadowFor: (sx, sy, colour) => {
      const k = `${sx.toFixed(2)},${sy.toFixed(2)},${colour}`;
      let s = shadows.get(k);
      if (!s) {
        const m = shadowOf(sx, sy);
        const rgba = new Uint8ClampedArray(m.w * m.h * 4);
        const c = parseInt(colour.replace('#', ''), 16) || 0;
        for (let i = 0; i < m.w * m.h; i++)
          if (m.a[i]) {
            rgba[i * 4] = (c >> 16) & 255;
            rgba[i * 4 + 1] = (c >> 8) & 255;
            rgba[i * 4 + 2] = c & 255;
            rgba[i * 4 + 3] = m.a[i];
          }
        s = { cv: toCanvas(m.w, m.h, rgba), x0: m.x0, y0: m.y0 };
        if (shadows.size > 24) shadows.clear();
        shadows.set(k, s);
      }
      return s;
    },
  };
  cache.set(key, sp);
  return sp;
}
