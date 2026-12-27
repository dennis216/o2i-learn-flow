// The home farm, laid out by hand (round G). One place for everything the
// farm is made of, in world pixels: its paths and yards, the soil patches
// and what grows in them, the props, the trees and where the animals live.
// The ground layer (farmGround.ts), the soil (farm.ts), the herd (herd.ts)
// and the world (WorldD.tsx) all read it.
//
// The plan follows the farm photographs and farm-game shots in the
// reference library (牧场 / 农场 / 作物), studied for how a working farm is
// arranged, never copied:
//   - fields of different sizes, never a grid of equal boxes; they sit in
//     the grass with a trodden margin, fenced only where animals pass;
//   - each place has its own ground: a trodden yard at the house door, a
//     scuffed run at the coop, mud at the sty, flagstones under the study
//     pergola, short grass in the orchard, a reed bank at the pond;
//   - paths are worn where people walk: a lane, a few trails, faint traces;
//   - open lawn is kept between the parts, so the farm can breathe.
import type { CropKind } from '@/viewlab/art/crops';
import type { PropKind } from '@/viewlab/art/townProps';

export type Pt = [number, number];

/** The area the farm layer paints (its rim fades into the island). */
export const FARM_AREA = { x0: 2450, y0: 2372, x1: 3266, y1: 2972 };
export const FARM_RIM = 52;

/**
 * The farm's ways (round H), each of a kind by what uses it, its width set
 * by the player's size (a person is ~12 px wide):
 *   - main  (主干道): 28 px, two or three walking abreast; the island's
 *     roads through the farm (west woods, east road, harbour town south);
 *     packed earth with gravel and two worn wheel tracks;
 *   - path  (农场小路): 16 px, from each building's door to a main road;
 *     warm trodden earth, a lighter worn middle;
 *   - trail (小径): 8-12 px, to the well, the pond, the duck house, the
 *     tool shed; darker, broken by grass;
 *   - trace: grass worn short and pale, no bare earth (the orchard).
 * Every way starts and ends somewhere: a door's yard, a gate, another way
 * (the painter widens each join into a small fork), or the farm's edge
 * where the island's road carries on.
 */
export type WayKind = 'main' | 'path' | 'trail' | 'trace';
export const WAY_W: Record<WayKind, number> = { main: 28, path: 16, trail: 10, trace: 7 };
export const FARM_PATHS: { pts: Pt[]; w?: number; kind: WayKind }[] = [
  // the island road through the farm, west to east (农场—西林 / 农场—东路)
  { kind: 'main', pts: [[2440, 2612], [2520, 2612], [2600, 2606], [2680, 2609], [2760, 2602], [2836, 2604], [2920, 2601], [3000, 2602], [3086, 2601], [3150, 2603], [3210, 2611], [3256, 2623], [3282, 2620]] },
  // south to the harbour town (农场—港镇), between the fields
  { kind: 'main', pts: [[2836, 2606], [2864, 2630], [2886, 2662], [2896, 2700], [2896, 2760], [2890, 2820], [2880, 2880], [2876, 2930], [2876, 2984]] },
  // north to the hills (农场—北麓), between the house and the greenhouse
  { kind: 'main', w: 23, pts: [[2906, 2602], [2908, 2560], [2911, 2520], [2913, 2480], [2914, 2430], [2915, 2366]] },
  // barn doors down past the coop run to the road
  { kind: 'path', pts: [[2632, 2444], [2648, 2470], [2668, 2500], [2672, 2540], [2668, 2580], [2664, 2604]] },
  // the stable's yard to the road
  { kind: 'path', w: 14, pts: [[2498, 2506], [2500, 2540], [2504, 2580], [2506, 2608]] },
  // tool shed to the barn path
  { kind: 'trail', pts: [[2716, 2484], [2698, 2494], [2672, 2502]] },
  // greenhouse door to the study courtyard, the courtyard to the road
  { kind: 'trail', pts: [[2964, 2462], [2962, 2490], [2958, 2518]] },
  { kind: 'trail', w: 12, pts: [[2952, 2568], [2952, 2600]] },
  // the pasture gate
  { kind: 'trail', w: 12, pts: [[3060, 2580], [3061, 2600]] },
  // to the well, along the top of the fields; on into the orchard
  { kind: 'trail', pts: [[2882, 2648], [2840, 2646], [2790, 2648], [2750, 2654], [2724, 2664]] },
  { kind: 'trace', pts: [[2712, 2674], [2680, 2688], [2640, 2700], [2600, 2712], [2560, 2724]] },
  // down to the duck house on the pond's bank
  { kind: 'trail', w: 8, pts: [[2758, 2656], [2762, 2700], [2764, 2742]] },
  // the pavilion on the pond's east bank
  { kind: 'trail', pts: [[2888, 2826], [2864, 2826], [2842, 2820]] },
  // the old cow-stone trail north along the pasture's east side (卧牛石小路)
  { kind: 'trail', pts: [[3244, 2618], [3243, 2540], [3236, 2470], [3206, 2410], [3160, 2366]] },
];

