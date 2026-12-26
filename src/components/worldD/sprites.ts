// Sprites for the plan-D graybox.
//  - Existing formal art is reused as is: the round-6.3 farmhouse
//    (houseSprite), greenhouse, barn and the game's broadleaf, fruit and
//    pine trees (treeSprites).
//  - New plants for the forest-vs-jungle sample (birch, willow, shrubs,
//    mushrooms; giant rainforest tree, palm, banana, fern, liana tree) are
//    representative samples, drawn here pixel by pixel.
//  - Every other building is a GRAYBOX: grey hatched walls, a coloured roof
//    so its use reads, and a yellow-black "灰盒" tag. Not final art.
import { treeSprites, type TreeKind, TREE_BOX } from '../islandTrees';
import type { PropKind } from '@/viewlab/art/townProps';
import { houseSprite, greenhouseSprite, farmSprite, townSprite } from '../islandHouseArt';
import type { TownId } from '@/viewlab/art/townDesigns';
import type { KitSprite } from '../islandKitHouses';
import type { Building } from './world';

export type Sprite = { img: HTMLCanvasElement; ox: number; oy: number; shade?: HTMLCanvasElement };
type Pen = (x: number, y: number, w: number, h: number, c: string) => void;

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function pen(c: HTMLCanvasElement, ox: number, oy: number): Pen {
  const g = c.getContext('2d')!;
  return (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(Math.round(x + ox), Math.round(y + oy), Math.round(w), Math.round(h));
  };
}
function hash(a: number, b: number) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** A leafy blob: rows of an ellipse with a ragged edge. */
function blob(p: Pen, cx: number, cy: number, rx: number, ry: number, c: string, seed: number, rag = 1.6) {
  for (let j = -ry; j <= ry; j++) {
    const w = rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry))) + (hash(seed, j) - 0.5) * rag * 2;
    if (w > 0.5) p(cx - w, cy + j, w * 2, 1, c);
  }
}
/** Silhouette in one dark colour, for the ground shadow. */
function shadeOf(img: HTMLCanvasElement) {
  const c = canvas(img.width, img.height);
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#0d2a1c';
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

// ------------------------------------------------------------- new plants
const J = ['#071f1a', '#0b2a22', '#12402f', '#1b5a3e', '#2c7a4c', '#4e9a52', '#7ab85a'];
const BARK_J = ['#3e3a30', '#5a5446', '#78705c', '#948a72'];

function jungleGiant(v: number): Sprite {
  const c = canvas(104, 120), p = pen(c, 52, 114);
  // buttress roots and a pale trunk
  for (let y = -60; y <= 0; y++) {
    const flare = y > -10 ? Math.round((y + 10) * 1.1) : 0;
    p(-4 - flare, y, 9 + flare * 2, 1, BARK_J[1]);
    p(-4, y, 3, 1, BARK_J[3]);
    p(3, y, 2, 1, BARK_J[0]);
    if (flare > 2) for (const k of [-1, 1]) p(k * (2 + flare * 0.5), y, 1, 1, BARK_J[0]);
  }
  for (let y = -58; y < -8; y += 7) p(-3, y, 1, 3, BARK_J[2]);
  // canopy in layers: dark underside first, lit tops last
  const clumps: [number, number, number, number][] = [
    [0, -64, 32, 14], [-26, -58, 18, 11], [26, -60, 19, 11], [-12, -78, 21, 12], [13, -80, 19, 11], [0, -92, 14, 9],
    [-30, -70, 12, 8], [32, -72, 11, 7],
  ];
  clumps.forEach(([x, y, rx, ry], i) => blob(p, x, y + 3, rx, ry, J[1], v * 31 + i));
  clumps.forEach(([x, y, rx, ry], i) => blob(p, x, y, rx - 1, ry - 1, J[3], v * 31 + i + 9));
  clumps.forEach(([x, y, rx, ry], i) => blob(p, x - rx * 0.25, y - ry * 0.35, rx * 0.6, ry * 0.5, J[4], v * 31 + i + 19));
  clumps.forEach(([x, y, rx, ry], i) => blob(p, x - rx * 0.35, y - ry * 0.55, rx * 0.28, ry * 0.25, J[5], v * 31 + i + 29, 1));
  // lianas hanging from the crown
  for (let k = 0; k < 7; k++) {
    const x = -30 + k * 10 + Math.round(hash(v, k) * 5), len = 10 + Math.round(hash(k, v) * 26);
    for (let y = 0; y < len; y++) {
      p(x + Math.round(Math.sin(y * 0.4 + k) * 0.6), -54 + y, 1, 1, J[3]);
      if (y % 4 === 1) p(x + 1, -54 + y, 1, 1, J[5]);
    }
  }
  for (let k = 0; k < 5; k++) p(-26 + hash(v, k + 40) * 52, -86 + hash(k, v + 3) * 34, 2, 1, k % 2 ? '#d04a3a' : '#f0a040');
  return { img: c, ox: 52, oy: 114 };
}

function frond(p: Pen, x0: number, y0: number, ang: number, len: number, droop: number, cols: string[], leaflet = 4) {
  let x = x0, y = y0, a = ang;
  for (let i = 0; i < len; i++) {
    x += Math.cos(a);
    y += Math.sin(a);
    a += droop * (Math.cos(a) > 0 ? 1 : -1) * 0.02;
    const t = i / len, l = Math.round(leaflet * Math.sin(Math.PI * Math.min(1, t * 1.2 + 0.1)));
    const nx = -Math.sin(a), ny = Math.cos(a);
    for (let s = 1; s <= l; s++) {
      p(x + nx * s, y + ny * s + s * 0.4, 1, 1, cols[s === l ? 2 : 1]);
      p(x - nx * s, y - ny * s + s * 0.4, 1, 1, cols[s === l ? 3 : 2]);
    }
    p(x, y, 1, 1, cols[0]);
  }
}

function palm(v: number): Sprite {
  const c = canvas(84, 96), p = pen(c, 42, 92);
  const lean = v % 2 ? 1 : -1, h = 48 + (v % 3) * 4;
  let tx = 0, ty = 0;
  for (let i = 0; i <= h; i++) {
    const t = i / h;
    tx = lean * 10 * t * t;
    ty = -i;
    p(tx - 2, ty, 5, 1, i % 4 === 0 ? '#6a5236' : '#8a6c46');
    p(tx - 2, ty, 1, 1, '#a88a5a');
  }
  const cols = ['#1a4a26', '#2e7a3a', '#4e9a44', '#7aba5a'];
  for (let k = 0; k < 8; k++) {
    const a = -Math.PI / 2 + (k - 3.5) * 0.42 + (hash(v, k) - 0.5) * 0.2;
    frond(p, tx, ty, a, 20 + Math.round(hash(k, v) * 6), 7, cols);
  }
  p(tx - 3, ty + 1, 3, 3, '#5a3e1e');
  p(tx + 1, ty + 2, 3, 3, '#6e4a24');
  return { img: c, ox: 42, oy: 92 };
}

function banana(v: number): Sprite {
  const c = canvas(60, 56), p = pen(c, 30, 52);
  for (let y = -16; y <= 0; y++) p(-2, y, 5, 1, y % 3 ? '#5a7a36' : '#4a6a2e');
  const L = ['#2a6a2a', '#3a8a3a', '#5aaa48', '#8ac85a'];
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI / 2 + (k - 2.5) * 0.55, len = 16 + (k % 3) * 3;
    let x = 0, y = -16, ang = a;
    for (let i = 0; i < len; i++) {
      x += Math.cos(ang); y += Math.sin(ang); ang += (Math.cos(ang) > 0 ? 1 : -1) * 0.05;
      const w = Math.round(4 * Math.sin((Math.PI * i) / len));
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      for (let s = -w; s <= w; s++) {
        const torn = hash(i + k * 40, v) < 0.12 && Math.abs(s) > 1;
        if (!torn) p(x + nx * s, y + ny * s, 1, 1, L[s < 0 ? 2 : 1]);
      }
      p(x, y, 1, 1, L[3]);
    }
  }
  return { img: c, ox: 30, oy: 52 };
}

