// Crops, every stage drawn: ten kinds, seven stages each (seed, sprout,
// seedling, growing, flowering, mature, harvested), three sway frames.
// Drawn at the island's scale (a tile is 16; the old protagonist about 25
// tall): a carrot's leaves reach the knee, corn and sunflowers stand taller
// than the player. Light from the upper left, a dark outline, the leaf
// greens of colour scheme B2.
//
// Original drawings: the reference library (作物, 果树) was studied for each
// plant's silhouette and the order in which it shows leaves, flowers and
// fruit; nothing is traced.

export type CropKind =
  | 'carrot'
  | 'potato'
  | 'tomato'
  | 'corn'
  | 'wheat'
  | 'strawberry'
  | 'pumpkin'
  | 'cabbage'
  | 'sunflower'
  | 'blueberry';
export const CROPS: CropKind[] = ['carrot', 'potato', 'tomato', 'corn', 'wheat', 'strawberry', 'pumpkin', 'cabbage', 'sunflower', 'blueberry'];
export const CROP_LABEL: Record<CropKind, string> = {
  carrot: '胡萝卜',
  potato: '土豆',
  tomato: '番茄',
  corn: '玉米',
  wheat: '小麦',
  strawberry: '草莓',
  pumpkin: '南瓜',
  cabbage: '卷心菜',
  sunflower: '向日葵',
  blueberry: '蓝莓',
};
export const STAGES = ['种子', '发芽', '幼苗', '生长', '开花', '成熟', '收获后'] as const;
export const STAGE_COUNT = STAGES.length;

export type CropArt = { w: number; h: number; ox: number; oy: number; rgba: Uint8ClampedArray };

const W = 28,
  H = 44,
  OX = 14,
  OY = 41;
/** Round I: the low crops are drawn larger (they read too small at the
 * 2x camera beside the player); tall ones keep their size. */
const SIZE: Partial<Record<CropKind, number>> = { carrot: 1.3, potato: 1.3, strawberry: 1.35, cabbage: 1.3, blueberry: 1.25, tomato: 1.15, pumpkin: 1.15 };
let S = 1;

// leaf greens (B2), stems, soil, outline
const LF = [0x1f4a2c, 0x2f6b34, 0x4f9a3c, 0x7fbc4e, 0xb4da72];
const BLUE_LF = [0x22483e, 0x35695a, 0x4f8c74, 0x78b294, 0xa8d4b4]; // cabbage
const DRY = [0x5a4a22, 0x8a7430, 0xb8983e, 0xd8bc5a, 0xf0dc8a]; // wheat, ripe
const SOIL = [0x3e2814, 0x5a3c1e, 0x7a5228, 0x9a6c36];
const OUT = 0x1a2a1a;
void OUT;

type Buf = Int32Array;
const mk = (): Buf => new Int32Array(W * H).fill(-1);
function put(b: Buf, x: number, y: number, c: number) {
  if (S !== 1) {
    // scaled about the crop's foot: each drawn pixel covers its share
    const X0 = Math.round(x * S),
      X1 = Math.max(X0 + 1, Math.round((x + 1) * S)),
      Y0 = Math.round(y * S),
      Y1 = Math.max(Y0 + 1, Math.round((y + 1) * S));
    for (let Y = Y0; Y < Y1; Y++)
      for (let X = X0; X < X1; X++) {
        const xx = X + OX,
          yy = Y + OY;
        if (xx >= 0 && yy >= 0 && xx < W && yy < H) b[yy * W + xx] = c;
      }
    return;
  }
  const X = Math.round(x) + OX,
    Y = Math.round(y) + OY;
  if (X < 0 || Y < 0 || X >= W || Y >= H) return;
  b[Y * W + X] = c;
}
function rect(b: Buf, x: number, y: number, w: number, h: number, c: number) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(b, x + i, y + j, c);
}
/** A leaf from (x, y) in direction (dx, dy), `len` long, `wid` wide at its
 * middle; lit on the side facing the upper left. */
