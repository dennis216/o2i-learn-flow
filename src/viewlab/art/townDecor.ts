// Facade parts for the town's buildings, drawn pixel by pixel at the size
// asked for: display windows with goods behind the glass, arched windows,
// glazed double doors with a transom, striped awnings, sign boards and
// hanging signs with a picture, a clock, wall lanterns, notice boards,
// balconies, string courses, pilasters, ivy and a flag.
//
// Each painter answers "what colour is pixel (i, j) of this part", or -1
// where the part is open; house.ts places the part on its wall, tests it
// against everything nearer and lights it with the rest of the house.
//
// Colours come from the island's ramps (palette.ts) and the fixed colours
// of pixels.ts, so the parts sit in the same light and the same palette as
// the farmhouse.

import { FIXED } from './pixels';
import { R, type BaseKey, type RGBn } from './palette';
import { h2 } from '@/lib/islandProjection';

export type Icon =
  | 'book'
  | 'pi'
  | 'apple'
  | 'cup'
  | 'bread'
  | 'paw'
  | 'fish'
  | 'scroll'
  | 'house'
  | 'anchor'
  | 'sigma'
  | 'flower'
  | 'letter'
  | 'leaf'
  | 'bed'
  | 'anvil'
  | 'saw'
  | 'pick'
  | 'none';

export type DecorKind =
  | 'stall'
  | 'xdoor'
  | 'loft'
  | 'shop'
  | 'arch'
  | 'double'
  | 'awning'
  | 'sign'
  | 'hang'
  | 'clock'
  | 'lamp'
  | 'board'
  | 'balcony'
  | 'course'
  | 'pilaster'
  | 'vine'
  | 'flag'
  | 'emblem'
  | 'menu'
  | 'net'
  | 'vent'
  | 'beam'
  | 'brace'
  | 'pophole'
  | 'hatch';

export type HDecor = {
  /** The volume whose front wall it hangs on. */
  vol: string;
  kind: DecorKind;
  openBay?: boolean;
  hardware?: boolean;
  x: number; // centre (world x)
  z: number; // bottom edge above the ground
  w: number;
  h: number;
  tone?: BaseKey | RGBn; // frame, leaves, canvas stripe...
  tone2?: BaseKey | RGBn; // second colour: canvas ground, sign field...
  icon?: Icon;
  /** Goods behind a display window. */
  goods?: 'produce' | 'bread' | 'books' | 'pets' | 'fish' | 'cups' | 'papers';
  /** How far it stands out from the wall (awning, balcony, flag). */
  out?: number;
  seed?: number;
};

const F = FIXED;
const ramp = (t: BaseKey | RGBn | undefined, d: BaseKey) => R(t ?? d);

// ---------------------------------------------------------------------------
// Pictures for signs (9 x 9). '1'..'4' steps of the ink ramp, letters fixed.