function fern(v: number): Sprite {
  const c = canvas(36, 22), p = pen(c, 18, 19);
  const cols = ['#173f28', '#265e34', '#3a7a3e', '#5a9a48'];
  for (let k = 0; k < 7; k++) frond(p, 0, 0, -Math.PI / 2 + (k - 3) * 0.48 + (hash(v, k) - 0.5) * 0.2, 10 + (k % 3) * 2, 9, cols, 3);
  return { img: c, ox: 18, oy: 19 };
}

function liana(v: number): Sprite {
  const c = canvas(80, 96), p = pen(c, 40, 92);
  for (let y = -44; y <= 0; y++) p(-3, y, 6, 1, y % 5 ? '#3a3226' : '#2a241c');
  blob(p, 0, -50, 26, 14, J[1], v);
  blob(p, -4, -54, 21, 11, J[3], v + 5);
  blob(p, -9, -58, 11, 6, J[4], v + 9);
  // a curtain of vines down one side
  for (let k = 0; k < 14; k++) {
    const x = (v % 2 ? 4 : -24) + k * 1.6, len = 22 + Math.round(hash(k, v) * 24);
    for (let y = 0; y < len; y++) p(x, -40 + y, 1, 1, y % 3 ? J[3] : J[5]);
  }
  return { img: c, ox: 40, oy: 92 };
}

