// Furniture of scheme B, round two: original pixel drawings made by rules,
// each showing its top face the way a top-down farm game does, and all
// sized against the old player (25 px tall):
//
//   piece      w x h   top face   notes
//   barrel     12x16   ellipse    staves, two iron hoops
//   crate      13x13   5 rows     slats and a cross brace
//   table      26x15   8 rows     planks, apron, four legs
//   chair       9x15   3 rows     back, seat, legs; four facings
//   mailbox     8x18   rounded    post, door, red flag
//   pot        12x13   soil rim   plant, terracotta
//   woodpile   22x13   bark tops  log ends stacked
//   sack        9x11   tied neck
//   bucket      8x9    rim + water
//   flowers    11x8    clump
//
// Light comes from the upper left, as on the buildings: left and top
// edges lighter, right and bottom edges darker.
import { h2 } from '@/lib/islandProjection';
import { R, type BaseKey } from './palette';

export type Face = 'down' | 'up' | 'left' | 'right';
export type Pix = { w: number; h: number; col: Int32Array };
export const FURNITURE = [
  'barrel',
  'crate',
  'table',
  'chair',
  'mailbox',
  'pot',
  'woodpile',
  'sack',
  'bucket',
  'flowers',
] as const;
export type FurnKind = (typeof FURNITURE)[number];

const fl = Math.floor;
function pix(w: number, h: number) {
  const p: Pix = { w, h, col: new Int32Array(w * h).fill(-1) };
  const put = (x: number, y: number, c: number) => {
    x = fl(x);
    y = fl(y);
    if (c >= 0 && x >= 0 && y >= 0 && x < w && y < h) p.col[y * w + x] = c;
  };
  const get = (x: number, y: number) =>
    x < 0 || y < 0 || x >= w || y >= h ? -1 : p.col[y * w + x];
  return { p, put, get };
}
const rr = (k: BaseKey) => R(k);

function barrel(seed: number): Pix {
  const { p, put } = pix(12, 16);
  const wd = rr('woodWarm'),
    ir = rr('iron');
  const cx = 6;
  // Body: bulges at the middle; staves 2 px, lit left, dark right.
  for (let y = 3; y < 16; y++) {
    const t = (y - 3) / 12;
    const hw = 5 + Math.sin(t * Math.PI) * 1;
    for (let x = fl(cx - hw); x < cx + hw; x++) {
      const u = (x - (cx - hw)) / (2 * hw);
      let c = u < 0.2 ? wd[4] : u < 0.55 ? wd[3] : u < 0.85 ? wd[2] : wd[1];
      if ((x & 1) === 0 && u > 0.1 && u < 0.9 && h2(x, 3) < 0.5)
        c = wd[Math.max(1, u < 0.5 ? 3 : 1)];
      if (y === 6 || y === 7 || y === 12 || y === 13)
        c =
          y === 6 || y === 12
            ? u < 0.4
              ? ir[4]
              : ir[3]
            : u < 0.4
              ? ir[2]
              : ir[1];
      if (y === 15) c = wd[0];
      put(x, y, c);
    }
  }
  // Top: an ellipse of lid boards inside a darker rim.
  for (let y = 0; y < 6; y++)
    for (let x = 0; x < 12; x++) {
      const dx = (x + 0.5 - cx) / 5.6,
        dy = (y + 0.5 - 2.8) / 2.6;
      const d = dx * dx + dy * dy;
      if (d > 1) continue;
      let c =
        d > 0.62
          ? dx + dy < 0
            ? wd[4]
            : wd[2]
          : (x + y + seed) % 4 === 0
            ? wd[3]
            : wd[4];
      if (d <= 0.62 && dy > 0.35) c = wd[3];
      if (d <= 0.62 && dx < -0.2 && dy < -0.1) c = wd[5];
      put(x, y, c);
    }
  return p;
}

