// The town's first eight buildings, each its own structure: they differ in
// plan, storeys, roof form, wall material, openings and facade parts, not
// only in colour. Drawn by the same volume painter as the farmhouse
// (house.ts), in the same light, at the same scale (door 14 x 26, a storey
// about 30, the old protagonist about 25 tall).
//
// Built to the rules the farmhouse round settled (houseDesigns.ts, D):
// large roofs keep their ridge across the picture; only short things (a
// pediment, a porch, a dormer, a shop's front gable) face forward. Every
// building stands on a plinth, has a door you can read from a distance,
// and carries the parts that say what it is for.
//
// Reference study (numbers from the reference library, see
// docs/island/TOWN_ART_ZH.md): proportions of storeys, front gables,
// balconies, awnings, hanging signs and window rhythm from 小镇/01-14 and
// 房子/农舍-红屋顶带门廊; the farmhouse pipeline from round 6.3. Nothing is
// copied: every part is drawn here.

import type { House, HPorch, HVol } from './house';
import type { HDecor } from './townDecor';
import type { RGBn } from './palette';

export type TownId =
  | 'academy'
  | 'library'
  | 'hall'
  | 'grocery'
  | 'cafe'
  | 'pets'
  | 'house2'
  | 'tackle'
  | 'clock';

export const TOWN_LABEL: Record<TownId, string> = {
  academy: '数学学院',
  library: '图书馆',
  hall: '镇政厅',
  grocery: '杂货店',
  cafe: '咖啡馆',
  pets: '宠物店',
  house2: '双层民居',
  tackle: '港口渔具店',
  clock: '钟楼',
};

const DOOR = { kind: 'door' as const, z: 0, w: 14, h: 26 };
const WIN = { kind: 'window' as const, z: 10, w: 13, h: 15 };

function vol(v: Partial<HVol> & Pick<HVol, 'id' | 'r' | 'h' | 'roof'>): HVol {
  return {
    wall: 'boards',
    tone: 'woodWarm',
    plinth: 3,
    plinthTone: 'stone',
    corners: true,
    ...v,
  };
}
function porch(p: Partial<HPorch> & Pick<HPorch, 'r'>): HPorch {
  return { h: 4, tone: 'stone', rails: [], steps: 1, stepTone: 'stone', ...p };
}
// Colours that are not in the named set: a cast keeps the types honest
// about what the painter accepts (palette.R takes a key or a number).
const C = (n: number) => n as unknown as RGBn as never;

// ---------------------------------------------------------------------------
// 数学学院: a symmetrical school. A rusticated stone ground floor and a
// brick upper storey under a broad hipped slate roof; lower wings either
// side; a forward pavilion with a pediment carrying the academy's mark; a
// columned portico up three stone steps; a clock cupola on the ridge;
// tall arched windows; lamps at the door; a string course between floors.

