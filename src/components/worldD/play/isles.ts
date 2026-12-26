// Round 9: every building outside the farm that was still a grey block.
// Each is its own structure, by the same volume painter, light and scale as
// the 6.3 farmhouse (viewlab/art/house.ts): door 14 x 26, a storey about 30,
// a plinth under every wall, one large roof with its ridge across the
// picture and only short things (gables, dormers, porches) facing forward.
// What differs is what each is for: the baker's oven stack, the smith's open
// forge, the carpenter's sawing shed, the inn's balcony, the quay's hoists,
// the fishers' stilts, the miller's wheel.
import type { House } from '@/viewlab/art/house';
import type { PropKind } from '@/viewlab/art/townProps';
import type { BaseKey } from '@/viewlab/art/palette';
import type { HVol } from '@/viewlab/art/house';
import type { HDecor } from '@/viewlab/art/townDecor';
import { C, DOOR, WIN, rf, gx, gy, hip, shed, vol, step, beam, lamp, hang, H, ch } from './isleKit.ts';
import { DECOR14, ISLE14 } from './isles14.ts';

export const ISLE: Record<string, () => House> = {
  // ------------------------------------------------------------- the museum
  /** A pale stone hall with two lower wings and a pillared porch. */
  MUS: () => H(240, [
    vol({ id: 'main', r: [-32, -36, 32, 0], h: 50, wall: 'ashlar', tone: 'stoneWarm', plinth: 7, roof: hip(18, rf('roofTeal', 'slate')) }),
    vol({ id: 'west', r: [-54, -30, -32, -4], h: 35, wall: 'ashlar', tone: 'stoneWarm', plinth: 6, roof: hip(10, rf('roofTeal', 'slate'), 3) }),
    vol({ id: 'east', r: [32, -30, 54, -4], h: 35, wall: 'ashlar', tone: 'stoneWarm', plinth: 6, roof: hip(10, rf('roofTeal', 'slate'), 3) }),
    vol({ id: 'front', r: [-17, -12, 17, 6], h: 46, wall: 'ashlar', tone: 'cream', plinth: 7, roof: gy(12, rf('roofTeal', 'slate')) }),
  ], [{ vol: 'front', ...DOOR, x: 0, z: 6, h: 25, w: 15, color: 'red' }], [step(-13, 13, { r: [-13, 6, 13, 13], h: 6, steps: 2 })], [
    { vol: 'main', kind: 'arch', x: -24, z: 14, w: 10, h: 22, tone: 'cream' }, { vol: 'main', kind: 'arch', x: 24, z: 14, w: 10, h: 22, tone: 'cream' },
    { vol: 'west', kind: 'arch', x: -43, z: 11, w: 10, h: 17, tone: 'cream' }, { vol: 'east', kind: 'arch', x: 43, z: 11, w: 10, h: 17, tone: 'cream' },
    beam('front', -14, 7, 4, 32, 'white'), beam('front', 14, 7, 4, 32, 'white'), beam('front', -10, 7, 2, 32, 'cream'), beam('front', 10, 7, 2, 32, 'cream'),
    { vol: 'front', kind: 'course', x: 0, z: 39, w: 34, h: 3, tone: 'white' }, { vol: 'main', kind: 'course', x: 0, z: 43, w: 64, h: 2, tone: 'cream' },
    { vol: 'west', kind: 'flag', x: -36, z: 30, w: 8, h: 12, tone: 'roofRed' } as HDecor, { vol: 'front', kind: 'emblem', x: 0, z: 48, w: 9, h: 9, tone: C(0xdcaa38) } as HDecor, lamp('front', -11, 20), lamp('front', 11, 20),
  ]),
  // ------------------------------------------------------------- the town
  /** Bakery: a warm shop with the oven's broad brick stack at one end. */
  B06: () => H(201, [
    vol({ id: 'main', r: [-32, -30, 30, 0], h: 44, wall: 'lap', tone: 'cream', upper: { from: 27, wall: 'halftimber', tone: 'plaster' }, roof: gx(17, rf('roofOak')) }),
    vol({ id: 'bay', r: [-32, -16, -8, 2], h: 46, wall: 'lap', tone: 'cream', upper: { from: 27, wall: 'halftimber', tone: 'plaster' }, roof: gy(12, rf('roofOak')) }),
    vol({ id: 'oven', r: [30, -24, 42, -3], h: 22, wall: 'brick', tone: 'brick', roof: shed(5, { tone: 'roofOak' }) }),
  ], [
    { vol: 'main', ...DOOR, x: 2, color: 'red' }, { vol: 'bay', ...WIN, x: -20, z: 30, box: true }, { vol: 'main', ...WIN, x: 18, z: 29, w: 11, h: 11 }, { vol: 'oven', kind: 'round', x: 36, z: 8, w: 7, h: 7 },
  ], [step(-7, 11)], [
    { vol: 'bay', kind: 'shop', x: -20, z: 5, w: 19, h: 16, tone: 'woodDark', goods: 'bread' }, { vol: 'bay', kind: 'awning', x: -20, z: 23, w: 23, h: 4, out: 4, tone: C(0xe08a7c), tone2: 'cream' },
    { vol: 'main', kind: 'shop', x: 20, z: 6, w: 14, h: 14, tone: 'woodDark', goods: 'bread' }, hang('main', 12, 24, 'bread'), lamp('main', -6),
  ], { chims: [ch(36, -14, 68, 9)] }),

  /** Florist: a sage shop with its own small glasshouse. */
  B08: () => H(202, [
    vol({ id: 'main', r: [-28, -26, 8, 0], h: 36, wall: 'lap', tone: 'sage', roof: gx(15, rf('roofMoss')) }),
    vol({ id: 'glass', r: [8, -22, 30, 0], h: 22, plinth: 6, plinthTone: 'brick', glass: true, wall: 'lap', tone: 'white', roof: { kind: 'gable', axis: 'x', rise: 9, eave: 1, rake: 1, mat: 'glass', tone: 'glass', trim: 'white' } }),
  ], [{ vol: 'main', ...DOOR, x: -2, color: 'green' }], [step(-10, 6)], [
    { vol: 'main', kind: 'shop', x: -18, z: 5, w: 16, h: 15, tone: 'white', goods: 'produce' }, { vol: 'main', kind: 'awning', x: -19, z: 24, w: 19, h: 5, out: 4, tone: C(0xe08aa8), tone2: 'cream' },
    { vol: 'main', kind: 'vine', x: -25, z: 4, w: 7, h: 24, tone: 'leaf' }, hang('main', 5, 20, 'flower'),
  ], { beds: [[-27, -12], [10, 29]] }),

  /** Post office: brick under a blue hipped roof, an arched window, a flag. */
  B10: () => H(203, [
    vol({ id: 'main', r: [-26, -28, 26, 0], h: 38, wall: 'brick', tone: 'brick', plinth: 5, roof: hip(16, rf('roofBlue', 'slate')) }),
    vol({ id: 'bay', r: [-10, -14, 10, 3], h: 42, wall: 'ashlar', tone: 'stoneWarm', plinth: 5, roof: gy(10, rf('roofBlue', 'slate')) }),
  ], [{ vol: 'bay', ...DOOR, x: 0, color: 'blue' }], [step(-9, 9, { r: [-9, 3, 9, 9] })], [
    { vol: 'main', kind: 'arch', x: -18, z: 10, w: 10, h: 18, tone: 'cream' }, { vol: 'main', kind: 'arch', x: 18, z: 10, w: 10, h: 18, tone: 'cream' },
    { vol: 'bay', kind: 'sign', x: 0, z: 31, w: 17, h: 9, icon: 'letter', tone: 'woodDark', tone2: 'cream' }, { vol: 'main', kind: 'course', x: 0, z: 31, w: 52, h: 2, tone: 'cream' }, lamp('bay', -8, 17), lamp('bay', 8, 17),
    { vol: 'main', kind: 'flag', x: 24, z: 30, w: 10, h: 8, tone: 'blue', tone2: 'cream' },
  ], { chims: [ch(-17, -16, 58, 5)] }),

  /** Clinic: white boards, a teal roof, a covered way in, herbs in beds. */
  B11: () => H(204, [
    vol({ id: 'main', r: [-34, -30, 34, 0], h: 40, wall: 'lap', tone: 'white', plinth: 5, roof: gx(16, rf('roofTeal')) }),
    vol({ id: 'bay', r: [8, -14, 32, 2], h: 44, wall: 'lap', tone: 'white', plinth: 5, roof: gy(11, rf('roofTeal')) }),
  ], [
    { vol: 'main', ...DOOR, x: -8, z: 4, color: 'roofTeal' }, { vol: 'main', ...WIN, x: -25, box: true, shutters: 'roofTeal' }, { vol: 'bay', ...WIN, x: 20, w: 15, h: 16, box: true },
  ], [{ r: [-18, 0, 4, 9], h: 4, tone: 'stone', rails: ['E', 'W'], steps: 1, stepTone: 'stone', gap: [-14, 0], posts: [-17, 3], postTone: 'white', roof: { z: 33, rise: 4, eave: 1, depth: 7, mat: 'shingle', tone: 'roofTeal', trim: 'cream' } }], [
    { vol: 'bay', kind: 'emblem', x: 20, z: 35, w: 13, h: 11, icon: 'leaf', tone: 'cream', tone2: 'green' }, lamp('main', 3, 16),
  ], { chims: [ch(-22, -18, 62, 5)], beds: [[-33, -20], [10, 31]] }),

  /** Seaside inn: two storeys and an attic, a balcony over the door. */
  B12: () => H(205, [
    vol({ id: 'main', r: [-54, -34, 54, 0], h: 60, wall: 'brick', tone: 'brick', plinth: 5, upper: { from: 32, wall: 'halftimber', tone: 'plaster' }, roof: gx(19, rf('roofBlue')) }),
    vol({ id: 'mid', r: [-17, -18, 17, 4], h: 66, wall: 'brick', tone: 'brick', plinth: 5, upper: { from: 32, wall: 'halftimber', tone: 'plaster' }, roof: gy(15, rf('roofBlue')) }),
  ], [
    { vol: 'main', ...WIN, x: -43, box: true, shutters: 'blue' }, { vol: 'main', ...WIN, x: -26, box: true, shutters: 'blue' }, { vol: 'main', ...WIN, x: 26, box: true, shutters: 'blue' }, { vol: 'main', ...WIN, x: 43, box: true, shutters: 'blue' },
    { vol: 'main', ...WIN, x: -43, z: 38, shutters: 'blue' }, { vol: 'main', ...WIN, x: -26, z: 38, shutters: 'blue' }, { vol: 'main', ...WIN, x: 26, z: 38, shutters: 'blue' }, { vol: 'main', ...WIN, x: 43, z: 38, shutters: 'blue' },
    { vol: 'mid', kind: 'round', x: 0, z: 61, w: 8, h: 8 },
  ], [step(-13, 13, { r: [-13, 4, 13, 11], h: 5, steps: 2 })], [
    { vol: 'mid', kind: 'double', x: 0, z: 5, w: 20, h: 25, tone: 'blue' }, { vol: 'mid', kind: 'balcony', x: 0, z: 34, w: 28, h: 9, out: 6, tone: 'cream' }, { vol: 'mid', kind: 'arch', x: 0, z: 39, w: 11, h: 16, tone: 'cream' },
    { vol: 'main', kind: 'course', x: 0, z: 31, w: 108, h: 2, tone: 'cream' }, lamp('mid', -14, 17), lamp('mid', 14, 17), hang('main', 19, 24, 'bed'),
  ], { chims: [ch(-38, -20, 90), ch(38, -20, 90)], beds: [[-53, -20], [20, 53]] }),

  /** Seafood restaurant: a long low dining room behind a covered deck. */
  B13: () => H(206, [
    vol({ id: 'main', r: [-42, -30, 42, 0], h: 34, wall: 'boards', tone: C(0x9db4bc), plinth: 5, plinthTone: 'cobble', roof: gx(17, rf('roofRed')) }),
    vol({ id: 'gab', r: [-14, -16, 14, 2], h: 42, wall: 'boards', tone: C(0x9db4bc), plinth: 5, plinthTone: 'cobble', roof: gy(12, rf('roofRed')) }),
  ], [{ vol: 'main', ...WIN, x: -33, z: 10, w: 11 }, { vol: 'main', ...WIN, x: -21, z: 10, w: 11 }, { vol: 'main', ...WIN, x: 21, z: 10, w: 11 }, { vol: 'main', ...WIN, x: 33, z: 10, w: 11 }], [
    { r: [-42, 2, 42, 14], h: 5, tone: 'woodHoney', rails: ['S', 'E', 'W'], gap: [-10, 10], steps: 2, stepTone: 'woodHoney', posts: [-41, -13, 11, 40], postTone: 'cream' },
  ], [
    { vol: 'gab', kind: 'double', x: 0, z: 5, w: 20, h: 23, tone: 'red' }, { vol: 'gab', kind: 'sign', x: 0, z: 32, w: 22, h: 11, icon: 'fish', tone: 'woodDark', tone2: 'cream' },
    { vol: 'main', kind: 'awning', x: -27, z: 27, w: 27, h: 4, out: 6, tone: 'blue', tone2: 'cream' }, { vol: 'main', kind: 'awning', x: 27, z: 27, w: 27, h: 4, out: 6, tone: 'blue', tone2: 'cream' }, lamp('gab', -12, 16), lamp('gab', 12, 16),
  ], { chims: [ch(30, -18, 64, 8)] }),

  /** Smithy: fieldstone, a slate roof, the forge open under its own roof. */
  B14: () => H(207, [
    vol({ id: 'main', r: [-44, -32, 14, 0], h: 34, wall: 'fieldstone', tone: 'stone', plinth: 6, plinthTone: 'cobble', roof: gx(17, rf('roofSlate', 'slate', 'woodDark')) }),
    vol({ id: 'forge', r: [14, -32, 42, -10], h: 36, wall: 'brick', tone: 'brick', plinth: 4, roof: shed(7, { mat: 'slate', tone: 'roofSlate', trim: 'woodDark' }) }),
  ], [{ vol: 'main', ...DOOR, x: -8, color: 'woodDark' }, { vol: 'main', ...WIN, x: -31, w: 14, shutters: 'woodDark' }], [
    { r: [14, -10, 42, 3], h: 1, tone: 'cobble' as BaseKey, rails: [], posts: [15, 40], postTone: 'woodDark', roof: { z: 30, rise: 4, eave: 1, depth: 8, mat: 'slate', tone: 'roofSlate', trim: 'woodDark' } }, step(-17, 1),
  ], [
    { vol: 'forge', kind: 'shop', x: 26, z: 4, w: 13, h: 12, tone: 'iron', goods: 'cups' }, hang('main', 7, 19, 'anvil'), lamp('main', -20, 16), beam('main', -15, 29, 58, 2),
  ], { chims: [ch(28, -26, 66, 11, 'stone')] }),

  /** Carpenter: a boarded workshop under a gambrel, the sawing shed beside. */
  B15: () => H(208, [
    vol({ id: 'main', r: [-46, -32, 16, 0], h: 34, wall: 'boards', tone: 'woodHoney', plinth: 5, roof: gx(20, { ...rf('roofBlue'), gambrel: [0.42, 0.58] }) }),
    vol({ id: 'saw', r: [16, -30, 46, -8], h: 34, wall: 'boards', tone: 'woodWarm', plinth: 3, roof: shed(8, { mat: 'shingle', tone: 'roofBlue', trim: 'cream' }) }),
  ], [{ vol: 'main', ...DOOR, x: 6, color: 'blue' }], [
    { r: [16, -8, 46, 3], h: 1, tone: 'woodHoney', rails: [], posts: [17, 44], postTone: 'woodDark', roof: { z: 28, rise: 4, eave: 1, depth: 7, mat: 'shingle', tone: 'roofBlue', trim: 'cream' } }, step(-2, 14),
  ], [
    { vol: 'main', kind: 'xdoor', hardware: true, x: -19, z: 3, w: 28, h: 22, tone: 'cream', tone2: 'blue' }, beam('main', -15, 27, 62, 2), beam('main', -45, 5, 2, 29), beam('main', 15, 5, 2, 29), { vol: 'main', kind: 'sign', x: -39, z: 14, w: 11, h: 12, icon: 'saw', tone: 'woodDark', tone2: 'cream' }, { vol: 'saw', kind: 'loft', x: 31, z: 3, w: 18, h: 16, tone: 'cream', tone2: 'woodDark' }, lamp('main', 14, 17),
  ], { chims: [ch(-32, -16, 64, 5, 'iron')] }),

  /** Fish market: an open hall on posts, the cold room behind. */
  B17: () => H(209, [
    vol({ id: 'main', r: [-32, -36, 32, -8], h: 40, wall: 'boards', tone: C(0x8fa8ac), plinth: 6, plinthTone: 'cobble', roof: gx(14, rf('roofTeal', 'shake'), 3) }),
  ], [{ vol: 'main', ...DOOR, x: 0, z: 2, color: 'blue' }], [
    { r: [-32, -8, 32, 6], h: 2, tone: 'stone', rails: [], posts: [-31, -11, 9, 30], postTone: 'woodDark', roof: { z: 32, rise: 5, eave: 1, depth: 8, mat: 'shake', tone: 'roofTeal', trim: 'cream' } },
  ], [{ vol: 'main', kind: 'shop', x: -20, z: 5, w: 18, h: 12, tone: 'woodDark', goods: 'fish' }, { vol: 'main', kind: 'shop', x: 20, z: 5, w: 18, h: 12, tone: 'woodDark', goods: 'fish' }]),

  /** Harbour warehouse: three brick gables, loading doors, hoist beams. */
  B18: () => { const g = (id: string, x: number): HVol => vol({ id, r: [x - 20, -20, x + 20, 0], h: 46, wall: 'brick', tone: 'brick', plinth: 7, plinthTone: 'cobble', roof: gy(16, rf('roofSlate', 'slate')) });
    return H(210, [vol({ id: 'main', r: [-62, -36, 62, -2], h: 42, wall: 'brick', tone: 'brick', plinth: 7, roof: gx(14, rf('roofSlate', 'slate')) }), g('a', -42), g('b', 0), g('c', 42)],
      [{ vol: 'c', ...DOOR, x: 50, color: 'green' }, { vol: 'c', ...WIN, x: 33, w: 10, h: 10, z: 14 }], [], [
        ...['a', 'b'].flatMap((v, i): HDecor[] => [{ vol: v, kind: 'xdoor', hardware: true, x: i * 42 - 42, z: 1, w: 26, h: 24, tone: 'cream', tone2: 'green' }, beam(v, i * 42 - 42, 27, 34, 3, 'stoneWarm')]),
        ...['a', 'b', 'c'].flatMap((v, i): HDecor[] => [{ vol: v, kind: 'loft', x: i * 42 - 42, z: 33, w: 12, h: 12, tone: 'cream', tone2: 'green' }]), lamp('b', 17, 18), hang('c', 59, 22, 'anchor'),
      ]); },

  /** Harbour office: white, two storeys, the watch room on top. */
  B19: () => H(211, [
    vol({ id: 'main', r: [-22, -26, 22, 0], h: 34, wall: 'lap', tone: 'white', plinth: 6, plinthTone: 'cobble', roof: hip(6, rf('roofRed')) }),
    vol({ id: 'watch', r: [-13, -21, 13, -5], h: 58, wall: 'lap', tone: 'blue', plinth: 0, roof: hip(12, rf('roofRed')) }),
  ], [{ vol: 'main', ...DOOR, x: 7, color: 'blue' }, { vol: 'main', ...WIN, x: -11 }, { vol: 'watch', kind: 'window', x: -6, z: 43, w: 10, h: 11 }, { vol: 'watch', kind: 'window', x: 6, z: 43, w: 10, h: 11 }], [step(-2, 16)], [
    hang('main', 19, 20, 'anchor'), lamp('main', -2, 18), { vol: 'watch', kind: 'flag', x: 12, z: 46, w: 10, h: 8, tone: 'red', tone2: 'cream' },
  ]),

  /** Ice cream kiosk: a tiny striped booth with a counter. */
  B21: () => H(212, [vol({ id: 'main', r: [-14, -16, 14, 0], h: 33, wall: 'boards', tone: 'cream', plinth: 3, roof: hip(10, rf('roofRed')) })], [], [], [
    { vol: 'main', kind: 'shop', x: 0, z: 8, w: 21, h: 15, tone: 'white', goods: 'cups' }, { vol: 'main', kind: 'awning', x: 0, z: 25, w: 28, h: 5, out: 4, tone: C(0xe07a7a), tone2: 'cream' },
  ]),

  // ------------------------------------------------------------- homes
  /** Willow Lane 1: an L of blue boards with a turned wing. */
  H01: () => H(221, [
    vol({ id: 'main', r: [-34, -30, 22, 0], h: 34, wall: 'lap', tone: 'blue', roof: gx(16, rf('roofSlate')) }), vol({ id: 'wing', r: [10, -18, 36, 6], h: 32, wall: 'lap', tone: 'blue', roof: gy(12, rf('roofSlate')) }),
  ], [{ vol: 'main', ...DOOR, x: -6, color: 'cream' }, { vol: 'main', ...WIN, x: -25, box: true, shutters: 'white' }, { vol: 'wing', ...WIN, x: 23, box: true, shutters: 'white' }], [
    { r: [-16, 0, 8, 8], h: 4, tone: 'woodHoney', rails: ['W'], steps: 1, stepTone: 'woodHoney', posts: [-15], postTone: 'cream', roof: { z: 31, rise: 3, eave: 1, depth: 6, mat: 'shingle', tone: 'roofSlate', trim: 'cream' } }], [lamp('main', 4, 16)], { chims: [ch(-20, -16, 60)], beds: [[-33, -18]] }),
  /** Willow Lane 2: a hipped cottage, plum tiles, plaster and timber. */
  H02: () => H(222, [
    vol({ id: 'main', r: [-32, -30, 32, 0], h: 34, wall: 'fieldstone', tone: 'stoneWarm', upper: { from: 17, wall: 'halftimber', tone: 'plaster' }, roof: hip(19, rf(C(0x7c4c66))) }), vol({ id: 'dorm', r: [-9, -12, 9, 1], h: 42, wall: 'halftimber', tone: 'plaster', plinth: 0, roof: gy(9, rf(C(0x7c4c66))) }),
  ], [{ vol: 'dorm', ...DOOR, x: 0, color: 'green' }, { vol: 'main', ...WIN, x: -20, box: true, shutters: 'green' }, { vol: 'main', ...WIN, x: 20, box: true, shutters: 'green' }, { vol: 'dorm', kind: 'round', x: 0, z: 36, w: 7, h: 7 }], [step(-9, 9, { r: [-9, 1, 9, 6] })], [{ vol: 'main', kind: 'vine', x: 29, z: 4, w: 7, h: 24, tone: 'leaf' }], { chims: [ch(20, -18, 60, 7, 'stone')], beds: [[-31, -12], [12, 31]] }),
  /** Willow Lane 4: a low cream cottage with deep eaves. */
  H04: () => H(223, [vol({ id: 'main', r: [-30, -28, 20, 0], h: 36, wall: 'halftimber', tone: 'cream', roof: gx(17, rf('roofOak', 'shake', 'woodHoney'), 4) }), vol({ id: 'pan', r: [20, -22, 34, -3], h: 20, wall: 'boards', tone: 'woodWarm', roof: shed(6, {}) })],
    [{ vol: 'main', ...DOOR, x: 4, h: 22, color: 'red' }, { vol: 'main', ...WIN, x: -17, z: 10, h: 13, box: true, shutters: 'red' }], [step(-5, 13)], [lamp('main', 14, 14)], { chims: [ch(-16, -16, 62)], beds: [[-29, -8]] }),
  /** Shell Street 5: gable to the street, sage boards, a loft window. */
  H05: () => H(224, [vol({ id: 'main', r: [-30, -28, 30, 0], h: 32, wall: 'lap', tone: 'sage', roof: gx(14, rf('roofMoss')) }), vol({ id: 'gab', r: [-4, -18, 26, 4], h: 40, wall: 'lap', tone: 'sage', roof: gy(15, rf('roofMoss')) })],
    [{ vol: 'main', ...DOOR, x: -15, color: 'woodDark' }, { vol: 'gab', ...WIN, x: 11, w: 15, box: true, shutters: 'cream' }, { vol: 'gab', kind: 'window', x: 11, z: 34, w: 9, h: 9 }], [step(-24, -6)], [lamp('main', -26, 16)], { chims: [ch(-20, -16, 56, 6)], beds: [[-3, 25]] }),
  /** East bank 6: tall brick with a stair-side wing. */
  H06: () => H(225, [vol({ id: 'main', r: [-30, -30, 18, 0], h: 54, wall: 'brick', tone: 'brick', upper: { from: 32, wall: 'lap', tone: 'cream' }, roof: gx(16, rf('roofSlate', 'slate')) }), vol({ id: 'wing', r: [18, -24, 36, 0], h: 28, wall: 'brick', tone: 'brick', roof: shed(8, { mat: 'slate', tone: 'roofSlate', trim: 'cream' }) })],
    [{ vol: 'main', ...DOOR, x: 6, color: 'blue' }, { vol: 'main', ...WIN, x: -17, shutters: 'blue', box: true }, { vol: 'main', ...WIN, x: -17, z: 36, shutters: 'blue' }, { vol: 'main', ...WIN, x: 6, z: 36, shutters: 'blue' }, { vol: 'wing', ...WIN, x: 27, w: 9, h: 10 }], [step(-3, 15)], [lamp('main', 15, 17), { vol: 'main', kind: 'course', x: -6, z: 31, w: 48, h: 2, tone: 'cream' }], { chims: [ch(-22, -18, 82)] }),
  /** The mayor's house: stone, wings either side, a columned door. */
  H07: () => H(226, [
    vol({ id: 'main', r: [-26, -34, 26, 0], h: 58, wall: 'ashlar', tone: 'stoneWarm', plinth: 6, roof: hip(18, rf(C(0x4c5468), 'slate')) }), vol({ id: 'l', r: [-44, -28, -26, -2], h: 34, wall: 'ashlar', tone: 'stoneWarm', plinth: 6, roof: hip(10, rf(C(0x4c5468), 'slate')) }), vol({ id: 'r', r: [26, -28, 44, -2], h: 34, wall: 'ashlar', tone: 'stoneWarm', plinth: 6, roof: hip(10, rf(C(0x4c5468), 'slate')) }),
  ], [
    { vol: 'main', ...DOOR, x: 0, z: 6, color: 'red' }, { vol: 'main', ...WIN, x: -17, z: 12 }, { vol: 'main', ...WIN, x: 17, z: 12 }, { vol: 'main', ...WIN, x: -17, z: 38 }, { vol: 'main', ...WIN, x: 0, z: 38, box: true }, { vol: 'main', ...WIN, x: 17, z: 38 }, { vol: 'l', ...WIN, x: -35, w: 10, z: 12 }, { vol: 'r', ...WIN, x: 35, w: 10, z: 12 },
  ], [{ r: [-11, 0, 11, 10], h: 6, tone: 'stone', rails: [], steps: 2, stepTone: 'stone', posts: [-10, 9], postTone: 'white', roof: { z: 36, rise: 3, eave: 1, depth: 6, mat: 'slate', tone: C(0x4c5468), trim: 'cream' } }], [{ vol: 'main', kind: 'course', x: 0, z: 35, w: 52, h: 2, tone: 'cream' }, lamp('main', -9, 18), lamp('main', 9, 18)], { chims: [ch(-18, -20, 86, 7, 'stone'), ch(18, -20, 86, 7, 'stone')], beds: [[-43, -14], [14, 43]] }),
  /** East bank 8: blue roof, a long porch across the front. */
  H08: () => H(227, [vol({ id: 'main', r: [-32, -30, 32, 0], h: 44, wall: 'lap', tone: 'cream', roof: gx(15, rf('roofBlue'), 2) })],
    [{ vol: 'main', ...DOOR, x: -2, color: 'blue' }, { vol: 'main', ...WIN, x: -21, shutters: 'blue' }, { vol: 'main', ...WIN, x: 19, shutters: 'blue' }], [{ r: [-32, 0, 32, 11], h: 4, tone: 'woodHoney', rails: ['S', 'E', 'W'], gap: [-10, 6], steps: 1, stepTone: 'woodHoney', posts: [-31, -12, 6, 30], postTone: 'cream', roof: { z: 38, rise: 3, eave: 1, depth: 8, mat: 'shingle', tone: 'roofBlue', trim: 'cream' } }], [], { chims: [ch(22, -18, 62)] }),

  // ------------------------------------------------------------- the bay's fishers, on stilts
  V01: () => hut(231, 'roofTeal', C(0xa8937a), 27, 'blue', true),
  V02: () => hut(232, 'roofBlue', C(0x9aa49c), 24, 'red', false),
  /** The smokehouse: tarred boards, vents and a broad stack. */
  V03: () => H(233, [vol({ id: 'main', r: [-27, -26, 27, 0], h: 34, wall: 'boards', tone: C(0x5e5148), plinth: 7, plinthTone: 'cobble', roof: gx(18, rf('roofBrown', 'shake', 'woodGrey')) })],
    [{ vol: 'main', ...DOOR, x: -10, color: 'woodHoney' }], [step(-19, -1, { tone: 'woodGrey', stepTone: 'woodGrey' })], [{ vol: 'main', kind: 'vent', x: 14, z: 24, w: 18, h: 5 }, hang('main', 3, 18, 'fish'), beam('main', -26, 7, 2, 27, 'woodGrey'), beam('main', 26, 7, 2, 27, 'woodGrey')], { chims: [ch(12, -14, 66, 10)] }),

  // ------------------------------------------------------------- the hills and the wild
  F07: () => cabin(241, 'roofOak', 32, 'red'), F17: () => cabin(242, 'roofRust', 25, 'green'),
  /** The cart shed at the railhead: open front, a loft of tools. */
  F18: () => H(243, [vol({ id: 'main', r: [-20, -26, 20, -14], h: 30, tone: 'woodGrey', roof: gx(7, rf('roofBrown', 'shake', 'woodDark'), 2) })], [], [{ r: [-20, -14, 20, 3], h: 0, tone: 'woodGrey', rails: [], posts: [-19, 18], postTone: 'woodDark', roof: { z: 24, rise: 8, eave: 3, depth: 17, mat: 'shake', tone: 'roofBrown', trim: 'woodDark' } }], [hang('main', -10, 12, 'pick')]),
  /** The forest ranger: logs under moss, a lookout gable, antlered door. */
  F11: () => H(244, [vol({ id: 'main', r: [-30, -30, 30, 0], h: 32, wall: 'logs', tone: 'woodWarm', plinth: 7, plinthTone: 'cobble', roof: gx(20, rf('roofMoss', 'shake', 'woodDark'), 5) }), vol({ id: 'gab', r: [-10, -16, 14, 2], h: 38, wall: 'logs', tone: 'woodWarm', plinth: 7, plinthTone: 'cobble', roof: gy(13, rf('roofMoss', 'shake', 'woodDark')) })],
    [{ vol: 'gab', ...DOOR, x: 2, z: 5, color: 'green' }, { vol: 'main', ...WIN, x: -21, shutters: 'green', box: true }, { vol: 'main', ...WIN, x: 22, w: 10, shutters: 'green' }, { vol: 'gab', kind: 'round', x: 2, z: 36, w: 7, h: 7 }], [step(-7, 11, { r: [-7, 2, 11, 9], h: 5, steps: 2 })], [lamp('gab', 12, 18)], { chims: [ch(-20, -18, 64, 8, 'stone')] }),
  F13: () => beach(251, 'roofTeal', 'white'), I01: () => beach(252, 'roofBlue', 'cream', true), I02: () => beach(253, 'roofRed', 'white', true), I05: () => beach(254, 'roofOak', 'sage'),
  /** The cottage at the end of Coconut Isle: Willow Lane 2 over again. */
  I06: () => ISLE.H02(),
  /** The bird hide on Turtle Isle: a slit to watch through. */
  I03: () => H(255, [vol({ id: 'main', r: [-18, -20, 18, 0], h: 26, tone: 'woodGrey', plinth: 5, roof: shed(8, { tone: 'roofMoss', trim: 'woodDark' }) })], [{ vol: 'main', ...DOOR, x: -9, h: 20, w: 11, color: 'woodDark' }], [step(-16, -2, { tone: 'woodGrey', stepTone: 'woodGrey' })], [beam('main', 8, 15, 16, 1), { vol: 'main', kind: 'vent', x: 8, z: 11, w: 15, h: 4 }]),
  /** The west farm: red boards, white trim, a porch and a root cellar. */
  N01: () => H(261, [vol({ id: 'main', r: [-32, -30, 24, 0], h: 38, wall: 'boards', tone: 'red', roof: gx(17, rf('roofBrown')) }), vol({ id: 'lean', r: [24, -24, 38, -2], h: 22, wall: 'boards', tone: 'red', roof: shed(6, { trim: 'cream' }) })],
    [{ vol: 'main', ...DOOR, x: -2, color: 'cream' }, { vol: 'main', ...WIN, x: -21, shutters: 'white', box: true }, { vol: 'main', ...WIN, x: 14, w: 10, shutters: 'white' }], [step(-11, 7, { tone: 'woodHoney', stepTone: 'woodHoney' })], [beam('main', -31, 4, 2, 32, 'cream'), beam('main', 23, 4, 2, 32, 'cream'), beam('main', -4, 34, 56, 2, 'cream')], { chims: [ch(-18, -18, 64)] }),
  N02: () => H(262, [vol({ id: 'main', r: [-22, -24, 22, 0], h: 33, tone: 'woodGrey', plinth: 5, plinthTone: 'cobble', roof: gx(15, { ...rf('roofOak', 'shake', 'woodDark') }, 5) })], [], [], [{ vol: 'main', kind: 'xdoor', x: 0, z: 1, w: 20, h: 19, tone: 'woodHoney', tone2: 'woodDark' }]),
  N03: () => H(263, [vol({ id: 'main', r: [-30, -28, 30, 0], h: 34, wall: 'fieldstone', tone: 'stoneWarm', plinth: 5, roof: gx(18, rf('roofMoss')) }), vol({ id: 'gab', r: [-28, -14, -4, 3], h: 38, wall: 'halftimber', tone: 'plaster', plinth: 5, roof: gy(12, rf('roofMoss')) })],
    [{ vol: 'main', ...DOOR, x: 8, color: 'green' }, { vol: 'gab', ...WIN, x: -16, w: 14, box: true, shutters: 'green' }, { vol: 'main', ...WIN, x: 23, w: 9, h: 11 }], [step(-1, 17)], [lamp('main', 0, 17)], { chims: [ch(18, -16, 60, 7, 'stone')], beds: [[-27, -5]] }),
  N04: () => H(264, [vol({ id: 'main', r: [-20, -20, 20, 0], h: 27, tone: 'woodHoney', plinth: 6, roof: shed(8, { mat: 'shingle', tone: 'roofRust', trim: 'cream' }) })], [{ vol: 'main', ...DOOR, x: -9, w: 11, h: 19, color: 'red' }], [step(-16, -2)], [{ vol: 'main', kind: 'pophole', x: 9, z: 6, w: 8, h: 11, tone: 'woodDark' }, { vol: 'main', kind: 'vent', x: 9, z: 20, w: 12, h: 4 }]),
  /** The watermill: stone to the first floor, boards above; its wheel turns
   * on the river side (drawn live). */
  F15: () => H(265, [vol({ id: 'main', r: [-28, -32, 28, 0], h: 46, wall: 'fieldstone', tone: 'stone', plinth: 7, plinthTone: 'cobble', upper: { from: 27, wall: 'boards', tone: 'woodHoney' }, roof: gx(18, rf('roofRust')) }), vol({ id: 'gab', r: [-24, -14, -2, 2], h: 50, wall: 'fieldstone', tone: 'stone', plinth: 7, upper: { from: 27, wall: 'boards', tone: 'woodHoney' }, roof: gy(11, rf('roofRust')) })],
    [{ vol: 'main', ...DOOR, x: 10, color: 'green' }, { vol: 'gab', ...WIN, x: -13, z: 32 }, { vol: 'gab', ...WIN, x: -13, z: 11, w: 10, h: 10 }], [step(1, 19)], [{ vol: 'main', kind: 'loft', x: 12, z: 32, w: 12, h: 12, tone: 'cream', tone2: 'green' }, lamp('main', 20, 17)], { chims: [] }),
  // two old cabins nobody has mended (their holes are cut in isleKit)
  F10: () => H(271, [vol({ id: 'main', r: [-30, -28, 26, 0], h: 29, wall: 'logs', tone: 'woodGrey', plinth: 5, plinthTone: 'cobble', roof: gx(16, rf('roofBrown', 'shake', 'woodGrey')) })], [{ vol: 'main', ...DOOR, x: 2, h: 21, color: 'woodDark' }, { vol: 'main', ...WIN, x: -17, w: 11, h: 11 }], [], [{ vol: 'main', kind: 'vine', x: 20, z: 3, w: 9, h: 24, tone: 'leafDeep' }], { chims: [ch(-19, -14, 46, 8, 'stone')] }),
  N05: () => H(272, [vol({ id: 'main', r: [-28, -26, 28, 0], h: 27, wall: 'boards', tone: C(0x7d6f62), plinth: 5, plinthTone: 'cobble', roof: gx(15, rf(C(0x6a5f58), 'shake', 'woodGrey')) })], [{ vol: 'main', ...DOOR, x: -8, h: 20, color: 'woodGrey' }, { vol: 'main', ...WIN, x: 14, w: 12, h: 11 }], [], [beam('main', 14, 14, 16, 2, 'woodHoney'), { vol: 'main', kind: 'vine', x: -24, z: 3, w: 8, h: 22, tone: 'leafDeep' }]),
};

