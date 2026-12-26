// The town's and the farm's props, built as small solids (propKit.ts) in
// the same view, light and palette as the buildings. Sizes are the
// island's: the old protagonist is about 25 tall, a door 14 x 26, a bench
// seat at knee height (5), a table at hip height (8).
//
// Every prop is original; the reference library (小镇, 牧场, 家具, 动物)
// was studied for proportions, materials and what stands beside which
// building, never copied.

import { paintProp, type Prim, type PropArt } from './propKit';
import type { RGBn } from './palette';
import { FIXED } from './pixels';

const C = (n: number) => n as RGBn;
const IRON = C(0x4e4c56),
  BRASS = C(0xc8a048),
  CLAY = C(0xb86a48),
  ROPE = C(0xc8a878),
  SOILC = C(0x7a5232),
  STRAW = C(0xd8b860),
  WATER = C(0x4f8fb4),
  GLOW = C(0xf8e8a0);

export type PropKind =
  | 'silo'
  | 'menhir'
  | 'boulder'
  | 'gazebo'
  | 'trellis'
  | 'compost'
  | 'duckramp'
  | 'bench'
  | 'lamppost'
  | 'fountain'
  | 'planter'
  | 'noticeboard'
  | 'signpost'
  | 'cafetable'
  | 'aboard'
  | 'producestand'
  | 'barrel'
  | 'crates'
  | 'pottedplant'
  | 'mailbox'
  | 'well'
  | 'trough'
  | 'feeder'
  | 'chest'
  | 'toolrack'
  | 'haybale'
  | 'wheelbarrow'
  | 'scarecrow'
  | 'studydesk'
  | 'easel'
  | 'fence'
  | 'fencepost'
  | 'bollard'
  | 'ropecoil'
  | 'buoy'
  | 'fishbasket'
  | 'trap'
  | 'netrack'
  | 'globe'
  | 'flowerbed'
  | 'woodpile'
  | 'pen'
  | 'ferry'
  | 'fishingboat'
  | 'rowboat'
  | 'fencev'
  | 'picket'
  | 'picketv'
  | 'gate'
  | 'pergola'
  | 'blackboard'
  | 'bookcart'
  | 'sprinkler'
  | 'waterer'
  | 'hitch'
  | 'jetty'
  | 'basket'
  | 'stool'
  | 'ladder'
  | 'ramp';

/** A tiny picture for cards: rows of chars, letters from FIXED, digits
 * from a given ramp-free palette. */
function pic(rows: string[], pal: Record<string, number>) {
  return (i: number, j: number) => {
    const ch = rows[j]?.[i];
    if (!ch || ch === '.') return -1;
    return pal[ch] ?? FIXED[ch] ?? -1;
  };
}

function flowers(x0: number, x1: number, y0: number, y1: number, z: number, seed: number): Prim[] {
  const out: Prim[] = [];
  const cols = [0xd85a5a, 0xf2cc5a, 0xc58ad8, 0xf0f0e8, 0xf29a5a];
  let k = 0;
  for (let x = x0 + 1.5; x < x1 - 1; x += 2.6)
    for (let y = y0 + 1; y < y1 - 0.5; y += 2.4) {
      const h = Math.sin(x * 12.9 + y * 78.2 + seed) * 43758.5;
      const v = h - Math.floor(h);
      out.push({ k: 'ball', c: [x + v, y, z + 1.2], rad: 1.8, ry: 1.5, tone: 'leaf', mat: 'leaf' });
      if (v > 0.35) out.push({ k: 'ball', c: [x + v * 1.4, y + 0.6, z + 2.6], rad: 0.9, tone: C(cols[(k++ + Math.floor(v * 7)) % cols.length]) });
    }
  return out;
}

