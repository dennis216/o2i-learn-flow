// The three caves (round 14). Each has a mouth in the land one can walk into.
import type { Glow, RoomDef } from './room.ts';
import { ramp } from './pixel.ts';
const ROCK = ramp(0x1c1c24, 0x3a3a44, 0x54545e, 0x70707a, 0x92929a), L = (x: number, y: number, r: number): Glow => [x, y, r, 'lamp'];
/** A cave takes its outline from hollows and passages, not from a box. */
const box = (w: number, h: number) => [{ x: 0, y: 0, w, h, floor: 'rock' as const, paper: 'cave' as const }];
export const ROOMS4: Record<string, RoomDef> = {
  // the pool lies under the back of the waterfall; a dry nook to the east
  X01: { id: 'X01', name: ['The cave by the falls', '听瀑洞'], door: { x: 74, y: 196 }, dim: 0.5, frame: ROCK, rects: box(330, 214),
    cave: { look: 0, seed: 11, hubs: [[126, 88, 104, 58], [76, 164, 40, 62], [262, 118, 66, 50], [196, 150, 40, 30]], ways: [[0, 1, 26], [0, 2, 24], [2, 3, 22]], pools: [[146, 66, 48, 21]], beams: [[262, 96, 26]] },
    put: [['curtain', 146, 46], ['stalac', 60, 38, 0], ['stalac', 262, 72, 1], ['roots', 220, 66, 0], ['stalag', 40, 78, 0], ['stalag', 214, 96, 2], ['boulder', 48, 112, 1], ['boulder', 304, 128, 0], ['boulder', 186, 164, 2], ['pebbles', 108, 110, 0], ['pebbles', 246, 140, 1], ['moss', 96, 78, 0], ['moss', 198, 82, 1], ['glowcap', 28, 100, 0], ['glowcap', 206, 170, 1], ['crystal', 298, 98, 0], ['lantern', 238, 112], ['oldbox', 262, 112, 0]],
    spots: [{ id: 'x1wall', x: 92, y: 66, r: 28, label: ['Lines on the rock', '石壁上的刻线'] }, { id: 'x1box', x: 262, y: 124, r: 28, label: ['An old cache', '旧箱子'] }], lamps: [[146, 40, 96, 'me'], [262, 110, 60, 'me']] },
  // a low painted hall far under the roots, warmed long ago by a fire
  X02: { id: 'X02', name: ['The cave of hands', '手印洞'], door: { x: 150, y: 206 }, dim: 0.55, frame: ROCK, rects: box(310, 222),
    cave: { look: 1, seed: 23, hubs: [[156, 84, 118, 56], [150, 176, 32, 58], [58, 124, 46, 32], [262, 112, 42, 36]], ways: [[0, 1, 22], [0, 2, 24], [0, 3, 24]], beams: [[96, 74, 20]] },
    put: [['hands', 156, 38, 0], ['roots', 62, 98, 0], ['roots', 232, 52, 1], ['stalac', 92, 46, 3], ['stalag', 214, 60, 4], ['stalag', 34, 126, 5], ['boulder', 250, 92, 3], ['boulder', 88, 142, 5], ['boulder', 196, 142, 4], ['pebbles', 122, 118, 3], ['pebbles', 176, 172, 4], ['ashring', 152, 104], ['glowcap', 276, 124, 0], ['glowcap', 48, 146, 1], ['moss', 74, 126, 0], ['jar', 246, 124]],
    spots: [{ id: 'x2wall', x: 156, y: 56, r: 28, label: ['Painted hands', '石壁上的手印'] }, { id: 'x2box', x: 246, y: 136, r: 28, label: ['A stone jar', '石罐'] }], lamps: [[156, 50, 88, 'me'], [60, 120, 40, 'me']] },
  // the tide comes in along the west side; the boat is drawn up on the sand
  X03: { id: 'X03', name: ['The smugglers’ sea cave', '藏宝海洞'], door: { x: 196, y: 204 }, dim: 0.42, frame: ROCK, rects: box(340, 220),
    cave: { look: 2, seed: 37, hubs: [[96, 110, 92, 66], [214, 112, 78, 48], [196, 180, 38, 50], [270, 66, 50, 36]], ways: [[0, 1, 34], [1, 2, 24], [1, 3, 22]], pools: [[60, 104, 62, 46]], beams: [[60, 96, 34], [226, 92, 14]] },
    put: [['boathull', 142, 146, 0], ['stalac', 66, 58, 6], ['stalac', 190, 74, 7], ['stalag', 176, 80, 7], ['stalag', 306, 82, 8], ['boulder', 128, 74, 6], ['boulder', 276, 134, 7], ['boulder', 240, 166, 8], ['pebbles', 178, 118, 6], ['pebbles', 222, 144, 7], ['driftwood', 212, 158], ['rope', 196, 132], ['lobsterpot', 104, 168, 0], ['barrel', 246, 58, 0], ['barrel', 260, 62, 1], ['crate', 298, 100, 0], ['lantern', 256, 76], ['oldbox', 280, 66, 0], ['glowcap', 156, 86, 0]],
    spots: [{ id: 'x3box', x: 280, y: 78, r: 26, label: ['A sea chest', '宝箱'] }, { id: 'x3pool', x: 124, y: 116, r: 30, label: ['The breathing pool', '会涨落的水潭'] }], lamps: [[60, 96, 90, 'me']] },
  // dug by hand, shored with timber: only the front half was ever finished
  F10B: { id: 'F10B', name: ['The cellar', '木屋地窖'], door: { x: 78, y: 126 }, dim: 0.6, rects: box(200, 142),
    cave: { look: 1, seed: 51, hubs: [[74, 74, 66, 44], [78, 112, 34, 34], [156, 86, 38, 28]], ways: [[0, 1, 26], [0, 2, 20]] },
    put: [['stairs', 34, 78, 1], ['roots', 100, 34, 1], ['shelf', 78, 40, 3], ['boulder', 172, 82, 3], ['boulder', 150, 108, 5], ['pebbles', 120, 92, 3], ['barrel', 104, 52, 0], ['barrel', 118, 56, 1], ['sack', 40, 104, 1], ['crate', 148, 82, 4], ['lantern', 96, 62], ['glowcap', 180, 100, 1]],
    spots: [{ id: 'upstairs', x: 34, y: 84, r: 24, label: ['Up the ladder', '爬回屋里'] }, { id: 'oldcrate', x: 148, y: 92, r: 24, label: ['Open the crate', '打开木箱'] }], lamps: [] },
};
void L;