function academy(): House {
  const slate = { mat: 'slate' as const, tone: 'roofSlate' as const, trim: 'cream' as const };
  const decor: HDecor[] = [
    { vol: 'bay', kind: 'double', x: 0, z: 6, w: 22, h: 30, tone: 'woodDark' },
    { vol: 'bay', kind: 'emblem', x: 0, z: 56, w: 15, h: 11, icon: 'pi', tone: 'cream', tone2: 'woodDark' },
    { vol: 'bay', kind: 'sign', x: 0, z: 41, w: 26, h: 12, icon: 'book', tone: 'woodDark', tone2: 'cream' },
    { vol: 'bay', kind: 'pilaster', x: -14, z: 6, w: 4, h: 54, tone: 'cream' },
    { vol: 'bay', kind: 'pilaster', x: 14, z: 6, w: 4, h: 54, tone: 'cream' },
    { vol: 'bay', kind: 'lamp', x: -8, z: 22, w: 5, h: 9 },
    { vol: 'bay', kind: 'lamp', x: 8, z: 22, w: 5, h: 9 },
    { vol: 'main', kind: 'course', x: 0, z: 33, w: 88, h: 3, tone: 'cream' },
    { vol: 'bay', kind: 'course', x: 0, z: 37, w: 24, h: 3, tone: 'cream' },
    { vol: 'main', kind: 'arch', x: -34, z: 9, w: 11, h: 20, tone: 'cream' },
    { vol: 'main', kind: 'arch', x: -24, z: 9, w: 11, h: 20, tone: 'cream' },
    { vol: 'main', kind: 'arch', x: 24, z: 9, w: 11, h: 20, tone: 'cream' },
    { vol: 'main', kind: 'arch', x: 34, z: 9, w: 11, h: 20, tone: 'cream' },
    { vol: 'wingL', kind: 'arch', x: -58, z: 8, w: 13, h: 25, tone: 'cream' },
    { vol: 'wingR', kind: 'arch', x: 58, z: 8, w: 13, h: 25, tone: 'cream' },
    { vol: 'wingL', kind: 'course', x: -58, z: 36, w: 28, h: 2, tone: 'cream' },
    { vol: 'wingR', kind: 'course', x: 58, z: 36, w: 28, h: 2, tone: 'cream' },
    { vol: 'tower', kind: 'clock', x: 0, z: 81, w: 13, h: 13, tone: 'woodDark' },
    { vol: 'wingL', kind: 'vine', x: -69, z: 4, w: 7, h: 30, seed: 3 },
  ];
  return {
    seed: 41,
    vols: [
      vol({
        id: 'main',
        r: [-44, -40, 44, 0],
        h: 58,
        plinth: 6,
        wall: 'ashlar',
        tone: 'stoneWarm',
        upper: { from: 34, wall: 'brick', tone: 'brick' },
        roof: { kind: 'hip', axis: 'x', rise: 18, eave: 4, rake: 4, ...slate },
      }),
      vol({
        id: 'bay',
        r: [-16, -12, 16, 6],
        h: 60,
        plinth: 6,
        wall: 'ashlar',
        tone: 'stoneWarm',
        upper: { from: 38, wall: 'ashlar', tone: 'cream' },
        roof: { kind: 'gable', axis: 'y', rise: 15, eave: 3, rake: 3, ...slate },
      }),
      vol({
        id: 'wingL',
        r: [-72, -34, -44, -4],
        h: 40,
        plinth: 6,
        wall: 'brick',
        tone: 'brick',
        roof: { kind: 'hip', axis: 'x', rise: 13, eave: 3, rake: 3, ...slate },
      }),
      vol({
        id: 'wingR',
        r: [44, -34, 72, -4],
        h: 40,
        plinth: 6,
        wall: 'brick',
        tone: 'brick',
        roof: { kind: 'hip', axis: 'x', rise: 13, eave: 3, rake: 3, ...slate },
      }),
      // The cupola: its foot hidden in the main roof, its top clear of it.
      vol({
        id: 'tower',
        r: [-9, -28, 9, -15],
        h: 100,
        plinth: 0,
        wall: 'boards',
        tone: 'cream',
        roof: { kind: 'hip', axis: 'x', rise: 11, eave: 2, rake: 2, mat: 'slate', tone: 'roofTeal', trim: 'cream' },
      }),
    ],
    opens: [
      { vol: 'main', ...WIN, x: -32, z: 40 },
      { vol: 'main', ...WIN, x: 32, z: 40 },
      { vol: 'main', ...WIN, x: -22, z: 40 },
      { vol: 'main', ...WIN, x: 22, z: 40 },
    ],
    porches: [
      porch({ r: [-20, 6, 20, 14], h: 6, steps: 2, gap: [-14, 14] }),
    ],
    chims: [
      { x: -34, y: -22, w: 6, d: 6, top: 84, tone: 'brick' },
      { x: 34, y: -22, w: 6, d: 6, top: 84, tone: 'brick' },
    ],
    beds: [
      [-70, -46],
      [46, 70],
    ],
    decor,
  };
}

// ---------------------------------------------------------------------------
// 图书馆: a quiet stone hall. One tall storey of warm ashlar under a
// copper-green hipped roof, a row of big arched windows, an entrance bay
// with a round window in its gable and a carved book over the doors, and a
// lighter timber reading room on the east with books in its long window.