const ICONS: Record<Exclude<Icon, 'none'>, string[]> = {
  flower: ['...rrr...', '..rrrrr..', '.rr.y.rr.', '.r.yyy.r.', '.rr.y.rr.', '..rrrrr..', '...r1r...', '..11111..', '....1....'],
  letter: ['.........', '111111111', '1t1ttt1t1', '1tt1t1tt1', '1ttt1ttt1', '1ttttttt1', '111111111', '.........', '.........'],
  leaf: ['......11.', '....1111.', '..11111..', '.1111.11.', '.11.111..', '.1.1111..', '.11111...', '1.11.....', '1........'],
  bed: ['.........', '1........', '1........', '1ttt.....', '1ttt11111', '111111111', '111111111', '1.......1', '1.......1'],
  anvil: ['.........', '.11111111', '111111111', '..111111.', '...1111..', '....11...', '...1111..', '..111111.', '.........'],
  saw: ['.........', '11.......', '1.1......', '1.111111.', '111111111', '..1111111', '..1.1.1.1', '.........', '.........'],
  pick: ['..11111..', '.1111111.', '11..11.11', '1...11..1', '....11...', '....11...', '....11...', '....11...', '....11...'],
  book: [
    '.........',
    '.11...11.',
    '1ttt1ttt1',
    '1tTt1tTt1',
    '1ttt1ttt1',
    '1tTt1tTt1',
    '1ttt1ttt1',
    '.1111111.',
    '.........',
  ],
  pi: [
    '.........',
    '.1111111.',
    '1111111..',
    '..11.11..',
    '..11.11..',
    '..11.11..',
    '..11.11..',
    '.11..111.',
    '.........',
  ],
  sigma: [
    '.........',
    '.1111111.',
    '.11....1.',
    '..11.....',
    '...11....',
    '..11.....',
    '.11....1.',
    '.1111111.',
    '.........',
  ],
  apple: [
    '....E....',
    '...Ee....',
    '.rr.1rr..',
    'rrrrrrrr.',
    'rwrrrrrr.',
    'rrrrrrrr.',
    '.rrrrrr..',
    '..rr.rr..',
    '.........',
  ],
  cup: [
    '..2.2....',
    '...2.2...',
    '.........',
    '.ttttttt.',
    '.tTTTTt1t',
    '.tTTTTt.t',
    '.ttttttt.',
    '1111111..',
    '.........',
  ],
  bread: [
    '.........',
    '...kkkk..',
    '.kkKkKkk.',
    'kKkkKkkKk',
    'kkkkkkkkk',
    'KkkkkkkkK',
    '.KKKKKKK.',
    '.........',
    '.........',
  ],
  paw: [
    '.........',
    '.1.1.1...',
    '.1.1.1.1.',
    '.......1.',
    '..111....',
    '.11111...',
    '.11111...',
    '..111....',
    '.........',
  ],
  fish: [
    '.........',
    '.........',
    '....GGG..',
    '1..GgwGG.',
    '11GgGGxGG',
    '1..GGGGG.',
    '....GGG..',
    '.........',
    '.........',
  ],
  scroll: [
    '.........',
    '.ttttttt.',
    'tT11111Tt',
    '.t11.11t.',
    '.t11111t.',
    '.t1.111t.',
    'tT11111Tt',
    '.ttttttt.',
    '.........',
  ],
  house: [
    '....1....',
    '...111...',
    '..11111..',
    '.1111111.',
    '..1t1t1..',
    '..1t1t1..',
    '..11111..',
    '.........',
    '.........',
  ],
  anchor: [
    '....1....',
    '...1.1...',
    '....1....',
    '..11111..',
    '....1....',
    '1...1...1',
    '.1..1..1.',
    '..11111..',
    '.........',
  ],
};

function iconPx(icon: Icon, i: number, j: number, ink: RGBn[]): number {
  if (icon === 'none') return -1;
  const ch = ICONS[icon][j]?.[i];
  if (!ch || ch === '.') return -1;
  if (ch >= '0' && ch <= '5') return ink[+ch];
  return F[ch] ?? -1;
}

// ---------------------------------------------------------------------------
// Goods behind glass: little shapes on two shelves.

const GOODS: Record<NonNullable<HDecor['goods']>, number[]> = {
  produce: [0xd85a5a, 0xf2a03c, 0x7fb04a, 0xe8d05a, 0xb04a6a, 0x5f9a48],
  bread: [0xd8a058, 0xc08440, 0xe8c080, 0xa8683a, 0xf0d8a0],
  books: [0xa8483c, 0x3f6f9a, 0x4f8a5a, 0xc8a040, 0x6a4a8a, 0xe8dcc0],
  pets: [0xe8d8b8, 0xc89060, 0x6aa0d8, 0xd85a5a, 0x8a6a4a],
  fish: [0x8fb4c8, 0xc8d8e0, 0xd88a5a, 0x6a8aa0, 0xb0c0b0],
  cups: [0xf0ece0, 0x8a5a3a, 0xd8b890, 0x6a4a3a, 0xe8a0a0],
  papers: [0xf2eee0, 0xe0dccc, 0xc8c0a8, 0xa8c0d8],
};

// ---------------------------------------------------------------------------
// The painters. Each returns a colour or -1.

export type Px = (i: number, j: number) => number;

/** A display window: a heavy frame, a transom row, deep glass with a
 * diagonal glint, mullions, and goods on two shelves behind. */
