// Round 14: the harbour town, the academy town's new shops and homes, and
// the west's houses. The same painter, scale and light as isles.ts; each is
// its own structure and shows its trade on its front.
import type { House, HVol } from '@/viewlab/art/house';
import type { HDecor } from '@/viewlab/art/townDecor';
import type { PropKind } from '@/viewlab/art/townProps';
import { beam, C, ch, DOOR, gx, gy, H, hang, hip, lamp, rf, shed, step, vol, WIN } from './isleKit.ts';

const D = (vol: string, kind: HDecor['kind'], x: number, z: number, w: number, h: number, more: Partial<HDecor> = {}): HDecor => ({ vol, kind, x, z, w, h, tone: 'cream', ...more });
const GLASS = { kind: 'gable' as const, axis: 'x' as const, eave: 1, rake: 1, mat: 'glass' as const, tone: 'glass' as const, trim: 'white' as const };
const glass = (id: string, r: HVol['r'], h: number, rise: number, axis: 'x' | 'y' = 'x', plinth = 6): HVol => vol({ id, r, h, plinth, plinthTone: 'stoneWarm', glass: true, wall: 'lap', tone: 'white', roof: { ...GLASS, axis, rise } });

export const ISLE14: Record<string, () => House> = {
  // ------------------------------------------------------- the harbour town
  /** Ocean museum: a pale hall under a sea-blue roof, a glazed tank room. */
  S01: () => H(401, [
    vol({ id: 'main', r: [-44, -40, 44, 0], h: 52, wall: 'ashlar', tone: 'white', plinth: 8, roof: hip(20, rf(C(0x426c92), 'slate')) }),
    vol({ id: 'west', r: [-74, -32, -44, -4], h: 36, wall: 'ashlar', tone: 'white', plinth: 7, roof: hip(11, rf(C(0x426c92), 'slate'), 3) }),
    glass('tank', [44, -30, 76, -4], 32, 11, 'x', 9),
    vol({ id: 'front', r: [-20, -14, 20, 6], h: 50, wall: 'ashlar', tone: 'cream', plinth: 8, roof: gy(15, rf(C(0x426c92), 'slate')) }),
  ], [], [step(-17, 17, { r: [-17, 6, 17, 14], h: 7, steps: 2 })], [
    D('front', 'double', 0, 7, 20, 26, { tone: 'blue' }), beam('front', -17, 8, 4, 34, 'white'), beam('front', 17, 8, 4, 34, 'white'), D('front', 'course', 0, 42, 40, 3, { tone: 'white' }), D('front', 'emblem', 0, 50, 13, 11, { icon: 'fish', tone: 'blue', tone2: 'cream' }),
    D('main', 'arch', -32, 15, 11, 24), D('main', 'arch', 32, 15, 11, 24), D('main', 'course', 0, 45, 88, 2), D('west', 'arch', -65, 12, 9, 17), D('west', 'arch', -53, 12, 9, 17), D('west', 'flag', -72, 26, 9, 9, { tone: 'blue', tone2: 'cream' }), lamp('front', -13, 22), lamp('front', 13, 22),
  ], { beds: [[-43, -22], [22, 43]] }),

  /** Boat yard: a tall gambrel shed with doors a hull fits through. */
  S02: () => H(402, [
    vol({ id: 'main', r: [-54, -38, 18, 0], h: 44, tone: C(0x9a7452), plinth: 4, plinthTone: 'cobble', roof: gx(24, { ...rf(C(0x5a7480), 'shingle', 'woodDark'), gambrel: [0.4, 0.6] }) }),
    vol({ id: 'shop', r: [18, -30, 52, 0], h: 31, tone: C(0x7d95a0), plinth: 5, plinthTone: 'cobble', roof: shed(9, { mat: 'shingle', tone: C(0x5a7480), trim: 'cream' }) }),
  ], [{ vol: 'shop', ...DOOR, x: 28, color: 'red' }, { vol: 'shop', ...WIN, x: 43, w: 10, h: 11 }], [step(20, 36)], [
    D('main', 'xdoor', -26, 1, 44, 32, { hardware: true, tone: 'woodHoney', tone2: 'cream' }), beam('main', -26, 35, 52, 3, 'cream'), D('main', 'hang', 9, 20, 11, 13, { icon: 'anchor', tone: 'woodDark', tone2: 'cream' }), D('main', 'net', 8, 5, 12, 14), lamp('shop', 37, 18), beam('main', -53, 5, 2, 38, 'cream'), beam('main', 17, 5, 2, 38, 'cream'),
  ], { chims: [ch(40, -20, 56, 6, 'iron')] }),

  /** Seaside store: mustard roof, sea-green boards, a bay full of goods. */
  S03: () => H(403, [
    vol({ id: 'main', r: [-36, -30, 34, 0], h: 38, wall: 'lap', tone: C(0x9cc0b4), plinth: 5, plinthTone: 'cobble', roof: gx(18, rf(C(0xc6923e))) }),
    vol({ id: 'bay', r: [-34, -14, -4, 3], h: 43, wall: 'lap', tone: C(0x9cc0b4), plinth: 5, plinthTone: 'cobble', roof: gy(13, rf(C(0xc6923e))) }),
  ], [{ vol: 'main', ...DOOR, x: 6, color: 'red' }, { vol: 'bay', kind: 'window', x: -19, z: 34, w: 11, h: 10 }], [step(-3, 15)], [
    D('bay', 'shop', -19, 6, 22, 16, { tone: 'woodDark', goods: 'produce' }), D('bay', 'awning', -19, 24, 27, 5, { out: 5, tone: C(0xd8604c), tone2: 'cream' }), D('main', 'shop', 24, 7, 14, 14, { tone: 'woodDark', goods: 'cups' }), hang('main', 16, 26, 'fish'), lamp('main', -2, 18),
  ], { chims: [ch(24, -16, 62, 6)] }),

  /** Souvenir shop and studio: one steep gable, rose boards, a north light. */
  S04: () => H(404, [
    vol({ id: 'main', r: [-26, -30, 26, 0], h: 38, wall: 'lap', tone: C(0xf0d8b8), plinth: 5, roof: gy(24, { ...rf(C(0xc0606c)), eave: 4, rake: 4 }) }),
    vol({ id: 'side', r: [26, -22, 40, -3], h: 24, wall: 'lap', tone: C(0xf0d8b8), plinth: 5, roof: shed(6, { mat: 'shingle', tone: C(0xc0606c), trim: 'cream' }) }),
  ], [{ vol: 'main', ...DOOR, x: -13, color: 'blue' }, { vol: 'main', kind: 'window', x: 0, z: 36, w: 20, h: 13 }], [step(-22, -4)], [
    D('main', 'shop', 10, 6, 22, 16, { tone: 'white', goods: 'papers' }), D('main', 'awning', 10, 24, 26, 5, { out: 4, tone: C(0x5c9cb0), tone2: 'cream' }), D('main', 'course', 0, 33, 52, 2, { tone: 'white' }), hang('main', -23, 22, 'flower'),
  ], { beds: [[27, 39]] }),

  /** Seaside café: white boards and a deep deck, straw-coloured roof. */
  S05: () => H(405, [
    vol({ id: 'main', r: [-36, -28, 36, 0], h: 36, wall: 'lap', tone: 'white', plinth: 6, plinthTone: 'cobble', roof: hip(18, rf(C(0xd8b064), 'shake')) }),
    vol({ id: 'mid', r: [-12, -14, 12, 2], h: 42, wall: 'lap', tone: 'white', plinth: 6, plinthTone: 'cobble', roof: gy(12, rf(C(0xd8b064), 'shake')) }),
  ], [{ vol: 'mid', ...DOOR, x: 0, z: 6, color: 'roofTeal' }, { vol: 'main', ...WIN, x: -25, w: 16, h: 14, z: 12, shutters: 'roofTeal' }, { vol: 'main', ...WIN, x: 25, w: 16, h: 14, z: 12, shutters: 'roofTeal' }], [
    { r: [-36, 2, 36, 15], h: 6, tone: 'woodHoney', rails: ['S', 'E', 'W'], gap: [-9, 9], steps: 2, stepTone: 'woodHoney' },
  ], [D('mid', 'sign', 0, 32, 20, 10, { icon: 'cup', tone: 'woodDark', tone2: 'cream' }), D('main', 'awning', -25, 28, 22, 4, { out: 6, tone: 'roofTeal', tone2: 'cream' }), D('main', 'awning', 25, 28, 22, 4, { out: 6, tone: 'roofTeal', tone2: 'cream' }), lamp('mid', -9, 20), lamp('mid', 9, 20)]),

  // homes: the fishers' slope (weathered boards) and the sea-view row
  S11: () => H(411, [vol({ id: 'main', r: [-30, -28, 28, 0], h: 38, tone: C(0xa88c66), plinth: 6, plinthTone: 'cobble', roof: gx(18, rf(C(0xb49658), 'shake', 'woodGrey')) }), vol({ id: 'lean', r: [28, -22, 42, -3], h: 21, tone: C(0x8e7a60), plinth: 4, plinthTone: 'cobble', roof: shed(6, { trim: 'woodGrey' }) })],
    [{ vol: 'main', ...DOOR, x: 4, z: 5, color: 'blue' }, { vol: 'main', ...WIN, x: -16, box: true, shutters: 'blue' }], [step(-5, 13, { h: 5, r: [-5, 0, 13, 6], steps: 2 })], [D('main', 'net', 21, 7, 12, 16), lamp('main', -5, 18)], { chims: [ch(-18, -16, 62, 7, 'stone')] }),
  S12: () => H(412, [vol({ id: 'main', r: [-24, -32, 24, 0], h: 36, tone: C(0x7f8f94), plinth: 7, plinthTone: 'cobble', roof: gy(24, { ...rf(C(0x66747e), 'shake', 'cream'), eave: 4, rake: 4 }) })],
    [{ vol: 'main', ...DOOR, x: -8, z: 6, color: 'red' }, { vol: 'main', ...WIN, x: 11, w: 12, box: true, shutters: 'cream' }, { vol: 'main', kind: 'round', x: 0, z: 39, w: 9, h: 9 }], [{ r: [-22, 0, 6, 9], h: 6, tone: 'woodGrey', rails: ['W', 'S'], gap: [-15, -1], steps: 2, stepTone: 'woodGrey' }], [hang('main', -20, 20, 'fish'), beam('main', 0, 33, 48, 2, 'cream')], { chims: [ch(14, -20, 64, 6)] }),
  S13: () => H(413, [vol({ id: 'main', r: [-28, -28, 28, 0], h: 36, wall: 'halftimber', tone: 'plaster', plinth: 6, plinthTone: 'cobble', roof: hip(19, rf(C(0x5e8a7c), 'shake')) })],
    [{ vol: 'main', ...DOOR, x: 0, color: 'woodDark' }, { vol: 'main', ...WIN, x: -18, w: 11, shutters: 'roofTeal' }, { vol: 'main', ...WIN, x: 18, w: 11, shutters: 'roofTeal' }], [step(-9, 9)], [lamp('main', 10, 18)], { chims: [ch(16, -16, 60, 7, 'stone')], beds: [[-27, -11]] }),
  S14: () => H(414, [vol({ id: 'main', r: [-32, -30, 20, 0], h: 38, wall: 'lap', tone: 'white', plinth: 6, plinthTone: 'cobble', roof: gx(17, rf(C(0x4f7ba0))) }), vol({ id: 'tow', r: [12, -20, 36, 3], h: 52, wall: 'lap', tone: 'white', plinth: 6, plinthTone: 'cobble', roof: hip(14, rf(C(0x4f7ba0)), 3) })],
    [{ vol: 'main', ...DOOR, x: -4, color: 'blue' }, { vol: 'main', ...WIN, x: -21, box: true, shutters: 'blue' }, { vol: 'tow', ...WIN, x: 24, shutters: 'blue' }, { vol: 'tow', kind: 'window', x: 24, z: 36, w: 13, h: 12 }], [step(-13, 5)], [D('tow', 'course', 24, 31, 24, 2, { tone: 'blue' }), lamp('main', 6, 18), D('tow', 'flag', 34, 40, 8, 7, { tone: 'red', tone2: 'cream' })], { chims: [ch(-20, -16, 64, 6)], beds: [[-31, -14]] }),
  S15: () => H(415, [vol({ id: 'main', r: [-30, -30, 30, 0], h: 38, wall: 'boards', tone: C(0xd0a48c), plinth: 5, roof: gx(18, rf('roofSlate')) }), vol({ id: 'gab', r: [2, -16, 28, 3], h: 42, wall: 'boards', tone: C(0xd0a48c), plinth: 5, roof: gy(14, rf('roofSlate')) })],
    [{ vol: 'main', ...DOOR, x: -9, color: 'cream' }, { vol: 'main', ...WIN, x: -23, w: 9, h: 12 }, { vol: 'gab', ...WIN, x: 15, w: 15, box: true, shutters: 'white' }, { vol: 'gab', kind: 'round', x: 15, z: 36, w: 8, h: 8 }], [{ r: [-20, 0, 2, 8], h: 4, tone: 'woodHoney', rails: ['W'], steps: 1, stepTone: 'woodHoney', posts: [-19, 0], postTone: 'cream', roof: { z: 35, rise: 3, eave: 1, depth: 6, mat: 'shingle', tone: 'roofSlate', trim: 'cream' } }], [lamp('main', 0, 16)], { chims: [ch(-20, -18, 62, 6)], beds: [[3, 27]] }),
  S16: () => H(416, [vol({ id: 'main', r: [-28, -28, 24, 0], h: 34, wall: 'lap', tone: C(0xe8e0c8), plinth: 6, plinthTone: 'cobble', roof: gx(18, rf(C(0x4e8c84))) }), glass('sun', [24, -22, 42, -2], 23, 8)],
    [{ vol: 'main', ...DOOR, x: 8, color: 'roofTeal' }, { vol: 'main', ...WIN, x: -13, w: 16, box: true, shutters: 'roofTeal' }], [step(-1, 17)], [D('main', 'vine', 21, 5, 7, 22, { tone: 'leaf' }), lamp('main', -2, 18)], { chims: [ch(-18, -16, 60, 6)], beds: [[-27, -2]] }),

  // --------------------------------------------- the academy town's new houses
  /** The academy restaurant: a green dining hall with tall warm windows. */
  A01: () => H(421, [
    vol({ id: 'main', r: [-44, -32, 44, 0], h: 40, wall: 'brick', tone: C(0xb06a50), plinth: 6, upper: { from: 26, wall: 'halftimber', tone: 'plaster' }, roof: gx(19, rf('roofTeal', 'slate')) }),
    vol({ id: 'gab', r: [-38, -16, -8, 3], h: 45, wall: 'brick', tone: C(0xb06a50), plinth: 6, upper: { from: 27, wall: 'halftimber', tone: 'plaster' }, roof: gy(15, rf('roofTeal', 'slate')) }),
  ], [{ vol: 'main', ...DOOR, x: 4, z: 5, color: 'green' }, { vol: 'gab', kind: 'window', x: -23, z: 32, w: 13, h: 11 }], [step(-6, 14, { r: [-6, 0, 14, 7], h: 5, steps: 2 })], [
    D('gab', 'arch', -23, 9, 17, 17), D('main', 'arch', 21, 9, 11, 17), D('main', 'arch', 35, 9, 11, 17), D('main', 'awning', 28, 28, 29, 4, { out: 5, tone: 'roofTeal', tone2: 'cream' }), hang('main', 13, 26, 'cup'), lamp('main', -5, 19), lamp('main', 14, 17),
  ], { chims: [ch(30, -18, 74, 8)], beds: [[-37, -9], [16, 43]] }),
  /** The library, grown: the old hall, a stair gable, a glazed reading room. */
  B03: () => H(425, [
    vol({ id: 'main', r: [-50, -38, 50, 0], h: 46, wall: 'ashlar', tone: 'stoneWarm', plinth: 7, upper: { from: 30, wall: 'lap', tone: 'cream' }, roof: gx(20, rf('roofTeal', 'slate')) }),
    vol({ id: 'gab', r: [-19, -20, 19, 5], h: 52, wall: 'ashlar', tone: 'stoneWarm', plinth: 7, roof: gy(20, rf('roofTeal', 'slate')) }),
    glass('read', [-90, -46, -50, -22], 34, 13, 'x', 8),
  ], [{ vol: 'gab', kind: 'round', x: 0, z: 42, w: 14, h: 14 }], [step(-14, 14, { r: [-14, 5, 14, 12], h: 6, steps: 2 })], [
    D('gab', 'double', 0, 6, 20, 25, { tone: 'green' }), D('main', 'arch', -40, 12, 10, 24), D('main', 'arch', -27, 12, 10, 24), D('main', 'arch', 27, 12, 10, 24), D('main', 'arch', 40, 12, 10, 24), D('gab', 'emblem', 0, 34, 0, 0), D('gab', 'course', 0, 34, 38, 2, { tone: 'white' }), hang('main', 48, 26, 'book'), lamp('gab', -14, 20), lamp('gab', 14, 20),
  ].filter((d) => d.w > 0), { chims: [ch(36, -20, 84, 8)], beds: [[-48, -22], [22, 48]] }),
  /** The bookshop: a narrow plum shop with a round window and a book bay. */
  A02: () => H(422, [
    vol({ id: 'main', r: [-32, -30, 26, 0], h: 40, wall: 'lap', tone: C(0xd9c9a4), plinth: 5, roof: gx(18, rf(C(0x5e4a74))) }),
    vol({ id: 'gab', r: [-30, -16, 2, 3], h: 47, wall: 'lap', tone: C(0x7a6290), plinth: 5, roof: gy(17, rf(C(0x5e4a74))) }),
  ], [{ vol: 'main', ...DOOR, x: 12, color: 'red' }, { vol: 'gab', kind: 'round', x: -14, z: 36, w: 12, h: 12 }], [step(3, 21)], [
    D('gab', 'shop', -14, 6, 24, 18, { tone: 'cream', goods: 'books' }), D('gab', 'awning', -14, 26, 28, 4, { out: 4, tone: C(0xc8a04c), tone2: 'cream' }), hang('main', 22, 23, 'book'), lamp('main', 4, 19),
  ], { chims: [ch(18, -18, 66, 6)] }),
  /** The furniture shop: honey boards, one great show window. */
  A03: () => H(423, [
    vol({ id: 'main', r: [-34, -30, 34, 0], h: 38, tone: 'woodHoney', plinth: 6, plinthTone: 'cobble', roof: hip(18, rf('roofMoss')) }),
    vol({ id: 'bay', r: [-28, -12, 4, 4], h: 34, tone: 'cream', plinth: 6, plinthTone: 'cobble', roof: gy(10, rf('roofMoss')) }),
  ], [{ vol: 'main', ...DOOR, x: 18, color: 'green' }], [step(9, 27)], [
    D('bay', 'shop', -12, 7, 26, 18, { tone: 'woodDark', goods: 'cups' }), hang('main', 28, 23, 'bed'), lamp('main', 9, 19), D('main', 'sign', -12, 37, 0, 0, { icon: 'none' }),
  ].filter((d) => d.w > 0), { chims: [ch(-22, -18, 64, 6)] }),
  /** The ferry's booth on the academy quay. */
  A04: () => H(424, [vol({ id: 'main', r: [-18, -20, 18, 0], h: 34, wall: 'lap', tone: 'white', plinth: 5, plinthTone: 'cobble', roof: hip(12, rf('roofBlue')) })],
    [{ vol: 'main', ...DOOR, x: -8, color: 'blue' }], [step(-16, 0)], [D('main', 'shop', 9, 9, 13, 12, { tone: 'white', goods: 'papers' }), D('main', 'awning', 9, 23, 16, 4, { out: 4, tone: 'blue', tone2: 'cream' }), D('main', 'flag', 17, 26, 8, 7, { tone: 'red', tone2: 'cream' })]),
  /** The teachers' house. */
  H09: () => H(431, [vol({ id: 'main', r: [-34, -30, 34, 0], h: 36, wall: 'fieldstone', tone: 'stoneWarm', plinth: 5, upper: { from: 20, wall: 'lap', tone: C(0xc8d4c0) }, roof: gx(18, rf('roofRust')) }), vol({ id: 'gab', r: [8, -16, 32, 3], h: 41, wall: 'fieldstone', tone: 'stoneWarm', plinth: 5, upper: { from: 20, wall: 'lap', tone: C(0xc8d4c0) }, roof: gy(12, rf('roofRust')) })],
    [{ vol: 'main', ...DOOR, x: -6, color: 'green' }, { vol: 'main', ...WIN, x: -23, box: true, shutters: 'green' }, { vol: 'gab', ...WIN, x: 20, w: 14, box: true, shutters: 'green' }], [step(-15, 3)], [lamp('main', 4, 18), D('main', 'vine', -31, 4, 6, 26, { tone: 'leaf' })], { chims: [ch(-22, -16, 62)], beds: [[9, 31]] }),
  /** The clerk's cottage: small, neat, blue-doored. */
  H10: () => H(432, [vol({ id: 'main', r: [-26, -28, 24, 0], h: 34, wall: 'lap', tone: C(0xe6d2a4), roof: gy(22, { ...rf(C(0x6a7f9c)), eave: 4, rake: 4 }) }), vol({ id: 'side', r: [24, -22, 38, -3], h: 22, wall: 'lap', tone: C(0xe6d2a4), roof: shed(6, { mat: 'shingle', tone: C(0x6a7f9c), trim: 'cream' }) })],
    [{ vol: 'main', ...DOOR, x: -11, color: 'blue' }, { vol: 'main', ...WIN, x: 10, box: true, shutters: 'blue' }, { vol: 'main', kind: 'window', x: -1, z: 35, w: 10, h: 10 }], [step(-20, -2)], [lamp('main', -22, 17)], { chims: [ch(14, -18, 62, 6)], beds: [[1, 23]] }),

  // --------------------------------------------------------------- the west
  /** Botanic garden: a tall glass hall between two long glasshouses. */
  W02: () => H(441, [glass('mid', [-24, -40, 24, 4], 48, 22, 'y', 8), glass('l', [-78, -32, -24, -2], 32, 13, 'x', 7), glass('r', [24, -32, 78, -2], 32, 13, 'x', 7)],
    [{ vol: 'mid', ...DOOR, x: 0, z: 6, h: 25, w: 16, color: 'green' }], [step(-13, 13, { r: [-13, 4, 13, 11], h: 6, steps: 2 })], [D('mid', 'emblem', 0, 44, 13, 11, { icon: 'leaf', tone: 'cream', tone2: 'green' })], { beds: [[-76, -28], [28, 76]] }),
  /** Forest nature museum: logs under moss, one great glazed gable. */
  W03: () => H(442, [
    vol({ id: 'main', r: [-64, -38, 64, 0], h: 36, wall: 'logs', tone: 'woodWarm', plinth: 8, plinthTone: 'cobble', roof: gx(24, rf('roofMoss', 'shake', 'woodDark'), 5) }),
    vol({ id: 'gab', r: [-26, -22, 26, 5], h: 42, wall: 'boards', tone: 'woodHoney', plinth: 8, plinthTone: 'cobble', roof: gy(28, { ...rf('roofMoss', 'shake', 'woodDark'), eave: 5, rake: 5 }) }),
  ], [{ vol: 'main', ...WIN, x: -50, z: 13, w: 14 }, { vol: 'main', ...WIN, x: -34, z: 13, w: 12 }, { vol: 'main', ...WIN, x: 34, z: 13, w: 12 }, { vol: 'main', ...WIN, x: 50, z: 13, w: 14 }], [step(-15, 15, { r: [-15, 5, 15, 13], h: 7, steps: 2 })], [
    D('gab', 'double', 0, 7, 22, 25, { tone: 'green' }), D('gab', 'arch', 0, 37, 20, 18), D('gab', 'arch', -19, 12, 8, 20), D('gab', 'arch', 19, 12, 8, 20), beam('gab', 0, 34, 50, 3), lamp('gab', -13, 22), lamp('gab', 13, 22), D('main', 'emblem', 58, 20, 0, 0),
  ].filter((d) => d.w > 0), { chims: [ch(44, -20, 74, 9, 'stone')], beds: [[-62, -30], [30, 62]] }),
  /** The lakeside manor: white, two gabled wings, a long balcony between. */
  W04: () => H(443, [
    vol({ id: 'main', r: [-56, -36, 56, 0], h: 58, wall: 'lap', tone: 'white', plinth: 7, plinthTone: 'stoneWarm', roof: gx(20, rf(C(0x8c4e4c))) }),
    vol({ id: 'a', r: [-54, -20, -26, 5], h: 60, wall: 'lap', tone: 'white', plinth: 7, plinthTone: 'stoneWarm', roof: gy(18, rf(C(0x8c4e4c))) }),
    vol({ id: 'b', r: [26, -20, 54, 5], h: 60, wall: 'lap', tone: 'white', plinth: 7, plinthTone: 'stoneWarm', roof: gy(18, rf(C(0x8c4e4c))) }),
  ], [
    ...(['a', 'b'] as const).flatMap((v, i) => [{ vol: v, ...WIN, x: i * 80 - 40, z: 13, w: 16, h: 16, box: true }, { vol: v, ...WIN, x: i * 80 - 40, z: 40, w: 14, h: 14, shutters: 'roofBrown' as const }]),
    { vol: 'main', ...DOOR, x: 0, z: 6, h: 25, w: 16, color: 'red' }, { vol: 'main', ...WIN, x: -17, z: 13, w: 11 }, { vol: 'main', ...WIN, x: 17, z: 13, w: 11 }, { vol: 'main', ...WIN, x: -14, z: 40 }, { vol: 'main', ...WIN, x: 14, z: 40 },
  ], [{ r: [-26, 0, 26, 13], h: 6, tone: 'stoneWarm', rails: [], steps: 2, stepTone: 'stone', gap: [-10, 10], posts: [-25, -11, 9, 23], postTone: 'white', roof: { z: 35, rise: 2, eave: 1, depth: 11, mat: 'shingle', tone: C(0x8c4e4c), trim: 'white' } }], [lamp('main', -10, 20), lamp('main', 10, 20)], { chims: [ch(-20, -22, 94, 8), ch(20, -22, 94, 8)], beds: [[-53, -27], [27, 53]] }),
  /** The mill bakery: a boarded tower mill grown into a baker's house. */
  W05: () => H(444, [
    vol({ id: 'tow', r: [2, -30, 36, 0], h: 76, wall: 'lap', tone: C(0xeae0c8), plinth: 10, plinthTone: 'cobble', roof: hip(18, rf('roofRust')) }),
    vol({ id: 'main', r: [-44, -28, 2, 2], h: 39, wall: 'lap', tone: C(0xdcb888), plinth: 6, plinthTone: 'cobble', roof: gx(17, rf('roofRust')) }),
  ], [{ vol: 'main', ...DOOR, x: -10, z: 5, color: 'green' }, { vol: 'tow', kind: 'window', x: 19, z: 30, w: 10, h: 11 }], [step(-19, -1, { r: [-19, 2, -1, 9], h: 5, steps: 2 })], [D('main', 'shop', -30, 7, 20, 15, { tone: 'woodDark', goods: 'bread' }), D('main', 'awning', -30, 24, 24, 4, { out: 4, tone: C(0xd8904c), tone2: 'cream' }), hang('tow', 7, 22, 'bread')], { chims: [ch(-32, -18, 62, 8)] }),
  /** The tree house: a hut on tall posts, stairs up to its deck. */
  W06: () => H(445, [vol({ id: 'main', r: [-22, -24, 22, 0], h: 54, wall: 'boards', tone: 'woodHoney', plinth: 24, plinthTone: 'woodDark', corners: true, roof: gx(16, rf('roofRust', 'shake', 'woodDark'), 4) })],
    [{ vol: 'main', ...DOOR, x: -8, z: 24, h: 22, color: 'green' }, { vol: 'main', ...WIN, x: 11, z: 31, w: 12, h: 12, box: true, shutters: 'green' }], [{ r: [-26, 0, 26, 12], h: 24, tone: 'woodHoney', rails: ['S', 'E', 'W'], gap: [-15, -1], steps: 5, stepTone: 'woodHoney', posts: [-25, 23], postTone: 'woodDark' }], [lamp('main', 1, 38)]),
  /** The mineral institute: fieldstone and slate, a sample door at the side. */
  W07: () => H(446, [
    vol({ id: 'main', r: [-40, -32, 24, 0], h: 38, wall: 'fieldstone', tone: 'stone', plinth: 6, plinthTone: 'cobble', roof: hip(19, rf(C(0x5a5468), 'slate')) }),
    vol({ id: 'lab', r: [24, -26, 50, -2], h: 28, wall: 'brick', tone: 'brick', plinth: 5, roof: shed(8, { mat: 'slate', tone: C(0x5a5468), trim: 'cream' }) }),
    vol({ id: 'bay', r: [-18, -14, 4, 3], h: 42, wall: 'ashlar', tone: 'stoneWarm', plinth: 6, roof: gy(11, rf(C(0x5a5468), 'slate')) }),
  ], [{ vol: 'bay', ...DOOR, x: -7, z: 4, color: 'blue' }, { vol: 'main', ...WIN, x: -29 }, { vol: 'main', ...WIN, x: 14, w: 11 }, { vol: 'lab', ...WIN, x: 37, w: 14, h: 11 }], [step(-16, 2, { r: [-16, 3, 2, 9] })], [D('bay', 'sign', -7, 32, 16, 9, { icon: 'pick', tone: 'woodDark', tone2: 'cream' }), lamp('main', 6, 18)], { chims: [ch(40, -18, 56, 7)] }),
  /** The weather station: a small white house with a glazed lookout. */
  W08: () => H(447, [
    vol({ id: 'main', r: [-26, -28, 26, 0], h: 39, wall: 'lap', tone: 'white', plinth: 7, plinthTone: 'cobble', roof: hip(5, rf(C(0x5a7a96))) }),
    vol({ id: 'eye', r: [-13, -22, 13, -5], h: 64, wall: 'lap', tone: C(0x86a4b8), plinth: 0, roof: hip(11, rf(C(0x5a7a96))) }),
  ], [{ vol: 'main', ...DOOR, x: -9, z: 6, color: 'blue' }, { vol: 'main', ...WIN, x: 12, w: 15 }, { vol: 'eye', kind: 'window', x: 0, z: 47, w: 20, h: 13 }], [step(-18, 0, { r: [-18, 0, 0, 7], h: 6, steps: 2 })], [D('eye', 'flag', 12, 50, 9, 7, { tone: 'red', tone2: 'cream' }), lamp('main', 1, 19)]),
  /** The honey cottage: amber boards, a deep thatch-coloured roof. */
  W09: () => H(448, [vol({ id: 'main', r: [-28, -28, 28, 0], h: 39, wall: 'halftimber', tone: C(0xf0d490), plinth: 6, plinthTone: 'cobble', roof: hip(22, rf(C(0xd0a44c), 'shake', 'woodHoney'), 6) })],
    [{ vol: 'main', ...DOOR, x: 4, h: 22, color: 'green' }, { vol: 'main', ...WIN, x: -16, z: 10, h: 12, box: true, shutters: 'green' }], [step(-5, 13)], [D('main', 'shop', 21, 8, 11, 11, { tone: 'woodDark', goods: 'cups' }), lamp('main', -5, 14)], { chims: [ch(-14, -16, 58, 6, 'stone')], beds: [[-27, -6]] }),
  /** The boat house on the lake: green boards, doors to the water. */
  W10: () => H(449, [vol({ id: 'main', r: [-26, -28, 26, 0], h: 33, tone: C(0x7ea08c), plinth: 5, plinthTone: 'cobble', roof: gy(22, { ...rf('roofBrown', 'shake', 'cream'), eave: 4, rake: 4 }) })],
    [{ vol: 'main', ...DOOR, x: -15, w: 12, color: 'cream' }], [step(-23, -7, { tone: 'woodHoney', stepTone: 'woodHoney' })], [D('main', 'xdoor', 8, 1, 26, 24, { hardware: true, tone: 'cream', tone2: 'green' }), D('main', 'emblem', 0, 38, 10, 9, { icon: 'fish', tone: 'cream', tone2: 'green' })]),
  /** The hut on the misty isle: driftwood grey, a mossed roof, one lamp always lit. */
  M01: () => H(453, [vol({ id: 'main', r: [-30, -28, 30, 0], h: 34, tone: 'woodGrey', plinth: 7, plinthTone: 'cobble', roof: gx(20, rf('roofMoss', 'shake', 'woodDark'), 5) }), vol({ id: 'gab', r: [8, -14, 28, 3], h: 38, wall: 'logs', tone: 'woodWarm', plinth: 7, plinthTone: 'cobble', roof: gy(12, rf('roofMoss', 'shake', 'woodDark')) })],
    [{ vol: 'main', ...DOOR, x: -8, z: 5, color: 'roofTeal' }, { vol: 'main', ...WIN, x: -23, w: 11 }, { vol: 'gab', ...WIN, x: 18, w: 13, box: true }], [step(-17, 1, { tone: 'woodGrey', stepTone: 'woodGrey' })], [lamp('main', 3, 20)], { chims: [ch(-20, -16, 60, 7, 'stone')] }),
  /** Two holiday cabins on the south-west cape. */
  W11: () => H(451, [vol({ id: 'main', r: [-26, -28, 26, 0], h: 34, wall: 'logs', tone: 'woodHoney', plinth: 7, plinthTone: 'cobble', roof: gy(24, { ...rf('roofTeal', 'shake', 'cream'), eave: 5, rake: 5 }) })],
    [{ vol: 'main', ...DOOR, x: -10, z: 6, color: 'roofTeal' }, { vol: 'main', ...WIN, x: 10, w: 15, box: true, shutters: 'roofTeal' }, { vol: 'main', kind: 'window', x: 0, z: 36, w: 12, h: 11 }], [{ r: [-26, 0, 26, 11], h: 6, tone: 'woodHoney', rails: ['S', 'E', 'W'], gap: [-17, -3], steps: 2, stepTone: 'woodHoney' }], [lamp('main', 0, 20)], { chims: [ch(16, -18, 62, 7, 'stone')] }),
  W12: () => H(452, [vol({ id: 'main', r: [-32, -28, 24, 0], h: 39, wall: 'logs', tone: 'woodWarm', plinth: 6, plinthTone: 'cobble', roof: gx(19, rf(C(0xb87c4c), 'shake', 'cream')) }), vol({ id: 'gab', r: [-30, -14, -6, 3], h: 42, wall: 'logs', tone: 'woodWarm', plinth: 6, plinthTone: 'cobble', roof: gy(13, rf(C(0xb87c4c), 'shake', 'cream')) })],
    [{ vol: 'main', ...DOOR, x: 6, z: 5, color: 'red' }, { vol: 'gab', ...WIN, x: -18, w: 14, box: true, shutters: 'red' }], [{ r: [-4, 0, 24, 10], h: 5, tone: 'woodHoney', rails: ['E', 'S'], gap: [-2, 13], steps: 1, stepTone: 'woodHoney', posts: [22], postTone: 'woodDark', roof: { z: 37, rise: 3, eave: 1, depth: 8, mat: 'shake', tone: C(0xb87c4c), trim: 'cream' } }], [lamp('main', 16, 16)], { chims: [ch(12, -16, 60, 6, 'stone')] }),
};