function hut(seed: number, roof: BaseKey, wall: BaseKey, half: number, door: BaseKey, bay: boolean): House {
  const f = 10; // the deck stands off the tide on posts
  return H(seed, [
    vol({ id: 'main', r: [-half, -24, half - 4, 0], h: 42, tone: wall, plinth: f, plinthTone: 'woodDark', roof: gx(16, rf(roof, 'shake', 'woodGrey')) }),
    ...(bay ? [vol({ id: 'bay', r: [-half, -14, -4, 2], h: 45, tone: wall, plinth: f, plinthTone: 'woodDark', roof: gy(10, rf(roof, 'shake', 'woodGrey')) })] : []),
  ], [{ vol: 'main', ...DOOR, x: 6, z: f, h: 22, color: door }, { vol: bay ? 'bay' : 'main', ...WIN, x: bay ? -15 : -12, z: f + 8, w: 11, h: 11, shutters: door }], [
    { r: [-half, bay ? 2 : 0, half - 2, 9], h: f, tone: 'woodHoney', rails: ['S', 'W', 'E'], gap: [-1, 13], steps: 3, stepTone: 'woodHoney' },
  ], [{ vol: 'main', kind: 'net', x: half - 11, z: f + 3, w: 11, h: 15 }, lamp('main', -2, f + 14)]);
}
function cabin(seed: number, roof: BaseKey, half: number, door: BaseKey): House {
  return H(seed, [vol({ id: 'main', r: [-half, -30, half, 0], h: 41, wall: 'logs', tone: 'woodHoney', plinth: 6, plinthTone: 'cobble', roof: gx(17, rf(roof, 'shake', 'woodDark'), 2) })],
    [{ vol: 'main', ...DOOR, x: 4, z: 5, color: door }, { vol: 'main', ...WIN, x: -half + 13, shutters: door, box: true }, ...(half > 28 ? [{ vol: 'main', ...WIN, x: half - 9, w: 10, h: 11 }] : [])],
    [{ r: [-6, 0, half, 10], h: 5, tone: 'woodHoney', rails: ['S', 'E'], gap: [-4, 11], steps: 1, stepTone: 'stone', posts: [-5, half - 2], postTone: 'woodDark', roof: { z: 36, rise: 3, eave: 1, depth: 7, mat: 'shake', tone: roof, trim: 'woodDark' } }], [lamp('main', 14, 17)], { chims: [ch(-half + 11, -16, 66, 9, 'stone')] });
}
function beach(seed: number, roof: BaseKey, wall: BaseKey, gab = false): House {
  return H(seed, [vol({ id: 'main', r: [-21, -22, 19, 0], h: 39, tone: wall, plinth: 7, plinthTone: 'woodGrey', roof: gx(13, rf(roof, 'shake', 'white'), 3) }), ...(gab ? [vol({ id: 'gab', r: [-5, -12, 18, 2], h: 41, tone: wall, plinth: 7, plinthTone: 'woodGrey', roof: gy(11, rf(roof, 'shake', 'white')) })] : [])],
    [{ vol: gab ? 'gab' : 'main', ...DOOR, x: 7, z: 7, h: 22, color: gab ? 'blue' : 'white' }, { vol: 'main', ...WIN, x: -12, z: 15, w: 12, h: 12, shutters: 'white' }], [{ r: [-21, gab ? 2 : 0, 19, 9], h: 7, tone: 'woodHoney', rails: ['S', 'W', 'E'], gap: [0, 14], steps: 2, stepTone: 'woodHoney' }], [beam('main', -20, 7, 2, 31, 'white'), beam('main', 18, 7, 2, 31, 'white'), ...(gab ? [] : [{ vol: 'main', kind: 'awning' as const, x: -12, z: 27, w: 16, h: 4, out: 4, tone: roof, tone2: 'cream' as const }])]);
}

