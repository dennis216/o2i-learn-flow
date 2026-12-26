// Round 12: the three sample places and the ground between them, laid out by
// hand: C the west wood, A the home farm, B the town with its west lane and
// its east bank. What a layout touches is moved together here: the records of
// the buildings (so their doors, walls, map marks and the residents' walks),
// the terraces of the town (walls and steps, straight and with one width),
// the ways, the trees' trunks. The rest of the island is untouched.
//
// Every way belongs to a class and ends at something:
//   town street   cobbles with a kerb   28   the square, the gate, the bridge
//   square        slabs                      the academy's court, the fountain
//   house lane    packed sand           19   the west lane, the park's walk
//   farm road     sand, two ruts        26   farm to wood, town and hills
//   farm path     earth                 14   a door to a road
//   wood path     earth                 18/12 the lake, the ruin, the cabin
//   front walk    step-stones           11   a gate to a door
import { BUILD16, FERRY16, WAYS16, YARD16, stays16 } from './land16';
import { rnd } from './play/flora';
import { kinOf } from './play/grove';
import type { Mat, Spot, Steps, Way, Zone } from './ground12';
import type { Grid, WorldData } from './world';
import { AREA14, BUILD14, FERRY14, FRONT14, LUSH14, POST14, regrade14, SET14, SPOTS14, STEPS14, THINGS14, WALL14, WAYS14, YARD14 } from './land14';
import { AREA15, BUILD15, LUSH15, POST15, SET15, SPOTS15, stays15, WAYS15, YARD15 } from './land15';

type P2 = [number, number];
const Z = (id: string, x0: number, y0: number, x1: number, y1: number, rim = 56) => ({ id, x0, y0, x1, y1, rim });
const AREA = [Z('A', 2400, 2330, 3300, 3060), Z('B', 2230, 3060, 3990, 3850), Z('C', 1380, 2040, 2400, 2760), ...AREA14, ...AREA15];
export const zoneAt = (x: number, y: number, m = 0) => AREA.find((z) => x >= z.x0 + m && x < z.x1 - m && y >= z.y0 + m && y < z.y1 - m);

// ------------------------------------------------------- the town's ground
/** Steps between the terraces, and the retaining walls between them. */
export const STEPS: Steps[] = [
  { x0: 2904, y0: 3424, x1: 2964, y1: 3456, way: 'y' }, // the workshops' steps
  { x0: 3236, y0: 3508, x1: 3316, y1: 3544, way: 'y' }, // the academy's grand steps
  { x0: 3044, y0: 3752, x1: 3072, y1: 3784, way: 'y' }, { x0: 3366, y0: 3724, x1: 3402, y1: 3756, way: 'y' }, // down to the shore walk
  { x0: 2788, y0: 3700, x1: 2816, y1: 3728, way: 'x' }, // the west gate
  { x0: 3500, y0: 3352, x1: 3524, y1: 3378, way: 'x' }, // from the footbridge up into the park
  { x0: 3622, y0: 3536, x1: 3662, y1: 3564, way: 'y' }, // the park's steps
  ...STEPS14,
];
const WALL: [number, number, number, number, number][] = [ // x0,y0,x1,y1, the level at its foot
  [2808, 3424, 3064, 3448, 2], [3056, 3424, 3064, 3492, 2], [3064, 3464, 3236, 3492, 2], [3228, 3464, 3236, 3536, 2], [3236, 3508, 3440, 3536, 2],
  [2800, 3240, 2808, 3780, 1], [2808, 3752, 3084, 3780, 1], [3076, 3724, 3084, 3780, 1], [3084, 3724, 3436, 3752, 1],
  [3516, 3536, 3760, 3560, 1], [3508, 3304, 3516, 3560, 1], [3752, 3330, 3760, 3560, 1],
];
/** Straighten the town's terraces: levels, walls and steps on the 4 px grid. */
export function regrade(g: Grid) {
  const box = (x0: number, y0: number, x1: number, y1: number, f: (i: number, y: number, x: number) => void) => { for (let y = y0; y < y1; y += 4) for (let x = x0; x < x1; x += 4) { const i = (y >> 2) * g.W + (x >> 2), m = g.mat[i]; if (m === 15 || m === 16 || m <= 6 || g.flag[i] & 16) continue; f(i, y, x); } };
  const flat = (x0: number, y0: number, x1: number, y1: number, lv: number, v: number) => box(x0, y0, x1, y1, (i) => { g.mat[i] = 7; g.flag[i] = lv; g.val[i] = v; });
  flat(2808, 3300, 3064, 3424, 3, 133); flat(3064, 3300, 3236, 3464, 3, 133); flat(3236, 3300, 3440, 3508, 3, 133); flat(2808, 3240, 2830, 3300, 3, 133);
  flat(2808, 3448, 3056, 3752, 2, 93); flat(3056, 3492, 3228, 3724, 2, 93); flat(3056, 3700, 3084, 3752, 2, 93); flat(3228, 3536, 3428, 3724, 2, 93);
  flat(3020, 3204, 3180, 3260, 3, 133);
  flat(2768, 3240, 2800, 3790, 1, 62); flat(2808, 3780, 3084, 3796, 1, 54); flat(3076, 3752, 3428, 3780, 1, 54);
  flat(3472, 3290, 3508, 3560, 1, 58); flat(3516, 3316, 3752, 3536, 2, 94); box(3516, 3300, 3540, 3316, (i) => { g.mat[i] = 7; g.flag[i] = 64 | 2; g.val[i] = 94; }); flat(3508, 3560, 3770, 3700, 1, 54); flat(3760, 3330, 3784, 3560, 1, 60);
  box(3020, 3200, 3200, 3270, (i) => { if (g.mat[i] === 12) g.mat[i] = 7; });
  for (const [x0, y0, x1, y1, lv] of WALL) box(x0, y0, x1, y1, (i) => { g.mat[i] = 27; g.flag[i] = 32 | 128 | lv; });
  // the lighthouse's landing: a flight cut in the cliff, down to the ferry
  for (let y = 1488; y < 1532; y += 4) for (let x = 5960; x < 5992; x += 4) { const i = (y >> 2) * g.W + (x >> 2); g.mat[i] = y < 1524 ? 7 : 6; g.flag[i] = y < 1524 ? 8 | (y < 1508 ? 1 : 0) : 0; }
  for (const s of STEPS.slice(0, 7)) { const mid = s.way === 'y' ? (s.y0 + s.y1) / 2 : (s.x0 + s.x1) / 2, hi = s === STEPS[0] || s === STEPS[1] ? 3 : 2; box(s.x0, s.y0, s.x1, s.y1, (i, y, x) => { const up = s.way === 'y' ? y < mid : x >= mid; g.mat[i] = 7; g.flag[i] = 8 | (up ? hi : hi - 1); }); }
  regrade14(g);
  // the manor's landing on the lake: the round-the-lake boardwalk comes ashore on a proper deck, big enough for a table
  const plank = (x0: number, y0: number, x1: number, y1: number) => { for (let y = y0; y < y1; y += 4) for (let x = x0; x < x1; x += 4) { const i = (y >> 2) * g.W + (x >> 2); if (g.mat[i] === 15 || g.mat[i] === 16) g.flag[i] = 16 | 1; } };
  plank(1348, 2124, 1376, 2164); plank(1336, 2160, 1396, 2196);
}
const WALLS = [...WALL, ...WALL14];
const inBox = (x: number, y: number, b: number[]) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3];
export const isWall = (x: number, y: number) => WALLS.some((b) => inBox(x, y, b)) && !STEPS.some((s) => x >= s.x0 && x < s.x1 && y >= s.y0 && y < s.y1);