function crate(): Pix {
  const { p, put } = pix(13, 13);
  const w = rr('woodHoney'),
    dk = rr('woodDark');
  // Top face (rows 0..4): three boards with gaps.
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 13; x++) {
      let c = y === 0 ? w[5] : y === 2 ? w[2] : y === 4 ? w[2] : w[4];
      if (x === 0) c = w[5];
      if (x === 12) c = w[2];
      put(x, y, c);
    }
  // Front face (rows 5..12): slats, corner posts, a cross brace.
  for (let y = 5; y < 13; y++)
    for (let x = 0; x < 13; x++) {
      const corner = x < 2 || x > 10 || y === 5 || y === 12;
      let c = corner
        ? x < 2
          ? w[3]
          : x > 10
            ? dk[3]
            : y === 5
              ? w[4]
              : dk[2]
        : (y - 6) % 3 === 2
          ? dk[3]
          : w[2];
      // Diagonal brace from bottom-left to top-right.
      const bx = 2 + ((12 - y) * 9) / 6;
      if (!corner && Math.abs(x - bx) < 1.1) c = x < bx ? w[4] : w[3];
      put(x, y, c);
    }
  return p;
}

function table(): Pix {
  const { p, put } = pix(26, 15);
  const w = rr('woodWarm'),
    dk = rr('woodDark');
  // Legs first (the back two show under the apron).
  for (const [x, y0, c] of [
    [3, 9, dk[1]],
    [21, 9, dk[1]],
    [1, 9, w[3]],
    [23, 9, w[1]],
  ] as const)
    for (let y = y0; y < 15; y++) {
      put(x, y, c);
      put(x + 1, y, x < 13 ? w[2] : dk[2]);
    }
  // Top (rows 0..7): long planks across, lit back edge, a knot or two.
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 26; x++) {
      let c =
        y === 0
          ? w[5]
          : y % 3 === 0
            ? w[2]
            : (x + y * 7) % 11 === 0
              ? w[3]
              : w[4];
      if (x === 0 && y > 0) c = w[5];
      if (x === 25) c = w[2];
      if (y === 4 && x === 17) c = w[1];
      put(x, y, c);
    }
  // Front apron (rows 8..9): the edge of the top seen from the front.
  for (let x = 0; x < 26; x++) {
    put(x, 8, x === 0 ? w[3] : w[2]);
    put(x, 9, dk[2]);
  }
  return p;
}

function chair(face: Face): Pix {
  const { p, put } = pix(11, 15);
  const w = rr('woodHoney'),
    dk = rr('woodDark');
  const leg = (x: number, y0: number, y1: number, c: number) => {
    for (let y = y0; y < y1; y++) put(x, y, c);
  };
  if (face === 'down' || face === 'up') {
    // 9 wide, centred.
    const L = 1,
      Rr = 9;
    if (face === 'down') {
      // Back behind the seat: two posts and two rails, seen from the front.
      for (let y = 0; y < 8; y++) {
        put(L, y, w[4]);
        put(Rr, y, dk[3]);
        if (y === 0 || y === 1 || y === 4)
          for (let x = L + 1; x < Rr; x++)
            put(x, y, y === 0 ? w[5] : y === 1 ? w[3] : w[2]);
      }
      // Seat top (rows 8..10), its front edge (row 11), front legs.
      for (let y = 8; y < 12; y++)
        for (let x = L; x <= Rr; x++)
          put(
            x,
            y,
            y === 11
              ? dk[2]
              : x === L
                ? w[5]
                : x === Rr
                  ? w[2]
                  : y === 8
                    ? w[3]
                    : w[4],
          );
      leg(L, 12, 15, w[3]);
      leg(Rr, 12, 15, dk[2]);
      leg(L + 2, 12, 14, dk[1]);
      leg(Rr - 2, 12, 14, dk[1]);
    } else {
      // Seen from behind: the back is a solid board panel in front of
      // the seat; the seat shows only as a strip each side of it.
      for (let y = 7; y < 9; y++)
        for (let x = L; x <= Rr; x++) put(x, y, y === 7 ? w[4] : dk[2]);
      leg(L, 9, 15, w[3]);
      leg(Rr, 9, 15, dk[2]);
      leg(L + 2, 10, 14, dk[1]);
      leg(Rr - 2, 10, 14, dk[1]);
      for (let y = 0; y < 10; y++)
        for (let x = L + 1; x < Rr; x++)
          put(
            x,
            y,
            y === 0
              ? w[5]
              : y === 9
                ? dk[1]
                : (x - L) % 3 === 0
                  ? dk[3]
                  : x < 4
                    ? w[3]
                    : w[2],
          );
    }
    return p;
  }
  // Side view: back post rises at one end, seat runs toward the facing.
  const back = face === 'left' ? 9 : 1,
    dir = face === 'left' ? -1 : 1;
  for (let y = 0; y < 15; y++) {
    put(back, y, y < 11 ? w[4] : w[3]);
    put(back + dir * -0, y, y < 11 ? w[4] : w[3]);
  }
  put(back - dir, 0, w[5]);
  for (const y of [2, 5]) put(back + dir, y, dk[2]);
  // Seat: top 3 rows, edge 1 row.
  for (let i = 0; i < 8; i++) {
    const x = back + dir * i;
    for (let y = 8; y < 11; y++) put(x, y, y === 8 ? w[5] : w[4]);
    put(x, 11, dk[2]);
  }
  leg(back + dir * 7, 12, 15, dk[2]);
  leg(back + dir * 6, 12, 14, dk[1]);
  leg(back + dir * 1, 12, 14, dk[1]);
  return p;
}