function leaf(b: Buf, x: number, y: number, dx: number, dy: number, len: number, wid: number, ramp = LF) {
  const n = Math.hypot(dx, dy) || 1;
  const ux = dx / n,
    uy = dy / n,
    px = -uy,
    py = ux;
  for (let t = 0; t <= len; t += 0.5) {
    const f = t / len;
    const half = wid * Math.sin(Math.PI * Math.min(1, f * 1.1)) * 0.5;
    for (let s = -half; s <= half; s += 0.5) {
      const lit = s * (px * -0.7 + py * -0.7) > 0;
      const c = Math.abs(s) < 0.5 && f < 0.85 ? ramp[2] : lit ? ramp[3] : ramp[2];
      put(b, x + ux * t + px * s, y + uy * t + py * s, f > 0.9 ? ramp[4] : c);
    }
  }
}
function stem(b: Buf, x: number, y0: number, y1: number, c = LF[1], lean = 0) {
  for (let y = y0; y >= y1; y--) put(b, x + lean * ((y0 - y) / Math.max(1, y0 - y1)), y, c);
}
function ball(b: Buf, x: number, y: number, r: number, ramp: number[]) {
  for (let j = -r; j <= r; j += 0.5)
    for (let i = -r; i <= r; i += 0.5) {
      const e = (i * i + j * j) / (r * r);
      if (e > 1) continue;
      const lit = i + j < -r * 0.6;
      put(b, x + i, y + j, e < 0.15 && lit ? ramp[3] : lit ? ramp[2] : e > 0.7 && i + j > 0 ? ramp[0] : ramp[1]);
    }
  put(b, x - r * 0.45, y - r * 0.45, ramp[3]);
}
/** The mound every crop stands in: a little ridge of soil. */
function mound(b: Buf, w = 6, wet = false) {
  // round G: the soil is one continuous bed now (farm.ts), so a crop no
  // longer stands in its own pot of earth: only a little earth heaped
  // round the stem and the stem's shadow on it
  const s = wet ? SOIL.map((c) => shade(c, 0.78)) : SOIL;
  rect(b, -w / 4, -1, w / 2, 1, s[2]);
  rect(b, -w / 4 - 1, 0, w / 2 + 2, 1, s[1]);
}
function seeds(b: Buf, c: number) {
  put(b, -1, -2, c);
  put(b, 1, -3, c);
  put(b, 2, -2, shade(c, 0.7));
}
function shade(c: number, k: number) {
  const r = Math.min(255, Math.round(((c >> 16) & 255) * k)),
    g = Math.min(255, Math.round(((c >> 8) & 255) * k)),
    bl = Math.min(255, Math.round((c & 255) * k));
  return (r << 16) | (g << 8) | bl;
}
function sprout(b: Buf, ramp = LF) {
  stem(b, 0, -2, -4, ramp[2]);
  leaf(b, 0, -4, -1, -0.6, 2.5, 1.6, ramp);
  leaf(b, 0, -4, 1, -0.7, 2.5, 1.6, ramp);
}
function seedling(b: Buf, ramp = LF) {
  stem(b, 0, -2, -6, ramp[1]);
  leaf(b, 0, -4, -1, -0.5, 3.5, 2.2, ramp);
  leaf(b, 0, -4, 1, -0.5, 3.5, 2.2, ramp);
  leaf(b, 0, -6, -0.6, -1, 3, 2, ramp);
  leaf(b, 0, -6, 0.6, -1, 3, 2, ramp);
}

/** Round H: each crop comes up in its own way (stages 1 sprout and 2
 * seedling), not one common pair of leaves: carrot feathery threads,
 * potato round leaves, tomato a pair of long seed leaves then toothed
 * leaves, strawberry leaves in threes, pumpkin broad seed leaves then a
 * big lobed leaf on a runner, cabbage a low blue-green rosette, sunflower
 * big seed leaves on a tall stem, blueberry a woody twig. */
