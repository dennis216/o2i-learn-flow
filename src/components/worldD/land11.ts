// Round 11: the three sample places of the new landscape, laid out by hand.
//   A  the farmhouse and its yard
//   B  the town's west side: the workshops' terrace, the lower town, and the
//      lane outside the west wall where three houses move, each to a garden
//   C  the west wood round the ranger's cabin: edge, wood, deep wood, glade
// Only these places use the new ground, trees and spacing until the look is
// agreed; the rest of the island is untouched. Everything a layout touches
// is moved together here: the records of the buildings (and so their doors,
// walls, map marks and the residents' walks), the roads, the trees' trunks.
import { rnd } from './play/flora';
import { FARM_PATHS, FARM_YARDS, WAY_W } from './farmPlan';
import type { Mat, Zone } from './ground11';
import type { WorldData } from './world';

const Z = (id: string, x0: number, y0: number, x1: number, y1: number, rim = 34) => ({ id, x0, y0, x1, y1, rim });
export const ZONES: Zone[] = [
  { ...Z('A', 2430, 2350, 3290, 3000, 44),
    ways: [
      // the farm's own ways, where they always were; the wide road is sandy
      // and packed, the smaller ones plain earth
      ...FARM_PATHS.filter((p) => p.kind !== 'trace').map((p) => ({ k: (p.kind === 'main' ? 'sandy' : 'earth') as Mat, w: (p.w ?? WAY_W[p.kind]) * 0.92, pts: p.pts as [number, number][], rough: p.kind === 'main' ? 0.8 : 1 })),
      { k: 'flag', w: 19, pts: [[2806, 2520], [2807, 2540], [2812, 2562], [2816, 2588], [2817, 2600]], rough: 0.8 },
      { k: 'flag', w: 11, pts: [[2800, 2546], [2776, 2550], [2752, 2546]], rough: 1.2 },
      { k: 'earth', w: 9, pts: [[2716, 2494], [2728, 2520], [2742, 2544]], rough: 1.2 },
    ],
    spots: [
      ...FARM_YARDS.filter((q) => !(q.x > 2800 && q.x < 2830) ).map((q) => ({ k: (q.mud ? 'mud' : 'earth') as Mat, x: q.x, y: q.y, rx: q.rx, ry: q.ry, rough: 1.5 })),
      { k: 'flag', x: 2806, y: 2526, rx: 27, ry: 8, rough: 0.8 }, { k: 'earth', x: 2734, y: 2556, rx: 22, ry: 10, rough: 1.6 },
      { k: 'flag', x: 2952, y: 2546, rx: 40, ry: 19, rough: 0.9 }, { k: 'gravel', x: 2866, y: 2562, rx: 19, ry: 11, rough: 1.2 },
    ],
    lush: [{ k: 'lush', x: 2700, y: 2590, rx: 40, ry: 16 }, { k: 'lush', x: 2880, y: 2440, rx: 34, ry: 40 }, { k: 'lush', x: 2740, y: 2430, rx: 60, ry: 30 }, { k: 'lush', x: 2470, y: 2440, rx: 40, ry: 50 }, { k: 'lush', x: 3190, y: 2560, rx: 40, ry: 60 }],
  },
  { ...Z('B', 2230, 3216, 3216, 3770, 64),
    ways: [
      // the lane outside the wall: trodden sandy ground, wandering
      { k: 'sandy', w: 26, pts: [[2755, 3715], [2670, 3711], [2450, 3781], [2230, 3808]], rough: 0.9 },
      { k: 'sandy', w: 19, pts: [[2660, 3130], [2624, 3228], [2600, 3290], [2566, 3352], [2548, 3420], [2560, 3490], [2596, 3560], [2640, 3630], [2668, 3712]], rough: 0.9 },
      { k: 'sandy', w: 11, pts: [[2560, 3376], [2520, 3394], [2470, 3392]], rough: 1 }, { k: 'sandy', w: 11, pts: [[2552, 3436], [2600, 3448], [2668, 3438]], rough: 1 }, { k: 'sandy', w: 12, pts: [[2592, 3556], [2552, 3594], [2500, 3604], [2446, 3590]], rough: 1 },
      // the town's streets: cobbles, wide at the crossings
      { k: 'cobble', w: 30, pts: [[2910, 3270], [2930, 3350], [2975, 3458]], rough: 0.5 }, { k: 'cobble', w: 28, pts: [[2975, 3458], [3040, 3520], [3105, 3566], [3215, 3588]], rough: 0.5 }, { k: 'cobble', w: 30, pts: [[3235, 3625], [3040, 3672], [2845, 3722], [2755, 3715]], rough: 0.5 },
      { k: 'gravel', w: 11, pts: [[2975, 3466], [2958, 3520], [2950, 3590], [2975, 3668]], rough: 1 }, { k: 'cobble', w: 15, pts: [[2926, 3352], [2890, 3346], [2830, 3334]], rough: 0.6 }, { k: 'cobble', w: 15, pts: [[2932, 3352], [2962, 3342], [3110, 3344]], rough: 0.6 },
      { k: 'cobble', w: 15, pts: [[2896, 3672], [2900, 3706]], rough: 0.6 }, { k: 'cobble', w: 14, pts: [[3085, 3674], [3100, 3780]], rough: 0.6 },
      { k: 'flag', w: 15, pts: [[3000, 3586], [3030, 3582], [3060, 3548]], rough: 0.7 },
    ],
    spots: [
      { k: 'flag', x: 2972, y: 3462, rx: 42, ry: 17, rough: 0.7 }, { k: 'flag', x: 2720, y: 3692, rx: 66, ry: 18, rough: 0.7 }, { k: 'flag', x: 3150, y: 3604, rx: 64, ry: 15, rough: 0.7 }, { k: 'flag', x: 3000, y: 3586, rx: 42, ry: 11, rough: 0.7 }, { k: 'flag', x: 3010, y: 3706, rx: 60, ry: 14, rough: 0.7 },
      { k: 'earth', x: 2830, y: 3326, rx: 50, ry: 13, rough: 1.5 }, { k: 'earth', x: 2966, y: 3330, rx: 46, ry: 11, rough: 1.5 }, { k: 'flag', x: 3115, y: 3340, rx: 26, ry: 9, rough: 0.8 },
      { k: 'sandy', x: 2560, y: 3440, rx: 24, ry: 17, rough: 1.6 }, // the little green where the lane widens
      { k: 'earth', x: 2856, y: 3560, rx: 40, ry: 18, rough: 1.8 },
    ],
    lush: [{ k: 'lush', x: 2420, y: 3300, rx: 90, ry: 40 }, { k: 'lush', x: 2350, y: 3640, rx: 90, ry: 60 }, { k: 'lush', x: 2700, y: 3300, rx: 40, ry: 60 }, { k: 'lush', x: 2700, y: 3560, rx: 36, ry: 60 }],
  },
  { ...Z('C', 1400, 2060, 2100, 2740, 60),
    ways: [
      { k: 'earth', w: 18, pts: [[2130, 2522], [2080, 2507], [1980, 2482], [1900, 2478], [1850, 2470]], rough: 0.9 }, { k: 'earth', w: 15, pts: [[1850, 2474], [1790, 2438], [1742, 2392], [1700, 2350]], rough: 1.1 },
      { k: 'earth', w: 13, pts: [[1700, 2350], [1676, 2280], [1640, 2200], [1632, 2120], [1625, 2030]], rough: 1.2 }, { k: 'earth', w: 11, pts: [[1700, 2350], [1640, 2380], [1560, 2440], [1500, 2520], [1470, 2620], [1430, 2760]], rough: 1.4 },
    ],
    spots: [{ k: 'earth', x: 1850, y: 2482, rx: 34, ry: 12, rough: 1.8 }, { k: 'moss', x: 1590, y: 2300, rx: 50, ry: 26 }, { k: 'moss', x: 1660, y: 2470, rx: 44, ry: 22 }, { k: 'litter', x: 1760, y: 2300, rx: 60, ry: 30 }],
    // the glade, open to the sky, and the meadow at the wood's south edge
    woods: [[1590, 2520, 96, 56, -0.95], [1870, 2500, 120, 60, -0.8]],
    lush: [{ k: 'lush', x: 1590, y: 2520, rx: 110, ry: 60 }],
  },
];
export const zoneAt = (x: number, y: number, m = 0) => ZONES.find((z) => x >= z.x0 + m && x < z.x1 - m && y >= z.y0 + m && y < z.y1 - m);

