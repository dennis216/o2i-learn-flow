// Round 14, the west: six places to go to. On the headland the observatory
// and the weather mast; on the high ground the botanic garden and the tree
// house; by the lake a manor; under the cliff the old ring, a flower field,
// a mill bakery, bees and vines; at the cape two cabins and a small light;
// a camp by the old cabin; the mineral house before the mine. The land keeps
// its own shape and its own trees: only what stands in the way is cleared.
import { rnd } from './play/flora';
import type { Mat, Spot } from './ground12';
import type { Building } from './world';
type P2 = [number, number];
type W = { n?: string; kind?: string; k: Mat; w: number; pts: P2[]; rough?: number };
type T = [number, number, string, number];
export const AREA15 = [
  { id: 'E', x0: 1420, y0: 620, x1: 1980, y1: 1200, rim: 30 }, // the headland
  { id: 'F', x0: 560, y0: 1560, x1: 1330, y1: 2040, rim: 30 }, // the garden's high ground
  { id: 'G', x0: 880, y0: 2000, x1: 1480, y1: 2420, rim: 30 }, // the lake's west shore
  { id: 'H', x0: 1180, y0: 2940, x1: 2360, y1: 3800, rim: 30 }, // the south-west plain
  { id: 'I', x0: 110, y0: 3340, x1: 1010, y1: 3760, rim: 30 }, // the cape
  { id: 'J', x0: 600, y0: 2660, x1: 1060, y1: 3000, rim: 30 }, // the camp
  { id: 'L', x0: 150, y0: 790, x1: 420, y1: 1090, rim: 24 }, // the isle in the mist
  { id: 'K', x0: 2240, y0: 1080, x1: 2680, y1: 1480, rim: 30 }, // before the mine
];
const at = (id: string, name: string, x: number, y: number, w: number, d = 40): Building => ({ id, name, x, y, w, d, kind: 'r14', roof: null, face: 'S', refs: '', graybox: false });
export const BUILD15: Building[] = [
  at('W01', '天文观测站', 1664, 836, 150, 2), at('W08', '气象小站', 1548, 1010, 52),
  at('W02', '大型植物园', 796, 1796, 156), at('W06', '树屋', 1204, 1878, 44),
  at('W04', '湖畔度假庄园', 1156, 2226, 112), at('W10', '船屋', 1466, 2387, 52),
  at('W03', '森林自然博物馆', 2056, 2326, 128),
  at('W05', '磨坊面包工坊', 1996, 3322, 80), at('W09', '蜂蜜小屋', 1770, 3690, 56),
  at('W11', '度假木屋·蓝', 566, 3560, 52), at('W12', '度假木屋·红', 826, 3548, 56), at('W13', '岬角小灯塔', 212, 3580, 20, 2),
  at('W07', '矿石研究所', 2420, 1396, 90), at('X01', '瀑布旁的山洞', 3452, 1300, 56, 24), at('X02', '雨林里的山洞', 5424, 3052, 56, 24), at('X03', '海边的山洞', 5744, 3744, 56, 24), at('M01', '雾岛小屋', 232, 878, 60),
];
export const WAYS15: W[] = [
  // ---- the headland
  { n: '观星步道', kind: 'trail', k: 'sandy', w: 16, rough: 0.9, pts: [[1812, 1650], [1742, 1626], [1698, 1580], [1686, 1500], [1682, 1380], [1680, 1270], [1668, 1170], [1668, 1070], [1666, 960], [1664, 900], [1664, 850]] },
  { n: '气象小路', kind: 'lane', k: 'flag', w: 12, rough: 0.7, pts: [[1667, 1040], [1620, 1040], [1572, 1036], [1540, 1022]] },
  // ---- the high ground
  { n: '植物园路', kind: 'lane', k: 'sandy', w: 18, rough: 0.8, pts: [[1130, 1950], [1086, 1902], [1040, 1862], [980, 1842], [900, 1836], [796, 1834], [796, 1808]] },
  { n: '园中环路', kind: 'alley', k: 'flag', w: 12, rough: 0.6, pts: [[796, 1834], [796, 1930], [720, 1930], [690, 1900], [692, 1858], [740, 1836]] }, { k: 'flag', w: 12, rough: 0.6, pts: [[796, 1930], [872, 1930], [900, 1900], [900, 1838]] },
  { n: '树屋小径', kind: 'alley', k: 'earth', w: 11, rough: 1.1, pts: [[1104, 1922], [1150, 1908], [1196, 1894]] },
  // ---- the manor by the lake
  { n: '庄园林荫道', kind: 'lane', k: 'sandy', w: 18, rough: 0.7, pts: [[1150, 2004], [1196, 2040], [1262, 2084], [1300, 2140], [1300, 2200], [1262, 2250], [1156, 2256]] },
  { n: '庄园南路', kind: 'lane', k: 'sandy', w: 15, rough: 0.8, pts: [[1156, 2256], [1160, 2290], [1190, 2326], [1238, 2356]] }, { n: '湖岸栈道', kind: 'alley', k: 'flag', w: 12, rough: 0.7, pts: [[1300, 2180], [1344, 2180]] },
  // ---- the museum in the wood, the boat house
  { n: '森林博物馆路', kind: 'lane', k: 'earth', w: 16, rough: 0.9, pts: [[2056, 2342], [2056, 2392], [2070, 2440], [2092, 2500]] }, { k: 'earth', w: 13, rough: 1, pts: [[1466, 2400], [1500, 2412], [1548, 2388]] },
  // ---- the plain under the cliff
  { n: '西部步道', kind: 'trail', k: 'sandy', w: 18, rough: 0.9, pts: [[2250, 3802], [2190, 3726], [2120, 3610], [2056, 3490], [2016, 3400], [2010, 3352], [2060, 3300], [2096, 3214], [2100, 3140], [2100, 3040], [2104, 2940], [2150, 2860], [2190, 2820]] },
  { n: '蜂蜜小路', kind: 'lane', k: 'earth', w: 14, rough: 1, pts: [[2070, 3520], [2010, 3580], [1930, 3640], [1860, 3700], [1770, 3712]] },
  { n: '沙溪观鸟小径', kind: 'trail', k: 'earth', w: 12, rough: 1.1, pts: [[1930, 3640], [1890, 3596], [1866, 3552], [1842, 3506], [1780, 3480], [1690, 3470], [1600, 3474], [1500, 3486], [1420, 3540], [1340, 3640], [1250, 3672], [1196, 3680]] },
  { n: '石阵小径', kind: 'trail', k: 'earth', w: 13, rough: 1, pts: [[1090, 3240], [1180, 3232], [1290, 3196], [1400, 3190], [1470, 3206], [1530, 3206]] },
  // ---- the cape
  { n: '西南岬观景', kind: 'lane', k: 'sandy', w: 16, rough: 0.9, pts: [[1200, 3687.5], [1010, 3676], [826, 3666], [740, 3654], [668, 3622], [600, 3592], [566, 3576]] }, { k: 'earth', w: 12, rough: 1, pts: [[826, 3564], [828, 3610], [812, 3660]] },
  { n: '岬角海岸路', kind: 'trail', k: 'sandy', w: 13, rough: 1, pts: [[668, 3622], [650, 3540], [622, 3460], [584, 3404], [540, 3374], [450, 3390], [360, 3440], [290, 3510], [236, 3580], [214, 3596]] },
  // ---- the camp
  { n: '营地小路', kind: 'trail', k: 'earth', w: 13, rough: 1.1, pts: [[1086, 2700], [1010, 2760], [930, 2800], [852, 2834], [812, 2800], [812, 2784]] }, { k: 'earth', w: 12, rough: 1.1, pts: [[852, 2834], [800, 2880]] },
  // ---- the isle in the mist
  { n: '雾岛小径', kind: 'trail', k: 'earth', w: 13, rough: 1.1, pts: [[412.5, 1175], [372, 1096], [326, 1036], [276, 1000], [226, 968], [208, 930], [220, 898], [224, 890]] },
  // ---- before the mine
  { n: '矿石研究所路', kind: 'lane', k: 'gravel', w: 15, rough: 0.8, pts: [[2420, 1412], [2372, 1420], [2310, 1376], [2290, 1290], [2288, 1172]] }, { k: 'gravel', w: 15, rough: 0.8, pts: [[2310, 1376], [2292, 1440], [2260, 1500], [2256, 1640], [2214, 1900]] },
];
const box = (k: Mat, x: number, y: number, rx: number, ry: number, rough = 0.4): Spot => ({ k, x, y, rx, ry, box: true, rough }), oval = (k: Mat, x: number, y: number, rx: number, ry: number, rough = 0.8): Spot => ({ k, x, y, rx, ry, rough });
/** The flower field: five long rows, each its colour. [x0, x1, y, colour] */
const ROWS: [number, number, number, number][] = [[1916, 2076, 3048, 0], [1906, 2076, 3076, 1], [1900, 2072, 3104, 2], [1900, 2070, 3132, 3], [1904, 2066, 3160, 4], [2132, 2230, 3048, 4], [2132, 2246, 3076, 3], [2132, 2254, 3104, 2], [2130, 2250, 3132, 1], [2126, 2240, 3160, 0]];
export const SPOTS15: Spot[] = [
  oval('pave', 1664, 856, 74, 22, 0.4), oval('gravel', 1548, 1024, 34, 11), oval('gravel', 1602, 996, 22, 11),
  box('pave', 796, 1812, 74, 14), oval('flag', 796, 1930, 26, 14, 0.6), box('bed', 742, 1884, 32, 26, 0.3), box('bed', 850, 1884, 32, 26, 0.3), oval('earth', 1204, 1892, 30, 10, 1),
  oval('gravel', 1156, 2250, 62, 17, 0.6), box('bed', 1066, 2262, 24, 10, 0.3), box('bed', 1246, 2212, 18, 10, 0.3), oval('earth', 1466, 2398, 30, 9, 1),
  oval('earth', 2056, 2342, 52, 14, 0.9),
  box('pave', 1996, 3338, 50, 11), oval('earth', 1770, 3706, 34, 11, 1), oval('earth', 1704, 3730, 50, 24, 1),
  // the ring's floor: worn flags in the grass
  oval('flag', 1530, 3206, 56, 32, 1), box('earth', 1330, 3562, 96, 52, 0.5),
  oval('earth', 566, 3574, 32, 10, 1), oval('earth', 826, 3562, 32, 10, 1), oval('flag', 214, 3594, 24, 9, 0.8),
  ...ROWS.map(([a, b, y]) => box('bed', (a + b) / 2, y - 2, (b - a) / 2 - 2, 6, 0.5)),
  oval('earth', 822, 2888, 66, 30, 1), oval('gravel', 2420, 1412, 50, 12, 0.8),
];
export const LUSH15: number[][] = [[1470, 780, 30, 60], [1740, 900, 36, 24], [1590, 1100, 40, 30], [620, 1760, 40, 50], [960, 1720, 60, 40], [1020, 1980, 40, 20], [980, 2180, 50, 60], [1080, 2060, 60, 24], [1240, 2300, 30, 20], [1900, 3180, 30, 60], [2240, 3240, 50, 80], [2160, 3440, 60, 40], [1700, 3600, 30, 18], [1260, 3300, 60, 40], [1450, 3090, 60, 36], [700, 3480, 40, 40], [420, 3560, 40, 60], [900, 3700, 50, 20], [660, 2800, 30, 60], [980, 2900, 40, 40], [2540, 1300, 50, 40]];
const VINES: P2[] = [3524, 3564, 3604].flatMap((y) => [1262, 1296, 1364, 1398].map((x): P2 => [x, y]));
const clearings: [number, number, number, number][] = [
  [1664, 830, 118, 120], [1548, 1000, 66, 76], [1602, 990, 40, 30], [796, 1800, 130, 150], [796, 1900, 160, 60], [830, 1990, 120, 44], [1204, 1870, 44, 60], [1156, 2214, 106, 116], [1156, 2262, 120, 40], [1340, 2180, 60, 40], [1466, 2380, 56, 60], [2056, 2316, 96, 110], [2056, 2360, 80, 30],
  [1996, 3306, 84, 110], [1770, 3680, 66, 70], [1712, 3720, 50, 34], [1545, 3200, 150, 92], [1330, 3560, 124, 78], [2070, 3106, 210, 92], [566, 3548, 60, 80], [826, 3536, 60, 80], [214, 3570, 60, 90], [822, 2890, 120, 70], [812, 2760, 60, 60], [2420, 1382, 90, 90], [2288, 1150, 70, 60],
];
const seg = (x: number, y: number, pts: P2[]) => { let d = 1e9; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } return d; };
const way = (x: number, y: number) => Math.min(...WAYS15.map((w) => seg(x, y, w.pts) - w.w / 2));
/** May this thing of the old land stay? r: how wide it stands, h: how tall. */
export const stays15 = (x: number, y: number, r: number, h: number) => !clearings.some(([a, b, p, q]) => Math.abs(x - a) < p + r * 0.4 && y > b - q && y < b + q + h * 0.4) && way(x, y) > r && (h < 20 || [0.35, 0.65, 0.95, 1.25].every((q) => way(x, y - h * q) > r * 0.5));
const tree = (x: number, y: number, k: string, v = 0): T => [x, y, '*' + k, v];
const kin = (x: number, y: number, n: number, ks: string[]): T[] => Array.from({ length: n }, (_, i) => { const a = rnd(x, y, i + 3) * 6.28, q = 22 + rnd(y, x, i + 9) * 16; return tree(Math.round(x + Math.cos(a) * q), Math.round(y + Math.sin(a) * q * 0.55), ks[i % ks.length], Math.floor(rnd(x, i, 5) * 12)); });
const stand = (l: [number, number, string][], ks: string[], n = 2): T[] => l.flatMap(([x, y, k], i) => [tree(x, y, k, i), ...(i % 2 ? [] : kin(x, y, n, ks))]);
export const SET15: T[] = [
  // the headland: wind-bent pines on both sides of the dome, none before it
  ...stand([[1520, 760, 'pine'], [1540, 742, 'pine'], [1504, 870, 'pine'], [1520, 900, 'birch'], [1470, 1060, 'pine'], [1500, 1096, 'pine'], [1736, 980, 'birch'], [1756, 996, 'birch'], [1740, 1090, 'pine'], [1766, 1110, 'oak'], [1590, 1130, 'pine'], [1812, 860, 'maple']], ['shrub', 'bloom', 'fern']),
  // the garden: a pair of cherries, the entrance maples, bloom about the beds
  tree(690, 1826, 'cherry', 0), tree(906, 1822, 'cherry', 1), tree(664, 1884, 'maple', 1), tree(930, 1884, 'maple', 2), tree(690, 1950, 'bloom', 1), tree(740, 1952, 'shrub', 2), tree(850, 1954, 'bloom', 0), tree(906, 1946, 'shrub', 1), tree(650, 1930, 'birch', 0), tree(948, 1930, 'birch', 1),
  // the tree the house is in stands with others
  ...stand([[1152, 1856, 'oak'], [1258, 1874, 'oak'], [1240, 1830, 'maple']], ['fern', 'shrub'], 3),
  // the manor: an avenue, a garden, willows by the water
  tree(1168, 2050, 'birch', 0), tree(1226, 2030, 'birch', 1), tree(1240, 2110, 'birch', 2), tree(1296, 2066, 'birch', 3), tree(1332, 2126, 'willow', 0), tree(1326, 2234, 'willow', 1), tree(1040, 2236, 'cherry', 0), tree(1022, 2280, 'shrub', 2), tree(1086, 2290, 'bloom', 1), tree(1216, 2290, 'bloom', 2), tree(1262, 2286, 'maple', 1), tree(1052, 2146, 'oak', 1), tree(1246, 2162, 'maple', 0),
  // the museum: old pines behind, ferns before
  ...stand([[1966, 2300, 'pine'], [1988, 2262, 'pine'], [2140, 2290, 'pine'], [2126, 2254, 'oak'], [1974, 2352, 'maple']], ['fern', 'shrub'], 3),
  // the bakery, the bees, the field's one tree, the vines' ends
  tree(1932, 3300, 'fruit', 0), tree(2074, 3336, 'cherry', 2), tree(2090, 3372, 'shrub', 0), tree(1938, 3372, 'willow', 2), tree(1822, 3660, 'fruit', 1), tree(1696, 3668, 'birch', 0), tree(1680, 3680, 'birch', 1), tree(1836, 3734, 'bloom', 0), tree(2264, 3110, 'oak', 0), tree(2286, 3126, 'shrub', 1), tree(1220, 3520, 'oak', 2), tree(1446, 3590, 'maple', 1),
  // the ring: one old tree over it, low growth between the stones
  tree(1420, 3136, 'ancient', 1), tree(1660, 3250, 'shrub', 2), tree(1456, 3262, 'bloom', 2), tree(1626, 3140, 'birch', 2),
  // the cape's pines
  ...stand([[498, 3500, 'pine'], [480, 3530, 'pine'], [634, 3530, 'pine'], [760, 3500, 'pine'], [900, 3520, 'birch'], [914, 3536, 'birch'], [300, 3590, 'pine'], [286, 3640, 'pine'], [440, 3640, 'pine'], [420, 3670, 'pine'], [880, 3620, 'oak']], ['shrub', 'bloom'], 2),
  // the camp, the mineral house
  ...stand([[716, 2852, 'oak'], [930, 2874, 'pine'], [948, 2850, 'pine'], [700, 2920, 'pine']], ['fern', 'shrub'], 2), tree(2512, 1400, 'pine', 0), tree(2532, 1414, 'pine', 1), tree(2346, 1330, 'birch', 0), tree(2486, 1440, 'shrub', 2),
].filter(([x, y]) => way(x, y) > 6);
type Y = [string, number, number, number?];
const row = (k: string, xs: number[], y: number, v?: number): Y[] => xs.map((x) => [k, x, y, v] as Y), ring = (n: number, x: number, y: number, rx: number, ry: number, f: (i: number) => [string, number]): Y[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 - 1.571, [k, v] = f(i); return [k, Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), v] as Y; });
const lamps = (l: P2[]): Y[] => l.map(([x, y]) => ['lamppost', x, y, 2]);
/** Dark until the town has seen to them (works.ts, 'lamps'). */
export const TRAIL_LAMPS: [number, number][] = [[2168, 3724], [2092, 3600], [2034, 3486], [2082, 3288], [2118, 3180], [2084, 2990], [2124, 2880], [2000, 3570], [1900, 3650], [1804, 3726], [1120, 3230], [1300, 3180], [1430, 3176], [1010, 3660], [752, 3640], [600, 3400], [1700, 1590], [1700, 1440], [1698, 1290], [1684, 1050], [1030, 1846], [900, 1822], [1280, 2084], [1322, 2210]];
export const YARD15: Y[] = [
  // the headland: a lookout each side of the dome, the mast and its screen
  ['lookout', 1742, 872], ['bench', 1586, 872], ['mast', 1602, 1000], ['birdhouse', 1500, 1024], ['bench', 1716, 1046], ['signpost', 1684, 1120],
  // the garden: beds in rows by colour, benches, a sundial where the walks meet
  ...[1870, 1886, 1902].flatMap((y, i) => [...row('flowerrow', [742], y, i), ...row('flowerrow', [850], y, i + 2)]), ['sundial', 796, 1936], ['bench', 762, 1948], ['bench', 830, 1948], ['trellis', 710, 1846, 2], ['trellis', 884, 1846, 2], ['signpost', 934, 1852], ['wheelbarrow', 660, 1850],
  ['ladder', 1226, 1884], ['birdhouse', 1166, 1902, 1], ['basket', 1184, 1890],
  // the manor: beds, seats that face the lake, boats at its deck
  ...row('flowerbed', [1054, 1078], 2264, 1), ...row('flowerbed', [1246], 2214, 3), ['bench', 1112, 2268], ['bench', 1200, 2268], ['lamppost', 1098, 2250], ['lamppost', 1216, 2250], ['lamppost', 1316, 2150], ['bench', 1328, 2166], ['cafetable', 1374, 2184], ['picnic', 1080, 2318], ['fountain', 1156, 2306],
  // the boat house, the museum
  ['rowboat', 1424, 2398], ['ropecoil', 1492, 2394], ['noticeboard', 2010, 2348], ['bench', 2104, 2352], ['birdhouse', 2128, 2336], ['menhir', 1990, 2340],
  // the flower field, the bakery's tables, the picnic ground
  ...ROWS.flatMap(([a, b, y, v]) => Array.from({ length: Math.floor((b - a) / 34) }, (_, i): Y => ['flowerrow', a + 16 + i * 34, y, v])), ['bench', 2120, 3186], ['bench', 2082, 3020], ['basket', 1892, 3110], ['wheelbarrow', 2118, 3018],
  ['cafetable', 1950, 3350], ['cafetable', 2050, 3354, 2], ['signpost', 2034, 3398], ['picnic', 2130, 3414], ['picnic', 2176, 3440],
  // bees: seven hives, set out as the bees would
  ['beehive', 1682, 3708, 0], ['beehive', 1722, 3712, 1], ['beehive', 1668, 3736, 2], ['beehive', 1704, 3742, 3], ['beehive', 1738, 3744, 0], ['fence', 1680, 3766], ['fence', 1696, 3766], ['fence', 1728, 3766], ['fence', 1744, 3766],
  // the vines
  ...VINES.map(([x, y]): Y => ['trellis', x, y, 2]), ['barrel', 1236, 3604], ['barrel', 1230, 3594], ['basket', 1424, 3606], ['fence', 1258, 3626], ['fence', 1274, 3626], ['fence', 1386, 3626], ['fence', 1402, 3626],
  // the old ring: twelve stones, six of them signed, and a dial in the middle
  ...ring(12, 1530, 3206, 104, 60, (i) => (i % 2 ? ['menhir', i] : ['numstone', i / 2])).filter((q) => !(q[1] < 1460 && Math.abs(q[2] - 3206) < 16)), ['sundial', 1530, 3210],
  // the cape
  ['picnic', 640, 3590], ['bench', 520, 3578], ['woodpile', 604, 3564], ['campfire', 700, 3580], ['stool', 684, 3586], ['stool', 718, 3586], ['easel', 786, 3574], ['bench', 868, 3572], ['lookout', 176, 3600], ['bench', 252, 3612], ['ropecoil', 240, 3598], ['signpost', 690, 3646],
  // the camp's fire ring and logs (its tents go up with the island project)
  ['campfire', 822, 2892], ['bench', 822, 2866], ['woodpile', 884, 2902], ['signpost', 868, 2850], ['stool', 794, 2896], ['stool', 850, 2896],
  // the mineral house
  ['boulder', 2348, 1396], ['crates', 2482, 1414], ['toolrack', 2366, 1398], ['bench', 2456, 1426], ['lamppost', 2380, 1428],
  // lamps along the trail; they are lit once the town has seen to them
  ...lamps(TRAIL_LAMPS),
];
/** Tents, once the camp is put right. */
export const CAMP15: Y[] = [['tent', 760, 2874, 0], ['tent', 884, 2866, 1], ['tent', 772, 2924, 2]];
export const POST15 = ([['observatory', ['The observatory', '天文观测站'], 1700, 1130], ['garden', ['The botanic garden', '大型植物园'], 950, 1818], ['manor', ['The lakeside manor', '湖畔庄园'], 1236, 2262], ['bakery', ['The mill bakery', '磨坊面包工坊'], 2084, 3510], ['cape', ['The south-west cape', '西南岬角'], 950, 3690], ['mine', ['The north mine', '北岭矿洞'], 2336, 1448]] as [string, [string, string], number, number][]).map(([id, name, x, y]) => ({ id, name, x, y }));