function library(): House {
  const copper = { mat: 'slate' as const, tone: 'roofTeal' as const, trim: 'cream' as const };
  return {
    seed: 52,
    vols: [
      vol({
        id: 'main',
        r: [-40, -34, 40, 0],
        h: 44,
        plinth: 4,
        wall: 'ashlar',
        tone: 'stoneWarm',
        roof: { kind: 'hip', axis: 'x', rise: 17, eave: 4, rake: 4, ...copper },
      }),
      vol({
        id: 'bay',
        r: [-12, -20, 12, 5],
        h: 48,
        plinth: 4,
        wall: 'ashlar',
        tone: 'stone',
        roof: { kind: 'gable', axis: 'y', rise: 12, eave: 3, rake: 3, ...copper },
      }),
      vol({
        id: 'read',
        r: [40, -28, 66, -4],
        h: 32,
        plinth: 4,
        wall: 'lap',
        tone: 'cream',
        roof: { kind: 'gable', axis: 'x', rise: 11, eave: 3, rake: 3, ...copper },
      }),
    ],
    opens: [{ vol: 'bay', kind: 'round', x: 0, z: 50, w: 9, h: 9 }],
    porches: [porch({ r: [-14, 5, 14, 11], h: 3, steps: 1, gap: [-9, 9] })],
    chims: [{ x: -30, y: -20, w: 6, d: 6, top: 70, tone: 'stone' }],
    beds: [[-38, -16], [16, 38]],
    decor: [
      { vol: 'bay', kind: 'double', x: 0, z: 3, w: 18, h: 28, tone: 'woodDark' },
      { vol: 'bay', kind: 'sign', x: 0, z: 33, w: 20, h: 12, icon: 'book', tone: 'woodDark', tone2: 'cream' },
      { vol: 'bay', kind: 'lamp', x: -9, z: 18, w: 5, h: 9 },
      { vol: 'main', kind: 'arch', x: -32, z: 8, w: 12, h: 28, tone: 'cream' },
      { vol: 'main', kind: 'arch', x: -19, z: 8, w: 12, h: 28, tone: 'cream' },
      { vol: 'main', kind: 'arch', x: 19, z: 8, w: 12, h: 28, tone: 'cream' },
      { vol: 'main', kind: 'arch', x: 32, z: 8, w: 12, h: 28, tone: 'cream' },
      { vol: 'main', kind: 'course', x: 0, z: 39, w: 80, h: 2, tone: 'cream' },
      { vol: 'read', kind: 'shop', x: 53, z: 7, w: 20, h: 16, tone: 'woodDark', goods: 'books' },
      { vol: 'read', kind: 'hang', x: 44, z: 20, w: 9, h: 12, icon: 'book', tone: 'woodDark', tone2: 'cream' },
      { vol: 'main', kind: 'vine', x: -37, z: 3, w: 6, h: 34, seed: 7 },
      { vol: 'read', kind: 'vine', x: 63, z: 3, w: 5, h: 24, seed: 11 },
    ],
  };
}

// ---------------------------------------------------------------------------
// 镇政厅: the formal one. A fieldstone ground floor with a half-timbered
// upper storey under a clay hipped roof; a forward pavilion with a balcony
// over the double doors, a town crest in its gable, the flag on its
// ridge; shuttered windows in a strict rhythm; the public notice board.