function shop(d: HDecor): Px {
  const fr = ramp(d.tone, 'woodDark');
  const { w, h } = d;
  const gl = GOODS[d.goods ?? 'produce'];
  const tr = Math.max(4, Math.round(h * 0.22)); // transom height
  const panes = Math.max(2, Math.round((w - 4) / 11));
  const pw = (w - 4) / panes;
  return (i, j) => {
    // frame
    if (j < 2) return j === 0 ? fr[1] : fr[3];
    if (j >= h - 3) return j === h - 3 ? fr[4] : j === h - 2 ? fr[3] : fr[1];
    if (i < 2 || i >= w - 2) return i === 0 || i === w - 1 ? fr[1] : fr[3];
    const u = i - 2;
    const k = Math.floor(u / pw),
      e = u - k * pw;
    if (e < 1 && k > 0) return fr[2]; // mullion
    if (j === tr || j === tr + 1) return j === tr ? fr[4] : fr[2]; // transom bar
    const gj = j < tr ? j - 2 : j - tr - 2,
      gh = j < tr ? tr - 2 : h - tr - 5;
    // diagonal glint across the pane
    const diag = (e + gj * 0.8) % (pw * 2.4);
    if (diag > 2 && diag < 3.2) return F.w;
    if (diag > 3.2 && diag < 4.4) return F.g;
    if (j < tr) return gj < 1 ? F.G : F.H;
    // goods: two shelves, items 2-3 px, lit from the glass
    const shelf1 = Math.round(gh * 0.45),
      shelf2 = gh - 1;
    if (gj === shelf1 || gj === shelf2) return fr[2];
    const band = gj < shelf1 ? shelf1 - gj : shelf2 - gj; // height above shelf
    if (band >= 1 && band <= 3) {
      const slot = Math.floor((u + (gj < shelf1 ? 0 : 1)) / 3);
      const v = h2(slot, (gj < shelf1 ? 3 : 7) + (d.seed ?? 0));
      if (v < 0.78 && (u % 3 !== 2 || band === 1)) {
        const c = gl[Math.floor(v * 9) % gl.length];
        if (band === 3 && u % 3 === 0) return gj < 2 ? F.G : F.H; // round tops
        return c;
      }
    }
    return gj < 2 ? F.G : F.H;
  };
}

/** A tall arched window: stone frame with a keystone, a cross of bars,
 * a semicircular head, a sill. */
function arch(d: HDecor): Px {
  const fr = ramp(d.tone, 'cream');
  const { w, h } = d;
  const r = w / 2,
    cx = (w - 1) / 2;
  return (i, j) => {
    // sill
    if (j >= h - 2) return j === h - 2 ? fr[5] : fr[2];
    const y = j - r;
    if (j < r) {
      const dd = Math.hypot(i - cx, r - j - 0.5);
      if (dd > r) return -1;
      if (dd > r - 2) {
        // keystone at the crown
        if (Math.abs(i - cx) < 1.6 && j < 3) return fr[3];
        return dd > r - 1 ? fr[2] : fr[4];
      }
      // fan bars
      const a = Math.atan2(r - j - 0.5, i - cx);
      if (Math.abs(i - cx) < 0.6 || Math.abs(a - Math.PI / 4) < 0.08 || Math.abs(a - (3 * Math.PI) / 4) < 0.08)
        return fr[3];
      return dd < 2 ? fr[3] : (i + j) % 7 === 0 ? F.g : F.G;
    }
    if (i < 2 || i >= w - 2) return i === 0 || i === w - 1 ? fr[2] : fr[4];
    if (Math.abs(i - cx) < 0.6) return fr[3];
    if (Math.abs(y - (h - r) * 0.42) < 0.6) return fr[3];
    const diag = (i + j * 0.7) % 11;
    if (diag < 1.2) return F.w;
    if (diag < 2.4) return F.g;
    return j - r < (h - r) * 0.42 ? F.G : F.H;
  };
}

/** Double doors: two leaves with a glazed upper panel and a raised lower
 * panel, brass handles meeting in the middle, a glazed transom. */