export function propPrims(kind: PropKind, v = 0): Prim[] {
  switch (kind) {
    case 'bench':
      return [
        { k: 'box', r: [-7, -4, 0, -6, -1, 5], tone: IRON },
        { k: 'box', r: [6, -4, 0, 7, -1, 5], tone: IRON },
        { k: 'box', r: [-8, -4, 5, 8, 0, 6], tone: 'woodWarm', mat: 'plank' },
        { k: 'box', r: [-8, -5, 6, 8, -4, 12], tone: 'woodWarm', mat: 'plank' },
        { k: 'box', r: [-8.5, -4, 5, -7.5, -1, 9], tone: IRON },
        { k: 'box', r: [7.5, -4, 5, 8.5, -1, 9], tone: IRON },
      ];
    case 'lamppost':
      return [
        { k: 'cyl', c: [0, -1], rad: 2.2, ry: 1.6, z: [0, 2.5], tone: IRON },
        { k: 'box', r: [-0.5, -1.5, 2.5, 0.5, -0.5, 24], tone: IRON },
        { k: 'box', r: [-2.5, -2.5, 23, 2.5, 0.5, 24], tone: IRON },
        { k: 'box', r: [-2, -2, 24, 2, 0, 29], tone: GLOW },
        { k: 'box', r: [-0.4, -2, 24, 0.4, 0.2, 29], tone: IRON },
        { k: 'box', r: [-3, -2.8, 29, 3, 0.8, 30.5], tone: IRON },
        { k: 'cyl', c: [0, -1], rad: 1, z: [30.5, 32.5], tone: IRON },
      ];
    case 'fountain':
      return [
        { k: 'cyl', c: [0, -10], rad: 19, ry: 11, z: [0, 6], tone: 'stoneWarm', mat: 'stone', top: 'stone', hole: 16.5 },
        { k: 'cyl', c: [0, -10], rad: 16.5, ry: 9, z: [0, 4.5], tone: WATER, mat: 'water' },
        { k: 'cyl', c: [0, -10], rad: 4, ry: 3, z: [0, 12], tone: 'stoneWarm', mat: 'stone' },
        { k: 'cyl', c: [0, -10], rad: 8, ry: 5, z: [12, 14.5], tone: 'stoneWarm', top: 'stone', hole: 6.5 },
        { k: 'cyl', c: [0, -10], rad: 6.5, ry: 4, z: [12, 14], tone: WATER, mat: 'water' },
        { k: 'cyl', c: [0, -10], rad: 1.6, z: [14, 18], tone: 'stone' },
        { k: 'ball', c: [0, -10, 19], rad: 2.2, tone: 'stoneWarm' },
      ];
    case 'planter':
      return [
        { k: 'box', r: [-11, -6, 0, 11, 0, 6], tone: 'stoneWarm', mat: 'stone', top: SOILC },
        { k: 'box', r: [-10, -5, 0, 10, -1, 6.3], tone: SOILC, mat: 'soil' },
        ...flowers(-10, 10, -5, -1, 6, 3 + v),
      ];
    case 'flowerbed':
      return [
        { k: 'box', r: [-12, -5, 0, 12, 0, 2], tone: 'woodDark', top: SOILC, mat: 'plank' },
        { k: 'box', r: [-11, -4, 0, 11, -1, 2.3], tone: SOILC, mat: 'soil' },
        ...flowers(-11, 11, -4, -1, 2, 7 + v),
      ];
    case 'noticeboard': {
      const notes = pic(
        [
          '2222222222222222',
          '2111111111111112',
          '21ww11ccc11ww112',
          '21ww11ccc11ww112',
          '21ww11ccc111ttt2',
          '21111111ww11ttt2',
          '21ccc111ww11ttt2',
          '21ccc11111111112',
          '21ccc11ttt11ww12',
          '21111111111111a2',
          '2222222222222222',
        ],
        { '1': 0xc89c64, '2': 0x6b4a35, w: 0xf2eee0, a: 0xd85a5a },
      );
      return [
        { k: 'box', r: [-8, -2, 0, -6.5, -0.5, 20], tone: 'woodDark' },
        { k: 'box', r: [6.5, -2, 0, 8, -0.5, 20], tone: 'woodDark' },
        { k: 'card', r: [-8, 7, 8, 18], y: -0.4, px: notes },
        { k: 'slope', x: [-10, 10], y: [-4, 1], z: [22, 18.5], tone: 'roofRed', mat: 'plank' },
      ];
    }
    case 'signpost': {
      const arrowR = pic(['1111111.', '12222221', '1111111.'], { '1': 0x6b4a35, '2': 0xe8dcc0 });
      const arrowL = pic(['.1111111', '12222221', '.1111111'], { '1': 0x6b4a35, '2': 0xe8dcc0 });
      return [
        { k: 'box', r: [-0.8, -1.5, 0, 0.8, 0, 20], tone: 'woodWarm' },
        { k: 'card', r: [0, 15, 8, 18], y: 0.2, px: arrowR },
        { k: 'card', r: [-8, 11, 0, 14], y: 0.2, px: arrowL },
      ];
    }
    case 'cafetable':
      return [
        { k: 'box', r: [-11, -5, 0, -6, -1, 5], tone: 'woodDark' },
        { k: 'box', r: [-11, -6, 5, -6, -5, 10], tone: 'woodDark' },
        { k: 'box', r: [6, -5, 0, 11, -1, 5], tone: 'woodDark' },
        { k: 'box', r: [6, -6, 5, 11, -5, 10], tone: 'woodDark' },
        { k: 'cyl', c: [0, -3], rad: 0.8, z: [0, 8], tone: IRON },
        { k: 'cyl', c: [0, -3], rad: 5.5, ry: 4, z: [7.5, 8.5], tone: 'cream' },
        { k: 'cyl', c: [1.5, -3.5], rad: 1.2, z: [8.5, 10], tone: 'white' },
        { k: 'cyl', c: [0, -3], rad: 0.6, z: [8.5, 25], tone: 'woodDark' },
        { k: 'ball', c: [0, -3, 25], rad: 12, ry: 4, tone: v % 2 ? 'red' : 'green', mat: 'cloth' },
      ];
    case 'aboard': {
      const chalk = pic(
        ['11111111', '1kkkkkk1', '1......1', '1ww.ww.1', '1......1', '1www.w.1', '1......1', '1.ww.ww1', '11111111'],
        { '1': 0x8a6a44, '.': 0x34443c, w: 0xd8dcd4, k: 0xe8c870 },
      );
      return [
        { k: 'slope', x: [-4, 4], y: [-3, 0], z: [12, 0], tone: 'woodWarm' },
        { k: 'card', r: [-4, 2, 4, 11], y: -0.6, px: chalk },
      ];
    }
    case 'producestand': {
      const fruit: Prim[] = [];
      const cols = [0xd85a5a, 0xf2a03c, 0x7fb04a, 0xe8d05a, 0xb04a6a];
      for (let i = 0; i < 4; i++)
        for (let x = -10 + i * 5.5; x < -10 + i * 5.5 + 4; x += 1.6)
          for (const y of [-6, -4.5])
            fruit.push({ k: 'ball', c: [x + 0.8, y, 9.2 + (y > -5 ? 0 : 0.6)], rad: 1, tone: C(cols[i]) });
      return [
        { k: 'box', r: [-12, -8, 0, 12, -2, 8], tone: 'woodHoney', mat: 'plank' },
        { k: 'box', r: [-11.5, -7.5, 8, 11.5, -2.5, 8.6], tone: 'woodWarm', mat: 'plank' },
        ...fruit,
        { k: 'box', r: [-12, -9, 0, -11, -8, 22], tone: 'woodDark' },
        { k: 'box', r: [11, -9, 0, 12, -8, 22], tone: 'woodDark' },
        { k: 'slope', x: [-14, 14], y: [-10, -1], z: [23, 18], tone: 'green', stripe: 'cream' },
      ];
    }
    case 'barrel':
      return [
        { k: 'cyl', c: [0, -4], rad: 4.5, ry: 3.6, z: [0, 11], tone: 'woodWarm', mat: 'plank', top: 'woodHoney' },
        { k: 'cyl', c: [0, -4], rad: 4.7, ry: 3.8, z: [2, 3], tone: IRON },
        { k: 'cyl', c: [0, -4], rad: 4.7, ry: 3.8, z: [8, 9], tone: IRON },
      ];
    case 'crates':
      return [
        { k: 'box', r: [-9, -8, 0, 0, 0, 8], tone: 'woodHoney', mat: 'plank' },
        { k: 'box', r: [0.5, -7, 0, 8, 0, 6], tone: 'woodWarm', mat: 'plank' },
        { k: 'box', r: [-7, -7, 8, 0, -1, 14], tone: 'woodWarm', mat: 'plank' },
      ];
    case 'pottedplant':
      return [
        { k: 'cyl', c: [0, -3], rad: 3.2, ry: 2.4, z: [0, 5], tone: CLAY, top: SOILC },
        { k: 'ball', c: [0, -3, 8], rad: 4.2, ry: 3.4, tone: 'leaf', mat: 'leaf' },
        { k: 'ball', c: [-1.6, -3, 10.5], rad: 2.6, tone: 'leaf', mat: 'leaf' },
        ...(v % 2 ? [{ k: 'ball', c: [1, -1, 10], rad: 1, tone: C(0xd85a5a) } as Prim] : []),
      ];
    case 'mailbox':
      return [
        { k: 'box', r: [-0.8, -1.5, 0, 0.8, 0, 11], tone: 'woodDark' },
        { k: 'box', r: [-3.5, -4, 11, 3.5, 1, 16], tone: 'blue' },
        { k: 'box', r: [3.5, -3, 14, 4.5, -2, 19], tone: 'red' },
      ];
    case 'well':
      return [
        { k: 'cyl', c: [0, -8], rad: 10, ry: 7, z: [0, 9], tone: 'stone', mat: 'stone', top: 'stoneWarm', hole: 7.5 },
        { k: 'cyl', c: [0, -8], rad: 7.5, ry: 5, z: [0, 6], tone: C(0x2a4450), mat: 'water' },
        { k: 'box', r: [-11, -9, 0, -9, -7, 26], tone: 'woodDark' },
        { k: 'box', r: [9, -9, 0, 11, -7, 26], tone: 'woodDark' },
        { k: 'box', r: [-10, -8.6, 21, 10, -7.6, 22], tone: 'woodWarm' },
        { k: 'slope', x: [-13, 13], y: [-17, -8], z: [26, 32], tone: 'roofRed', mat: 'plank' },
        { k: 'slope', x: [-13, 13], y: [-8, 1], z: [32, 26], tone: 'roofRed', mat: 'plank' },
        { k: 'cyl', c: [3, -7], rad: 2, ry: 1.6, z: [13, 17], tone: 'woodWarm' },
      ];
    case 'trough':
      return [
        { k: 'box', r: [-10, -6, 0, 10, 0, 6], tone: 'woodWarm', mat: 'plank' },
        { k: 'box', r: [-9, -5, 0, 9, -1, 6.2], tone: WATER, mat: 'water' },
      ];
    case 'feeder':
      return [
        { k: 'box', r: [-10, -6, 0, 10, 0, 5], tone: 'woodDark', mat: 'plank' },
        { k: 'box', r: [-9, -5, 0, 9, -1, 5.3], tone: STRAW, mat: 'straw' },
      ];
    case 'chest':
      return [
        { k: 'box', r: [-7, -6, 0, 7, 0, 7], tone: 'woodWarm', mat: 'plank' },
        { k: 'box', r: [-7.3, -6.3, 7, 7.3, 0.3, 10], tone: 'woodHoney', mat: 'plank' },
        { k: 'box', r: [-7.3, -0.2, 0, -6.3, 0.4, 10], tone: IRON },
        { k: 'box', r: [6.3, -0.2, 0, 7.3, 0.4, 10], tone: IRON },
        { k: 'box', r: [-1, 0.2, 5.5, 1, 0.6, 8], tone: BRASS },
      ];
    case 'toolrack': {
      const tools = pic(
        [
          '.u....u....u.',
          '.u....u...kkk',
          '.u....u....u.',
          '.u....u....u.',
          '.u....u....u.',
          '.u...uuu...u.',
          '.u...u.u...u.',
          'xxx..uuu..xxx',
          'x.x.......x.x',
          '..........xxx',
        ],
        {},
      );
      return [
        { k: 'box', r: [-8, -3, 0, 8, -2, 18], tone: 'woodDark', mat: 'plank' },
        { k: 'box', r: [-9, -3, 15, 9, -1, 16], tone: 'woodWarm' },
        { k: 'card', r: [-6, 3, 7, 13], y: -1.8, px: tools },
      ];
    }
    case 'haybale':
      return [{ k: 'box', r: [-7, -6, 0, 7, 0, 7], tone: STRAW, mat: 'straw' },
        { k: 'box', r: [-3, -0.1, 0, -2, 0.3, 7], tone: C(0x8a6a30) },
        { k: 'box', r: [2, -0.1, 0, 3, 0.3, 7], tone: C(0x8a6a30) }];
    case 'wheelbarrow': {
      const wheel = pic(['.111.', '12221', '12k21', '12221', '.111.'], { '1': 0x3a2a20, '2': 0x6b4a35 });
      return [
        { k: 'box', r: [-6, -5, 4, 6, 0, 8], tone: 'woodWarm', mat: 'plank', top: SOILC },
        { k: 'box', r: [-12, -3, 6, -6, -2, 7], tone: 'woodDark' },
        { k: 'box', r: [-12, -1, 6, -6, 0, 7], tone: 'woodDark' },
        { k: 'card', r: [4, 0, 9, 5], y: 0.5, px: wheel },
        { k: 'box', r: [-5, -2, 0, -4, -1, 4], tone: 'woodDark' },
      ];
    }
    case 'scarecrow':
      // round I: a straw man on a stake braced in the ground: a post with a
      // cross-arm, a sack-cloth head under a wide straw hat, a patched
      // shirt with overall straps, straw at the cuffs and collar
      return [
        { k: 'box', r: [-0.8, -1.4, 0, 0.8, 0.2, 26], tone: 'woodDark' },
        { k: 'slope', x: [-0.6, 0.6], y: [-1, 3.5], z: [7, 0], tone: 'woodDark' },
        { k: 'slope', x: [-0.6, 0.6], y: [-5.5, -1], z: [0, 7], tone: 'woodDark' },
        { k: 'box', r: [-10, -1.4, 17.5, 10, 0, 19], tone: 'woodDark' },
        { k: 'box', r: [-4.5, -2.6, 9, 4.5, 0.6, 19.5], tone: C(0x6e8ab0), mat: 'cloth' },
        { k: 'box', r: [-4.5, -2.8, 9, 4.5, -2.2, 14], tone: C(0x4a6890), mat: 'cloth' },
        { k: 'box', r: [-3.6, -2.9, 14, -2.4, -2.5, 19.5], tone: C(0x4a6890) },
        { k: 'box', r: [2.4, -2.9, 14, 3.6, -2.5, 19.5], tone: C(0x4a6890) },
        { k: 'box', r: [-1.8, -3, 16, 0.2, -2.7, 17.8], tone: C(0xc8783c), mat: 'cloth' },
        { k: 'box', r: [-10, -2, 16.5, -4.5, 0.4, 19.5], tone: C(0xb05a48), mat: 'cloth' },
        { k: 'box', r: [4.5, -2, 16.5, 10, 0.4, 19.5], tone: C(0xb05a48), mat: 'cloth' },
        { k: 'box', r: [-11.5, -1.6, 15.5, -10, 0.2, 19], tone: STRAW, mat: 'straw' },
        { k: 'box', r: [10, -1.6, 15.5, 11.5, 0.2, 19], tone: STRAW, mat: 'straw' },
        { k: 'box', r: [-3.5, -1.8, 7.5, 3.5, 0.2, 9.5], tone: STRAW, mat: 'straw' },
        { k: 'ball', c: [0, -0.8, 22.5], rad: 3.2, tone: C(0xd8c090), mat: 'cloth' },
        { k: 'box', r: [-1.4, -3.8, 22.4, -0.6, -3.5, 23.2], tone: C(0x3a2a20) },
        { k: 'box', r: [0.8, -3.8, 22.4, 1.6, -3.5, 23.2], tone: C(0x3a2a20) },
        { k: 'cyl', c: [0, -0.8], rad: 6, ry: 3.6, z: [25, 25.8], tone: C(0xb89040), mat: 'straw' },
        { k: 'cyl', c: [0, -0.8], rad: 3, ry: 2.2, z: [25.8, 28.6], tone: C(0xc8a050), mat: 'straw' },
        { k: 'cyl', c: [0, -0.8], rad: 3.1, ry: 2.3, z: [25.8, 26.6], tone: C(0xa8483c) },
      ];
    case 'studydesk': {
      const page = pic(['ttt.ttt', 'tTt.tTt', 'ttt.ttt', 'tTt.tTt'], { t: 0xf2eee0, T: 0x8a8070 });
      return [
        // desk on four legs with a drawer
        { k: 'box', r: [-11, -7, 0, -10, -6, 8], tone: 'woodDark' },
        { k: 'box', r: [10, -7, 0, 11, -6, 8], tone: 'woodDark' },
        { k: 'box', r: [-11, -1, 0, -10, 0, 8], tone: 'woodDark' },
        { k: 'box', r: [10, -1, 0, 11, 0, 8], tone: 'woodDark' },
        { k: 'box', r: [-12, -8, 8, 12, 0.5, 9.5], tone: 'woodWarm', mat: 'plank' },
        { k: 'box', r: [-6, -1, 5.5, 6, 0.2, 8], tone: 'woodHoney' },
        { k: 'box', r: [-1, 0.2, 6.5, 1, 0.5, 7.2], tone: BRASS },
        // books, an open book, a little lamp, a pencil pot
        { k: 'box', r: [-10, -6.5, 9.5, -5, -3, 11], tone: 'red' },
        { k: 'box', r: [-9.6, -6.3, 11, -5.4, -3.2, 12.2], tone: 'blue' },
        { k: 'box', r: [-9.2, -6, 12.2, -5.8, -3.4, 13.2], tone: 'green' },
        { k: 'card', r: [-3, 9.5, 4, 13.5], y: -2, px: page },
        { k: 'cyl', c: [8, -5], rad: 1.6, z: [9.5, 10.5], tone: IRON },
        { k: 'box', r: [7.6, -5.4, 10.5, 8.4, -4.6, 17], tone: IRON },
        { k: 'ball', c: [8, -4, 17.5], rad: 2.4, ry: 1.6, tone: GLOW },
        { k: 'cyl', c: [4.5, -6], rad: 1.2, z: [9.5, 12], tone: CLAY },
        // a stool
        { k: 'cyl', c: [0, 4], rad: 3, ry: 2.2, z: [4.5, 5.5], tone: 'woodHoney' },
        { k: 'box', r: [-0.6, 3.5, 0, 0.6, 4.5, 4.5], tone: 'woodDark' },
      ];
    }
    case 'easel': {
      const board = pic(
        [
          '1111111111111',
          '1.............',
          '1.w.....w.w..1',
          '1..w...w...w.1',
          '1...www......1',
          '1.......ww...1',
          '1.ww...w..w..1',
          '1.....w....w.1',
          '1............1',
          '1111111111111',
        ],
        { '1': 0x8a6a44, '.': 0x34443c, w: 0xd8dcd4 },
      );
      return [
        { k: 'box', r: [-6, -2, 0, -5, -1, 20], tone: 'woodWarm' },
        { k: 'box', r: [5, -2, 0, 6, -1, 20], tone: 'woodWarm' },
        { k: 'box', r: [-0.5, -5, 0, 0.5, -4, 18], tone: 'woodWarm' },
        { k: 'card', r: [-6.5, 7, 6.5, 17], y: -0.8, px: board },
        { k: 'box', r: [-7, -1.5, 6, 7, 0, 7], tone: 'woodWarm' },
      ];
    }
    case 'fence':
      // one 16-wide run: two posts, two rails
      return [
        { k: 'box', r: [-8, -1.5, 0, -6, 0.5, 10], tone: 'woodWarm', top: 'woodHoney' },
        { k: 'box', r: [6, -1.5, 0, 8, 0.5, 10], tone: 'woodWarm', top: 'woodHoney' },
        { k: 'box', r: [-8, -1, 6.5, 8, 0, 8], tone: 'woodHoney' },
        { k: 'box', r: [-8, -1, 2.5, 8, 0, 4], tone: 'woodHoney' },
      ];
    case 'fencepost':
      return [{ k: 'box', r: [-1, -1.5, 0, 1, 0.5, 10], tone: 'woodWarm', top: 'woodHoney' }];
    case 'pen': {
      // a small animal pen, 34 x 18, gate in front
      const out: Prim[] = [];
      for (let x = -17; x <= 17; x += 8.5) {
        out.push({ k: 'box', r: [x - 0.8, -18, 0, x + 0.8, -17, 9], tone: 'woodWarm' });
        if (Math.abs(x) > 5) out.push({ k: 'box', r: [x - 0.8, -0.8, 0, x + 0.8, 0.5, 9], tone: 'woodWarm' });
      }
      for (const y of [-18, -0.4]) {
        out.push({ k: 'box', r: [-17, y, 6, y > -1 ? -5 : 17, y + 0.8, 7.2], tone: 'woodHoney' });
        if (y > -1) out.push({ k: 'box', r: [5, y, 6, 17, y + 0.8, 7.2], tone: 'woodHoney' });
      }
      for (const x of [-17, 17]) out.push({ k: 'box', r: [x - 0.4, -18, 6, x + 0.4, 0, 7.2], tone: 'woodHoney' });
      return out;
    }
    case 'bollard':
      return [
        { k: 'cyl', c: [0, -2], rad: 2.6, ry: 2, z: [0, 6], tone: IRON, mat: 'metal' },
        { k: 'cyl', c: [0, -2], rad: 3.4, ry: 2.6, z: [5, 6.5], tone: IRON },
      ];
    case 'ropecoil':
      return [
        { k: 'cyl', c: [0, -3], rad: 4.5, ry: 3.2, z: [0, 2], tone: ROPE, mat: 'straw' },
        { k: 'cyl', c: [0, -3], rad: 2, ry: 1.4, z: [0, 2.2], tone: C(0x6a5030) },
      ];
    case 'buoy':
      return [
        { k: 'ball', c: [0, -2, 4], rad: 3.6, tone: 'red' },
        { k: 'cyl', c: [0, -2], rad: 3.7, ry: 2.6, z: [3.5, 5], tone: 'white' },
      ];
    case 'fishbasket':
      return [
        { k: 'cyl', c: [0, -3], rad: 5, ry: 3.6, z: [0, 6], tone: STRAW, mat: 'straw', top: C(0x6a8aa0) },
        { k: 'ball', c: [-1.5, -3, 6.5], rad: 1.6, ry: 1, tone: C(0x8fb4c8) },
        { k: 'ball', c: [1.8, -2.6, 6.6], rad: 1.6, ry: 1, tone: C(0xc8d8e0) },
      ];
    case 'trap':
      return [
        { k: 'box', r: [-6, -5, 0, 6, 0, 6], tone: C(0x8a7a60), mat: 'metal' },
        { k: 'box', r: [-6.3, -5.3, 0, 6.3, 0.3, 1], tone: 'woodDark' },
        { k: 'box', r: [-6.3, -5.3, 5.5, 6.3, 0.3, 6.5], tone: 'woodDark' },
      ];
    case 'netrack': {
      const net = pic(
        [
          'k.k.k.k.k.k.k.k.k.k',
          '.n.n.n.n.n.n.n.n.n.',
          'n.n.n.n.n.n.n.n.n.n',
          '.n.n.n.n.n.n.n.n.n.',
          'n.n.n.n.n.n.n.n.n.n',
          '.n.n.n.n.n.n.n.n.n.',
          'n.n.n.n.n.n.n.n.n..',
          '.n.n.n.n.n.n.n.n...',
          '..n.n.n.n.n.n.n....',
          '...n.n.n.n.n.......',
        ],
        { n: 0xb8a888, k: 0xd8a040 },
      );
      return [
        { k: 'box', r: [-11, -2, 0, -9.5, -0.5, 18], tone: 'woodDark' },
        { k: 'box', r: [9.5, -2, 0, 11, -0.5, 18], tone: 'woodDark' },
        { k: 'box', r: [-11, -1.6, 16, 11, -0.8, 17.2], tone: 'woodWarm' },
        { k: 'card', r: [-9.5, 6, 9.5, 16], y: -1.2, px: net },
      ];
    }
    case 'globe':
      return [
        { k: 'box', r: [-5, -5, 0, 5, 0, 3], tone: 'stoneWarm', mat: 'stone' },
        { k: 'box', r: [-3.5, -4, 3, 3.5, -1, 12], tone: 'stoneWarm', mat: 'stone' },
        { k: 'box', r: [-4.5, -4.5, 12, 4.5, -0.5, 13.5], tone: 'stone' },
        { k: 'cyl', c: [0, -2.5], rad: 0.6, z: [13.5, 15], tone: BRASS },
        { k: 'ball', c: [0, -2.5, 19.5], rad: 4.8, tone: 'blue', mat: 'leaf' },
        { k: 'cyl', c: [0, -2.5], rad: 6, ry: 1.6, z: [19, 19.8], tone: BRASS },
      ];
    case 'ferry': {
      // the island's passenger ferry, bow to the right: a white hull with a
      // red boot-top, a planked deck with a rail, a cream saloon with a row of
      // windows under a teal roof, a red funnel, a flag at the stern
      const wins = pic(['1111111111111111111111', '1g.g1g.g1g.g1g.g1g.g11', '1gg.1gg.1gg.1gg.1gg.11', '1111111111111111111111'], { '1': 0xe8dcc0, g: 0x5a8aa8, '.': 0x9ac8dc });
      const out: Prim[] = [
        { k: 'box', r: [-24, -10, 0, 24, 0, 8], tone: 'white', top: 'woodHoney', mat: 'plank' },
        { k: 'box', r: [24, -9, 1, 28, -1, 8], tone: 'white', top: 'woodHoney' },
        { k: 'box', r: [28, -8, 2, 31, -2, 8], tone: 'white', top: 'woodHoney' },
        { k: 'box', r: [31, -6.5, 4, 33, -3.5, 8], tone: 'white' },
        { k: 'box', r: [-27, -9, 1, -24, -1, 8], tone: 'white', top: 'woodHoney' },
        { k: 'box', r: [-27, -0.2, 0.5, 31, 0.3, 2.5], tone: 'red' },
        { k: 'box', r: [-27, -0.2, 6.5, 31, 0.3, 7.5], tone: 'blue' },
        { k: 'box', r: [-14, -8, 8, 10, -3, 19], tone: 'cream', mat: 'plank' },
        { k: 'card', r: [-13, 11, 9, 15], y: -2.9, px: wins },
        { k: 'box', r: [-16, -9.5, 19, 12, -1.5, 21], tone: 'roofTeal' },
        { k: 'cyl', c: [-7, -6], rad: 2.2, ry: 1.8, z: [21, 27], tone: 'red', top: C(0x2a2a2a) },
        { k: 'box', r: [-7.5, -6.4, 25, -6.5, -5.6, 26], tone: C(0x2a2a2a) },
        { k: 'box', r: [-27, -5.5, 8, -26.2, -4.5, 22], tone: 'woodDark' },
        { k: 'card', r: [-26.2, 17, -20, 21], y: -4.4, px: pic(['rrrrrr', 'wwwwww', 'rrrrrr', 'wwwwww'], { r: 0xd85a4a, w: 0xf4f0e0 }) },
      ];
      for (let x = -23; x <= 29; x += 4) out.push({ k: 'box', r: [x, -0.6, 8, x + 0.6, 0, 11], tone: 'white' });
      out.push({ k: 'box', r: [-24, -0.6, 11, 30, 0, 11.8], tone: 'white' });
      out.push({ k: 'ball', c: [-20, -1, 13.5], rad: 1.6, tone: 'red' }); // life ring
      return out;
    }
    case 'fishingboat':
      return [
        { k: 'box', r: [-15, -7, 0, 14, 0, 7], tone: v % 2 ? 'red' : 'blue', top: 'woodHoney', mat: 'plank' },
        { k: 'box', r: [14, -6, 1, 17, -1, 7], tone: v % 2 ? 'red' : 'blue', top: 'woodHoney' },
        { k: 'box', r: [17, -4.5, 3, 19, -2.5, 7], tone: v % 2 ? 'red' : 'blue' },
        { k: 'box', r: [-15, -0.2, 0.5, 19, 0.3, 2], tone: 'white' },
        { k: 'box', r: [-11, -6, 7, -3, -2, 16], tone: 'white', mat: 'plank' },
        { k: 'card', r: [-10, 11, -4, 14], y: -1.9, px: pic(['111111', '1gg.g1', '111111'], { '1': 0xe8e4dc, g: 0x5a8aa8, '.': 0x9ac8dc }) },
        { k: 'box', r: [-12, -7, 16, -2, -1, 17.5], tone: 'roofRed' },
        { k: 'box', r: [5, -4, 7, 6, -3, 30], tone: 'woodDark' },
        { k: 'box', r: [5, -3.8, 22, 15, -3.2, 23], tone: 'woodDark' },
        { k: 'cyl', c: [9, -3], rad: 3, ry: 2.2, z: [7, 9.5], tone: C(0xb8a888), mat: 'straw' },
        { k: 'ball', c: [12, -1, 10], rad: 1.2, tone: C(0xf29a3a) },
        { k: 'ball', c: [1, -1, 9], rad: 1.2, tone: 'white' },
      ];
    case 'rowboat':
      return [
        { k: 'box', r: [-10, -5, 0, 10, 0, 4.5], tone: 'woodHoney', top: 'woodDark', mat: 'plank' },
        { k: 'box', r: [10, -4, 1, 12.5, -1, 4.5], tone: 'woodHoney', top: 'woodDark' },
        { k: 'box', r: [-12, -4, 1, -10, -1, 4.5], tone: 'woodHoney', top: 'woodDark' },
        { k: 'box', r: [-9, -4.5, 3, 9, -0.5, 3.6], tone: C(0x4a3220) },
        { k: 'box', r: [-3, -4.5, 3.6, -1, -0.5, 4.8], tone: 'woodWarm' },
        { k: 'box', r: [4, -4.5, 3.6, 6, -0.5, 4.8], tone: 'woodWarm' },
        { k: 'box', r: [-8, 0, 4, 8, 0.6, 4.6], tone: 'woodWarm' },
        { k: 'box', r: [-10, -0.2, 0.5, 12.5, 0.3, 1.5], tone: 'blue' },
      ];
    case 'fencev': {
      // a split-rail run going back into the field (16 deep): posts at
      // each end, two rails between them seen end-on as they recede
      return [
        { k: 'box', r: [-1, -16, 0, 1, -14, 10], tone: 'woodWarm', top: 'woodHoney' },
        { k: 'box', r: [-1, -1, 0, 1, 1, 10], tone: 'woodWarm', top: 'woodHoney' },
        { k: 'box', r: [-0.5, -16, 6.5, 0.5, 1, 8], tone: 'woodHoney' },
        { k: 'box', r: [-0.5, -16, 2.5, 0.5, 1, 4], tone: 'woodHoney' },
      ];
    }
    case 'picket':
    case 'picketv': {
      // a low white picket fence, 16 long, pickets every 2.6 with points
      const out: Prim[] = [];
      const side = kind === 'picketv';
      for (let t = -8; t <= 8; t += 2.66) {
        const r: [number, number, number, number, number, number] = side ? [-0.6, t - 0.6, 0, 0.6, t + 0.6, 7] : [t - 0.6, -0.6, 0, t + 0.6, 0.6, 7];
        out.push({ k: 'box', r, tone: 'white' });
        out.push({ k: 'box', r: side ? [-0.4, t - 0.4, 7, 0.4, t + 0.4, 8] : [t - 0.4, -0.4, 7, t + 0.4, 0.4, 8], tone: 'white' });
      }
      out.push({ k: 'box', r: side ? [-0.4, -8.6, 4.5, 0.4, 8.6, 5.5] : [-8.6, 0.6, 4.5, 8.6, 1.2, 5.5], tone: C(0xd8d4c8) });
      out.push({ k: 'box', r: side ? [-0.4, -8.6, 1.5, 0.4, 8.6, 2.5] : [-8.6, 0.6, 1.5, 8.6, 1.2, 2.5], tone: C(0xd8d4c8) });
      return out;
    }
    case 'gate':
      // a field gate, half open on its hinge post
      return [
        { k: 'box', r: [-9, -1.5, 0, -7, 0.5, 12], tone: 'woodWarm', top: 'woodHoney' },
        { k: 'box', r: [7, -1.5, 0, 9, 0.5, 12], tone: 'woodWarm', top: 'woodHoney' },
        { k: 'box', r: [-7, -6, 2, -6, -5, 10], tone: 'woodHoney' },
        { k: 'box', r: [-7, -1, 9, -6, -6, 10], tone: 'woodHoney' },
        { k: 'box', r: [-7, -1, 5.5, -6, -6, 6.5], tone: 'woodHoney' },
        { k: 'box', r: [-7, -1, 2, -6, -6, 3], tone: 'woodHoney' },
      ];
    case 'pergola': {
      // the study pavilion, round I: a timber frame (four posts on stone
      // pads, knee braces, a beam all round), a low hipped roof of wooden
      // shingles with a thick fascia that throws a shadow, a ridge cap and a
      // little finial; a bench along the back and a bookshelf at the side
      // (the desk, blackboard and book cart are their own props)
      const out: Prim[] = [];
      for (const [x, y] of [[-19, -21], [17, -21], [-19, -1], [17, -1]] as [number, number][]) {
        out.push({ k: 'box', r: [x - 0.5, y - 0.5, 0, x + 2.5, y + 2.5, 1.5], tone: 'stone', mat: 'stone', top: 'stoneWarm' });
        out.push({ k: 'box', r: [x, y, 1.5, x + 2, y + 2, 22], tone: 'woodWarm', top: 'woodHoney' });
      }
      // beams all round, the knee braces under them
      out.push({ k: 'box', r: [-21, -21.5, 22, 21, -19, 24.5], tone: 'woodDark' });
      out.push({ k: 'box', r: [-21, -1.5, 22, 21, 1, 24.5], tone: 'woodDark' });
      for (const x of [-17, 15]) out.push({ k: 'slope', x: [x, x + 2], y: [-1, 0.6], z: [20, 17], tone: 'woodDark' });
      out.push({ k: 'slope', x: [-17, -15], y: [-1, 0.6], z: [17, 20], tone: 'woodDark' });
      // the roof: open rafters across the beams (so the desk and the seats
      // show below), a cloth shade over the back half for the reader, a
      // vine along the front beam
      for (let x = -21; x <= 20; x += 3.4) out.push({ k: 'box', r: [x, -23, 24.5, x + 1.3, 3, 26.2], tone: 'woodHoney', top: 'woodHoney' });
      out.push({ k: 'box', r: [-22, -23.5, 26.2, 22, -22, 27.4], tone: 'woodDark' });
      out.push({ k: 'box', r: [-22, 1.5, 26.2, 22, 3, 27.4], tone: 'woodDark' });
      out.push({ k: 'slope', x: [-20, 20], y: [-22, -11], z: [28, 27], tone: C(0xd8c8a4), mat: 'cloth', stripe: C(0x5a8a7a) });
      for (let x = -20; x < 21; x += 4.2) out.push({ k: 'ball', c: [x + Math.sin(x) * 1.2, 1.6, 26 - (Math.abs(x) % 3)], rad: 2.2, ry: 1.4, tone: Math.abs(Math.floor(x)) % 2 ? 'leaf' : 'leafDeep', mat: 'leaf' });
      // a bench along the back, a bookshelf at the left with books
      out.push({ k: 'box', r: [-14, -19, 0, 10, -15, 5], tone: 'woodHoney', mat: 'plank', top: 'woodHoney' });
      out.push({ k: 'box', r: [-14, -20, 5, 10, -19, 10], tone: 'woodWarm' });
      out.push({ k: 'box', r: [-18, -16, 0, -15, -4, 14], tone: 'woodDark', top: 'woodWarm' });
      for (const [z, cs] of [[2, [0xa8483c, 0x5878a0, 0x4f8a5a, 0xc8a048]], [6.5, [0x5878a0, 0xe8dcc0, 0xa8483c, 0x6b4a35]], [11, [0x4f8a5a, 0xa8483c, 0x5878a0, 0xe8dcc0]]] as [number, number[]][])
        cs.forEach((c, i) => out.push({ k: 'box', r: [-15.2, -15 + i * 2.6, z, -14.6, -13.2 + i * 2.6, z + 3.2], tone: C(c) }));
      return out;
    }
    case 'blackboard': {
      const board = pic(
        [
          '11111111111111111',
          '1...............1',
          '1.ww..w..ww.....1',
          '1..w.www.w..w.w.1',
          '1.ww..w..ww..w..1',
          '1...............1',
          '1.w.w.....wwww..1',
          '1..w..ww..w..w..1',
          '1.w.w.....wwww..1',
          '1...............1',
          '11111111111111111',
        ],
        { '1': 0x9a7448, '.': 0x2e4a3e, w: 0xe0e4dc },
      );
      return [
        { k: 'box', r: [-9, -1.5, 0, -7.6, -0.5, 22], tone: 'woodWarm' },
        { k: 'box', r: [7.6, -1.5, 0, 9, -0.5, 22], tone: 'woodWarm' },
        { k: 'card', r: [-8.5, 9, 8.5, 20], y: -0.4, px: board },
        { k: 'box', r: [-8, -0.4, 8.4, 8, 1.4, 9], tone: 'woodHoney' },
        { k: 'box', r: [-5, 0.2, 9, -3, 1, 9.6], tone: 'white' },
      ];
    }
    case 'bookcart': {
      const out: Prim[] = [
        { k: 'box', r: [-8, -5, 2, 8, 0, 3], tone: 'woodWarm', mat: 'plank' },
        { k: 'box', r: [-8, -5, 8, 8, 0, 9], tone: 'woodWarm', mat: 'plank' },
        { k: 'box', r: [-8, -5, 2, -7, 0, 15], tone: 'woodDark' },
        { k: 'box', r: [7, -5, 2, 8, 0, 15], tone: 'woodDark' },
        { k: 'cyl', c: [-6, 0], rad: 2, ry: 2, z: [0, 0.8], tone: IRON },
        { k: 'cyl', c: [6, 0], rad: 2, ry: 2, z: [0, 0.8], tone: IRON },
      ];
      const tones = ['red', 'blue', 'green', C(0xc8a048), C(0x7a5a9a), 'cream'] as const;
      let x = -6.5;
      for (let i = 0; x < 6; i++) {
        const w = 1.2 + ((i * 37) % 5) * 0.2, h = 4 + ((i * 53) % 3);
        out.push({ k: 'box', r: [x, -4, 3, x + w, -1, 3 + h], tone: tones[i % tones.length] as never });
        out.push({ k: 'box', r: [x + 0.3, -4, 9, x + w + 0.3, -1, 9 + h - 0.5], tone: tones[(i + 3) % tones.length] as never });
        x += w + 0.25;
      }
      return out;
    }
    case 'sprinkler':
      return [
        { k: 'cyl', c: [0, -1], rad: 2.6, ry: 1.8, z: [0, 1.2], tone: C(0x7a7c86), mat: 'metal' },
        { k: 'box', r: [-0.6, -1.6, 1, 0.6, -0.4, 6], tone: C(0x9a9ca6), mat: 'metal' },
        { k: 'cyl', c: [0, -1], rad: 1.6, ry: 1.1, z: [6, 7.2], tone: BRASS, mat: 'metal' },
      ];
    case 'waterer':
      return [
        { k: 'cyl', c: [0, -3], rad: 5, ry: 3, z: [0, 1.6], tone: C(0x8a8c96), mat: 'metal', top: WATER },
        { k: 'cyl', c: [0, -3], rad: 2.8, ry: 1.8, z: [1.6, 9], tone: C(0x9aa0aa), mat: 'metal' },
        { k: 'cyl', c: [0, -3], rad: 1.6, ry: 1, z: [9, 10.5], tone: C(0x7a7c86) },
      ];
    case 'hitch':
      return [
        { k: 'box', r: [-10, -1, 0, -8, 1, 12], tone: 'woodWarm', top: 'woodHoney' },
        { k: 'box', r: [8, -1, 0, 10, 1, 12], tone: 'woodWarm', top: 'woodHoney' },
        { k: 'box', r: [-11, -1, 10, 11, 1, 12], tone: 'woodHoney' },
        { k: 'ball', c: [-2, 0.8, 10.5], rad: 1.2, tone: ROPE },
      ];
    case 'jetty': {
      // a short plank jetty from the bank (24 long, pointing left, 10
      // wide): planks across it, two pairs of posts standing out of the water
      const out: Prim[] = [];
      for (let x = -24; x < 0; x += 3) out.push({ k: 'box', r: [x, -10, 0, x + 2.7, 0, 1.4], tone: 'woodHoney', mat: 'plank' });
      for (const x of [-24, -13]) for (const y of [-10.5, -0.5]) out.push({ k: 'box', r: [x, y, 0, x + 1.5, y + 1, 3.5], tone: 'woodDark' });
      return out;
    }
    case 'basket':
      return [
        { k: 'cyl', c: [0, -2], rad: 4, ry: 2.8, z: [0, 4], tone: C(0xb88a4a), mat: 'straw' },
        { k: 'ball', c: [-1.5, -2.5, 4.2], rad: 1.4, tone: 'red' },
        { k: 'ball', c: [1.2, -1.6, 4.4], rad: 1.4, tone: 'red' },
        { k: 'ball', c: [0.2, -3.2, 5], rad: 1.3, tone: C(0xe8a040) },
      ];
    case 'stool':
      return [
        { k: 'cyl', c: [0, -1], rad: 3, ry: 2.2, z: [4.5, 5.5], tone: 'woodHoney' },
        { k: 'box', r: [-0.6, -1.5, 0, 0.6, -0.5, 4.5], tone: 'woodDark' },
      ];
    case 'ladder':
      // leant against a fruit tree
      return [
        { k: 'box', r: [-3, -1, 0, -2, 0, 22], tone: 'woodHoney' },
        { k: 'box', r: [2, -1, 0, 3, 0, 22], tone: 'woodHoney' },
        ...[3, 8, 13, 18].map((z) => ({ k: 'box', r: [-2, -1, z, 2, 0, z + 1], tone: 'woodWarm' }) as Prim),
      ];
    case 'silo': {
      // the grain silo, round I (#342, 牧场/13): squat and broad beside the
      // barn (top of the dome 48, the barn's ridge 48): a fieldstone foot,
      // a brick drum in courses with three iron hoops, a ribbed metal dome
      // with seams and a cowl vent, a caged ladder up the front, the grain
      // hatch and its chute at the bottom
      const cy = -12;
      const out: Prim[] = [
        { k: 'cyl', c: [0, cy], rad: 14, ry: 10.5, z: [0, 4], tone: 'stone', mat: 'stone', top: 'stoneWarm' },
        { k: 'cyl', c: [0, cy], rad: 12.5, ry: 9.4, z: [4, 34], tone: 'brick', mat: 'brick' },
        { k: 'cyl', c: [0, cy], rad: 13.2, ry: 9.9, z: [34, 36], tone: 'iron', mat: 'metal', top: C(0x9aa0a8) },
        { k: 'cyl', c: [0, cy], rad: 2.4, ry: 1.8, z: [47, 50], tone: 'iron', mat: 'metal' },
        { k: 'cyl', c: [0, cy], rad: 3.6, ry: 2.6, z: [50, 51.5], tone: C(0x8a9098), mat: 'metal', top: C(0x9aa0a8) },
        // the grain hatch and the chute that comes out under it
        { k: 'box', r: [-4.5, cy + 9, 4, 4.5, cy + 9.8, 12], tone: 'woodDark' },
        { k: 'slope', x: [-2.5, 2.5], y: [cy + 9.5, cy + 15], z: [6, 2], tone: 'iron', mat: 'metal' },
      ];
      // hoops on the drum
      for (const z of [12, 21, 30]) out.push({ k: 'cyl', c: [0, cy], rad: 12.8, ry: 9.65, z: [z, z + 1], tone: 'iron', mat: 'metal' });
      // the dome: rings of sheet metal stepping in to the crown, alternate
      // sheets a shade apart so the seams read; a darker lap at each step
      for (let i = 0; i < 7; i++) {
        const z0 = 36 + i * 1.6,
          r = 13 * Math.cos(((i + 0.5) / 7.4) * Math.PI * 0.5);
        out.push({ k: 'cyl', c: [0, cy], rad: r, ry: r * 0.75, z: [z0, z0 + 1.6], tone: C(i % 2 ? 0xa4aab2 : 0xb4bac0), mat: 'metal', top: C(i % 2 ? 0xb8bec4 : 0xc4c8cc) });
      }
      // the caged ladder up the right of the front, to the dome
      const lx = 6;
      for (const x of [lx, lx + 3.6]) out.push({ k: 'box', r: [x, cy + 8.4, 5, x + 0.8, cy + 9.2, 40], tone: 'iron' });
      for (let z = 7; z < 40; z += 3.2) out.push({ k: 'box', r: [lx, cy + 8.4, z, lx + 4.4, cy + 9.2, z + 0.7], tone: 'iron' });
      for (let z = 18; z < 40; z += 6) out.push({ k: 'box', r: [lx - 1, cy + 11.4, z, lx + 5.4, cy + 12, z + 0.8], tone: 'iron' });
      for (const x of [lx - 1, lx + 4.6]) out.push({ k: 'box', r: [x, cy + 9, 18, x + 0.8, cy + 12, 40], tone: 'iron' });
      return out;
    }
    case 'menhir': {
      // an old standing stone (round H, for the stone ring west of the
      // farm): a tall weathered slab narrowing to a rounded top, lichen
      // and moss on its north side, a tuft at its foot
      const t = (v * 7) % 3;
      return [
        { k: 'box', r: [-4.5, -3, 0, 4.5, 2, 12 + t * 2], tone: 'stone', mat: 'plain', top: 'stone' },
        { k: 'box', r: [-3.5, -2.5, 12 + t * 2, 3.5, 1.5, 19 + t * 2], tone: 'stone', mat: 'plain', top: 'stone' },
        { k: 'ball', c: [0, -0.5, 19 + t * 2], rad: 3.5, ry: 2, tone: 'stone', mat: 'plain' },
        { k: 'ball', c: [-2, -2.6, 9], rad: 2.6, ry: 1.2, tone: 'leafDeep', mat: 'leaf' },
        { k: 'ball', c: [2.5, 2.4, 1], rad: 2.2, ry: 1.2, tone: 'leaf', mat: 'leaf' },
      ];
    }
    case 'boulder':
      // a field boulder half sunk in the grass, a smaller stone beside it
      return [
        { k: 'ball', c: [0, -2, 3], rad: 7, ry: 5, tone: 'stone', mat: 'stone' },
        { k: 'ball', c: [7, 1, 1.2], rad: 3, ry: 2, tone: 'stoneWarm', mat: 'stone' },
        { k: 'ball', c: [-3, -5, 7.5], rad: 2.6, ry: 1.4, tone: 'leafDeep', mat: 'leaf' },
      ];
    case 'gazebo': {
      // the pond pavilion (round H): a small plank deck a step up, four
      // posts tall enough to show under the eaves, low rails on three
      // sides, a hipped shingle roof drawn in to a short ridge, a finial
      const out: Prim[] = [
        { k: 'box', r: [-16, -14, 0, 16, 2, 3], tone: 'woodHoney', mat: 'plank', top: 'woodHoney' },
        { k: 'box', r: [-6, 2, 0, 6, 5, 1.5], tone: 'stoneWarm', mat: 'stone', top: 'stoneWarm' },
      ];
      for (const [x, y] of [[-15, -13], [13, -13], [-15, 0], [13, 0]]) out.push({ k: 'box', r: [x, y, 3, x + 2, y + 2, 30], tone: 'woodWarm', top: 'woodHoney' });
      for (const x of [-15, 13]) out.push({ k: 'box', r: [x, -13, 11, x + 2, 1, 12.5], tone: 'cream' });
      out.push({ k: 'box', r: [-15, -13, 11, 15, -11.5, 12.5], tone: 'cream' });
      out.push({ k: 'box', r: [-15, -13, 29, 15, 2, 30.5], tone: 'woodDark' });
      // hip roof: back and front slopes, the ends closed by short slopes
      // a deep eave all round, then the roof stepping in to the ridge
      out.push({ k: 'box', r: [-20, -18, 29, 20, 6, 31], tone: 'woodDark', top: 'roofTeal' });
      out.push({ k: 'slope', x: [-16, 16], y: [-15, -6], z: [31, 41], tone: 'roofTeal', mat: 'plank' });
      out.push({ k: 'slope', x: [-16, 16], y: [-6, 3], z: [41, 31], tone: 'roofTeal', mat: 'plank' });
      out.push({ k: 'box', r: [-9, -6.6, 40.5, 9, -5.4, 42], tone: 'cream' });
      out.push({ k: 'ball', c: [0, -6, 43.5], rad: 1.6, ry: 1.2, tone: 'iron' });
      return out;
    }
    case 'trellis': {
      // round I: a bean / grape trellis that can carry its load: two stout
      // posts on stakes with diagonal braces to the ground, a top rail, two
      // wires between, and the vines climbing them (v: 1 young, 2 grown)
      const out: Prim[] = [
        { k: 'box', r: [-14.5, -1.2, 0, -12.5, 1, 24], tone: 'woodWarm', top: 'woodHoney' },
        { k: 'box', r: [12.5, -1.2, 0, 14.5, 1, 24], tone: 'woodWarm', top: 'woodHoney' },
        { k: 'box', r: [-15.5, -1.2, 23.4, 15.5, 0.8, 24.6], tone: 'woodHoney' },
        { k: 'slope', x: [-14, -13], y: [-7, -1], z: [0, 12], tone: 'woodDark' },
        { k: 'slope', x: [13, 14], y: [-7, -1], z: [0, 12], tone: 'woodDark' },
      ];
      for (const z of [8, 16]) out.push({ k: 'box', r: [-13, -0.3, z, 13, 0.2, z + 0.5], tone: C(0x6a6a70) });
      // vines: stems up from the ground, leaves along the wires
      const n = v >= 2 ? 7 : 4;
      for (let i = 0; i < n; i++) {
        const x = -10 + (i * 20) / (n - 1);
        const top = v >= 2 ? 22 : 12 + (i % 2) * 3;
        out.push({ k: 'box', r: [x - 0.3, 0.2, 0, x + 0.3, 0.7, top], tone: 'leafDeep' });
        for (let z = 4; z < top; z += v >= 2 ? 3.4 : 4.5)
          out.push({ k: 'ball', c: [x + Math.sin(z * 1.7 + i) * 1.4, 0.8, z], rad: v >= 2 ? 2.2 : 1.6, ry: 1.2, tone: (i + Math.floor(z)) % 3 ? 'leaf' : 'leafDeep', mat: 'leaf' });
        if (v >= 2 && i % 2 === 0) out.push({ k: 'ball', c: [x + 1, 1.6, 10 + (i % 3) * 3], rad: 1.3, tone: C(0x6a3a7a) });
      }
      return out;
    }
    case 'compost':
      // a compost bin: slatted box, dark crumbly heap on top
      return [
        { k: 'box', r: [-8, -8, 0, 8, 0, 8], tone: 'woodWarm', mat: 'plank', top: 'woodHoney' },
        { k: 'ball', c: [0, -4, 8], rad: 6.5, ry: 3.5, tone: C(0x5a3e28), mat: 'soil' },
      ];
    case 'duckramp': {
      // the ducks' ramp from their door down the bank into the water
      const out: Prim[] = [{ k: 'slope', x: [-3, 3], y: [-12, 0], z: [5, -1], tone: 'woodHoney', mat: 'plank' }];
      for (let t = 2; t < 11; t += 2.6) out.push({ k: 'box', r: [-3, -t - 0.5, 5 - (6 * t) / 12 - 0.2, 3, -t, 5 - (6 * t) / 12 + 0.6], tone: 'woodDark' });
      return out;
    }
    case 'ramp': {
      // the hens' ramp: a plank from their door down to the ground, cleats
      // across it so they can climb (placed in front of the pop-hole)
      const out: Prim[] = [{ k: 'slope', x: [-2.5, 2.5], y: [-9, 0], z: [6.5, 0.5], tone: 'woodHoney', mat: 'plank' }];
      for (let t = 1.5; t < 8.5; t += 2.2) out.push({ k: 'box', r: [-2.5, -t - 0.5, 6.5 * (1 - t / 9) - 0.2, 2.5, -t, 6.5 * (1 - t / 9) + 0.6], tone: 'woodDark' });
      return out;
    }
    case 'woodpile':
      return [
        { k: 'cyl', c: [-4, -3], rad: 2.2, ry: 3, z: [0, 4.2], tone: 'woodWarm', top: 'woodHoney' },
        { k: 'cyl', c: [0.5, -3], rad: 2.2, ry: 3, z: [0, 4.2], tone: 'woodWarm', top: 'woodHoney' },
        { k: 'cyl', c: [5, -3], rad: 2.2, ry: 3, z: [0, 4.2], tone: 'woodWarm', top: 'woodHoney' },
        { k: 'cyl', c: [-1.8, -3], rad: 2.2, ry: 3, z: [4.2, 8.2], tone: 'woodWarm', top: 'woodHoney' },
        { k: 'cyl', c: [2.8, -3], rad: 2.2, ry: 3, z: [4.2, 8.2], tone: 'woodWarm', top: 'woodHoney' },
      ];
  }
}