function hall(): House {
  const clay = { mat: 'shingle' as const, tone: 'roofClay' as const, trim: 'woodDark' as const };
  return {
    seed: 63,
    vols: [
      vol({
        id: 'main',
        r: [-46, -36, 46, 0],
        h: 56,
        plinth: 5,
        wall: 'fieldstone',
        tone: 'stone',
        upper: { from: 30, wall: 'halftimber', tone: 'plaster' },
        roof: { kind: 'hip', axis: 'x', rise: 18, eave: 4, rake: 4, ...clay },
      }),
      vol({
        id: 'bay',
        r: [-14, -22, 14, 8],
        h: 58,
        plinth: 5,
        wall: 'fieldstone',
        tone: 'stone',
        upper: { from: 30, wall: 'halftimber', tone: 'plaster' },
        roof: { kind: 'gable', axis: 'y', rise: 15, eave: 3, rake: 3, ...clay },
      }),
    ],
    opens: [
      { vol: 'main', ...WIN, x: -36, shutters: 'red' },
      { vol: 'main', ...WIN, x: -24, shutters: 'red' },
      { vol: 'main', ...WIN, x: 24, shutters: 'red' },
      { vol: 'main', ...WIN, x: 36, shutters: 'red' },
      { vol: 'main', ...WIN, x: -36, z: 36, shutters: 'red', box: true },
      { vol: 'main', ...WIN, x: -24, z: 36, shutters: 'red', box: true },
      { vol: 'main', ...WIN, x: 24, z: 36, shutters: 'red', box: true },
      { vol: 'main', ...WIN, x: 36, z: 36, shutters: 'red', box: true },
      { vol: 'bay', ...WIN, x: 0, z: 36, w: 11, h: 17 },
    ],
    porches: [porch({ r: [-16, 8, 16, 15], h: 4, steps: 1, gap: [-10, 10] })],
    chims: [
      { x: -30, y: -20, w: 7, d: 6, top: 82, tone: 'stone' },
      { x: 30, y: -20, w: 7, d: 6, top: 82, tone: 'stone' },
    ],
    beds: [[-44, -16], [16, 44]],
    decor: [
      { vol: 'bay', kind: 'double', x: 0, z: 4, w: 20, h: 28, tone: 'red' },
      { vol: 'bay', kind: 'balcony', x: 0, z: 32, w: 26, h: 7, out: 6, tone: 'woodDark' },
      { vol: 'bay', kind: 'emblem', x: 0, z: 59, w: 13, h: 9, icon: 'scroll', tone: 'cream', tone2: 'red' },
      { vol: 'bay', kind: 'flag', x: 0, z: 73, w: 12, h: 18, out: 8, tone: 'blue', tone2: 'cream' },
      { vol: 'bay', kind: 'lamp', x: -12, z: 14, w: 5, h: 9 },
      { vol: 'bay', kind: 'lamp', x: 12, z: 14, w: 5, h: 9 },
      { vol: 'main', kind: 'course', x: 0, z: 29, w: 92, h: 2, tone: 'woodDark' },
    ].filter((d) => d.w > 0) as HDecor[],
  };
}

// ---------------------------------------------------------------------------
// 杂货店: a two-storey shop with the family upstairs. Cream lap siding
// below, warm boards above, a red gable roof with a small front gable; a
// long display window of fruit and vegetables, a green-and-cream awning
// over the shop front, an apple on the hanging sign; a board lean-to
// store on the side.

function grocery(): House {
  const red = { mat: 'shingle' as const, tone: 'roofRed' as const, trim: 'cream' as const };
  return {
    seed: 74,
    vols: [
      vol({
        id: 'main',
        r: [-30, -30, 30, 0],
        h: 50,
        plinth: 3,
        wall: 'lap',
        tone: 'cream',
        upper: { from: 29, wall: 'boards', tone: 'woodHoney' },
        roof: { kind: 'gable', axis: 'x', rise: 16, eave: 4, rake: 4, ...red },
      }),
      vol({
        id: 'bay',
        r: [-6, -16, 18, 2],
        h: 50,
        plinth: 3,
        wall: 'lap',
        tone: 'cream',
        upper: { from: 29, wall: 'boards', tone: 'woodHoney' },
        roof: { kind: 'gable', axis: 'y', rise: 12, eave: 3, rake: 3, ...red },
      }),
      vol({
        id: 'store',
        r: [30, -24, 46, -4],
        h: 24,
        plinth: 2,
        wall: 'boards',
        tone: 'woodGrey',
        roof: { kind: 'shed', axis: 'x', rise: 6, eave: 3, rake: 2, mat: 'shake', tone: 'roofBrown' },
      }),
    ],
    opens: [
      { vol: 'bay', ...DOOR, x: 10, color: 'green' },
      { vol: 'main', ...WIN, x: -18, z: 33, box: true, shutters: 'green' },
      { vol: 'bay', ...WIN, x: 6, z: 33 },
      { vol: 'bay', kind: 'round', x: 6, z: 52, w: 7, h: 7 },
      { vol: 'store', ...WIN, x: 38, z: 8, w: 9, h: 9 },
    ],
    porches: [],
    chims: [{ x: -20, y: -18, w: 6, d: 5, top: 74, tone: 'brick' }],
    decor: [
      { vol: 'main', kind: 'shop', x: -17, z: 4, w: 22, h: 18, tone: 'woodDark', goods: 'produce' },
      { vol: 'bay', kind: 'awning', x: -8, z: 21, w: 50, h: 6, out: 8, tone: 'green', tone2: 'cream' },
      { vol: 'bay', kind: 'hang', x: 22, z: 24, w: 11, h: 14, icon: 'apple', tone: 'woodDark', tone2: 'cream' },
      { vol: 'main', kind: 'sign', x: -17, z: 26, w: 24, h: 0, icon: 'apple' },
      { vol: 'main', kind: 'lamp', x: -2, z: 16, w: 5, h: 9 },
    ].filter((d) => d.h > 0) as HDecor[],
  };
}