// ------------------------------------------------------------- the ways
type W = { n?: string; kind?: string; k: Mat; w: number; pts: P2[]; rough?: number; replace?: string };
/** n: a road the map knows by this name (kept, given these points). */
const WAYS: W[] = [
  ...WAYS14, ...WAYS15, // round 14
  // ---- the farm's roads
  { n: '农场—西林', k: 'sandy', w: 26, rough: 0.8, pts: [[2836, 2604], [2760, 2602], [2680, 2607], [2600, 2606], [2520, 2611], [2440, 2606], [2380, 2596], [2290, 2572], [2210, 2546], [2130, 2516]] },
  { n: '农场—东路', k: 'sandy', w: 26, rough: 0.8, pts: [[2836, 2604], [2920, 2602], [3000, 2603], [3086, 2602], [3150, 2604], [3210, 2611], [3256, 2623], [3282, 2620], [3420, 2590], [3593.8, 2554.8], [3757.3, 2644.2], [4224.3, 2525.8], [4375, 2450], [4562.5, 2100]] },
  { n: '农场—北麓', k: 'sandy', w: 22, rough: 0.8, pts: [[2908, 2602], [2910, 2560], [2912, 2520], [2914, 2470], [2915, 2380], [2920, 2320], [2982, 1790], [2985, 1760]] },
  { n: '农场—港镇', k: 'sandy', w: 26, rough: 0.8, pts: [[2836, 2604], [2866, 2630], [2888, 2664], [2894, 2720], [2894, 2820], [2886, 2900], [2886, 2990], [2912, 3060], [2932, 3110], [2934, 3196], [2930, 3240]] },
  // ---- its paths, each from a door
  { k: 'earth', w: 15, pts: [[2632, 2448], [2650, 2476], [2666, 2506], [2670, 2550], [2666, 2598]] }, { k: 'earth', w: 14, pts: [[2498, 2506], [2502, 2550], [2508, 2604]] }, { k: 'earth', w: 12, pts: [[2716, 2490], [2694, 2500], [2668, 2510]] },
  { k: 'flag', w: 17, rough: 0.5, pts: [[2806, 2520], [2807, 2545], [2812, 2570], [2815, 2592]] }, { k: 'flag', w: 12, rough: 0.6, pts: [[2964, 2462], [2962, 2492], [2956, 2522]] }, { k: 'flag', w: 12, rough: 0.6, pts: [[2952, 2566], [2952, 2592]] }, { k: 'earth', w: 13, pts: [[3060, 2576], [3061, 2594]] },
  { k: 'earth', w: 12, pts: [[2884, 2650], [2830, 2650], [2772, 2656], [2724, 2674]] }, { k: 'earth', w: 11, pts: [[2770, 2658], [2766, 2700], [2752, 2742]] }, { k: 'earth', w: 11, pts: [[2888, 2828], [2864, 2828], [2842, 2822]] }, { k: 'earth', w: 12, pts: [[2560, 2606], [2561, 2640], [2561, 2666]] },
  // ---- the wood: one clear way to the lake, one round by the ruin
  { n: '西林', k: 'earth', w: 19, rough: 1, pts: [[2134, 2516], [2060, 2500], [1980, 2484], [1900, 2480], [1850, 2476], [1790, 2442], [1748, 2396], [1712, 2338], [1692, 2286], [1674, 2240]] },
  { n: '镜湖环线', k: 'earth', w: 15, rough: 1, pts: [[1632, 2076], [1625, 2050], [1500, 2025], [1362.5, 2125]] },
  { n: '遗迹小径', kind: 'trail', k: 'earth', w: 13, rough: 1.1, pts: [[1764, 2414], [1700, 2428], [1636, 2456], [1578, 2492], [1540, 2520], [1500, 2560], [1470, 2640], [1452, 2780]] },
  { n: '湖边小径', kind: 'trail', k: 'earth', w: 12, rough: 1.1, pts: [[1702, 2318], [1650, 2352], [1600, 2366], [1562, 2368]] },
  // ---- the town: streets, courts, the shore walk
  { n: '柳巷（坡道）', k: 'cobble', w: 26, rough: 0.4, pts: [[2932, 3228], [2934, 3300], [2934, 3426]] }, { k: 'cobble', w: 26, rough: 0.4, pts: [[2934, 3454], [2938, 3520], [2950, 3612]] },
  { n: '工坊路', kind: 'street', k: 'cobble', w: 20, rough: 0.4, pts: [[2868, 3340], [2934, 3346], [3020, 3346], [3090, 3370], [3180, 3416]] },
  { n: '贝壳街', k: 'cobble', w: 30, rough: 0.4, pts: [[3220, 3616], [3120, 3614], [3020, 3614], [2920, 3616], [2856, 3622], [2826, 3654], [2820, 3714]] },
  { n: '西海岸路', k: 'sandy', w: 26, rough: 0.9, pts: [[2790, 3714], [2720, 3714], [2640, 3718], [2540, 3752], [2450, 3778], [2230, 3806]] },
  { n: '石桥街', k: 'cobble', w: 28, rough: 0.4, pts: [[3380, 3602], [3440, 3602], [3521, 3606], [3600, 3618], [3700, 3628], [3790, 3672], [3875, 3740], [3990, 3782]] },
  { n: '海滨步行街', k: 'pave', w: 22, rough: 0.4, pts: [[3058, 3784], [3076, 3794], [3150, 3788], [3300, 3772], [3442, 3766]] },
  { n: '码头', k: 'pave', w: 24, rough: 0.4, pts: [[3521, 3760], [3580, 3772], [3660, 3786], [3765, 3806]] },
  { n: '集市石阶', k: 'cobble', w: 20, rough: 0.4, pts: [[3372, 3640], [3380, 3690], [3384, 3726]] }, { n: '码头街', kind: 'street', k: 'cobble', w: 20, rough: 0.4, pts: [[3606, 3620], [3606, 3700], [3606, 3776]] },
  { n: '南货巷', kind: 'alley', k: 'cobble', w: 13, rough: 0.4, pts: [[2916, 3620], [2917, 3740]] }, { n: '客栈巷', kind: 'alley', k: 'cobble', w: 15, rough: 0.4, pts: [[3056, 3620], [3058, 3700], [3058, 3754]] }, { n: '城墙步道', kind: 'alley', k: 'cobble', w: 13, rough: 0.4, pts: [[2826, 3738], [2920, 3738], [3050, 3738]] },
  // ---- the park terrace: sand walks
  { n: '公园环路', k: 'sandy', w: 15, rough: 0.7, pts: [[3524, 3366], [3562, 3356], [3620, 3366], [3650, 3382], [3654, 3440], [3650, 3500], [3642, 3516], [3592, 3506], [3550, 3476], [3534, 3424], [3530, 3390]] }, { n: '公园下坡', k: 'cobble', w: 18, rough: 0.4, pts: [[3642, 3512], [3642, 3538]] }, { n: '公园街口', kind: 'street', k: 'cobble', w: 18, rough: 0.4, pts: [[3642, 3562], [3642, 3622]] },
  { n: '学院后巷—风车丘', k: 'sandy', w: 13, rough: 1, pts: [[3478, 3382], [3488, 3350], [3496, 3300], [3535, 3240], [3757.3, 2644.2]] }, { n: '公园西阶', kind: 'alley', k: 'cobble', w: 14, rough: 0.4, pts: [[3486, 3364], [3504, 3364], [3530, 3366]] },
  { n: '学院东侧小路', k: 'pave', w: 16, rough: 0.4, pts: [[3376, 3404], [3410, 3380], [3436, 3352]] },
  // ---- the west lane: a street of four gardens that face each other
  { n: '南草坡小路', k: 'sandy', w: 19, rough: 0.9, pts: [[2642, 3716], [2618, 3660], [2602, 3600], [2594, 3520], [2592, 3430], [2596, 3340], [2606, 3270], [2630, 3210], [2672, 3150], [2760, 3140], [2860, 3160], [2932, 3200]] },
  { n: '柳巷·送信人家', kind: 'lane', k: 'flag', w: 12, rough: 0.6, pts: [[2590, 3368], [2540, 3368], [2496, 3364], [2492, 3340]] }, { n: '柳巷·织衣人家', kind: 'lane', k: 'flag', w: 12, rough: 0.6, pts: [[2596, 3368], [2650, 3368], [2690, 3362], [2692, 3340]] },
  { n: '柳巷·木匠家', kind: 'lane', k: 'flag', w: 12, rough: 0.6, pts: [[2594, 3524], [2540, 3526], [2490, 3520], [2486, 3496]] }, { n: '柳巷·店主家', kind: 'lane', k: 'flag', w: 12, rough: 0.6, pts: [[2596, 3512], [2650, 3512], [2688, 3506], [2690, 3482]] },
  // front walks in the town
  { k: 'flag', w: 12, rough: 0.6, pts: [[3812, 3644], [3806, 3676]] }, { k: 'flag', w: 12, rough: 0.6, pts: [[3712, 3606], [3712, 3626]] }, { k: 'flag', w: 12, rough: 0.6, pts: [[3560, 3340], [3562, 3356]] }, { k: 'flag', w: 14, rough: 0.6, pts: [[2720, 3664], [2720, 3704]] }, 
];
const SPOTS: Spot[] = [
  ...SPOTS14, ...SPOTS15, // round 14
  // farm: the barn yard is one yard, not a patch at every door
  { k: 'earth', x: 2634, y: 2466, rx: 58, ry: 17, rough: 1 }, { k: 'earth', x: 2606, y: 2570, rx: 40, ry: 24, rough: 0.8 }, { k: 'earth', x: 2502, y: 2516, rx: 34, ry: 13, rough: 1 },
  { k: 'earth', x: 3074, y: 2476, rx: 46, ry: 14, rough: 1 }, { k: 'mud', x: 3036, y: 2550, rx: 17, ry: 9, rough: 0.8 },
  { k: 'flag', x: 2806, y: 2528, rx: 30, ry: 9, rough: 0.6 }, { k: 'flag', x: 2952, y: 2546, rx: 42, ry: 21, rough: 0.5 }, { k: 'flag', x: 2964, y: 2472, rx: 38, ry: 9, rough: 0.5 },
  { k: 'earth', x: 2930, y: 2640, rx: 22, ry: 9, rough: 1 }, { k: 'gravel', x: 2866, y: 2562, rx: 18, ry: 11, rough: 0.7 }, { k: 'gravel', x: 2718, y: 2676, rx: 17, ry: 9, rough: 0.7 },
  { k: 'bed', x: 2934, y: 2440, rx: 9, ry: 20, box: true, rough: 0.3 }, { k: 'bed', x: 3000, y: 2440, rx: 9, ry: 20, box: true, rough: 0.3 },
  // wood: a trodden place before the cabin, the ruin's floor, the lake's edge
  { k: 'earth', x: 1850, y: 2482, rx: 36, ry: 12, rough: 1.1 }, { k: 'flag', x: 1560, y: 2492, rx: 38, ry: 20, rough: 1 }, { k: 'deck', x: 1548, y: 2356, rx: 30, ry: 11, box: true },
  // town: two squares, and paving at the public doors
    // the academy's quad: walks round two lawns; the market place: cobbles about a paved round
  { k: 'pave', x: 3276, y: 3412, rx: 94, ry: 15, box: true }, { k: 'pave', x: 3276, y: 3452, rx: 27, ry: 56, box: true }, { k: 'pave', x: 3276, y: 3498, rx: 94, ry: 11, box: true }, { k: 'flag', x: 3190, y: 3456, rx: 9, ry: 34, box: true, rough: 0.5 }, { k: 'flag', x: 3362, y: 3456, rx: 9, ry: 34, box: true, rough: 0.5 },
  { k: 'cobble', x: 3312, y: 3596, rx: 108, ry: 58, box: true, rough: 0.5 }, { k: 'pave', x: 3298, y: 3598, rx: 54, ry: 34, rough: 0.3 },
  { k: 'pave', x: 2720, y: 3700, rx: 54, ry: 14, box: true }, { k: 'pave', x: 3126, y: 3450, rx: 46, ry: 12, box: true }, { k: 'pave', x: 3710, y: 3500, rx: 34, ry: 9, box: true }, { k: 'pave', x: 3404, y: 3476, rx: 30, ry: 11, box: true },
  { k: 'earth', x: 2868, y: 3332, rx: 48, ry: 13, rough: 0.9 }, { k: 'earth', x: 3020, y: 3334, rx: 50, ry: 11, rough: 0.9 }, { k: 'gravel', x: 3806, y: 3818, rx: 34, ry: 9, rough: 0.6 },
  { k: 'gravel', x: 2872, y: 3576, rx: 40, ry: 14, rough: 0.8 }, { k: 'sandy', x: 2520, y: 3640, rx: 34, ry: 15, rough: 1 }, { k: 'sandy', x: 3596, y: 3438, rx: 26, ry: 15, rough: 0.8 },
  // kitchen beds in the lane's gardens
  { k: 'bed', x: 2738, y: 3512, rx: 18, ry: 11, box: true, rough: 0.3 }, { k: 'bed', x: 2440, y: 3368, rx: 16, ry: 9, box: true, rough: 0.3 }, { k: 'bed', x: 3866, y: 3654, rx: 15, ry: 9, box: true, rough: 0.3 },
];
const LUSH: Spot[] = ([...LUSH14, ...LUSH15, [2700, 2574, 26, 10], [2760, 2424, 60, 22], [2470, 2440, 44, 50], [2640, 2850, 34, 44], [2854, 2880, 40, 30], [3260, 2760, 22, 160], [3060, 2972, 170, 24], [2420, 3300, 46, 40], [2770, 3400, 22, 110], [2430, 3560, 30, 60], [2850, 3500, 40, 24], [3130, 3400, 44, 14], [3740, 3440, 14, 80], [3880, 3600, 46, 40], [3462, 3180, 60, 50]] as number[][]).map(([x, y, rx, ry]) => ({ k: 'moss', x, y, rx, ry }));
/** The one great field, always clear for the hoe: the same grass as round it. */
export const FIELD12: [number, number, number, number] = [2928, 2656, 3216, 2944];
const touches = (z: { x0: number; y0: number; x1: number; y1: number }, x0: number, y0: number, x1: number, y1: number) => x1 > z.x0 - 30 && x0 < z.x1 + 30 && y1 > z.y0 - 30 && y0 < z.y1 + 30;
export const ZONES: Zone[] = AREA.map((z) => ({ ...z,
  ways: WAYS.filter((w) => touches(z, Math.min(...w.pts.map((p) => p[0])), Math.min(...w.pts.map((p) => p[1])), Math.max(...w.pts.map((p) => p[0])), Math.max(...w.pts.map((p) => p[1])))).map((w): Way => ({ k: w.k, w: w.w, pts: w.pts, rough: w.rough })),
  spots: SPOTS.filter((s) => touches(z, s.x - s.rx, s.y - s.ry, s.x + s.rx, s.y + s.ry)), lush: LUSH.filter((s) => touches(z, s.x - s.rx, s.y - s.ry, s.x + s.rx, s.y + s.ry)),
  wild: z.id === 'A',
  woods: z.id === 'C' ? [[1560, 2500, 104, 58, -0.95], [1856, 2500, 126, 64, -0.9]] : undefined,
}));