/** Trodden yards: earth worn bare, v how bare (1 all earth, 0.6 patchy). */
export const FARM_YARDS: { x: number; y: number; rx: number; ry: number; v: number; mud?: boolean }[] = [
  { x: 2812, y: 2558, rx: 38, ry: 19, v: 0.95 }, // in front of the farmhouse steps
  { x: 2818, y: 2586, rx: 26, ry: 14, v: 0.95 }, // funnelling to the road
  { x: 2632, y: 2458, rx: 46, ry: 16, v: 0.9 }, // in front of the barn doors
  { x: 2604, y: 2570, rx: 40, ry: 24, v: 0.85 }, // the coop run, scratched by hens
  { x: 2554, y: 2540, rx: 10, ry: 6, v: 0.6 }, // by the nest boxes, where the eggs are taken
  { x: 2500, y: 2514, rx: 30, ry: 12, v: 0.85 }, // the stable's yard
  { x: 2718, y: 2490, rx: 16, ry: 8, v: 0.7 }, // the tool shed's door
  { x: 3070, y: 2474, rx: 44, ry: 16, v: 0.8 }, // the byre's door, inside the pasture
  { x: 3060, y: 2578, rx: 12, ry: 6, v: 0.7 }, // the pasture gate
  { x: 3034, y: 2552, rx: 16, ry: 9, v: 1, mud: true }, // the pigs' wallow in the pasture
  { x: 2716, y: 2680, rx: 13, ry: 8, v: 0.7 }, // round the well
  { x: 2918, y: 2636, rx: 10, ry: 6, v: 0.6 }, // the tool chest at the fork
  { x: 2840, y: 2822, rx: 12, ry: 6, v: 0.6 }, // the pavilion's step
  { x: 2752, y: 2748, rx: 14, ry: 5, v: 0.55 }, // the duck house on the bank
];

/** Flagstones: the landing at the farmhouse steps and the study patio. */
export const FARM_PAVED: { x: number; y: number; rx: number; ry: number }[] = [
  { x: 2806, y: 2530, rx: 14, ry: 6 },
  { x: 2808, y: 2542, rx: 10, ry: 6 },
  { x: 2810, y: 2553, rx: 7, ry: 4 },
  { x: 2952, y: 2546, rx: 40, ry: 19 },
  { x: 2926, y: 2560, rx: 10, ry: 5 },
];

/** Grass grows long here (besides what the painter finds by itself: tree
 * feet, fence lines, wall sides, the pond bank, field margins). */
export const FARM_LUSH: { x: number; y: number; rx: number; ry: number; v: number }[] = [
  { x: 2470, y: 2440, rx: 40, ry: 40, v: 0.3 },
  { x: 3150, y: 2700, rx: 40, ry: 60, v: 0.3 },
  { x: 2500, y: 2860, rx: 60, ry: 40, v: 0.3 },
];

/** Worn grass: short and yellowing where feet and hooves pass. */
export const FARM_WORN: { x: number; y: number; rx: number; ry: number; v: number }[] = [
  { x: 2604, y: 2566, rx: 44, ry: 30, v: 0.6 },
  { x: 3110, y: 2520, rx: 96, ry: 44, v: 0.35 },
  { x: 2500, y: 2530, rx: 30, ry: 16, v: 0.4 },
  { x: 2632, y: 2470, rx: 54, ry: 22, v: 0.4 },
];