type T = [number, number, string, number];
/** Plants set by hand: '*' marks the new library. */
const SET: T[] = [
  // ---- A: a big oak behind the house, a cherry by the bench, a hedge
  [2872, 2494, '*oak', 1], [2888, 2580, '*cherry', 0], [2692, 2430, '*maple', 0], [2756, 2422, '*birch', 1], [2772, 2430, '*birch', 0], [2888, 2424, '*shrub', 2], [2700, 2454, '*shrub', 1],
  [2690, 2574, '*shrub', 0], [2744, 2430, '*fern', 1], [2858, 2500, '*fern', 2], [2884, 2504, '*tuft', 1], [2848, 2590, '*bloom', 0], [2782, 2596, '*bloom', 3], [2764, 2592, '*tuft', 2], [2718, 2586, '*bloom', 1], [2898, 2470, '*tuft', 4], [2882, 2590, '*pebble', 1], [2700, 2510, '*tuft', 3], [2690, 2540, '*bloom', 2],
  // ---- B, the terrace
  [2776, 3372, '*birch', 0], [2790, 3386, '*birch', 2], [3056, 3292, '*oak', 1], [3064, 3352, '*shrub', 2], [3168, 3346, '*cherry', 1], [2888, 3300, '*shrub', 1], [2870, 3392, '*tuft', 1], [3010, 3376, '*bloom', 0], [3040, 3392, '*bloom', 1], [3064, 3396, '*tuft', 2], [3100, 3388, '*sapling', 0],
  // the lower town: one green with one great tree instead of a row of houses
  [2856, 3548, '*ancient', 0], [2806, 3496, '*shrub', 0], [2908, 3506, '*bloom', 3], [2812, 3600, '*bloom', 1], [2930, 3606, '*sapling', 2], [3066, 3496, '*maple', 1], [3088, 3512, '*shrub', 2], [2800, 3660, '*maple', 2], [3074, 3640, '*cherry', 2], [2822, 3512, '*tuft', 1], [2890, 3580, '*tuft', 5],
  // west of the wall: gardens, then open meadow, a few trees in company
  [2404, 3340, '*oak', 0], [2372, 3362, '*oak', 3], [2392, 3378, '*shrub', 1], [2502, 3318, '*fruit', 0], [2532, 3330, '*fruit', 2], [2700, 3376, '*maple', 0], [2716, 3398, '*sapling', 1], [2720, 3480, '*birch', 1], [2706, 3496, '*birch', 0], [2724, 3508, '*birch', 2], [2620, 3470, '*hedge', 0], [2644, 3474, '*hedge', 1], [2694, 3474, '*hedge', 2], [2718, 3470, '*hedge', 3], [2384, 3396, '*hedge', 1], [2368, 3410, '*hedge', 4],
  [2400, 3520, '*cherry', 1], [2352, 3600, '*willow', 0], [2320, 3630, '*shrub', 0], [2530, 3680, '*oak', 2], [2496, 3690, '*sapling', 0], [2556, 3698, '*shrub', 3], [2300, 3420, '*birch', 0], [2314, 3436, '*birch', 1], [2590, 3640, '*tuft', 2], [2470, 3460, '*bloom', 0], [2450, 3470, '*bloom', 0], [2486, 3472, '*tuft', 1], [2330, 3500, '*bloom', 3], [2350, 3512, '*bloom', 3], [2368, 3500, '*tuft', 4], [2610, 3400, '*bloom', 2], [2622, 3410, '*bloom', 2], [2620, 3500, '*tuft', 0], [2440, 3640, '*bloom', 1], [2456, 3650, '*bloom', 1], [2660, 3300, '*bloom', 0], [2676, 3308, '*tuft', 3], [2630, 3676, '*bloom', 0], [2250, 3300, '*oak', 2], [2284, 3288, '*shrub', 1], [2262, 3560, '*maple', 2], [2290, 3584, '*oak', 1], [2276, 3720, '*pine', 1], [2300, 3736, '*pine', 0], [2322, 3724, '*sapling', 3],
];
/** Fences, beds, seats: each garden its own. [kind, x, y, variant] */
const YARD: [string, number, number, number?][] = [
  // B: H01 the postman's: a low fence and rows of flowers, open to the lane
  ['picket', 2424, 3408], ['picket', 2440, 3408], ['picket', 2456, 3408], ['picket', 2472, 3408], ['picket', 2488, 3408], ['flowerbed', 2440, 3392], ['flowerbed', 2506, 3390, 2], ['bench', 2420, 3392],
  // H02 the knitter's: a hedge, a chair in the sun, pots by the door
  ['pottedplant', 2646, 3432], ['pottedplant', 2690, 3432, 2], ['bench', 2710, 3436], ['flowerbed', 2632, 3412], ['flowerbed', 2706, 3412, 3], ['planter', 2636, 3440],
  // H03 the carpenter's: timber, a saw-bench, a working yard
  ['woodpile', 2404, 3590], ['woodpile', 2404, 3602], ['barrel', 2388, 3594], ['crates', 2506, 3580], ['fence', 2392, 3622], ['fence', 2408, 3622],
  // the lane's own little green and the seat round the great tree
  ['well', 2520, 3452], ['bench', 2584, 3470], ['lamppost', 2590, 3444], ['lamppost', 2594, 3580], ['lamppost', 2590, 3330], ['signpost', 2646, 3690], ['bench', 2830, 3570], ['bench', 2884, 3570], ['lamppost', 2900, 3546],
  ['bench', 3044, 3398], ['flowerbed', 3090, 3344], ['flowerbed', 3140, 3344, 2],
];
/** The new building places (feet), and what each road becomes. */
const PLACE: Record<string, [number, number]> = { F22: [2716, 2478], H01: [2470, 3374], H02: [2668, 3420], H03: [2446, 3562], B15: [2966, 3305], B14: [2823, 3301], B09: [2896, 3652] };
const NEWROAD: Record<string, [number, number][]> = {
  '南草坡小路': [[2668, 3712], [2640, 3630], [2596, 3560], [2560, 3490], [2548, 3420], [2566, 3352], [2600, 3290], [2624, 3228], [2672, 3142], [2933, 3197]],
  '农场—西林': [[2472, 2612], [2380, 2598], [2080, 2507], [1980, 2482], [1900, 2478], [1850, 2474], [1790, 2438], [1742, 2392], [1700, 2350]],
};
const LANE: { kind: string; name: string; pts: [number, number][] }[] = [
  { kind: 'lane', name: '柳巷·送信人家', pts: [[2560, 3376], [2520, 3394], [2470, 3392]] }, { kind: 'lane', name: '柳巷·织衣人家', pts: [[2552, 3436], [2600, 3448], [2668, 3438]] }, { kind: 'lane', name: '柳巷·木匠家', pts: [[2592, 3556], [2552, 3594], [2500, 3604], [2446, 3590]] },
];
const inWood = (x: number, y: number) => { // C's own densities: outer, inner, deep, and what stays open
  if (Math.hypot((x - 1590) / 100, (y - 2520) / 56) < 1 || Math.hypot((x - 1868) / 122, (y - 2488) / 58) < 1) return 0;
  const e = Math.min(1, Math.max(0, (2596 - y + (x < 1560 ? 40 : 0) - Math.max(0, x - 1760) * 0.42) / 190)); return e; // 0 at the meadow, 1 deep
};
/** Where the wood stands, 0..1 (the ground's own fading is done by Land). */
export const woodAt = (z: Zone, x: number, y: number) => (z.id === 'C' ? inWood(x, y) : 0);
let done = false;
/** Put the samples into the world's records (once). */
export function layOut(data: WorldData) {
  if (done) return; done = true;
  for (const b of data.buildings) if (PLACE[b.id]) [b.x, b.y] = PLACE[b.id];
  for (const r of data.roads) if (NEWROAD[r.name]) r.pts = NEWROAD[r.name];
  data.roads = data.roads.filter((r) => !(r.kind === 'alley' && r.pts[0][0] === 2937 && r.pts[0][1] === 3370)); data.roads.push(...(LANE as typeof data.roads));
  for (const r of data.roads) { const X = r.pts.map((p) => p[0]), Y = r.pts.map((p) => p[1]); r.box = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; }
  data.trees = data.trees.filter(([x, y]) => !zoneAt(x, y, 6)); data.trees.push(...(SET as unknown as typeof data.trees)); data.trees.push(...(wood(data) as unknown as typeof data.trees));
  const keep = new Set(['timber', 'anvil', 'lamp', 'well', 'plot']); data.props = data.props.filter((p) => !zoneAt(p.x, p.y, 4) || keep.has(p.k));
  for (const p of data.props) { if (p.k === 'timber' && Math.abs(p.x - 3045) < 4) { p.x = 3020; p.y = 3300; } if (p.k === 'well' && Math.abs(p.x - 2925) < 4) { p.x = 2934; p.y = 3566; } if (p.k === 'lamp' && Math.abs(p.x - 2937) < 4) { p.x = 2950; p.y = 3368; } }
  for (const [k, x, y, v] of YARD) data.props.push({ k: '+' + k, x, y, h: v ?? 1 });
}
/** The wood, grown: big trees first, then the young ones in their light, then
 * the floor. Company matters more than spacing: like stands by like. */