function birch(v: number): Sprite {
  const c = canvas(56, 76), p = pen(c, 28, 72);
  const h = 40 + (v % 3) * 4;
  for (let y = -h; y <= 0; y++) {
    p(-1, y, 3, 1, '#e6e2d6');
    p(1, y, 1, 1, '#b8b4a8');
    if (hash(y, v) < 0.14) p(-1, y, 2, 1, '#2a2a2a');
  }
  const L = ['#3e6a28', '#5a8a34', '#7aaa42', '#a8cc5e'];
  const cl: [number, number, number, number][] = [[0, -h - 2, 12, 9], [-9, -h + 8, 9, 7], [9, -h + 6, 9, 7], [0, -h + 14, 10, 6]];
  cl.forEach(([x, y, a, b], i) => blob(p, x, y + 2, a, b, L[0], v * 7 + i, 2.4));
  cl.forEach(([x, y, a, b], i) => blob(p, x - 1, y, a - 2, b - 2, L[1], v * 7 + i + 3, 2.4));
  cl.forEach(([x, y, a, b], i) => blob(p, x - 3, y - 2, a * 0.45, b * 0.4, L[2], v * 7 + i + 6, 1.5));
  for (let k = 0; k < 10; k++) p(-12 + hash(k, v) * 24, -h - 8 + hash(v, k) * 26, 1, 1, L[3]);
  return { img: c, ox: 28, oy: 72 };
}

function willow(v: number): Sprite {
  const c = canvas(80, 80), p = pen(c, 40, 76);
  for (let y = -34; y <= 0; y++) p(-3, y, 6, 1, y % 4 ? '#5a4630' : '#4a3a28');
  const L = ['#365e2e', '#4a7a3a', '#6a9a4a', '#8ab85a'];
  blob(p, 0, -42, 26, 12, L[0], v);
  blob(p, -2, -45, 22, 9, L[1], v + 1);
  for (let k = 0; k < 34; k++) {
    const x = -26 + k * 1.6, len = 14 + Math.round(hash(k, v) * 22);
    for (let y = 0; y < len; y++) p(x, -40 + y, 1, 1, y % 5 === 0 ? L[3] : k % 3 ? L[1] : L[2]);
  }
  return { img: c, ox: 40, oy: 76 };
}

function shrub(v: number): Sprite {
  const c = canvas(26, 20), p = pen(c, 13, 18);
  const L = ['#1e4a2a', '#2e6a34', '#4a8a3c', '#74b04e'];
  blob(p, 0, -6, 10, 6, L[0], v);
  blob(p, -1, -7, 8, 5, L[1], v + 1);
  blob(p, -3, -9, 4, 2, L[2], v + 2, 1);
  if (v % 3 === 0) for (let k = 0; k < 6; k++) p(-7 + hash(k, v) * 14, -11 + hash(v, k) * 8, 1, 1, '#c8303a');
  if (v % 3 === 1) for (let k = 0; k < 6; k++) p(-7 + hash(k, v) * 14, -11 + hash(v, k) * 8, 1, 1, '#f4f0e0');
  return { img: c, ox: 13, oy: 18 };
}