// ---------------------------------------------------------------- buildings
/** The farm's buildings besides the world's records (round H): their own
 * art in farmDesigns.ts. A record's x is its centre, y its front wall. */
export const FARM_BUILDINGS: { id: string; name: string; kind: string; x: number; y: number; w: number; d: number }[] = [
  { id: 'F21', name: '马厩', kind: 'stable', x: 2498, y: 2500, w: 60, d: 26 },
  { id: 'F22', name: '工具房', kind: 'toolshed', x: 2718, y: 2478, w: 32, d: 18 },
  { id: 'F23', name: '牛羊棚', kind: 'byre', x: 3072, y: 2452, w: 84, d: 30 },
  { id: 'F24', name: '鸭舍', kind: 'duckhouse', x: 2732, y: 2740, w: 26, d: 14 },
  // round 11: the museum, on the lawn before the town's west gate
  { id: 'MUS', name: '博物馆', kind: 'museum', x: 2720, y: 3664, w: 108, d: 36 },
];
/** World records replaced by a prop (the graybox silo: farmPlan's 'silo'). */
/** F05 the old field; N07 the river-bend shelter, now a walk-in pavilion
 * (FARM_PROPS). */
export const FARM_DROP = ['F05', 'N07'];

// ---------------------------------------------------------------- soil
export const TILE = 16;
export type SoilState = 'tilled' | 'sown' | 'wet' | 'dry' | 'harvested';
/** A soil patch in tiles from its top-left tile. Map letters:
 * T tilled, S sown, W wet (watered), D dry, H harvested, o a wet tile with
 * a sprinkler, '.' grass. Each row lists its crop and stage (0..6). */
export type Patch = { name: string; tx: number; ty: number; map: string[]; rows: ([CropKind, number] | null)[] };

/** Round 9: any open lawn of the home farm may be worked, but not the
 * animals' runs, the study courtyard or the house's front yard. */
export const UNTILLED: [number, number, number, number][] = [
  [2984, 2440, 3256, 2598], [2552, 2540, 2660, 2600], [2464, 2484, 2536, 2544],
  [2900, 2520, 3006, 2576], [2682, 2510, 2896, 2598], [2700, 2654, 2734, 2690],
];

/**
 * Three sample farms laid in the same fields (round H, development key L),
 * to try the planting system's freedom; none is a fixed template, the
 * player hoes any shape anywhere in the fields:
 *   A  a small family plot: a few beds of different shapes and sizes, a
 *      berry corner, a row of sunflowers, a bean trellis, a compost bin;
 *   B  a working farm: square blocks of one crop each, a sprinkler in the
 *      middle of each, grass walks between, two scarecrows;
 *   C  a mixed garden by the pond and the orchard: flower borders, small
 *      vegetable beds stepping down to the water, berry bushes, trellises.
 */