function double(d: HDecor): Px {
  const fr = R('cream');
  const lf = ramp(d.tone, 'woodWarm');
  const { w, h } = d;
  const tr = 5;
  const half = (w - 4) / 2;
  return (i, j) => {
    if (j < 2) return j === 0 ? fr[2] : fr[4];
    if (i < 2 || i >= w - 2) return i === 0 || i === w - 1 ? fr[2] : fr[4];
    if (j < tr + 2) {
      // transom: fanned glass
      if (j === tr + 1) return fr[3];
      const u = i - 2;
      if (u % Math.max(3, Math.round(half / 2)) === 0) return fr[3];
      return j < 4 ? F.g : F.G;
    }
    if (j >= h - 1) return F.U;
    const u = i - 2,
      side = u < half ? 0 : 1,
      e = side ? u - half : u;
    if (Math.abs(u - half + 0.5) < 1) return lf[0]; // meeting stile
    const jj = j - tr - 2,
      lh = h - tr - 3;
    if (e < 1.5 || e > half - 1.5 || jj < 1.5 || jj > lh - 1.5)
      return e < 0.8 || jj < 0.8 ? lf[4] : lf[2];
    // handle
    if (jj > lh * 0.5 - 1 && jj < lh * 0.5 + 2 && Math.abs(e - (side ? 2.5 : half - 2.5)) < 0.8)
      return jj < lh * 0.5 + 0.5 ? F.k : F.K;
    if (jj < lh * 0.45) {
      // glass with bars
      if (Math.abs(e - half / 2) < 0.5) return lf[1];
      const diag = (e + jj) % 9;
      return diag < 1.3 ? F.w : jj < 3 ? F.g : F.G;
    }
    if (Math.abs(jj - lh * 0.45 - 1) < 1) return lf[3];
    // raised panel
    const pe = Math.min(e - 2, half - 2 - e, jj - lh * 0.45 - 2, lh - 3 - jj);
    if (pe < 0) return lf[3];
    if (pe < 1) return e - 2 < 1 || jj - lh * 0.45 - 2 < 1 ? lf[4] : lf[1];
    return lf[3];
  };
}

/** A sign board: a moulded frame, a field, a picture in the middle and
 * the board's lit top edge. */
function sign(d: HDecor): Px {
  const fr = ramp(d.tone, 'woodDark');
  const fl = ramp(d.tone2, 'cream');
  const ink = R('woodDark');
  const { w, h } = d;
  const ic = d.icon ?? 'none';
  const ix = Math.floor((w - 9) / 2),
    iy = Math.floor((h - 9) / 2);
  return (i, j) => {
    if (i === 0 || j === 0 || i === w - 1 || j === h - 1) return fr[0];
    if (i === 1 || j === 1 || i === w - 2 || j === h - 2)
      return j === 1 ? fr[4] : j === h - 2 ? fr[1] : fr[2];
    const c = iconPx(ic, i - ix, j - iy, ink);
    if (c >= 0) return c;
    // little dots like painted letters either side of the picture
    if (w > 22 && Math.abs(j - h / 2) < 1 && (i < ix - 2 || i > ix + 10) && i > 3 && i < w - 4)
      return i % 3 === 0 ? -1 : ink[2];
    return (i + j * 3) % 11 === 0 ? fl[3] : fl[4];
  };
}

/** A hanging sign on an iron bracket. */
function hang(d: HDecor): Px {
  const iron = R('iron');
  const { w, h } = d;
  const bh = 3; // bracket rows
  const board = sign({ ...d, h: h - bh - 1 });
  return (i, j) => {
    if (j === 0) return i < w - 1 ? iron[2] : iron[0];
    if (j === 1 && (i === 0 || i === w - 1)) return iron[1];
    if (j < bh + 1) return (i === 2 || i === w - 3) && j > 0 ? iron[3] : -1;
    return board(i, j - bh - 1);
  };
}