// ------------------------------------------------------------ the plants
type T = [number, number, string, number];
const SET: T[] = [
  ...SET14, ...SET15, // round 14
  // ---- the farm. The house: an oak behind, a cherry by the bench, beds
  [2872, 2486, '*oak', 1], [2882, 2578, '*cherry', 0], [2756, 2420, '*birch', 1], [2776, 2430, '*birch', 0], [2694, 2424, '*maple', 0], [2700, 2566, '*shrub', 0], [2718, 2572, '*bloom', 1], [2848, 2590, '*bloom', 0], [2742, 2588, '*bloom', 3],
  [2430, 2420, '*oak', 0], [2446, 2470, '*shrub', 2], [2452, 2590, '*maple', 2], [2436, 2560, '*shrub', 0], [3000, 2380, '*oak', 1], [3180, 2412, '*maple', 1], [3206, 2424, '*shrub', 1], [3246, 2470, '*birch', 2], [3254, 2560, '*shrub', 3],
  // the pond: a willow, an oak for shade, rushes by themselves
  [2670, 2884, '*willow', 0], [2850, 2776, '*birch', 0], [2816, 2898, '*oak', 0], [2660, 2756, '*shrub', 1], [2842, 2888, '*shrub', 2], [2694, 2726, '*bloom', 2], [2862, 2856, '*bloom', 0],
  // the field's far sides: a hedgerow with trees in it
  [3246, 2670, '*hedge', 0], [3248, 2730, '*oak', 2], [3250, 2790, '*hedge', 1], [3246, 2850, '*hedge', 2], [3244, 2920, '*maple', 0], [3200, 2972, '*hedge', 3], [3140, 2984, '*oak', 1], [3080, 2974, '*hedge', 0], [3020, 2980, '*birch', 1], [3002, 2990, '*birch', 0], [2944, 2976, '*hedge', 4],
  // the ground kept for later, in the south west, and the meadow to the town
  [2424, 2850, '*oak', 3], [2432, 2940, '*maple', 2], [2456, 2960, '*shrub', 1], [2640, 2970, '*oak', 1], [2662, 2984, '*sapling', 0], [2780, 2990, '*birch', 2], [2796, 3004, '*birch', 1], [2960, 3040, '*oak', 0], [3160, 3050, '*maple', 1], [3182, 3064, '*shrub', 2], [2540, 3040, '*oak', 2], [2520, 3056, '*shrub', 0],
  // ---- the town. North slope
  [2790, 3110, '*maple', 0], [2700, 3090, '*oak', 1], [3010, 3190, '*pine', 0], [3040, 3200, '*pine', 1], [3090, 3176, '*pine', 2], [2870, 3190, '*birch', 0], [3180, 3230, '*maple', 2], [3240, 3240, '*oak', 0], [3350, 3180, '*willow', 1], [3420, 3250, '*birch', 1],
  // the workshops' terrace: a garden between carpenter and academy
  [3128, 3324, '*cherry', 1], [3100, 3340, '*shrub', 2], [3158, 3350, '*bloom', 0], [2832, 3392, '*oak', 1], [2856, 3402, '*shrub', 0], [2990, 3400, '*bloom', 1],
  // the town green: one great tree, a birch or two, room to sit
  [2866, 3560, '*ancient', 0], [2990, 3500, '*maple', 1], [3022, 3566, '*shrub', 1], [2974, 3552, '*birch', 1], [3172, 3560, '*cherry', 4], [3178, 3596, '*bloom', 2], [2824, 3480, '*shrub', 2], [2900, 3490, '*bloom', 3], [3010, 3582, '*bloom', 1],
  // the squares: pairs of small trees, the market's shade
  [3190, 3384, '*sapling', 2], [3220, 3462, '*maple', 6], [3334, 3464, '*elm', 2], [3208, 3482, '*hedge', 1], [3344, 3482, '*hedge', 3], [3240, 3458, '*bloom', 1], [3312, 3458, '*bloom', 3], [3222, 3700, '*maple', 0], [3330, 3690, '*cherry', 2], [3236, 3708, '*shrub', 0], [3424, 3700, '*birch', 0], [3432, 3420, '*sapling', 0], [3432, 3540, '*shrub', 3],
  // the park, the east bank's gardens
  [3530, 3470, '*willow', 2], [3608, 3336, '*oak', 0], [3580, 3512, '*shrub', 0], [3672, 3452, '*cherry', 0], [3744, 3340, '*shrub', 1], [3540, 3408, '*shrub', 2], [3764, 3586, '*birch', 1], [3780, 3600, '*birch', 2], [3892, 3620, '*oak', 1], [3890, 3690, '*shrub', 2], [3740, 3650, '*bloom', 1], [3850, 3676, '*bloom', 2], [3900, 3520, '*oak', 2], [3860, 3460, '*maple', 0], [3820, 3480, '*shrub', 0], [3830, 3380, '*oak', 0], [3880, 3340, '*birch', 0], [3850, 3260, '*oak', 1], [3760, 3230, '*maple', 1], [3660, 3200, '*oak', 2], [3580, 3230, '*birch', 1], [3560, 3120, '*maple', 2], [3480, 3100, '*oak', 0], [3700, 3110, '*oak', 1], [3900, 3140, '*pine', 0], [3930, 3150, '*pine', 1], [3910, 3740, '*maple', 1],
  // ---- the lane. Each garden its own planting, hedges where they meet
  [2436, 3310, '*fruit', 0], [2430, 3344, '*fruit', 1], [2554, 3340, '*bloom', 0], [2540, 3300, '*birch', 0],
  [2750, 3300, '*cherry', 2], [2756, 3352, '*shrub', 2], [2640, 3300, '*shrub', 0], [2632, 3392, '*hedge', 0], [2662, 3392, '*hedge', 1], [2720, 3392, '*hedge', 2], [2750, 3392, '*hedge', 3],
  [2412, 3470, '*pine', 1], [2422, 3500, '*sapling', 3], [2540, 3446, '*maple', 0], [2556, 3470, '*shrub', 1],
  [2754, 3452, '*oak', 1], [2640, 3460, '*bloom', 2], [2636, 3480, '*bloom', 2],
  // the common at the lane's foot, the meadow beyond
  [2462, 3640, '*willow', 0], [2560, 3672, '*shrub', 0], [2480, 3676, '*bloom', 0], [2300, 3560, '*oak', 2], [2280, 3300, '*birch', 1], [2296, 3316, '*birch', 2], [2360, 3700, '*oak', 1], [2340, 3716, '*shrub', 2], [2380, 3180, '*maple', 2], [2480, 3150, '*oak', 3], [2300, 3120, '*pine', 0], [2280, 3650, '*bloom', 3], [2560, 3200, '*bloom', 0], [2740, 3230, '*bloom', 3], [2720, 3200, '*maple', 1], [2690, 3620, '*shrub', 1],
];
/** The coach posts: free rides between places once reached on foot. */
export const POSTS: { id: string; name: [string, string]; x: number; y: number; /** the step of the story that brings the coach here */ need?: string }[] = [
  { id: 'misty', name: ['Misty Cape', '雾岬'], x: 306, y: 3454, need: 'c3light' },
  ...POST14 as { id: string; name: [string, string]; x: number; y: number }[], ...POST15, // round 14
  { id: 'farm', name: ['The home farm', '农场'], x: 3040, y: 2624 }, { id: 'town', name: ['The town gate', '小镇西门'], x: 2742, y: 3738 }, { id: 'wood', name: ['The lake wood', '镜湖森林'], x: 1924, y: 2504 },
];
/** Fences, beds, seats, lamps. [kind, x, y, variant] */
const YARD: [string, number, number, number?][] = [
  ...YARD14, ...YARD15, // round 14
  // the postman: a white picket along the lane, flowers, a letter box
  ...[2504, 2520, 2536, 2552].map((x) => ['picket', x, 3390] as [string, number, number]), ...[2424, 2440, 2456, 2472, 2488].map((x) => ['picket', x, 3390] as [string, number, number]), ['mailbox', 2566, 3380], ['flowerbed', 2456, 3344], ['flowerbed', 2528, 3344, 2], ['bench', 2440, 3334],
  // the knitter: a clipped hedge, a chair in the sun, pots by the door
  ['pottedplant', 2670, 3342], ['pottedplant', 2716, 3342, 2], ['bench', 2738, 3344], ['flowerbed', 2660, 3380, 3], ['flowerbed', 2724, 3380], ['basket', 2752, 3346],
  // the carpenter: rails, timber, a saw-bench
  ...[2424, 2440, 2456].map((x) => ['fence', x, 3550] as [string, number, number]), ...[2512, 2528, 2544, 2560].map((x) => ['fence', x, 3550] as [string, number, number]), ['woodpile', 2434, 3514], ['woodpile', 2434, 3528], ['crates', 2456, 3530], ['toolrack', 2538, 3498], ['wheelbarrow', 2552, 3512],
  // the café keeper: a kitchen garden, beans, a table for two
  ['trellis', 2738, 3498, 2], ['cafetable', 2650, 3498], ['barrel', 2734, 3474], ['pottedplant', 2664, 3484, 2], ...[2640, 2656].map((x) => ['picket', x, 3540] as [string, number, number]), ...[2704, 2720, 2736, 2752].map((x) => ['picket', x, 3540] as [string, number, number]),
  // the lane's common: a well, seats
  ['well', 2520, 3634], ['bench', 2492, 3650], ['bench', 2550, 3644], ['lamppost', 2612, 3440], ['lamppost', 2616, 3576], ['lamppost', 2612, 3322], ['signpost', 2660, 3700],
  // the green under the great tree
  ['bench', 2838, 3584], ['bench', 2894, 3584], ['lamppost', 2920, 3560], ['lamppost', 2920, 3480], ['noticeboard', 2976, 3590], ['bench', 3030, 3580],
  // the academy's court: open in the middle, dressed at its sides
  ['lamppost', 3192, 3424], ['lamppost', 3360, 3424], ['bench', 3224, 3436], ['bench', 3328, 3436], ['lamppost', 3240, 3500], ['lamppost', 3312, 3500], ['flowerbed', 3224, 3478], ['flowerbed', 3328, 3478, 2], ['bookcart', 3340, 3496], 
  ['bookcart', 3090, 3454], ['bench', 3164, 3458],
  // the fountain square and its market, away from every door
  ['bench', 3262, 3640], ['bench', 3330, 3640], ['planter', 3240, 3556], ['planter', 3324, 3556], ['lamppost', 3240, 3600], ['lamppost', 3338, 3600], ['lamppost', 3240, 3650], ['lamppost', 3344, 3650], ['flowerbed', 3296, 3658],
  ['lamppost', 3040, 3638], ['lamppost', 3196, 3636], ['lamppost', 2844, 3600], ['bench', 3150, 3644], ['flowerbed', 3110, 3646], ['flowerbed', 3190, 3650, 2],
  // workshops
  ['bench', 3150, 3338], ['flowerbed', 2986, 3414, 3], ['gazebo', 2994, 3398], ['bench', 2966, 3408], ['crates', 3080, 3326], ['woodpile', 2952, 3328], ['lamppost', 2918, 3360], ['lamppost', 3062, 3380],
  // the park and the east bank
  ['bench', 3576, 3462], ['bench', 3622, 3462], ['lamppost', 3560, 3376], ['lamppost', 3668, 3506], ['lamppost', 3612, 3506], ['flowerbed', 3646, 3352], ['bench', 3676, 3410],
  ...[3682, 3698].map((x) => ['picket', x, 3616] as [string, number, number]), ...[3726, 3742].map((x) => ['picket', x, 3616] as [string, number, number]), ['pottedplant', 3690, 3608], ['flowerbed', 3738, 3606],
  ...[3782, 3798].map((x) => ['fence', x, 3664] as [string, number, number]), ...[3828, 3844].map((x) => ['fence', x, 3664] as [string, number, number]), ['barrel', 3780, 3648], ['netrack', 3866, 3634],
  ['lamppost', 3530, 3634], ['lamppost', 3680, 3650], ['lamppost', 3620, 3760], ['crates', 3520, 3744], ['fishbasket', 3530, 3752], ['fishbasket', 3600, 3742], ['ropecoil', 3628, 3764], ['bollard', 3560, 3780], ['bollard', 3620, 3794], 
  // the coach posts: a sign, a trough, a bale to sit on
  ...POSTS.flatMap((p) => [['signpost', p.x, p.y, 2], ['barrel', p.x + 22, p.y + 2], ['haybale', p.x - 22, p.y + 1]] as [string, number, number, number?][]),
  ['lamppost', 3036, 3796], ['lamppost', 3236, 3782], ['lamppost', 3410, 3778], ['bench', 3230, 3796],
  // the wood's few marks: the ruin, the lake's seat, the pavilion with the view
  ['menhir', 1526, 2482], ['menhir', 1548, 2470, 2], ['menhir', 1578, 2472], ['menhir', 1598, 2486, 2], ['boulder', 1594, 2506], ['boulder', 1522, 2504, 2], ['bench', 1538, 2352], ['lamppost', 1572, 2352], ['gazebo', 1744, 2268], ['signpost', 1772, 2430], ['signpost', 1698, 2330], ['woodpile', 1810, 2466], ['bench', 1884, 2470],
  // the farm's kept ground: four posts and a sign; the orchard's rail
  ['signpost', 2560, 2860], ['ropecoil', 2572, 2864],
  ...[2476, 2676].flatMap((x) => [2866, 2946].map((y) => ['fencepost', x, y] as [string, number, number])), ...[2576].flatMap((x) => [2866, 2946].map((y) => ['fencepost', x, y] as [string, number, number])),
];
/** Front walls' feet as the houses stand now; [x, y]. */
const FRONT: Record<string, P2> = {
  F22: [2716, 2478], H01: [2492, 3336], H02: [2692, 3336], H03: [2486, 3492], H05: [2690, 3478], MUS: [2720, 3661],
  B14: [2872, 3316], B15: [3020, 3321], B08: [3806, 3808], B03: [3126, 3440], B02: [3275, 3393], B10: [3404, 3466],
  B01: [3096, 3592], B04: [3219, 3598], B07: [3392, 3590], B09: [2872, 3722], B05: [2968, 3722], B12: [3150, 3770], B13: [3306, 3757], B21: [3428, 3762],
  H04: [3560, 3338], H07: [3690, 3352], B11: [3712, 3488], B06: [3562, 3602], B17: [3552, 3734], B16: [3660, 3730], H06: [3712, 3602], H08: [3816, 3640], B19: [3724, 3790], B18: [3836, 3803],
  ...FRONT14,
};
/** How far below its record a building's front wall is drawn (sprites.ts). */
const DROP: Record<string, number> = { B01: 7, B02: 18, B03: 11, B04: 2, B05: 20, B06: 12, B07: 19, B08: 9, B09: 8, B10: 6, B11: 6, B12: 4, B13: -1, B14: 15, B15: 16, B16: 4, B17: 12, B18: 23, B19: 5, B21: 9, H01: 9, H02: 10, H03: 5, H04: 8, H05: 8, H06: 11, H07: 4, H08: 5, MUS: -3 };
const inWood = (x: number, y: number) => { // the wood's weight: 0 meadow, 1 deep; two places open to the sky
  if (Math.hypot((x - 1560) / 92, (y - 2496) / 52) < 1 || Math.hypot((x - 1856) / 116, (y - 2492) / 56) < 1) return 0;
  return Math.min(1, Math.max(0, (2606 - y + (x < 1560 ? 30 : 0) - Math.max(0, x - 1780) * 0.5) / 230));
};
export const woodAt = (z: Zone, x: number, y: number) => (z.id === 'C' ? inWood(x, y) : 0);
const seg = (x: number, y: number, pts: P2[]) => { let d = 1e9; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } return d; };
const KIN: Record<string, string> = { oak: '*oak', pine: '*pine', shrub: '*shrub', maple: '*maple', birch: '*birch', fern: '*fern', willow: '*willow', dark: '*pine', mushroom: '*shroom', fruit: '*cherry', jbig: '*jungle', vine: '*liana', banana: '*banana', palm: '*palm' };
let done = false;
/** Put the samples into the world's records (once). */
export function layOut(data: WorldData) {
  if (done) return; done = true;
  data.buildings.push(...BUILD14, ...BUILD15, ...BUILD16); data.ferries.push(...FERRY14, ...FERRY16);
  data.trees = data.trees.filter((t) => stays16(t[0], t[1])); for (const pts of WAYS16) data.roads.push({ kind: 'trail', name: '', pts } as (typeof data.roads)[number]);
  for (const b of data.buildings) if (FRONT[b.id]) { b.x = FRONT[b.id][0]; b.y = FRONT[b.id][1] - (DROP[b.id] ?? 0); }
  // the ways the map and the walkers know: old ones take their new course
  const gone = new Set(['学院后巷', '学院大台阶', '学院西侧小路', '小巷', '柳塘小径', '东坡丘陵小径', '南坡果园小路', '卧牛石小路', '博物馆前']);
  data.roads = data.roads.filter((r) => !gone.has(r.name) && !(r.kind === 'alley' && zoneAt(r.pts[0][0], r.pts[0][1])));
  for (const w of WAYS) { if (!w.n) { data.roads.push({ kind: 'alley', name: '', pts: w.pts } as (typeof data.roads)[number]); continue; } const r = data.roads.find((q) => q.name === w.n); if (r) r.pts = w.n === '西海岸路' ? [...w.pts, ...r.pts.slice(-9).filter((p) => p[0] < 2200)] : w.pts; else data.roads.push({ kind: w.kind ?? 'lane', name: w.n, pts: w.pts } as (typeof data.roads)[number]); }
  // below the falls: the steps come down to the footbridge, and a trodden line goes on to the cave
  { const st = data.roads.find((r) => r.name.startsWith('瀑布旁石阶')), hid = data.roads.find((r) => r.name === '瀑布后'); if (st) st.pts = [[3336, 1356], [3352, 1326], [3340, 1276], [3312, 1180]]; if (hid) hid.pts = [[3250, 1487.5], [3312.5, 1437.5], [3336, 1356]]; data.roads.push({ kind: 'hidden', name: '', pts: [[3348, 1334], [3400, 1346], [3452, 1322]] } as (typeof data.roads)[number]); }
  data.roads.push({ kind: 'street', name: '学院大台阶', pts: [[3276, 3400], [3276, 3560]] } as (typeof data.roads)[number]);
  // the trees about the samples are of the new kind as well, so that no edge
  // of a sample shows as a change of drawing
  // (in the west the land keeps its own, bar what stands in the way)
  const west = (x: number, y: number) => AREA15.some((z) => x >= z.x0 && x < z.x1 && y >= z.y0 && y < z.y1) && !AREA.slice(0, 4).some((z) => x >= z.x0 && x < z.x1 && y >= z.y0 && y < z.y1), TALL = new Set(['bush', 'shrub', 'fern', 'mushroom']);
  data.trees = data.trees.filter(([x, y, k]) => (west(x, y) ? stays15(x, y, TALL.has(k) ? 8 : 18, TALL.has(k) ? 10 : 60) && !SET15.some((q) => Math.hypot(q[0] - x, q[1] - y) < 24) : !zoneAt(x, y, 6))).map((t) => (KIN[t[2]] ? ([t[0], t[1], '*' + kinOf(t[2] === 'dark' ? 'dark' : KIN[t[2]].slice(1), t[0], t[1]), Math.floor(rnd(t[0], t[1], 3) * 12)] as unknown as typeof t) : t)); data.trees.push(...(SET as unknown as typeof data.trees)); data.trees.push(...(wood(data) as unknown as typeof data.trees));
  const at: Record<string, P2> = { fountain: [3290, 3612], statue: [3276, 3462], bandstand: [3596, 3422], playground: [3708, 3398], anvil: [2912, 3336], timber: [3088, 3310] };
  data.props = data.props.filter((p) => (west(p.x, p.y) ? stays15(p.x, p.y, 10, 6) : !zoneAt(p.x, p.y, 4)) || at[p.k] || p.k === 'plot'); for (const p of data.props) if (at[p.k] && zoneAt(p.x, p.y, 4)) [p.x, p.y] = at[p.k];
  // two of the Mist Isle's stacks stood on its shore: they belong in the sea
  for (const p of data.props) if (p.k === 'seastack') [p.x, p.y] = p.x === 160 ? [58, 918] : p.x === 420 ? [226, 1120] : [p.x, p.y];
  for (const [x, y] of [[3256, 3676], [3296, 3682]]) data.props.push({ k: 'stall', x, y });
  for (const [k, x, y] of THINGS14) data.props.push({ k, x, y });
  for (const [k, x, y, v] of [...YARD, ...YARD16]) data.props.push({ k: '+' + k, x, y, h: v ?? 1 });
}
/** The wood, grown: big trees with company, young ones in the light at its
 * edge, a floor in clumps. Its ways stay in sight: no crown hangs over them. */