export type LayoutId = 'A' | 'B' | 'C';
export const LAYOUT_NAME: Record<LayoutId, [string, string]> = {
  A: ['Family plot', '小型家庭农场'],
  B: ['Working farm', '生产型农场'],
  C: ['Mixed garden', '综合农场'],
};
const block = (tx: number, ty: number, c: CropKind, st = 5): Patch => ({
  name: c,
  tx,
  ty,
  map: ['WWW', 'WoW', 'WWW'],
  rows: [[c, st], [c, st], [c, st - 1]],
});
export const FARM_LAYOUTS: Record<LayoutId, { patches: Patch[]; props: [PropKind, number, number, number?][] }> = {
  A: {
    patches: [
      { name: '菜畦', tx: 173, ty: 167, map: ['WWWWW', 'WWWWD', 'DD...'], rows: [['carrot', 5], ['cabbage', 4], ['potato', 3]] },
      { name: '新垦', tx: 175, ty: 170, map: ['SSTT', '.TT.'], rows: [null, null] },
      { name: '浆果', tx: 184, ty: 167, map: ['WWW', 'WWW'], rows: [['tomato', 5], ['strawberry', 5]] },
      { name: '向日葵', tx: 183, ty: 171, map: ['DWWWD'], rows: [['sunflower', 4]] },
      { name: '南瓜', tx: 185, ty: 174, map: ['WWW', 'WWW'], rows: [['pumpkin', 5], ['pumpkin', 4]] },
      { name: '收后', tx: 183, ty: 177, map: ['HHH'], rows: [null] },
    ],
    props: [['scarecrow', 2840, 2716], ['compost', 2994, 2660], ['trellis', 3024, 2690, 2], ['wheelbarrow', 3046, 2742]],
  },
  B: {
    patches: [
      block(173, 166, 'wheat'), block(177, 166, 'corn', 4), block(173, 170, 'cabbage', 4), block(177, 170, 'potato'),
      block(183, 166, 'carrot'), block(187, 166, 'tomato'), block(183, 170, 'blueberry', 4), block(187, 170, 'strawberry'),
      block(183, 174, 'pumpkin'), block(187, 174, 'sunflower', 4),
    ],
    props: [['scarecrow', 2832, 2654], ['scarecrow', 2984, 2758], ['chest', 3046, 2700], ['compost', 3048, 2730]],
  },
  C: {
    patches: [
      { name: '花境', tx: 174, ty: 166, map: ['WWWWWW'], rows: [['sunflower', 5]] },
      { name: '菜畦', tx: 173, ty: 168, map: ['.WWW.', 'WWWWW', 'WW.WW'], rows: [['tomato', 5], ['carrot', 4], ['cabbage', 5]] },
      { name: '蓝莓丛', tx: 183, ty: 167, map: ['W.W.W', '.W.W.'], rows: [['blueberry', 5], ['blueberry', 4]] },
      { name: '草莓', tx: 184, ty: 170, map: ['WWWW', 'WWWD'], rows: [['strawberry', 5], ['strawberry', 4]] },
      { name: '玉米', tx: 186, ty: 173, map: ['WWW', 'WWW', 'DDD'], rows: [['corn', 5], ['corn', 4], ['wheat', 5]] },
      { name: '南瓜', tx: 183, ty: 175, map: ['WW', 'WW'], rows: [['pumpkin', 5], ['pumpkin', 4]] },
    ],
    props: [['trellis', 2998, 2846, 2], ['trellis', 3028, 2846, 1], ['scarecrow', 2860, 2720], ['compost', 3046, 2700], ['wheelbarrow', 2912, 2700]],
  },
};