function mushroom(v: number): Sprite {
  const c = canvas(20, 14), p = pen(c, 10, 12);
  const red = v % 2 === 0;
  for (const [x, s] of [[-4, 1], [2, 0.8], [6, 0.6]] as const) {
    p(x - 1, -4 * s, 2, 4 * s, '#e8dcc0');
    p(x - 3 * s - 1, -5 * s - 2, 6 * s + 2, 3 * s, red ? '#c0402e' : '#9a6a3a');
    p(x - 3 * s, -5 * s - 3, 6 * s, 1, red ? '#e0604a' : '#b8844a');
    if (red) p(x - 1, -5 * s - 2, 1, 1, '#ffffff');
  }
  return { img: c, ox: 10, oy: 12 };
}

const NEW: Record<string, (v: number) => Sprite> = {
  jbig: jungleGiant, palm, banana, fern, vine: liana, birch, willow, shrub, mushroom,
};
/** Trunk box for walking into a plant (null: walk through). */
export const TRUNK: Record<string, [number, number] | null> = {
  oak: [8, 5], maple: [8, 5], dark: [8, 5], fruit: [7, 4], pine: [7, 4], birch: [4, 3], willow: [7, 4],
  jbig: [16, 6], palm: [5, 3], banana: [6, 3], vine: [7, 4], shrub: [14, 5], fern: null, mushroom: null,
};

export function plantSprites(pal: string[]) {
  const old = treeSprites(pal);
  const cache = new Map<string, Sprite>();
  return (kind: string, v: number): Sprite => {
    const key = kind + (v % 4);
    let s = cache.get(key);
    if (!s) {
      if (NEW[kind]) s = NEW[kind](v % 4);
      else {
        const k: TreeKind = kind === 'dark' ? 'oak' : (kind as TreeKind);
        const img = old(k, kind === 'dark' ? (v % 4) + 2 : v % 4, 0, 0);
        s = { img, ox: TREE_BOX.x, oy: TREE_BOX.y };
      }
      s.shade = shadeOf(s.img);
      cache.set(key, s);
    }
    return s;
  };
}

// ------------------------------------------------------------ buildings
const ROOF: Record<string, string[]> = {
  red: ['#7a2e26', '#a8443a', '#c85a48'],
  blue: ['#2a4a6e', '#3a628a', '#5a82a8'],
  teal: ['#1e5a5a', '#2e7a76', '#4a9a90'],
  green: ['#2e5a2e', '#3e7a3a', '#5a9a4a'],
  brick: ['#6a3a24', '#8a4e30', '#a8663e'],
  slate: ['#3a3e48', '#4e5462', '#6a7080'],
  dark: ['#3a2e24', '#4e3e30', '#6a5440'],
  plum: ['#4a2a4a', '#6a3a62', '#8a5482'],
  cream: ['#a89a78', '#c4b892', '#ddd2ae'],
};
const WALL = ['#8e8a80', '#a8a49a', '#bcb8ae', '#cfccc2'];
/** Wall height and extra by kind (world px). */
const SHAPE: Record<string, { h: number; extra?: string }> = {
  house: { h: 26 }, hut: { h: 20 }, beachhut: { h: 18, extra: 'stilts' }, coop: { h: 18 }, cabin: { h: 22 }, shed: { h: 18 },
  lookout: { h: 34, extra: 'legs' }, ruin_cabin: { h: 16, extra: 'ruin' }, hall: { h: 38, extra: 'flag' },
  academy: { h: 46, extra: 'tower' }, library: { h: 36, extra: 'columns' }, clock: { h: 40, extra: 'clock' },
  store: { h: 28, extra: 'awning' }, bakery: { h: 26, extra: 'awning' }, cafe: { h: 26, extra: 'awning' },
  florist: { h: 24, extra: 'awning' }, pets: { h: 26, extra: 'awning' }, post: { h: 26 }, clinic: { h: 28 },
  inn: { h: 34 }, restaurant: { h: 28, extra: 'awning' }, smith: { h: 26, extra: 'chimney' }, carpenter: { h: 26 },
  tackle: { h: 22, extra: 'awning' }, fish: { h: 20, extra: 'open' }, warehouse: { h: 34 }, office: { h: 30 },
  kiosk: { h: 18 }, manor: { h: 34 }, rack: { h: 14, extra: 'open' }, silo: { h: 46, extra: 'round' },
  windmill: { h: 40, extra: 'mill' }, lighthouse: { h: 92, extra: 'light' }, ranger: { h: 24 }, ruins: { h: 18, extra: 'ruin' },
  shrine: { h: 16 }, mill: { h: 26, extra: 'wheel' }, mine: { h: 22, extra: 'mine' }, pavilion: { h: 20, extra: 'open' },
  seacave: { h: 26, extra: 'cave' },
};
const AWNING: Record<string, string> = {
  store: '#c8a040', bakery: '#e8a0a0', cafe: '#6a4a3a', florist: '#e88aa8', pets: '#6aa0d8', restaurant: '#3a6aa8', tackle: '#d8d0b0',
};