function young(b: Buf, kind: CropKind, stage: 1 | 2, ramp: number[]) {
  switch (kind) {
    case 'carrot':
      if (stage === 1) {
        frond(b, 0, -2, -0.5, -1, 4);
        frond(b, 0, -2, 0.6, -1, 3);
      } else for (const [dx, l] of [[-1, 5], [-0.3, 6], [0.4, 6], [1, 5]]) frond(b, 0, -2, dx, -1, l);
      return;
    case 'potato': {
      const L = ramp.slice(1);
      stem(b, 0, -2, stage === 1 ? -3 : -5, ramp[1]);
      ball(b, -1.5, stage === 1 ? -4 : -5, stage === 1 ? 1.2 : 1.8, L);
      ball(b, 1.5, stage === 1 ? -4 : -6, stage === 1 ? 1.2 : 1.8, L);
      if (stage === 2) ball(b, 0, -7.5, 1.6, L);
      return;
    }
    case 'tomato':
      if (stage === 1) {
        stem(b, 0, -2, -4, ramp[2]);
        leaf(b, 0, -4, -1, -0.2, 3.5, 1.2, ramp);
        leaf(b, 0, -4, 1, -0.2, 3.5, 1.2, ramp);
      } else {
        stem(b, 0, -2, -9, ramp[1]);
        leaf(b, 0, -5, -1, -0.3, 4, 2.6, ramp);
        leaf(b, 0, -8, 1, -0.4, 4, 2.6, ramp);
        // toothed edges
        put(b, -3, -7, ramp[1]);
        put(b, 3, -10, ramp[1]);
        put(b, 0, -10, ramp[3]);
      }
      return;
    case 'strawberry':
      if (stage === 1)
        for (const a of [-2.4, -1.57, -0.7]) leaf(b, 0, -2, Math.cos(a), Math.sin(a), 2.5, 2, ramp);
      else rosette(b, 3, ramp);
      return;
    case 'pumpkin':
      if (stage === 1) {
        stem(b, 0, -2, -3, ramp[2]);
        leaf(b, 0, -3, -1, -0.2, 3, 3, ramp);
        leaf(b, 0, -3, 1, -0.2, 3, 3, ramp);
      } else {
        // a runner starting out along the ground, one big leaf up
        for (let x = 0; x <= 5; x++) put(b, x, -1 - (x > 3 ? 1 : 0), ramp[1]);
        put(b, 6, -3, ramp[2]);
        stem(b, 0, -2, -5, ramp[1]);
        ball(b, 0, -7, 2.8, ramp.slice(1));
        put(b, -2, -9, ramp[1]);
        put(b, 2, -9, ramp[1]);
      }
      return;
    case 'cabbage':
      if (stage === 1) sprout(b, ramp);
      else {
        ball(b, 0, -3, 2.6, ramp);
        leaf(b, -1, -3, -1, 0.1, 3, 2, ramp);
        leaf(b, 1, -3, 1, 0.1, 3, 2, ramp);
      }
      return;
    case 'sunflower':
      if (stage === 1) {
        stem(b, 0, -2, -5, ramp[2]);
        leaf(b, 0, -5, -1, -0.3, 3, 2.6, ramp);
        leaf(b, 0, -5, 1, -0.3, 3, 2.6, ramp);
      } else {
        stem(b, 0, -2, -11, ramp[1]);
        leaf(b, 0, -6, -1, 0, 4, 3, ramp);
        leaf(b, 0, -6, 1, 0, 4, 3, ramp);
        leaf(b, 0, -11, -0.8, -0.6, 3, 2.4, ramp);
        leaf(b, 0, -11, 0.8, -0.6, 3, 2.4, ramp);
      }
      return;
    case 'blueberry':
      // a woody twig, then a little twiggy shrub
      stem(b, 0, -2, stage === 1 ? -5 : -7, BROWN);
      if (stage === 2) {
        stem(b, -2, -3, -6, BROWN, -1);
        stem(b, 2, -3, -6, BROWN, 1);
      }
      for (const [x, y] of stage === 1 ? [[-1, -5], [1, -6]] : [[-2, -6], [-3, -7], [1, -8], [2, -6], [3, -7], [0, -8]]) leaf(b, x, y, x < 0 ? -1 : 1, -0.5, 1.8, 1.4, ramp);
      return;
    default:
      if (stage === 1) sprout(b, ramp);
      else seedling(b, ramp);
  }
}