// ---------------------------------------------------------------------------
// 咖啡馆: a low brick café with an attic. Brick walls, a brown shake roof
// with a dormer; two windows of cups and cakes either side of the door
// under one long striped awning; a cup on the hanging sign and a chalk
// menu by the door.

function cafe(): House {
  const shake = { mat: 'shake' as const, tone: 'roofBrown' as const, trim: 'cream' as const };
  return {
    seed: 85,
    vols: [
      vol({
        id: 'main',
        r: [-30, -28, 30, 0],
        h: 42,
        plinth: 3,
        wall: 'brick',
        tone: 'brick',
        roof: { kind: 'gable', axis: 'x', rise: 17, eave: 4, rake: 4, ...shake },
      }),
      // A dormer on the front slope, its round window over the awning.
      vol({
        id: 'dormer',
        r: [-8, -14, 8, -6],
        h: 56,
        plinth: 0,
        wall: 'boards',
        tone: 'cream',
        roof: { kind: 'gable', axis: 'y', rise: 7, eave: 2, rake: 2, ...shake },
      }),
      vol({
        id: 'back',
        r: [30, -22, 44, -6],
        h: 28,
        plinth: 2,
        wall: 'brick',
        tone: 'brick',
        roof: { kind: 'shed', axis: 'x', rise: 5, eave: 2, rake: 2, ...shake },
      }),
    ],
    opens: [
      { vol: 'main', ...DOOR, x: 0, color: 'woodDark' },
      { vol: 'dormer', kind: 'round', x: 0, z: 48, w: 7, h: 7 },
    ],
    porches: [],
    chims: [{ x: 22, y: -16, w: 6, d: 6, top: 68, tone: 'brick' }],
    decor: [
      { vol: 'main', kind: 'shop', x: -17, z: 4, w: 18, h: 17, tone: 'woodDark', goods: 'cups' },
      { vol: 'main', kind: 'shop', x: 17, z: 4, w: 18, h: 17, tone: 'woodDark', goods: 'bread', seed: 4 },
      { vol: 'main', kind: 'awning', x: 0, z: 30, w: 62, h: 7, out: 5, tone: 'red', tone2: 'cream' },
      { vol: 'main', kind: 'hang', x: -26, z: 24, w: 9, h: 13, icon: 'cup', tone: 'woodDark', tone2: 'cream' },
      { vol: 'back', kind: 'menu', x: 37, z: 4, w: 9, h: 13, tone: 'woodWarm' },
      { vol: 'main', kind: 'lamp', x: 9, z: 14, w: 5, h: 9 },
    ],
  };
}

// ---------------------------------------------------------------------------
// 宠物店: a small painted cottage. Blue boards, a violet-grey roof, a front
// gable with a paw in its round window and a paw on the sign; one shop
// window with a pet bed and toys, a blue-and-white awning, a hanging sign.