// ---------------------------------------------------------------- props
export const FARM_PROPS: [PropKind, number, number, number?][] = [
  // the house front: pots by the steps, the mailbox by the road, a little
  // flower garden with a picket fence; firewood by the house's corner
  // (round 11: a picket line with a gap for the walk, beds against the wall,
  // a bench and a table under the cherry)
  ['pottedplant', 2790, 2525], ['pottedplant', 2840, 2525, 2], ['mailbox', 2782, 2592],
  ['flowerbed', 2752, 2530], ['flowerbed', 2716, 2562, 3],
  ['picket', 2692, 2584], ['picket', 2708, 2584], ['picket', 2724, 2584], ['picket', 2740, 2584], ['picket', 2756, 2584], ['picket', 2772, 2584], ['picket', 2788, 2584], ['picket', 2846, 2584], ['picket', 2862, 2584],
  ['bench', 2866, 2550], ['cafetable', 2864, 2570],
  // the study courtyard: pergola over the desk, a blackboard, a book cart,
  // a bench, pots and a lamp
  ['pergola', 2954, 2548], ['studydesk', 2952, 2538], ['blackboard', 2990, 2534], ['bookcart', 2930, 2532],
  ['bench', 2940, 2568], ['pottedplant', 2994, 2560], ['pottedplant', 2924, 2546, 2], ['lamppost', 2998, 2574],
  ['flowerbed', 2942, 2486], ['flowerbed', 2988, 2486, 2],
  // the barn yard: the silo, hay, the tool rack, a cart
  ['silo', 2558, 2440], ['haybale', 2602, 2458], ['haybale', 2612, 2464], ['toolrack', 2588, 2452], ['wheelbarrow', 2676, 2460],
  // the stable: the horse's rail, a trough, hay
  ['hitch', 2538, 2514], ['trough', 2462, 2514], ['haybale', 2532, 2492],
  // the tool shed: firewood, a chest, a barrel
  ['woodpile', 2744, 2486], ['barrel', 2696, 2486],
  // the coop run: rails on the sides, the gate on the road side; feeder,
  // water, a basket of eggs and hay by the door
  ['ramp', 2620, 2557],
  ['fencev', 2562, 2552], ['fencev', 2562, 2568], ['fencev', 2562, 2584],
  ['fencev', 2646, 2552], ['fencev', 2646, 2568], ['fencev', 2646, 2584],
  ['fence', 2570, 2594], ['fence', 2586, 2594], ['gate', 2606, 2594], ['fence', 2622, 2594], ['fence', 2638, 2594],
  ['feeder', 2577, 2587], ['waterer', 2632, 2566], ['haybale', 2548, 2566],
  ['basket', 2554, 2536], ['stool', 2548, 2546],
  // the pasture: the byre is its north side; rails west, east and south,
  // the gate to the road; water and hay inside
  ['fencev', 3012, 2468], ['fencev', 3012, 2484], ['fencev', 3012, 2500], ['fencev', 3012, 2516], ['fencev', 3012, 2532], ['fencev', 3012, 2548], ['fencev', 3012, 2564],
  ['fencev', 3224, 2468], ['fencev', 3224, 2484], ['fencev', 3224, 2500], ['fencev', 3224, 2516], ['fencev', 3224, 2532], ['fencev', 3224, 2548], ['fencev', 3224, 2564],
  ['fence', 3020, 2578], ['fence', 3036, 2578], ['gate', 3060, 2578], ['fence', 3084, 2578], ['fence', 3100, 2578], ['fence', 3116, 2578], ['fence', 3132, 2578], ['fence', 3148, 2578], ['fence', 3164, 2578], ['fence', 3180, 2578], ['fence', 3196, 2578], ['fence', 3212, 2578],
  ['fence', 3020, 2454], ['fence', 3122, 2454], ['fence', 3138, 2454], ['fence', 3154, 2454], ['fence', 3170, 2454], ['fence', 3186, 2454], ['fence', 3202, 2454],
  ['trough', 3118, 2562], ['haybale', 3206, 2476], ['haybale', 3196, 2482],
  // the well and the fields: the tool chest at the fork, a signpost, a barrel
  ['well', 2716, 2668], ['chest', 2918, 2634], ['toolrack', 2944, 2634], ['signpost', 2926, 2622], ['barrel', 2702, 2676],
  // the pond: the ducks' house and ramp, the pavilion on the east bank
  ['duckramp', 2728, 2754], ['gazebo', 2838, 2812],
  // the river bend's shelter
  ['gazebo', 3480, 2318],
  // the orchard: a ladder against a tree, baskets of picked fruit
  ['ladder', 2524, 2705], ['basket', 2584, 2676], ['basket', 2594, 2682, 2], ['crates', 2536, 2668],
  ['fence', 2444, 2650], ['fence', 2460, 2650], ['fence', 2476, 2650], ['fence', 2492, 2650], ['fence', 2508, 2650], ['fence', 2524, 2650], ['fence', 2540, 2650], ['gate', 2561, 2650], ['fence', 2582, 2650], ['fence', 2598, 2650], ['fence', 2614, 2650], ['fence', 2630, 2650], ['fence', 2646, 2650],
  // the pond's rest place
  ['bench', 2790, 2712], ['bench', 2700, 2716],
  // the great field: its tool corner by the road
  ['scarecrow', 3072, 2650], ['barrel', 2962, 2632],
];

/** Trees the farm plants itself: [x, y, kind, variant]. */
export const FARM_TREES: [number, number, string, number][] = [
  // orchard: three rows of one kind each, room to walk between
  [2458, 2704, 'fruit', 0], [2514, 2702, 'fruit', 1], [2608, 2704, 'fruit', 2], [2456, 2764, 'fruit', 3], [2512, 2766, 'fruit', 0], [2566, 2764, 'fruit', 1], [2620, 2766, 'fruit', 2], [2484, 2828, 'fruit', 3], [2540, 2826, 'fruit', 0], [2596, 2828, 'fruit', 1],
  // (round 12: every other tree of the farm is set in land12.ts)
];