const RED = [0x8a1e22, 0xc8322e, 0xe8584a, 0xffa890];
const ORANGE = [0x9a4a14, 0xd8741e, 0xf29a3a, 0xffd08a];
const YELLOW = [0x9a7414, 0xd8a81e, 0xf2cc3a, 0xfff0a0];
const BLUEB = [0x1e2a5a, 0x34448a, 0x5068b4, 0xa8b8e8];
const POTATO = [0x6a4a26, 0x9a7440, 0xc4a064, 0xe8cc94];
const WHITE = 0xf4f0e8,
  PINK = 0xe8a0c0,
  BROWN = 0x5a3a1e;

function draw(kind: CropKind, stage: number): Buf {
  S = SIZE[kind] ?? 1;
  const b = mk();
  const wet = false;
  if (stage === 6) {
    // harvested: loosened soil and what is left behind
    mound(b, 8, wet);
    put(b, -2, -2, SOIL[0]);
    put(b, 2, -1, SOIL[0]);
    if (kind === 'corn' || kind === 'sunflower') {
      stem(b, 0, -2, -6, DRY[1]);
      put(b, 1, -6, DRY[2]);
    } else if (kind === 'wheat') {
      for (const x of [-2, 0, 2]) stem(b, x, -2, -4, DRY[2]);
    } else if (kind === 'tomato' || kind === 'blueberry' || kind === 'strawberry') {
      // a plant that bears again: leaves stay, fruit gone
      if (kind === 'tomato') {
        stem(b, 3, -1, -14, BROWN);
        stem(b, 0, -2, -12, LF[1]);
        leaf(b, 0, -6, -1, -0.4, 4, 3);
        leaf(b, 0, -9, 1, -0.4, 4, 3);
      } else if (kind === 'blueberry') {
        bush(b, 7, 8, LF);
      } else {
        rosette(b, 5, LF);
      }
    } else put(b, 0, -2, LF[2]);
    return b;
  }
  if (stage === 0) {
    mound(b, 6, wet);
    seeds(b, kind === 'corn' ? 0xe8c040 : kind === 'sunflower' ? 0x3a3a3a : kind === 'pumpkin' ? 0xf0e0b0 : 0xc8a878);
    return b;
  }
  mound(b, stage >= 3 ? 8 : 6, wet);
  const ramp = kind === 'cabbage' ? BLUE_LF : LF;
  if (stage === 1) {
    if (kind === 'wheat' || kind === 'corn') {
      stem(b, 0, -2, -5, ramp[3]);
      stem(b, -1, -2, -4, ramp[2]);
    } else young(b, kind, 1, ramp);
    return b;
  }
  if (stage === 2) {
    if (kind === 'wheat') for (const x of [-2, -1, 0, 1, 2]) stem(b, x, -2, -5 - (x & 1) * 2, x % 2 ? LF[2] : LF[3], x * 0.4);
    else if (kind === 'corn') {
      stem(b, 0, -2, -8, LF[2]);
      leaf(b, 0, -5, -1, -0.3, 5, 2);
      leaf(b, 0, -7, 1, -0.5, 5, 2);
    } else young(b, kind, 2, ramp);
    return b;
  }
  // stages 3 (growing), 4 (flowering), 5 (mature)
  const flower = stage === 4,
    ripe = stage === 5;
  switch (kind) {
    case 'carrot': {
      const n = stage === 3 ? 5 : 7;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.32;
        frond(b, 0, -2, Math.cos(a), Math.sin(a), 7 + (i % 2) * 2);
      }
      if (flower) for (const [x, y] of [[-3, -11], [3, -12], [0, -13]]) umbel(b, x, y);
      if (ripe) {
        rect(b, -2, -2, 4, 2, ORANGE[1]);
        rect(b, -2, -2, 2, 1, ORANGE[2]);
      }
      break;
    }
    case 'potato': {
      bush(b, stage === 3 ? 8 : 10, stage === 3 ? 7 : 9, ripe ? DRY.map((c, i) => (i < 2 ? LF[i + 1] : c)) : LF);
      if (flower) for (const [x, y] of [[-3, -9], [2, -10], [4, -7]]) blossom(b, x, y, WHITE, 0xf2d24a);
      if (ripe) {
        ball(b, -3, -1, 1.5, POTATO);
        ball(b, 3, -1, 1.5, POTATO);
      }
      break;
    }
    case 'tomato': {
      stem(b, 4, -1, -22, BROWN); // the cane it is tied to
      put(b, 4, -22, 0x7a5a32);
      const top = stage === 3 ? -14 : -19;
      stem(b, 0, -2, top, LF[1]);
      for (let y = -5; y > top; y -= 4) {
        leaf(b, 0, y, -1, -0.3, 5, 3);
        leaf(b, 0, y - 2, 1, -0.3, 4, 3);
      }
      if (flower) for (const [x, y] of [[-3, -12], [2, -16], [-2, -17]]) blossom(b, x, y, 0xf2d24a, 0xd8a81e);
      if (ripe) {
        ball(b, -3, -10, 2, RED);
        ball(b, 2, -13, 2, RED);
        ball(b, -1, -16, 1.6, ORANGE);
      }
      break;
    }
    case 'corn': {
      const top = stage === 3 ? -18 : -30;
      stem(b, 0, -2, top, LF[1]);
      stem(b, 1, -2, top + 2, LF[2]);
      for (let y = -6, s = 1; y > top + 2; y -= 5, s = -s) leaf(b, 0, y, s, 0.35, 7, 2.4);
      leaf(b, 0, top + 2, -0.4, -1, 4, 1.6);
      if (stage >= 4) {
        // tassel
        for (const dx of [-2, -1, 0, 1, 2]) stem(b, dx * 0.6, top, top - 3, flower ? 0xd8c070 : 0xc8a050, dx * 0.6);
      }
      if (ripe) {
        rect(b, 1, -17, 3, 7, 0x9ac060);
        rect(b, 2, -16, 2, 5, YELLOW[2]);
        put(b, 2, -18, 0xc8a050);
      }
      break;
    }
    case 'wheat': {
      const R = ripe ? DRY : LF;
      const top = stage === 3 ? -10 : -15;
      for (const x of [-3, -2, -1, 0, 1, 2, 3]) {
        const t = top + (Math.abs(x) % 2) * 2 + (x === 0 ? -1 : 0);
        stem(b, x, -2, t, x % 2 ? R[2] : R[3], x * 0.35);
        if (stage >= 4) {
          const ex = x + x * 0.35;
          rect(b, ex, t - 3, 1, 3, ripe ? DRY[3] : flower ? 0xb8d070 : R[3]);
          put(b, ex, t - 4, ripe ? DRY[4] : LF[4]);
        }
      }
      break;
    }
    case 'strawberry': {
      rosette(b, stage === 3 ? 4 : 5, LF);
      if (flower) for (const [x, y] of [[-3, -5], [3, -6], [0, -7]]) blossom(b, x, y, WHITE, 0xf2d24a);
      if (ripe) {
        ball(b, -3, -2, 1.5, RED);
        ball(b, 3, -3, 1.5, RED);
        ball(b, 1, -1, 1.3, RED);
        put(b, -3, -2, 0xf2d24a);
      }
      break;
    }
    case 'pumpkin': {
      // a vine across the bed with broad leaves
      for (let x = -9; x <= 9; x++) put(b, x, -2 - Math.round(Math.sin(x * 0.7)), LF[1]);
      for (const [x, s] of [[-7, -1], [-2, 1], [5, -1]]) broadLeaf(b, x, -4, s * (stage === 3 ? 3 : 4));
      if (flower) blossom(b, 2, -6, 0xf2a83a, 0xf2d24a);
      if (stage >= 4 && !flower) ball(b, 1, -4, 2, [0x6a8a2a, 0x8aac3a, 0xa8c858, 0xd0e090]);
      if (ripe) {
        // the pumpkin itself, ribbed
        for (let j = -4; j <= 4; j++)
          for (let i = -6; i <= 6; i++) {
            if ((i * i) / 36 + (j * j) / 16 > 1) continue;
            const rib = Math.abs(i) % 3 === 0;
            const lit = i + j < -3;
            put(b, i + 1, j - 5, rib ? ORANGE[0] : lit ? ORANGE[3] : j > 2 ? ORANGE[0] : ORANGE[1]);
          }
        rect(b, 0, -10, 2, 2, 0x6a5a2a);
      }
      break;
    }
    case 'cabbage': {
      const r = stage === 3 ? 4 : 6;
      // outer leaves flat around, a head that closes in the middle
      for (const [dx, dy] of [[-1, 0], [1, 0], [-0.6, -0.6], [0.6, -0.6]]) leaf(b, 0, -2, dx, dy, r + 2, 4, BLUE_LF);
      if (stage >= 4) ball(b, 0, -4, r - 2, [BLUE_LF[1], 0x9cc8a4, 0xc4e4c4, 0xe8f6e0]);
      if (flower) for (const [x, y] of [[-2, -10], [2, -11]]) blossom(b, x, y, 0xf2d24a, 0xd8a81e);
      break;
    }
    case 'sunflower': {
      const top = stage === 3 ? -16 : -30;
      stem(b, 0, -2, top, LF[1]);
      for (let y = -6, s = 1; y > top + 3; y -= 6, s = -s) broadLeaf(b, 0, y, s * 3);
      if (stage === 3) ball(b, 0, top - 1, 1.5, LF);
      else {
        // the head: petals round a dark disc, facing the light
        const cx = -1,
          cy = top - 3;
        for (let a = 0; a < 12; a++) {
          const t = (a / 12) * Math.PI * 2;
          put(b, cx + Math.cos(t) * 4.2, cy + Math.sin(t) * 4.2, flower ? YELLOW[3] : YELLOW[2]);
          put(b, cx + Math.cos(t) * 3.4, cy + Math.sin(t) * 3.4, YELLOW[2]);
        }
        ball(b, cx, cy, 2.6, ripe ? [0x2a1a0e, 0x4a2e16, 0x6a4422, 0x8a5e30] : [0x3a2a12, 0x5a4220, 0x7a5a2a, 0x9a7a3a]);
      }
      break;
    }
    case 'blueberry': {
      bush(b, stage === 3 ? 7 : 9, stage === 3 ? 7 : 10, LF);
      if (flower) for (const [x, y] of [[-3, -7], [2, -9], [4, -5]]) blossom(b, x, y, PINK, WHITE);
      if (ripe) for (const [x, y] of [[-4, -5], [-1, -8], [3, -6], [1, -3], [4, -9]]) ball(b, x, y, 1, BLUEB);
      break;
    }
  }
  return b;
}
function frond(b: Buf, x: number, y: number, dx: number, dy: number, len: number) {
  for (let t = 0; t <= len; t += 0.5) {
    const px = x + dx * t,
      py = y + dy * t;
    put(b, px, py, LF[1]);
    if (t > 2 && Math.round(t * 2) % 3 === 0) {
      put(b, px - 1, py, LF[3]);
      put(b, px + 1, py, LF[2]);
    }
  }
  put(b, x + dx * len, y + dy * len, LF[4]);
}
function umbel(b: Buf, x: number, y: number) {
  rect(b, x - 1, y, 3, 1, WHITE);
  put(b, x, y - 1, WHITE);
}
function blossom(b: Buf, x: number, y: number, petal: number, eye: number) {
  put(b, x - 1, y, petal);
  put(b, x + 1, y, petal);
  put(b, x, y - 1, petal);
  put(b, x, y + 1, petal);
  put(b, x, y, eye);
}
function bush(b: Buf, w: number, h: number, ramp: number[]) {
  for (let j = 0; j < h; j++)
    for (let i = -w; i <= w; i++) {
      const u = i / w,
        v = (j - h / 2) / (h / 2);
      if (u * u + v * v > 1) continue;
      const y = -2 - j;
      const k = ((i * 7 + j * 13) & 7) / 7;
      const lit = u + v * -1 < -0.3 && k > 0.3;
      put(b, i * 0.8, y, lit ? ramp[3] : k > 0.75 ? ramp[1] : ramp[2]);
    }
  put(b, -w * 0.4, -2 - h * 0.8, ramp[4]);
}
function rosette(b: Buf, r: number, ramp: number[]) {
  for (const [dx, dy] of [[-1, -0.2], [1, -0.2], [-0.5, -1], [0.5, -1], [0, -1]]) leaf(b, 0, -2, dx, dy, r, 3, ramp);
}
function broadLeaf(b: Buf, x: number, y: number, s: number) {
  // a heart-shaped leaf on a short stalk, s gives the side and size
  const d = Math.sign(s),
    r = Math.abs(s);
  for (let j = -r; j <= r * 0.7; j++)
    for (let i = 0; i <= r * 1.6; i++) {
      const u = (i - r * 0.8) / (r * 0.8),
        v = j / r;
      if (u * u + v * v > 1) continue;
      const lit = v < -0.2 && u < 0.3;
      put(b, x + d * (i + 1), y + j, i === Math.round(r * 0.8) ? LF[1] : lit ? LF[3] : LF[2]);
    }
}