function wood(data: WorldData): T[] {
  const z = AREA[2], out: T[] = [], big = WAYS.filter((w) => w.k === 'earth' && w.pts[0][0] < 2200), open: P2[][] = [...big.map((w) => w.pts), WAYS.find((w) => w.n === '农场—西林')!.pts], far = (x: number, y: number) => Math.min(...open.map((p) => seg(x, y, p)));
  const hut = data.buildings.find((b) => b.id === 'F11')!, clear = (x: number, y: number) => (Math.abs(x - hut.x) < 76 && y > hut.y - 70 && y < hut.y + 130) || (Math.abs(x - 1744) < 44 && y > 2240 && y < 2360) || (Math.abs(x - 1550) < 56 && y > 2330 && y < 2440);
  const kindAt = (x: number, y: number, e: number, r: number) => { const g = rnd(Math.floor(x / 150), Math.floor(y / 110), 5); if (e < 0.4) return r < 0.42 ? 'birch' : r < 0.72 ? 'maple' : 'oak'; if (g < 0.36) return r < 0.88 ? 'pine' : 'birch'; if (g < 0.6) return r < 0.7 ? 'maple' : 'oak'; return r < 0.72 ? 'oak' : r < 0.9 ? 'maple' : 'pine'; };
  out.push([1486, 2456, '*ancient', 1], [1642, 2560, '*dead', 1]); // one old tree, by the ruin
  const near = (x: number, y: number, q: number) => out.some(([a, b, k]) => Math.hypot(a - x, (b - y) * 1.3) < q + (k === '*ancient' ? 40 : 0));
  for (let n = 0; n < 2400; n++) {
    const x = Math.round(z.x0 + 8 + rnd(n, 1, 7) * (z.x1 - z.x0 - 16)), y = Math.round(z.y0 + 8 + rnd(n, 2, 7) * (z.y1 - z.y0 - 16)), e = inWood(x, y); if (e <= 0.03 || clear(x, y)) continue;
    // the foot off the path, and the crown (which stands above the foot) too
    if (far(x, y) < 20 || far(x, y - 34) < 36 || far(x, y - 62) < 30) continue;
    const gap = 38 + (1 - e) * 44 + rnd(Math.floor(x / 90), Math.floor(y / 70), 9) * 30; if (rnd(n, 3, 7) > 0.3 + e * 0.7 || near(x, y, gap)) continue; const k = kinOf(kindAt(x, y, e, rnd(n, 4, 7)), x, y); out.push([x, y, '*' + k, Math.floor(rnd(n, 5, 7) * 12)]);
  }
  const N = out.length, low = (x: number, y: number, k: string, v: number) => { if (!clear(x, y) && far(x, y) > 14 && !out.some(([a, b], i) => Math.hypot(a - x, (b - y) * 1.3) < (i < N ? 11 : 12))) out.push([Math.round(x), Math.round(y), k, v]); };
  // under them, clumps: a shrub or a sapling with ferns about it, never single
  for (let n = 0; n < 78; n++) { const x = z.x0 + 20 + rnd(n, 21, 7) * (z.x1 - z.x0 - 40), y = z.y0 + 20 + rnd(n, 22, 7) * (z.y1 - z.y0 - 40), e = inWood(x, y), r = rnd(n, 23, 7); if (e < 0.05 && r > 0.3) continue; const edge = e < 0.4, lead = r < 0.45 ? '*shrub' : r < 0.8 ? '*sapling' : edge ? '*shrub' : '*log'; low(x, y, lead, Math.floor(r * 40)); const c = 2 + Math.floor(rnd(n, 24, 7) * 3); for (let k = 0; k < c; k++) { const a = rnd(n, k, 25) * 6.28, q = 17 + rnd(n, k, 26) * 12; low(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.6, edge ? (k ? '*tuft' : '*bloom') : k === 2 ? '*shroom' : '*fern', Math.floor(rnd(n, k, 27) * 12)); } }
  return out.filter(([x, y]) => zoneAt(x, y, 2));
}
/** Trunks of the new trees: what stops a walker (never the crown). */
export const TRUNK11: Record<string, [number, number] | null> = { oak: [9, 5], elm: [8, 5], poplar: [6, 4], hazel: [10, 4], larch: [6, 4], cedar: [10, 5], holly: [6, 4], maple: [7, 4], pine: [7, 4], birch: [4, 3], willow: [9, 5], cherry: [8, 4], fruit: [6, 4], ancient: [24, 9], sapling: [2, 2], dead: [9, 5], shrub: [16, 5], palm: [6, 4], jungle: [18, 7], liana: [7, 4], banana: [6, 3], hedge: [30, 7], log: [36, 6], stump: [14, 6] };