function pets(): House {
  const roof = { mat: 'shingle' as const, tone: C(0x6a5f8e), trim: 'white' as const };
  return {
    seed: 96,
    vols: [
      vol({
        id: 'main',
        r: [-26, -26, 24, 0],
        h: 38,
        plinth: 3,
        wall: 'boards',
        tone: 'blue',
        roof: { kind: 'gable', axis: 'x', rise: 15, eave: 4, rake: 4, ...roof },
      }),
      vol({
        id: 'bay',
        r: [-8, -12, 10, 4],
        h: 40,
        plinth: 3,
        wall: 'boards',
        tone: 'white',
        roof: { kind: 'gable', axis: 'y', rise: 12, eave: 3, rake: 3, ...roof },
      }),
    ],
    opens: [
      { vol: 'bay', ...DOOR, x: 1, color: 'red' },
      { vol: 'main', ...WIN, x: 17, box: true },
    ],
    porches: [porch({ r: [-10, 4, 12, 9], h: 3, steps: 1, gap: [-6, 8], tone: 'woodHoney', stepTone: 'woodHoney' })],
    chims: [{ x: -16, y: -16, w: 5, d: 5, top: 62, tone: 'white' }],
    decor: [
      { vol: 'main', kind: 'shop', x: -17, z: 4, w: 15, h: 16, tone: 'white', goods: 'pets' },
      { vol: 'main', kind: 'awning', x: -17, z: 26, w: 17, h: 5, out: 4, tone: 'blue', tone2: 'white' },
      { vol: 'bay', kind: 'emblem', x: 1, z: 30, w: 13, h: 9, icon: 'paw', tone: 'white', tone2: 'woodDark' },
      { vol: 'main', kind: 'hang', x: 18, z: 27, w: 11, h: 13, icon: 'paw', tone: 'woodDark', tone2: 'cream' },
    ],
  };
}

// ---------------------------------------------------------------------------
// 双层民居: an ordinary family house in an L. A two-storey block (brick
// below, sage lap siding above) with its ridge across, a single-storey
// gabled wing brought forward on the right, a porch in the corner under a
// shed roof on posts, window boxes, a brick chimney.

function house2(): House {
  const moss = { mat: 'shingle' as const, tone: 'roofMoss' as const, trim: 'cream' as const };
  return {
    seed: 107,
    vols: [
      vol({
        id: 'main',
        r: [-28, -30, 26, 0],
        h: 52,
        plinth: 4,
        wall: 'brick',
        tone: 'brick',
        upper: { from: 30, wall: 'lap', tone: 'sage' },
        roof: { kind: 'gable', axis: 'x', rise: 16, eave: 4, rake: 4, ...moss },
      }),
      // A single-storey wing brought forward, hipped so it never shows a
      // tall strip of roof.
      vol({
        id: 'wing',
        r: [26, -20, 52, 10],
        h: 32,
        plinth: 4,
        wall: 'lap',
        tone: 'sage',
        roof: { kind: 'hip', axis: 'x', rise: 12, eave: 3, rake: 3, ...moss },
      }),
    ],
    opens: [
      { vol: 'main', ...DOOR, x: 8, color: 'woodDark' },
      { vol: 'main', ...WIN, x: -15, box: true, shutters: 'woodDark' },
      { vol: 'main', ...WIN, x: -15, z: 34, shutters: 'woodDark' },
      { vol: 'main', ...WIN, x: 10, z: 34, shutters: 'woodDark', box: true },
      { vol: 'wing', ...WIN, x: 39, box: true, shutters: 'woodDark' },
    ],
    porches: [
      {
        r: [-28, 0, 26, 11],
        h: 4,
        tone: 'woodHoney',
        rails: ['S', 'W'],
        gap: [2, 14],
        steps: 1,
        roof: { z: 28, rise: 4, eave: 2, depth: 9, span: [-2, 26], mat: 'shingle', tone: 'roofMoss', trim: 'cream' },
        posts: [0, 24],
      },
    ],
    chims: [{ x: -18, y: -18, w: 7, d: 6, top: 78, tone: 'brick' }],
    beds: [[28, 50]],
    decor: [{ vol: 'main', kind: 'lamp', x: 19, z: 17, w: 5, h: 9 }],
  };
}

// ---------------------------------------------------------------------------
// 港口渔具店: a weathered harbour shop on a stone base. Grey boards, a dark
// slate roof, an open net shed on the left with a net drying on its wall;
// a window of rods, floats and fish, a cream-and-blue awning, a fish on
// the sign, a lantern for the evening boats.