export const DECOR14: Record<string, [number, number, PropKind, number][]> = {
  S01: [[-36, 12, 'bench', 1], [36, 12, 'bench', 1], [-22, 10, 'lamppost', 1], [22, 10, 'lamppost', 1]], S02: [[-96, 10, 'crates', 1], [18, 6, 'barrel', 1], [24, 10, 'ropecoil', 1]], S03: [[-26, 8, 'producestand', 1], [16, 3, 'barrel', 1], [24, 5, 'crates', 2]],
  S04: [[24, 7, 'easel', 1], [-14, 3, 'pottedplant', 3]], S05: [[-24, 8, 'cafetable', 1], [24, 8, 'cafetable', 2], [14, 4, 'aboard', 1]],
  S11: [[-24, 6, 'netrack', 1], [22, 5, 'fishbasket', 1]], S12: [[28, 5, 'trap', 1], [-16, 5, 'barrel', 1]], S13: [[20, 6, 'mailbox', 1], [-22, 9, 'fishbasket', 1]], S14: [[-18, 6, 'buoy', 1], [28, 9, 'bench', 1]], S15: [[26, 8, 'woodpile', 1], [-18, 5, 'mailbox', 1]], S16: [[18, 5, 'pottedplant', 1], [-20, 9, 'bench', 1]],
  B03: [[-24, 9, 'lamppost', 1], [24, 9, 'lamppost', 1], [36, 8, 'bench', 1]],
  A01: [[-28, 10, 'cafetable', 1], [26, 10, 'cafetable', 2], [13, 3, 'aboard', 1]], A02: [[-26, 7, 'bookcart', 1], [13, 2, 'pottedplant', 2]], A03: [[-30, 8, 'stool', 1], [13, 3, 'pottedplant', 1]], A04: [[18, 6, 'signpost', 1], [-14, 5, 'bollard', 1]], H09: [[-20, 7, 'bench', 1], [14, 4, 'mailbox', 1]], H10: [[-14, 4, 'mailbox', 1]],
  W02: [[-34, 9, 'planter', 1], [34, 9, 'planter', 3], [-20, 12, 'lamppost', 1], [20, 12, 'lamppost', 1], [-58, 12, 'bench', 1], [58, 12, 'bench', 1]], W03: [[-30, 10, 'signpost', 1], [30, 10, 'bench', 1], [-20, 14, 'planter', 2], [20, 14, 'planter', 4]], W04: [[-20, 8, 'planter', 1], [20, 8, 'planter', 2], [-40, 14, 'bench', 1], [40, 14, 'bench', 1]],
  W05: [[-24, 9, 'cafetable', 1], [18, 5, 'crates', 1], [30, 6, 'barrel', 1]], W06: [[24, 5, 'woodpile', 1]], W07: [[-20, 7, 'boulder', 1], [24, 6, 'crates', 1]], W08: [[20, 6, 'globe', 1], [32, 9, 'signpost', 1]], W09: [[16, 5, 'basket', 1]], W10: [[30, 6, 'ropecoil', 1], [38, 3, 'barrel', 1]], W11: [[24, 7, 'bench', 1]], W12: [[-28, 9, 'woodpile', 1]], M01: [[-30, 8, 'woodpile', 1], [36, 6, 'barrel', 1], [-44, 14, 'bench', 1]],
};