/** Outline, then a sway: rows above the mound lean by `lean` at the top. */
function finish(src: Buf, lean: number): CropArt {
  const out = new Int32Array(src);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (src[i] >= 0) continue;
      // round G: a soft outline only on the sides away from the light
      // (below and right), in a darker step of the colour it borders, not
      // the old dark line all round
      for (const [dx, dy] of [[-1, 0], [0, -1]]) {
        const X = x + dx,
          Y = y + dy;
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        if (src[Y * W + X] >= 0) {
          if (Y >= OY - 2) break; // no outline on the earth at the foot
          out[i] = shade(src[Y * W + X], 0.55);
          break;
        }
      }
    }
  const sway = new Int32Array(W * H).fill(-1);
  for (let y = 0; y < H; y++) {
    const h = OY - 2 - y; // height above the soil
    const dx = lean && h > 2 ? Math.round((lean * h) / 14) : 0;
    for (let x = 0; x < W; x++) {
      const sx = x - dx;
      if (sx < 0 || sx >= W) continue;
      sway[y * W + x] = out[y * W + sx];
    }
  }
  const rgba = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const c = sway[i];
    if (c < 0) continue;
    rgba[i * 4] = (c >> 16) & 255;
    rgba[i * 4 + 1] = (c >> 8) & 255;
    rgba[i * 4 + 2] = c & 255;
    rgba[i * 4 + 3] = 255;
  }
  return { w: W, h: H, ox: OX, oy: OY, rgba };
}

const cache = new Map<string, CropArt>();
/** A crop at a stage (0-6), sway frame 0, 1 or 2 (lean left, still, right). */
export function cropArt(kind: CropKind, stage: number, frame = 1): CropArt {
  const key = `${kind}:${stage}:${frame}`;
  let a = cache.get(key);
  if (!a) {
    a = finish(draw(kind, stage), frame - 1);
    cache.set(key, a);
  }
  return a;
}