/** A clock face in a moulded round frame; hands at ten to two. */
function clock(d: HDecor): Px {
  const fr = ramp(d.tone, 'woodDark');
  const { w } = d;
  const r = w / 2,
    c = (w - 1) / 2;
  return (i, j) => {
    const dd = Math.hypot(i - c, j - c);
    if (dd > r) return -1;
    if (dd > r - 1) return fr[1];
    if (dd > r - 2.2) return j < c ? fr[4] : fr[2];
    // hour marks
    const a = Math.atan2(j - c, i - c);
    const near = (Math.round((a / (2 * Math.PI)) * 12) * 2 * Math.PI) / 12;
    if (dd > r - 3.4 && Math.abs(a - near) < 0.12) return F.U;
    // hands
    const hx = i - c,
      hy = j - c;
    const along = (ax: number, ay: number, len: number) => {
      const t = hx * ax + hy * ay;
      return t > -0.5 && t < len && Math.abs(hx * ay - hy * ax) < 0.6;
    };
    if (along(-0.6, -0.8, r * 0.5)) return F.U;
    if (along(0.85, -0.5, r * 0.75)) return F.x;
    if (dd < 1) return F.K;
    return (i + j) % 5 === 0 ? 0xe8e2d0 : 0xf4f0e2;
  };
}

/** A wall lantern: bracket, a glass box with a flame, a little roof. */
function lamp(d: HDecor): Px {
  const iron = R('iron');
  const { w, h } = d;
  return (i, j) => {
    const cx = (w - 1) / 2;
    if (j === 0) return Math.abs(i - cx) < 1 ? iron[1] : -1;
    if (j === 1) return Math.abs(i - cx) < 2 ? iron[2] : -1;
    if (j === 2) return iron[i === 0 || i === w - 1 ? 1 : 3];
    if (j >= h - 2) return Math.abs(i - cx) < (j === h - 1 ? 1 : 2) ? iron[1] : -1;
    if (i === 0 || i === w - 1) return iron[1];
    const inner = j - 3;
    if (Math.abs(i - cx) < 0.8 && inner > 1 && inner < h - 6) return inner < 3 ? 0xfff2b0 : 0xf2c050;
    return inner % 3 === 0 ? iron[2] : 0xe8d8a0;
  };
}

/** A notice board: a frame on two legs' worth of wall, pinned papers. */
function board(d: HDecor): Px {
  const fr = ramp(d.tone, 'woodWarm');
  const { w, h } = d;
  const papers: [number, number, number, number, number][] = [];
  for (let k = 0; k < Math.max(2, Math.floor(w / 6)); k++) {
    const pw = 4 + Math.floor(h2(k, 5 + (d.seed ?? 0)) * 3),
      ph = 4 + Math.floor(h2(k, 9 + (d.seed ?? 0)) * 3);
    const px = 2 + Math.floor((k * (w - 4)) / Math.max(2, Math.floor(w / 6))),
      py = 2 + Math.floor(h2(k, 3) * Math.max(1, h - ph - 4));
    papers.push([px, py, pw, ph, k]);
  }
  const pc = [0xf2eee0, 0xf0e0a8, 0xe0ecf2, 0xf2d8d0];
  return (i, j) => {
    if (i === 0 || j === 0 || i === w - 1 || j === h - 1) return fr[1];
    if (i === 1 || j === 1 || i === w - 2 || j === h - 2) return j === 1 ? fr[4] : fr[2];
    for (const [px, py, pw, ph, k] of papers)
      if (i >= px && i < px + pw && j >= py && j < py + ph) {
        if (j === py && i === px + (pw >> 1)) return k % 2 ? 0xd85a5a : 0x5878a0; // pin
        if ((j - py) % 2 === 0 && j > py + 1 && i > px && i < px + pw - 1) return 0xa8a090;
        return pc[k % pc.length];
      }
    return (i * 3 + j) % 7 === 0 ? 0xb08a5a : 0xc89c64; // cork
  };
}

/** A chalk menu board. */
function menu(d: HDecor): Px {
  const fr = ramp(d.tone, 'woodWarm');
  const { w, h } = d;
  return (i, j) => {
    if (i === 0 || j === 0 || i === w - 1 || j === h - 1) return fr[1];
    if (i === 1 || j === 1 || i === w - 2 || j === h - 2) return j === 1 ? fr[4] : fr[2];
    if (j > 2 && j % 2 === 1 && i > 3 && i < w - 3 - ((j * 7) % 5) && h2(i >> 1, j) > 0.25) return 0xd8dcd4;
    if (j === 2 && i > 4 && i < w - 4) return 0xe8c870;
    return 0x34443c;
  };
}