function wood(data: WorldData): T[] {
  const z = ZONES[2], out: T[] = [], C = z.ways, far = (x: number, y: number) => { let d = 99; for (const w of C) for (let i = 1; i < w.pts.length; i++) { const [ax, ay] = w.pts[i - 1], [bx, by] = w.pts[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t) - w.w / 2); } return d; };
  const hut = data.buildings.find((b) => b.id === 'F11')!, clear = (x: number, y: number) => Math.abs(x - hut.x) < 66 && y > hut.y - 60 && y < hut.y + 70;
  // the grove a tree belongs to decides its kind
  const kindAt = (x: number, y: number, e: number, r: number) => { const g = rnd(Math.floor(x / 120), Math.floor(y / 96), 5); if (e < 0.35) return r < 0.4 ? 'birch' : r < 0.75 ? 'maple' : 'oak'; if (g < 0.26) return r < 0.85 ? 'pine' : 'birch'; if (g < 0.5) return r < 0.7 ? 'maple' : 'oak'; return r < 0.68 ? 'oak' : r < 0.86 ? 'maple' : 'pine'; };
  for (const [x, y, k, v] of [[1548, 2392, '*ancient', 1], [1806, 2262, '*ancient', 2], [1650, 2560, '*dead', 1], [1716, 2420, '*dead', 0], [1452, 2480, '*ancient', 0]] as T[]) out.push([x, y, k, v]);
  const near = (x: number, y: number, q: number) => out.some(([a, b, k]) => Math.hypot(a - x, (b - y) * 1.35) < q + (k === '*ancient' ? 34 : 0));
  for (let n = 0; n < 2600; n++) { const x = Math.round(z.x0 + 8 + rnd(n, 1, 7) * (z.x1 - z.x0 - 16)), y = Math.round(z.y0 + 8 + rnd(n, 2, 7) * (z.y1 - z.y0 - 16)), e = inWood(x, y), clumpy = rnd(Math.floor(x / 74), Math.floor(y / 60), 9); if (e <= 0.02 || clear(x, y) || far(x, y) < 13) continue; const gap = 26 + (1 - e) * 46 + clumpy * 26; if (rnd(n, 3, 7) > 0.25 + e * 0.8 || near(x, y, gap)) continue; out.push([x, y, '*' + kindAt(x, y, e, rnd(n, 4, 7)), Math.floor(rnd(n, 5, 7) * 12)]); }
  const big = out.length;
  for (let n = 0; n < 900; n++) { const x = Math.round(z.x0 + 8 + rnd(n, 11, 7) * (z.x1 - z.x0 - 16)), y = Math.round(z.y0 + 8 + rnd(n, 12, 7) * (z.y1 - z.y0 - 16)), e = inWood(x, y), r = rnd(n, 13, 7); if (clear(x, y) || far(x, y) < 5 || out.some(([a, b], i) => Math.hypot(a - x, (b - y) * 1.3) < (i < big ? 13 : 17))) continue;
    const byPath = far(x, y) < 26, k = e > 0.3 ? (r < 0.34 ? '*fern' : r < 0.42 ? '*shroom' : r < 0.5 ? '*twig' : r < 0.6 ? '*shrub' : r < 0.68 ? '*sapling' : r < 0.72 ? '*log' : r < 0.75 ? '*stump' : byPath && r < 0.9 ? '*tuft' : '') : r < 0.12 ? '*tuft' : r < 0.2 ? '*bloom' : r < 0.23 ? '*shrub' : r < 0.25 ? '*sapling' : ''; if (k) out.push([x, y, k, Math.floor(rnd(n, 14, 7) * 12)]); }
  return out.filter(([x, y]) => zoneAt(x, y, 2)); // water is sifted out where the ground is known
}
/** Trunks of the new trees: what stops a walker (never the crown). */
export const TRUNK11: Record<string, [number, number] | null> = { oak: [9, 5], maple: [7, 4], pine: [7, 4], birch: [4, 3], willow: [9, 5], cherry: [8, 4], fruit: [6, 4], ancient: [24, 9], sapling: [2, 2], dead: [9, 5], shrub: [16, 5], palm: [6, 4], hedge: [30, 7], log: [36, 6], stump: [14, 6] };