export type Built = { img: HTMLCanvasElement; ox: number; oy: number; kit?: KitSprite; foot: [number, number, number, number][]; top: number; dy?: number; town?: TownId };

/** The first formal town buildings (round F): kind (or id) to design. */
export const TOWN_OF: Record<string, TownId> = {
  academy: 'academy',
  library: 'library',
  hall: 'hall',
  store: 'grocery',
  cafe: 'cafe',
  pets: 'pets',
  tackle: 'tackle',
  H03: 'house2',
  clock: 'clock',
};

/** What stands in front of each formal building, relative to the spot
 * before its door (dx, dy, prop, variant): the trade shows outside (the
 * grocer's stand, the café's tables, the tackle shop's nets), and the
 * door's own path is left clear. */
export const TOWN_DECOR: Record<TownId, [number, number, PropKind, number][]> = {
  academy: [[-36, 4, 'globe', 1], [36, 4, 'noticeboard', 1], [-58, 12, 'bench', 1], [58, 12, 'bench', 1], [-28, 24, 'planter', 1], [28, 24, 'planter', 2], [-70, -2, 'lamppost', 1], [70, -2, 'lamppost', 1]],
  library: [[-30, 8, 'bench', 1], [30, 4, 'planter', 3], [-16, -1, 'pottedplant', 1], [16, -1, 'pottedplant', 2], [44, 10, 'lamppost', 1]],
  hall: [[-34, 6, 'noticeboard', 2], [32, 8, 'flowerbed', 1], [-18, 20, 'flowerbed', 2], [48, 0, 'lamppost', 1]],
  grocery: [[-28, 4, 'producestand', 1], [24, 2, 'crates', 1], [34, 4, 'barrel', 1], [14, -1, 'pottedplant', 1]],
  cafe: [[-26, 10, 'cafetable', 1], [28, 10, 'cafetable', 2], [13, 1, 'aboard', 1], [-14, 0, 'pottedplant', 3]],
  pets: [[-16, 1, 'pottedplant', 1], [18, 3, 'mailbox', 1], [-28, 8, 'bench', 1]],
  house2: [[-18, 4, 'mailbox', 1], [16, 0, 'pottedplant', 2], [34, 6, 'woodpile', 1], [-34, 8, 'flowerbed', 3]],
  clock: [[-24, 6, 'planter', 4], [24, 6, 'planter', 5]],
  tackle: [[-22, 2, 'barrel', 1], [-32, 6, 'fishbasket', 1], [22, 2, 'trap', 1], [30, 9, 'ropecoil', 1], [44, 2, 'netrack', 1]],
};

/** The farm's formal buildings reuse the game's own art; the town's first
 * eight are drawn by the same painter. A town building's record gives the
 * centre of its plot; dy moves the front wall so its steps end at the
 * plot's front edge. */