/** What stands outside each, from the spot before its door (dx, dy). */
export const ISLE_DECOR: Record<string, [number, number, PropKind, number][]> = {
  MUS: [[-34, 8, 'flowerbed', 1], [34, 8, 'flowerbed', 2], [-20, 14, 'lamppost', 1], [20, 14, 'lamppost', 1], [48, 14, 'bench', 1], [-48, 14, 'bench', 1]],
  B06: [[-30, 6, 'cafetable', 1], [22, 2, 'crates', 2], [12, 0, 'aboard', 1]], B08: [[-20, 8, 'flowerbed', 1], [16, 4, 'pottedplant', 2], [26, 6, 'planter', 3]],
  B10: [[-20, 3, 'mailbox', 1], [20, 3, 'planter', 2]], B11: [[28, 8, 'bench', 1], [-24, 4, 'planter', 4]],
  B12: [[-40, 10, 'bench', 1], [40, 10, 'bench', 1], [-22, 4, 'lamppost', 1], [22, 4, 'lamppost', 1]], B13: [[-32, 14, 'cafetable', 2], [32, 14, 'cafetable', 1], [16, 6, 'aboard', 2]],
  B14: [[34, 6, 'barrel', 1], [-26, 6, 'crates', 1], [22, 10, 'woodpile', 1]], B15: [[34, 8, 'woodpile', 1], [-42, 6, 'woodpile', 2], [-34, 12, 'crates', 1]],
  B17: [[-26, 6, 'fishbasket', 1], [-14, 8, 'crates', 2], [24, 6, 'barrel', 1]], B18: [[-108, 8, 'crates', 1], [-72, 8, 'barrel', 1], [-28, 6, 'crates', 2], [14, 6, 'ropecoil', 1]],
  B19: [[-20, 5, 'buoy', 1], [18, 5, 'ropecoil', 1]], H01: [[20, 10, 'flowerbed', 2], [-22, 6, 'mailbox', 1]], H02: [[22, 6, 'mailbox', 1]], I06: [[23, 6, 'mailbox', 1], [-24, 7, 'flowerbed', 2]], H04: [[-24, 6, 'flowerbed', 1], [30, 0, 'woodpile', 1]], H05: [[-12, 6, 'mailbox', 1], [30, 8, 'bench', 1]],
  H06: [[24, 4, 'barrel', 1], [-26, 5, 'flowerbed', 3]], H07: [[-22, 4, 'planter', 1], [22, 4, 'planter', 2], [-34, 12, 'flowerbed', 1], [34, 12, 'flowerbed', 2]], H08: [[-24, 6, 'flowerbed', 2], [22, 6, 'mailbox', 1]],
  V01: [[-22, 6, 'fishbasket', 1], [22, 6, 'trap', 1]], V02: [[20, 6, 'ropecoil', 1], [-20, 6, 'buoy', 1]], V03: [[24, 6, 'netrack', 1], [-18, 6, 'barrel', 1]],
  F07: [[-28, 4, 'woodpile', 1], [30, 6, 'barrel', 1]], F17: [[-22, 4, 'crates', 1], [26, 6, 'woodpile', 1]], F11: [[-26, 6, 'woodpile', 1], [26, 6, 'signpost', 1]], F13: [[-24, 6, 'crates', 1]], N01: [[-26, 6, 'flowerbed', 1], [26, 4, 'wheelbarrow', 1]], N02: [[-24, 4, 'haybale', 1], [24, 6, 'haybale', 2]], N03: [[-28, 8, 'mailbox', 1]], F15: [[14, 4, 'crates', 1], [22, 8, 'barrel', 1]],
};
Object.assign(ISLE, ISLE14); Object.assign(ISLE_DECOR, DECOR14);