/** String course or cornice: a moulded band along the wall. */
function course(d: HDecor): Px {
  const fr = ramp(d.tone, 'cream');
  return (_i, j) => (j === 0 ? fr[5] : j === d.h - 1 ? fr[1] : j === 1 ? fr[4] : fr[3]);
}

/** A pilaster: a flat column with a base and a capital. */
function pilaster(d: HDecor): Px {
  const fr = ramp(d.tone, 'cream');
  const { w, h } = d;
  return (i, j) => {
    if (j < 3 || j >= h - 3) return j === 0 || j === h - 3 ? fr[5] : i === 0 || i === w - 1 ? fr[2] : fr[4];
    if (i === 0) return fr[2];
    if (i === w - 1) return fr[1];
    if (i === 1) return fr[5];
    return (i & 1) === 0 ? fr[3] : fr[4]; // fluting
  };
}

/** Ivy climbing over the wall: leaves thick at the bottom, thinning up. */
function vine(d: HDecor): Px {
  const { w, h } = d;
  const s = d.seed ?? 1;
  return (i, j) => {
    const up = 1 - j / h; // 1 at the top
    const n = h2(i >> 1, (j >> 1) + s * 13) * 0.6 + h2(i >> 2, (j >> 2) + s) * 0.4;
    const edge = Math.min(i, w - 1 - i) / (w / 2);
    if (n < 0.35 + up * 0.55 - edge * 0.25) return -1;
    if (h2(i, j + s) > 0.93) return 0x6a4a30; // stem
    return n > 0.82 ? 0x7fb04a : n > 0.6 ? F.e : F.E;
  };
}

/** A pediment plaque: a cartouche with a picture. */
function emblem(d: HDecor): Px {
  const fr = ramp(d.tone, 'cream');
  const ink = ramp(d.tone2, 'woodDark');
  const { w, h } = d;
  const ix = Math.floor((w - 9) / 2),
    iy = Math.floor((h - 9) / 2);
  const cx = (w - 1) / 2,
    cy = (h - 1) / 2;
  return (i, j) => {
    const e = ((i - cx) / (w / 2)) ** 2 + ((j - cy) / (h / 2)) ** 2;
    if (e > 1) return -1;
    if (e > 0.72) return j < cy ? fr[5] : fr[2];
    const c = iconPx(d.icon ?? 'none', i - ix, j - iy, ink);
    if (c >= 0) return c;
    return fr[4];
  };
}

/** A fishing net hung on the wall to dry: a diamond mesh sagging from
 * two hooks, its hem ragged, cork floats along the head rope. */
function net(d: HDecor): Px {
  const { w, h } = d;
  const s = d.seed ?? 5;
  return (i, j) => {
    const t = i / (w - 1);
    const top = Math.sin(t * Math.PI) * 2.5; // the head rope sags
    const hem = h - 1 - Math.floor(h2(i >> 1, s) * 4) - Math.sin(t * Math.PI) * 1.5;
    if (j < top || j > hem) return -1;
    if (j - top < 1) return i % 4 === 1 ? 0xd8a040 : 0x8a6a44; // rope, floats
    const y = j - top;
    const onMesh = (i + Math.floor(y)) % 4 === 0 || (i - Math.floor(y) + 400) % 4 === 0;
    if (!onMesh) return -1;
    return y > hem - top - 3 ? 0x6e6250 : h2(i, j) > 0.7 ? 0xc8b898 : 0xa89878;
  };
}

/** A louvred vent in a gable. */
function vent(d: HDecor): Px {
  const fr = R('cream');
  const { w, h } = d;
  return (i, j) => {
    if (i === 0 || i === w - 1 || j === 0 || j === h - 1) return fr[2];
    return j % 2 ? F.U : F.u;
  };
}

