// Hand-drawn materials for scheme B on real geometry.
//
// Scheme B of the first art round painted each building as flat layers and
// so could only draw a few shapes. Now the shape comes from the same solids
// as scheme A (any roof, wing or porch), and every surface is filled with
// B's hand-drawn pixels: tiles for walls and roofs, whole little drawings
// for doors, windows, shutters and flower boxes. Texture rows are laid out
// in screen pixels, so one texture pixel is one game pixel at any facing.
import type { Mat, V3 } from '@/lib/islandProjection';
import { h2 } from '@/lib/islandProjection';
import type { Block } from './kit';
import { R, type BaseKey, type RGBn } from './palette';
import {
  DOOR,
  DOOR_PLAIN,
  FLOWERBOX,
  ROUND,
  SHUTTER,
  sprPx,
  TILES,
  WINDOW,
  type Spr,
} from './pixels';
import { roofPx, stonePx, tilePx, wallPx } from './paintB';

const fl = Math.floor;

export type HandOpen = {
  kind: 'door' | 'window' | 'round';
  u0: number;
  z0: number;
  w: number;
  h: number;
  color: BaseKey;
  shutters: BaseKey | null;
  box: boolean;
  glazed: boolean;
};

// A sprite stretched over [a, b] x [z0, z1] (nearest), sampled at (u, z).
function over(
  s: Spr,
  u: number,
  z: number,
  a: number,
  b: number,
  z0: number,
  z1: number,
  ramp: RGBn[],
) {
  if (u < a || u >= b || z < z0 || z >= z1) return -1;
  const sx = Math.min(s.w - 1, fl(((u - a) / (b - a)) * s.w));
  const sy = Math.min(s.h - 1, fl(((z1 - z) / (z1 - z0)) * s.h));
  return sprPx(s, sx, sy, ramp);
}

/** An opening's own pixels (frame included), or -1. */
export function handOpening(o: HandOpen, u: number, z: number): number {
  const { u0, z0, w, h } = o;
  if (o.kind === 'door') {
    const s = o.glazed ? DOOR : DOOR_PLAIN;
    return over(s, u, z, u0 - 2, u0 + w + 2, z0, z0 + h + 2, R(o.color));
  }
  if (o.kind === 'round')
    return over(
      ROUND,
      u,
      z,
      u0 - 1,
      u0 + w + 1,
      z0 - 1,
      z0 + h + 1,
      R('cream'),
    );
  let c = over(
    WINDOW,
    u,
    z,
    u0 - 2,
    u0 + w + 2,
    z0 - 2,
    z0 + h + 2,
    R('cream'),
  );
  if (c >= 0) return c;
  if (o.shutters) {
    const sw = Math.max(3, Math.round(w * 0.42));
    const r = R(o.shutters);
    c = over(SHUTTER, u, z, u0 - 2 - sw, u0 - 2, z0 - 1, z0 + h + 1, r);
    if (c >= 0) return c;
    c = over(SHUTTER, u, z, u0 + w + 2, u0 + w + 2 + sw, z0 - 1, z0 + h + 1, r);
    if (c >= 0) return c;
  }
  if (o.box) {
    const bh = Math.max(4, Math.round(((w + 4) * 6) / 16));
    c = over(
      FLOWERBOX,
      u,
      z,
      u0 - 2,
      u0 + w + 2,
      z0 - 2 - bh,
      z0 - 2,
      R('woodWarm'),
    );
    if (c >= 0) return c;
  }
  return -1;
}

/** A wall face of a block: hand tiles, openings drawn over them. */
export function handWall(
  bl: Block,
  len: number,
  seed: number,
  opens: HandOpen[],
): Mat {
  return (u, _v, p) => {
    for (const o of opens) {
      const c = handOpening(o, u, p[2]);
      if (c >= 0) return c;
    }
    return wallPx(bl, u, p[2], len, seed);
  };
}

/**
 * A roof slope. Courses run level on the screen on slopes that face the
 * viewer; on slopes seen end-on (front gables, hip ends) they follow the
 * rake, as a pixel artist draws them.
 */
export function handRoof(
  kind: string,
  tone: BaseKey,
  seed: number,
  endOn: boolean,
): Mat {
  const r = R(tone);
  return (_u, _v, p: V3) =>
    endOn
      ? roofPx(kind, p[0] + 0.5, p[2] - p[1], r, seed + 5)
      : roofPx(kind, p[0], p[2] - p[1], r, seed);
}

export function handRidge(tone: BaseKey): Mat {
  const r = R(tone);
  return (u, v, p) => {
    const t = TILES.ridge;
    return sprPx(
      t,
      ((fl(p[0] + p[1]) % t.w) + t.w) % t.w,
      Math.min(t.h - 1, Math.max(0, fl(3 - (p[2] % 4)))),
      r,
    );
  };
}

/** Fascia and trims: a plank with a lit top edge. */
export function handTrim(tone: BaseKey): Mat {
  const r = R(tone);
  return (u, v, p) => {
    const k = h2(fl(u / 9), 7);
    return fl(p[2] * 2) % 5 === 0 ? r[4] : k < 0.2 ? r[2] : r[3];
  };
}

/** Deck boards seen from above, running left to right. */
export function handDeck(tone: BaseKey, seed: number): Mat {
  const r = R(tone);
  return (u, v, p) => {
    const row = fl(-p[1] / 4);
    const t = TILES.plank;
    return tilePx(
      t,
      p[0] + h2(row, seed) * 24,
      ((fl(-p[1]) % 4) + 4) % 4,
      r,
      fl((p[0] + h2(row, seed) * 24) / 24),
      row,
      seed,
    );
  };
}

/** Rough stone (chimneys, plinths, bridge walls). */
export function handStone(tone: BaseKey, seed: number, coursed = false): Mat {
  const r = R(tone);
  return (u, v, p) => stonePx(u, p[2], r, seed, coursed);
}

/** Log or post: rounded with a lit left side. */
export function handPost(tone: BaseKey): Mat {
  const r = R(tone);
  return (u, v, p) => {
    const k = h2(fl(p[2] / 3), fl(p[0] + p[1]));
    return k < 0.1 ? r[2] : r[3];
  };
}

/** A woodshed full of split logs: round ends in staggered rows. */
const LOG6 = ['.2332.', '234432', '345543', '234432', '.2332.'];
export function handFirewood(): Mat {
  const r = R('woodHoney');
  return (u, _v, p) => {
    // Logs stacked to about two thirds of the height; dark shed above.
    if (p[2] > 14) return p[2] > 18 ? 0x2c2226 : 0x3a2c2a;
    const row = fl(p[2] / 5);
    const x = u + (row % 2) * 3;
    const cx = ((fl(x) % 6) + 6) % 6,
      cy = 4 - (((fl(p[2]) % 5) + 5) % 5);
    const ch = LOG6[cy][cx];
    if (ch === '.') return 0x2a1e1e;
    const k = +ch - (h2(fl(x / 6), row) < 0.3 ? 1 : 0);
    return r[Math.max(0, Math.min(4, k))];
  };
}