export function formal(b: Building): Built | null {
  const town = TOWN_OF[b.id] ?? TOWN_OF[b.kind];
  const kit = b.id === 'F01' ? houseSprite('A', 2) : b.id === 'F02' ? greenhouseSprite() : b.id.startsWith('F') && farmSprite(b.id) ? farmSprite(b.id) : town ? townSprite(town) : null;
  if (!kit) return null;
  const dy = town ? Math.round(b.d / 2 - kit.anchors.steps.y) : 0;
  return { img: kit.img, ox: kit.ox, oy: kit.oy, kit, foot: kit.foot, top: kit.top, dy, town };
}

export function graybox(b: Building): Built {
  const s = SHAPE[b.kind] ?? { h: 24 };
  const w = Math.max(12, b.w), d = Math.max(10, b.d), H = s.h;
  const extraTop = s.extra === 'tower' ? 34 : s.extra === 'flag' ? 16 : s.extra === 'clock' ? 26 : s.extra === 'light' ? 10 : s.extra === 'mill' ? 30 : 6;
  const rise = s.extra === 'round' || s.extra === 'light' ? 6 : Math.round(d * 0.45);
  const top = H + rise + extraTop + 8;
  const cw = w + 40, ch = d + top + 8;
  const c = canvas(cw, ch);
  const ox = cw / 2, oy = d / 2 + top; // origin at the footprint centre
  const p = pen(c, ox, oy);
  const x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  const R = ROOF[b.roof ?? ''] ?? ROOF.slate;
  const wall = (ax: number, ay: number, ww: number, hh: number) => {
    p(ax, ay, ww, hh, WALL[1]);
    for (let k = -hh; k < ww; k += 6) {
      // diagonal hatching: the graybox mark on every wall
      for (let t = 0; t < hh; t++) {
        const x = k + t;
        if (x >= 0 && x < ww) p(ax + x, ay + hh - 1 - t, 1, 1, WALL[2]);
      }
    }
    p(ax, ay + hh - 1, ww, 1, WALL[0]);
    p(ax, ay, 1, hh, WALL[3]);
  };
  const ex = s.extra;
  if (ex === 'cave' || ex === 'mine') {
    // a rock mound with a dark mouth
    for (let j = 0; j < H + 14; j++) {
      const ww = w * (0.5 + 0.5 * Math.sqrt(j / (H + 14)));
      p(-ww / 2, y1 - j, ww, 1, j % 5 ? '#6e665e' : '#5a544c');
    }
    p(-9, y1 - 18, 18, 18, '#14100e');
    p(-7, y1 - 20, 14, 2, '#14100e');
    if (ex === 'mine') {
      p(-11, y1 - 22, 3, 22, '#7a5028');
      p(8, y1 - 22, 3, 22, '#7a5028');
      p(-12, y1 - 24, 24, 3, '#946634');
    }
  } else if (ex === 'round' || ex === 'light') {
    const r = w / 2;
    for (let y = 0; y < H; y++) {
      p(-r, y1 - y - r * 0.4, w, 1, WALL[1]);
      p(-r, y1 - y - r * 0.4, 2, 1, WALL[3]);
      p(r - 2, y1 - y - r * 0.4, 2, 1, WALL[0]);
      if (ex === 'light' && Math.floor(y / 14) % 2) p(-r + 2, y1 - y - r * 0.4, w - 4, 1, '#c85a48');
    }
    p(-r - 2, y1 - H - r * 0.4 - 4, w + 4, 5, R[1]);
    if (ex === 'light') {
      p(-r + 1, y1 - H - r * 0.4 - 12, w - 2, 8, '#f8e8a0');
      p(-r - 1, y1 - H - r * 0.4 - 16, w + 2, 4, R[0]);
    }
  } else if (ex === 'open') {
    for (const x of [x0 + 1, x1 - 3]) for (const y of [y1, y0 + 6]) p(x, y - H, 2, H, '#6a4a2e');
    const ry = y0 - H - rise;
    for (let y = ry; y < y1 - H + 2; y++) p(x0 - 3, y, w + 6, 1, (y - ry) % 3 ? R[1] : R[0]);
  } else {
    // walls (front face) and a gable roof over the depth
    wall(x0, y1 - H, w, H);
    const ryTop = y0 - H, ryRidge = (y0 + y1) / 2 - H - rise, eave = y1 - H;
    if (ex === 'ruin') {
      for (let x = x0; x < x1; x += 4) p(x, eave - hash(x, b.x) * 10, 4, 10, WALL[0]);
    } else {
      for (let y = Math.floor(ryRidge); y <= eave + 2; y++) {
        const t = (y - ryRidge) / (eave + 2 - ryRidge);
        p(x0 - 4, y, w + 8, 1, (y - Math.floor(ryRidge)) % 4 === 0 ? R[0] : t < 0.15 ? R[2] : R[1]);
      }
      for (let y = Math.floor(ryTop - rise * 0.3); y < ryRidge; y++) p(x0 - 2, y, w + 4, 1, R[0]);
      p(x0 - 4, eave + 2, w + 8, 1, '#2a2420');
    }
    // door and windows
    if (ex !== 'ruin') {
      const dw = Math.min(12, Math.max(8, w * 0.12));
      p(-dw / 2, y1 - 17, dw, 17, '#4a3424');
      p(-dw / 2 + 1, y1 - 16, dw - 2, 1, '#6a4a30');
      for (const wx of [x0 + w * 0.2, x1 - w * 0.2 - 8]) if (w > 34) {
        p(wx, y1 - H + 7, 8, 7, '#3a4a58');
        p(wx + 1, y1 - H + 8, 3, 2, '#9ab8c8');
      }
    }
    if (ex === 'awning') {
      const col = AWNING[b.kind] ?? '#c8a040';
      for (let x = x0 - 2; x < x1 + 2; x++) p(x, y1 - H + 3, 1, 6, Math.floor((x - x0) / 4) % 2 ? col : '#f4f0e0');
    }
    if (ex === 'columns') for (let x = x0 + 4; x < x1 - 2; x += 10) p(x, y1 - H + 4, 3, H - 4, '#e0dcd2');
    if (ex === 'chimney') p(x1 - 14, ryRidge - 12, 6, 14, '#6a4a3a');
    if (ex === 'tower' || ex === 'clock') {
      const tw = ex === 'tower' ? 26 : 18;
      wall(-tw / 2, ryRidge - extraTop + 4, tw, extraTop + (eave - ryRidge) * 0.5);
      p(-tw / 2 - 3, ryRidge - extraTop - 4, tw + 6, 8, R[1]);
      p(-tw / 2 + 2, ryRidge - extraTop - 10, tw - 4, 6, R[2]);
      p(-6, ryRidge - extraTop + 10, 12, 12, '#f4f0e0');
      p(-1, ryRidge - extraTop + 12, 1, 5, '#2a2420');
      p(-1, ryRidge - extraTop + 16, 4, 1, '#2a2420');
    }
    if (ex === 'flag') {
      p(0, ryRidge - 16, 1, 16, '#4a3a2a');
      p(1, ryRidge - 16, 9, 6, '#c85a48');
    }
    if (ex === 'mill') {
      p(-3, ryRidge - 30, 6, 30, WALL[1]);
    }
    if (ex === 'stilts' || ex === 'legs') for (const x of [x0, x1 - 2]) p(x, y1 - 2, 2, 4, '#6a4a2e');
    if (ex === 'wheel') {
      for (let a = 0; a < 12; a++) p(x1 + 2 + Math.cos(a) * 8, y1 - 10 + Math.sin(a) * 8, 2, 2, '#6a4a2e');
    }
  }
  // the graybox tag, top-left
  const g = c.getContext('2d')!;
  const tx = Math.max(1, Math.round(ox + x0 - 2)), ty = Math.max(1, Math.round(oy + y1 - H - rise - 12));
  for (let i = 0; i < 18; i++) {
    g.fillStyle = Math.floor(i / 3) % 2 ? '#1a1a1a' : '#f2c230';
    g.fillRect(tx + i, ty, 1, 7);
  }
  g.fillStyle = '#1a1a1a';
  g.fillRect(tx + 18, ty, 2, 7);
  return {
    img: c,
    ox,
    oy,
    foot: [[x0 + 1, y0, x1 - 1, y1]],
    top: top,
  };
}