/** A timber of the frame laid on the boards: lit on its left edge, dark on
 * its right, a peg near each end; vertical or horizontal by its shape. */
function beam(d: HDecor): Px {
  const fr = ramp(d.tone, 'woodDark');
  const { w, h } = d;
  const tall = h >= w;
  return (i, j) => {
    const a = tall ? i : j,
      n = tall ? w : h,
      along = tall ? j : i,
      len = tall ? h : w;
    if ((along === 2 || along === len - 3) && a === Math.floor(n / 2)) return fr[1];
    if (a === 0) return fr[4];
    if (a === n - 1) return fr[1];
    return h2(tall ? i : j, (along >> 2) + 3) > 0.8 ? fr[2] : fr[3];
  };
}
/** A knee brace: a diagonal timber from a post up to the beam. */
function brace(d: HDecor): Px {
  const fr = ramp(d.tone, 'woodDark');
  const { w, h } = d;
  const left = (d.seed ?? 0) % 2 === 0; // rising to the left or to the right
  return (i, j) => {
    const t = (h - 1 - j) / (h - 1); // 0 at the bottom
    const c = left ? (1 - t) * (w - 2) : t * (w - 2);
    const u = i - Math.round(c);
    if (u < 0 || u > 1) return -1;
    return u === 0 ? fr[4] : fr[2];
  };
}
/** The hens' own door: a small arched hole with a sliding board raised
 * above it in its runners. */
function pophole(d: HDecor): Px {
  const fr = ramp(d.tone, 'woodDark');
  const { w, h } = d;
  const hole = h - 4; // the opening below, the raised slide above
  return (i, j) => {
    if (j < 4) {
      // the slide in its runners
      if (i === 0 || i === w - 1) return fr[1];
      return j === 0 ? fr[4] : j === 3 ? fr[1] : fr[3];
    }
    const y = j - 4;
    const cx = (w - 1) / 2;
    if (y < 2 && Math.abs(i - cx) > cx - (2 - y)) return fr[2];
    if (i === 0 || i === w - 1) return fr[2];
    return y === hole - 1 ? F.u : F.U;
  };
}
/** The nest boxes' lid: boards with a hinge strap and a handle. */
function hatch(d: HDecor): Px {
  const fr = ramp(d.tone, 'woodWarm');
  const { w, h } = d;
  return (i, j) => {
    if (j === 0) return fr[5];
    if (j === h - 1) return fr[1];
    if (j === 1 && (i === 2 || i === w - 3)) return 0x4e4c56;
    if (j === h - 2 && i >= w / 2 - 1 && i <= w / 2) return 0x8a8c96;
    return i % 4 === 3 ? fr[2] : fr[4];
  };
}

/** A stable's stall: a dark opening with the lower half of a Dutch door
 * shut across it, a heavy frame and a lintel. */
function stall(d: HDecor): Px {
  const fr = ramp(d.tone, 'woodDark');
  const dr = ramp(d.tone2, 'woodWarm');
  const { w, h } = d;
  const half = Math.round(h * 0.48); // the lower door's height
  return (i, j) => {
    if (j < 2) return j === 0 ? fr[4] : fr[2]; // lintel
    if (i < 2 || i >= w - 2) return i === 0 || i === w - 1 ? fr[1] : fr[3]; // posts
    const fromBottom = h - 1 - j;
    if (d.openBay) {
      // Side jamb in shade, recessed back, scattered straw at the sill.
      if (i === 2 || i === w - 3) return 0x493127;
      if (fromBottom < 3) return (i * 5 + j * 7) % 9 < 3 ? 0xc18c42 : 0x76502a;
      if (fromBottom === 3) return 0x553925;
      return i % 4 === 0 || j <= 3 ? 0x251b1b : 0x332322;
    }
    if (fromBottom < half) {
      // the lower door: boards and a Z brace
      if (fromBottom === half - 1) return dr[5];
      const t = fromBottom / (half - 1);
      const zx = Math.round(2 + t * (w - 5));
      if (Math.abs(i - zx) < 1) return dr[1];
      return (i - 2) % 4 === 3 ? dr[2] : dr[3];
    }
    // the dark inside, lighter at the top where the day comes in
    return j < 4 ? 0x3a2c24 : 0x221a16;
  };
}
/** A barn's big door pair: white-trimmed frames with X braces on red
 * boards, the seam between them. */