const cache = new Map<string, PropArt>();
/** A prop's pixels (cached by kind and variant). */
export function propArt(kind: PropKind, v = 0): PropArt {
  const key = kind + ':' + v;
  let a = cache.get(key);
  if (!a) {
    a = paintProp(propPrims(kind, v), 3 + v);
    cache.set(key, a);
  }
  return a;
}

export const PROP_KINDS: PropKind[] = [
  'bench', 'lamppost', 'fountain', 'planter', 'flowerbed', 'noticeboard', 'signpost', 'cafetable', 'aboard',
  'producestand', 'barrel', 'crates', 'pottedplant', 'mailbox', 'well', 'trough', 'feeder', 'chest', 'toolrack',
  'haybale', 'wheelbarrow', 'scarecrow', 'studydesk', 'easel', 'fence', 'fencepost', 'pen', 'bollard', 'ropecoil',
  'buoy', 'fishbasket', 'trap', 'netrack', 'globe', 'woodpile', 'ferry', 'fishingboat', 'rowboat',
  'fencev', 'picket', 'picketv', 'gate', 'pergola', 'blackboard', 'bookcart', 'sprinkler', 'waterer', 'hitch', 'jetty', 'basket', 'stool', 'ladder', 'ramp',
  'menhir', 'boulder', 'silo', 'gazebo', 'trellis', 'compost', 'duckramp',
];