function mailbox(): Pix {
  const { p, put } = pix(9, 18);
  const b = rr('blue'),
    wd = rr('woodDark'),
    red = rr('red');
  // Post.
  for (let y = 9; y < 18; y++) {
    put(3, y, wd[3]);
    put(4, y, wd[2]);
  }
  // Box: a rounded top (rows 0..3) seen from above-front, then the front.
  for (let y = 0; y < 9; y++)
    for (let x = 0; x < 8; x++) {
      if (y === 0 && (x === 0 || x === 7)) continue;
      let c =
        y < 4
          ? y === 0
            ? b[5]
            : x < 2
              ? b[5]
              : x > 5
                ? b[2]
                : b[4]
          : x === 0
            ? b[3]
            : x === 7
              ? b[1]
              : b[2];
      // The door: a frame on the front face.
      if (
        y >= 4 &&
        x >= 1 &&
        x <= 6 &&
        (y === 4 || y === 8 || x === 1 || x === 6)
      )
        c = b[1];
      if (y === 6 && x === 5) c = 0xe8d8a0; // latch
      put(x, y, c);
    }
  // Flag on the right side, raised.
  for (let y = 1; y < 6; y++) put(8, y, red[2]);
  put(7, 1, red[4]);
  put(7, 2, red[3]);
  return p;
}

function pot(seed: number): Pix {
  const { p, put } = pix(12, 13);
  const t = rr('brick'),
    lf = rr('leaf');
  // Pot: a rim seen from above (soil inside), the body narrowing down.
  for (let y = 5; y < 13; y++) {
    const hw = y < 8 ? 5.5 : 5 - (y - 8) * 0.4;
    for (let x = fl(6 - hw); x < 6 + hw; x++) {
      const u = (x - (6 - hw)) / (2 * hw);
      let c = u < 0.25 ? t[4] : u < 0.7 ? t[3] : t[1];
      if (y === 5 || y === 7) c = y === 5 ? t[5] : t[2];
      if (y === 6) c = u < 0.12 || u > 0.88 ? t[4] : 0x3a2a24; // soil
      put(x, y, c);
    }
  }
  // Plant: leaves fanning up out of the soil.
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (0.12 + 0.76 * (i / 8));
    const len = 4 + h2(i, seed) * 3;
    for (let k = 1; k < len; k++)
      put(
        6 + Math.cos(a) * k * 1.1,
        6 + Math.sin(a) * k,
        k > len - 2 ? lf[4] : i < 4 ? lf[3] : lf[2],
      );
  }
  for (let i = 0; i < 3; i++)
    put(3 + i * 3, 1 + (i % 2), [0xf0d060, 0xe88aa0, 0xf6f0e0][i]);
  return p;
}