function xdoor(d: HDecor): Px {
  const tr = ramp(d.tone, 'cream');
  const bd = ramp(d.tone2, 'red');
  const { w, h } = d;
  const half = Math.floor(w / 2);
  return (i, j) => {
    const li = i < half ? i : i - half,
      lw = i < half ? half : w - half;
    if (d.hardware) {
      if (j === 0) return tr[5];
      if (j === 1 || j === h - 1 || i === half) return bd[0];
      if ((j === 4 || j === h - 5) && (i < 4 || i >= w - 4))
        return i === 1 || i === w - 2 ? 0xb9a989 : 0x453432;
      if (Math.abs(j - Math.floor(h / 2)) < 2 && Math.abs(i - half) === 2)
        return j < h / 2 ? 0xd79847 : 0x51352c;
    }
    if (j === 0 || j === h - 1 || li === 0 || li === lw - 1) return j === h - 1 ? tr[2] : tr[4];
    const u = (li - 1) / (lw - 3),
      v = (j - 1) / (h - 3);
    if (Math.abs(u - v) * (lw - 2) < 1 || Math.abs(u - (1 - v)) * (lw - 2) < 1) return tr[3];
    if (Math.abs(j - h / 2) < 1) return tr[3];
    return li % 3 === 2 ? bd[1] : bd[3];
  };
}
/** A hayloft door high in a gable: boards in a frame, a hoist beam
 * sticking out above it with its hook. */
function loft(d: HDecor): Px {
  const fr = ramp(d.tone, 'cream');
  const bd = ramp(d.tone2, 'woodDark');
  const { w, h } = d;
  return (i, j) => {
    if (j < 3) {
      // the hoist beam over the door, its hook below
      if (j < 2 && i >= w / 2 - 2 && i <= w / 2 + 1) return j === 0 ? bd[4] : bd[2];
      return -1;
    }
    const y = j - 3;
    if (y === 0 || y === h - 4 || i === 0 || i === w - 1) return fr[y === h - 4 ? 2 : 4];
    if (i === Math.floor(w / 2)) return fr[3];
    return (i + y) % 5 === 0 ? bd[1] : bd[2];
  };
}

export function decorPx(d: HDecor): Px | null {
  switch (d.kind) {
    case 'stall':
      return stall(d);
    case 'xdoor':
      return xdoor(d);
    case 'loft':
      return loft(d);
    case 'shop':
      return shop(d);
    case 'arch':
      return arch(d);
    case 'double':
      return double(d);
    case 'sign':
      return sign(d);
    case 'hang':
      return hang(d);
    case 'clock':
      return clock(d);
    case 'lamp':
      return lamp(d);
    case 'board':
      return board(d);
    case 'menu':
      return menu(d);
    case 'course':
      return course(d);
    case 'pilaster':
      return pilaster(d);
    case 'vine':
      return vine(d);
    case 'emblem':
      return emblem(d);
    case 'net':
      return net(d);
    case 'vent':
      return vent(d);
    case 'beam':
      return beam(d);
    case 'brace':
      return brace(d);
    case 'pophole':
      return pophole(d);
    case 'hatch':
      return hatch(d);
    default:
      return null; // awning, balcony, flag: built as geometry in house.ts
  }
}

/** Canvas of an awning at (u across, v down the slope): stripes, a
 * scalloped valance at the front. */
export function awningPx(d: HDecor, u: number, v: number, depth: number): number {
  const a = ramp(d.tone, 'red'),
    b = ramp(d.tone2, 'cream');
  const sw = 4;
  const stripe = Math.floor((u + 0.01) / sw) % 2 === 0;
  const r = stripe ? a : b;
  if (v > depth - 0.6) return r[1];
  // folds of the canvas: lighter in the middle of each stripe
  const e = u - Math.floor(u / sw) * sw;
  return e < 0.8 ? r[2] : e > sw - 1 ? r[2] : r[3];
}