function tackle(): House {
  const tar = { mat: 'slate' as const, tone: C(0x55596a), trim: 'woodGrey' as const };
  return {
    seed: 118,
    vols: [
      vol({
        id: 'main',
        r: [-38, -26, 28, 0],
        h: 36,
        plinth: 6,
        plinthTone: 'cobble',
        wall: 'boards',
        tone: 'woodGrey',
        roof: { kind: 'gable', axis: 'x', rise: 15, eave: 4, rake: 4, ...tar },
      }),
      // A tall loft gable over the shop door, with a hay-style loading
      // door and a hoist beam for the nets and floats.
      vol({
        id: 'loft',
        r: [0, -14, 26, 3],
        h: 50,
        plinth: 6,
        plinthTone: 'cobble',
        wall: 'boards',
        tone: 'woodGrey',
        roof: { kind: 'gable', axis: 'y', rise: 11, eave: 3, rake: 3, ...tar },
      }),
    ],
    opens: [
      { vol: 'loft', ...DOOR, x: 13, z: 6, color: 'blue' },
      { vol: 'loft', kind: 'barn', x: 13, z: 36, w: 12, h: 12, color: 'blue' },
          ],
    porches: [
      // A boardwalk along the front on the harbour stones.
      porch({ r: [-38, 0, 28, 8], h: 6, steps: 2, gap: [6, 20], tone: 'woodGrey', stepTone: 'woodGrey' }),
    ],
    chims: [{ x: -14, y: -14, w: 4, d: 4, top: 58, tone: 'iron' }],
    decor: [
      { vol: 'main', kind: 'shop', x: -10, z: 7, w: 18, h: 14, tone: 'woodDark', goods: 'fish' },
      { vol: 'main', kind: 'awning', x: -10, z: 26, w: 22, h: 5, out: 4, tone: 'blue', tone2: 'cream' },
      { vol: 'loft', kind: 'sign', x: 13, z: 52, w: 0, h: 0 },
      { vol: 'loft', kind: 'hang', x: 27, z: 22, w: 11, h: 13, icon: 'fish', tone: 'woodDark', tone2: 'cream' },
      { vol: 'loft', kind: 'lamp', x: 4, z: 22, w: 5, h: 9 },
      { vol: 'main', kind: 'net', x: -29, z: 9, w: 15, h: 19 },
    ].filter((d) => d.w > 0) as HDecor[],
  };
}

// ---------------------------------------------------------------------------
// 钟楼: the plaza's landmark. A square stone shaft on a stepped plinth, a
// small arched door, a string course, then a timber belfry with louvred
// openings, a clock on its face, and a steep pyramid roof with a finial.

function clock(): House {
  const teal = { mat: 'slate' as const, tone: 'roofTeal' as const, trim: 'cream' as const };
  return {
    seed: 129,
    vols: [
      vol({
        id: 'shaft',
        r: [-12, -12, 12, 0],
        h: 62,
        plinth: 6,
        wall: 'ashlar',
        tone: 'stoneWarm',
        roof: { kind: 'hip', axis: 'x', rise: 4, eave: 2, rake: 2, ...teal },
      }),
      vol({
        id: 'belfry',
        r: [-10, -11, 10, -1],
        h: 96,
        plinth: 0,
        wall: 'ashlar',
        tone: 'cream',
        corners: true,
        roof: { kind: 'hip', axis: 'x', rise: 22, eave: 3, rake: 3, ...teal },
      }),
    ],
    opens: [{ ...DOOR, vol: 'shaft', x: 0, w: 10, h: 20 }],
    decor: [
      { vol: 'shaft', kind: 'course', x: 0, z: 30, w: 24, h: 2, tone: 'cream' },
      { vol: 'shaft', kind: 'arch', x: 0, z: 36, w: 7, h: 14, tone: 'cream' },
      { vol: 'shaft', kind: 'lamp', x: -8, z: 14, w: 5, h: 9 },
      { vol: 'shaft', kind: 'lamp', x: 8, z: 14, w: 5, h: 9 },
      { vol: 'belfry', kind: 'clock', x: 0, z: 76, w: 15, h: 15, tone: 'woodDark' },
      { vol: 'belfry', kind: 'vent', x: 0, z: 66, w: 12, h: 6, tone: 'woodDark' },
    ],
    porches: [porch({ r: [-9, 0, 9, 5], h: 4 })],
    chims: [],
  };
}

export const TOWN: Record<TownId, () => House> = {
  clock,
  academy,
  library,
  hall,
  grocery,
  cafe,
  pets,
  house2,
  tackle,
};