function woodpile(): Pix {
  const { p, put } = pix(22, 13);
  const b = rr('bark'),
    w = rr('woodHoney');
  // Rows of logs: 3, then 2, then 1. Each log: bark top, end grain front.
  const rows = [
    [0, 3],
    [3, 2],
    [6, 1],
  ];
  rows.forEach(([x0, n], r) => {
    const y0 = 7 - r * 4;
    for (let i = 0; i < n; i++) {
      const lx = x0 + 1 + i * 7;
      // bark top strip
      for (let x = lx; x < lx + 7; x++) put(x, y0 - 1, x === lx ? b[4] : b[3]);
      // end grain: a 7x6 disc
      for (let y = 0; y < 6; y++)
        for (let x = 0; x < 7; x++) {
          const dx = (x + 0.5 - 3.5) / 3.5,
            dy = (y + 0.5 - 3) / 3;
          const d = dx * dx + dy * dy;
          if (d > 1) continue;
          const c = d > 0.6 ? b[2] : d > 0.3 ? w[3] : d > 0.08 ? w[4] : w[2];
          put(lx + x, y0 + y, c);
        }
    }
  });
  return p;
}

function sack(): Pix {
  const { p, put } = pix(9, 11);
  const c = rr('cream');
  for (let y = 2; y < 11; y++) {
    const hw = y < 4 ? 2 : 4 - (y > 9 ? 1 : 0);
    for (let x = fl(4.5 - hw); x < 4.5 + hw; x++) {
      const u = (x - (4.5 - hw)) / (2 * hw);
      put(x, y, y === 4 ? c[1] : u < 0.3 ? c[4] : u < 0.75 ? c[3] : c[2]);
    }
  }
  put(3, 1, c[3]);
  put(5, 1, c[3]);
  put(4, 0, c[4]);
  return p;
}

function bucket(): Pix {
  const { p, put } = pix(8, 9);
  const g = rr('woodGrey'),
    ir = rr('iron');
  for (let y = 2; y < 9; y++)
    for (let x = 0; x < 8; x++) {
      if (y > 6 && (x === 0 || x === 7)) continue;
      put(
        x,
        y,
        y === 4 || y === 7 ? ir[2] : x < 2 ? g[4] : x > 5 ? g[1] : g[3],
      );
    }
  for (let x = 1; x < 7; x++) {
    put(x, 1, g[5]);
    put(x, 2, x < 3 ? 0x6aa0c0 : 0x4a80a8);
  }
  put(0, 0, ir[3]);
  put(7, 0, ir[3]);
  return p;
}

function flowers(seed: number): Pix {
  const { p, put } = pix(11, 8);
  const lf = rr('leaf');
  for (let x = 1; x < 10; x++)
    for (let y = 4; y < 8; y++)
      if (h2(x, y + seed) < 0.75) put(x, y, y > 5 ? lf[2] : lf[3]);
  const cols = [0xf0d060, 0xe88aa0, 0xf6f0e0, 0xb090e0];
  for (let i = 0; i < 5; i++) {
    const x = 1 + fl(h2(i, seed) * 9),
      y = 1 + fl(h2(i + 5, seed) * 4);
    const c = cols[(i + seed) % 4];
    put(x, y, c);
    put(x + 1, y, c);
    put(x, y + 1, lf[1]);
  }
  return p;
}

/** A piece of furniture, its base centre at (w / 2, h - 1). */
export function furniture(kind: FurnKind, face: Face = 'down', seed = 1): Pix {
  switch (kind) {
    case 'barrel':
      return barrel(seed);
    case 'crate':
      return crate();
    case 'table':
      return table();
    case 'chair':
      return chair(face);
    case 'mailbox':
      return mailbox();
    case 'pot':
      return pot(seed);
    case 'woodpile':
      return woodpile();
    case 'sack':
      return sack();
    case 'bucket':
      return bucket();
    case 'flowers':
      return flowers(seed);
  }
}
