// Round 14: the harbour town under the lighthouse (zone D), laid out by hand
// like the places of land12.ts: an upper terrace with the homes and the
// museum, one retaining wall with three flights, a lower street and square,
// and a stone quay about a boat basin. land12.ts takes these lists into its
// own, so the map, the walkers, the painter and the walls agree.
import { rnd } from './play/flora';
import type { Mat, Spot, Steps } from './ground12';
import type { Building, Ferry, Grid } from './world';

type P2 = [number, number];
type W = { n?: string; kind?: string; k: Mat; w: number; pts: P2[]; rough?: number };
type T = [number, number, string, number];
export const AREA14 = [{ id: 'D', x0: 4860, y0: 1050, x1: 6056, y1: 2072, rim: 20 }];

/** Three flights from the upper terrace (level 2) to the harbour (level 1). */
export const STEPS14: Steps[] = [
  { x0: 4992, y0: 1412, x1: 5024, y1: 1444, way: 'y' }, { x0: 5380, y0: 1412, x1: 5444, y1: 1444, way: 'y' }, { x0: 5640, y0: 1412, x1: 5672, y1: 1444, way: 'y' },
];
/** Walls: the terrace's, then the quay's edges round the basin. */
export const WALL14: [number, number, number, number, number][] = [
  [4960, 1412, 5860, 1440, 1],
  // round 15: the basin has shoulders, and the east quay steps back to the
  // mole, so its edge is no longer one long rectangle
  [4996, 1852, 5320, 1880, 0], [5312, 1756, 5320, 1880, 0], [5312, 1756, 5372, 1784, 0], [5364, 1720, 5372, 1784, 0], [5364, 1720, 5520, 1748, 0], [5512, 1720, 5520, 1828, 0], [5512, 1800, 5568, 1828, 0], [5560, 1800, 5568, 1896, 0], [5560, 1868, 5828, 1896, 0], [5820, 1828, 5828, 1896, 0], [5860, 1528, 5868, 1792, 0],
  [5828, 1828, 5948, 1856, 0], [5940, 1828, 5948, 2030, 0], [5868, 1784, 6000, 1792, 0], [5992, 1784, 6000, 2030, 0], [5940, 2004, 6000, 2030, 0],
];
export function regrade14(g: Grid) {
  const each = (x0: number, y0: number, x1: number, y1: number, f: (i: number, x: number, y: number) => void) => { for (let y = y0; y < y1; y += 4) for (let x = x0; x < x1; x += 4) f((y >> 2) * g.W + (x >> 2), x, y); };
  const wet = (i: number) => g.mat[i] <= 3 || g.mat[i] === 15 || g.mat[i] === 16;
  const set = (i: number, m: number, f: number, v: number) => { g.mat[i] = m; g.flag[i] = f; g.val[i] = v; };
  // below the falls: planks left lying along the brook by the old line of the path
  each(3352, 1420, 3392, 1530, (i) => { if (g.mat[i] === 15 && g.flag[i] & 16) set(i, 15, 128, g.val[i]); });
  // the upper terrace: the shore's own slope below it, then level ground
  each(4860, 1060, 5740, 1412, (i, x) => { if (wet(i)) return; const l = g.flag[i] & 7; if (g.mat[i] <= 6 && l === 0) return; const up = l > 0 || (g.flag[i] & 96) > 0; set(i, 7, up ? 2 : 1, up ? 93 : 60); void x; });
  each(5740, 1368, 5960, 1420, (i) => { if (g.flag[i] & 96 && !(g.flag[i] & 8)) set(i, 7, 2, 90); });
  // the lower town: one level down to the quay
  each(4960, 1440, 5860, 1720, (i, x) => { if (!wet(i) && g.mat[i] > 6) set(i, 7, 1, Math.round(60 + 26 * Math.max(0, 1 - (x - 4960) / 120))); });
  // made ground: the west quay, its back, the east quay, the mole
  const quay = (x0: number, y0: number, x1: number, y1: number) => each(x0, y0, x1, y1, (i) => set(i, 7, 1, 60));
  quay(4996, 1680, 5320, 1852); quay(5312, 1640, 5568, 1720); quay(5560, 1528, 5860, 1828); quay(5560, 1828, 5820, 1868); quay(5860, 1792, 5992, 1828); quay(5948, 1792, 5992, 2008);
  // the basin, dug to the foot of the quay
  each(5320, 1748, 5560, 1900, (i) => { if (!wet(i)) set(i, 1, 128, 60); }); quay(5312, 1700, 5364, 1756); quay(5520, 1700, 5568, 1800);
  // deep water stands against made walls: no beach, no surf line there
  each(5160, 1748, 6040, 2030, (i, x, y) => { if (!wet(i) && g.mat[i] <= 6) set(i, 1, 128, 60); if (!wet(i)) return; const v = Math.round(58 * Math.min(1, (x - 5160) / 160) * Math.min(1, Math.max(0, (2030 - y) / 110))); if (g.val[i] < v) { g.val[i] = v; if (g.mat[i] > 1) g.mat[i] = 1; } });
  for (const [x0, y0, x1, y1, lv] of WALL14) each(x0, y0, x1, y1, (i) => set(i, 27, 32 | 128 | lv, 40));
  for (const s of STEPS14) each(s.x0, s.y0, s.x1, s.y1, (i, _x, y) => set(i, 7, 8 | (y < (s.y0 + s.y1) / 2 ? 2 : 1), 80));
}

export const WAYS14: W[] = [
  // the academy town: a ring lane for the two new homes in the west, walks to the shore's shops
  { n: '柳巷西环', kind: 'lane', k: 'sandy', w: 15, rough: 0.9, pts: [[2612, 3664], [2560, 3694], [2470, 3698], [2404, 3668], [2388, 3580], [2386, 3440], [2392, 3340], [2408, 3264], [2470, 3236], [2560, 3240], [2612, 3258]] },
  { k: 'flag', w: 12, rough: 0.6, pts: [[2325, 3410], [2350, 3420], [2386, 3422]] }, { k: 'flag', w: 12, rough: 0.6, pts: [[2326, 3576], [2352, 3584], [2388, 3584]] },
{ n: '花园小径', kind: 'alley', k: 'flag', w: 13, rough: 0.6, pts: [[3612, 3716], [3690, 3718], [3762, 3722], [3790, 3744], [3806, 3790]] }, { k: 'flag', w: 12, rough: 0.6, pts: [[3692, 3662], [3690, 3718], [3690, 3772]] }, { k: 'pave', w: 14, rough: 0.4, pts: [[3724, 3798], [3806, 3820]] },
  { n: '东岭山口—灯塔', k: 'sandy', w: 26, rough: 0.8, pts: [[4562.5, 2100], [4625, 1950], [4775, 1837.5], [4870, 1768], [4930, 1722], [4994, 1684]] },
  { n: '海港大街', kind: 'street', k: 'cobble', w: 28, rough: 0.4, pts: [[4990, 1686], [5060, 1674], [5200, 1670], [5410, 1670], [5570, 1670], [5660, 1676], [5752, 1688], [5840, 1690]] },
  { n: '船厂巷', kind: 'alley', k: 'gravel', w: 16, rough: 0.8, pts: [[5024, 1680], [5012, 1740], [5014, 1800], [5040, 1828]] }, { n: '鱼市巷', kind: 'alley', k: 'cobble', w: 20, rough: 0.4, pts: [[5166, 1672], [5166, 1750], [5168, 1830]] },
  { n: '东码头', kind: 'street', k: 'cobble', w: 24, rough: 0.4, pts: [[5600, 1674], [5598, 1760], [5604, 1846]] },
  { n: '灯塔路', kind: 'lane', k: 'sandy', w: 22, rough: 0.8, pts: [[5650, 1600], [5654, 1540], [5700, 1496], [5780, 1472], [5866, 1448], [5950, 1428], [6030, 1420], [6034, 1384], [6062, 1384]] },
  { n: '海堤步道', kind: 'street', k: 'pave', w: 20, rough: 0.4, pts: [[4974, 1392], [5100, 1390], [5400, 1390], [5740, 1391], [5800, 1400], [5870, 1412]] },
  { n: '海港大台阶', kind: 'street', k: 'cobble', w: 34, rough: 0.4, pts: [[5412, 1390], [5412, 1414]] }, { n: '广场北口', kind: 'street', k: 'cobble', w: 34, rough: 0.4, pts: [[5412, 1442], [5412, 1520]] },
  { n: '渔具巷', kind: 'alley', k: 'cobble', w: 16, rough: 0.4, pts: [[5008, 1390], [5008, 1500], [5012, 1590], [5022, 1676]] },
  { n: '客栈石阶', kind: 'alley', k: 'cobble', w: 16, rough: 0.4, pts: [[5656, 1390], [5656, 1538], [5654, 1610], [5648, 1674]] },
  { n: '海景坡', kind: 'lane', k: 'sandy', w: 16, rough: 0.8, pts: [[4902, 1198], [4960, 1216], [5030, 1222], [5160, 1226], [5300, 1230], [5430, 1236], [5545, 1240], [5640, 1254], [5692, 1264]] },
  { n: '渔民小径', kind: 'alley', k: 'sandy', w: 13, rough: 0.8, pts: [[4996, 1222], [4994, 1300], [4992, 1386]] }, { n: '花巷', kind: 'alley', k: 'flag', w: 13, rough: 0.6, pts: [[5231, 1228], [5232, 1300], [5232, 1386]] }, { n: '观海巷', kind: 'alley', k: 'sandy', w: 14, rough: 0.8, pts: [[5440, 1238], [5444, 1300], [5438, 1386]] },
];
export const SPOTS14: Spot[] = [
  // the public garden by the florist: four beds about a walk
  { k: 'bed', x: 3654, y: 3692, rx: 24, ry: 11, box: true, rough: 0.3 }, { k: 'bed', x: 3728, y: 3692, rx: 24, ry: 11, box: true, rough: 0.3 }, { k: 'bed', x: 3654, y: 3746, rx: 24, ry: 11, box: true, rough: 0.3 }, { k: 'bed', x: 3728, y: 3746, rx: 24, ry: 11, box: true, rough: 0.3 }, { k: 'flag', x: 3690, y: 3718, rx: 24, ry: 13, rough: 0.5 },
  // the square: a round of slabs in a ring of cobbles
  { k: 'cobble', x: 5412, y: 1576, rx: 96, ry: 64, rough: 0.4 }, { k: 'pave', x: 5412, y: 1580, rx: 62, ry: 40, rough: 0.3 },
  // the west quay: the yard's gravel, the market's cobbles, boards along the water
  { k: 'gravel', x: 5084, y: 1832, rx: 66, ry: 17, rough: 0.7 }, { k: 'earth', x: 5040, y: 1828, rx: 26, ry: 11, rough: 1 }, { k: 'cobble', x: 5236, y: 1824, rx: 78, ry: 18, box: true, rough: 0.4 }, { k: 'deck', x: 5158, y: 1845, rx: 162, ry: 8, box: true }, { k: 'deck', x: 5302, y: 1776, rx: 13, ry: 70, box: true },
  // the head of the basin: a promenade of boards with a stone shoulder at each end
  { k: 'cobble', x: 5440, y: 1688, rx: 128, ry: 8, box: true }, { k: 'deck', x: 5440, y: 1707, rx: 128, ry: 14, box: true }, { k: 'pave', x: 5339, y: 1736, rx: 26, ry: 22, box: true }, { k: 'pave', x: 5543, y: 1758, rx: 25, ry: 42, box: true },
  // the east quay: the café's flags, the restaurant's deck, the warehouse yard, boards by the water; grass between
  { k: 'flag', x: 5586, y: 1622, rx: 50, ry: 18, rough: 0.6 }, { k: 'deck', x: 5744, y: 1660, rx: 66, ry: 15, box: true }, { k: 'cobble', x: 5736, y: 1836, rx: 100, ry: 20, box: true, rough: 0.4 }, { k: 'deck', x: 5690, y: 1861, rx: 130, ry: 8, box: true }, { k: 'deck', x: 5847, y: 1710, rx: 13, ry: 112, box: true }, { k: 'gravel', x: 5676, y: 1726, rx: 24, ry: 12, rough: 0.8 },
  { k: 'pave', x: 5930, y: 1810, rx: 74, ry: 22, box: true }, { k: 'pave', x: 5970, y: 1904, rx: 30, ry: 116, box: true },
  { k: 'pave', x: 5110, y: 1376, rx: 40, ry: 10, box: true }, { k: 'pave', x: 5240, y: 1604, rx: 34, ry: 12, box: true }, { k: 'gravel', x: 5090, y: 1606, rx: 34, ry: 11, rough: 0.7 }, { k: 'gravel', x: 5570, y: 1376, rx: 44, ry: 9, rough: 0.6 },
  { k: 'earth', x: 4906, y: 1190, rx: 30, ry: 10, rough: 1 }, { k: 'earth', x: 5030, y: 1208, rx: 26, ry: 8, rough: 1 }, { k: 'bed', x: 5096, y: 1196, rx: 16, ry: 9, box: true, rough: 0.3 }, { k: 'bed', x: 5360, y: 1200, rx: 15, ry: 9, box: true, rough: 0.3 }, { k: 'bed', x: 4958, y: 1168, rx: 14, ry: 9, box: true, rough: 0.3 },
  { k: 'gravel', x: 5470, y: 1476, rx: 30, ry: 12, rough: 0.8 },
];
export const LUSH14: number[][] = [[5150, 1480, 90, 22], [5290, 1470, 50, 20], [5560, 1480, 50, 18], [5780, 1430, 60, 10], [5480, 1180, 30, 30], [4960, 1560, 26, 60], [5800, 1520, 50, 16], [5230, 1150, 26, 24], [5620, 1330, 20, 30], [4900, 1290, 20, 40], [5360, 1300, 30, 40]];

const tree = (x: number, y: number, k: string, v = 0): T => [x, y, '*' + k, v];
/** Company for a tree: low growth round a foot. */
const kin = (x: number, y: number, n: number, ks: string[]): T[] => Array.from({ length: n }, (_, i) => { const a = rnd(x, y, i + 3) * 6.28, q = 20 + rnd(y, x, i + 9) * 14; return tree(Math.round(x + Math.cos(a) * q), Math.round(y + Math.sin(a) * q * 0.55), ks[i % ks.length], Math.floor(rnd(x, i, 5) * 12)); });
export const SET14: T[] = [
  // the hill's foot in the west: pines in a stand, birches where it opens
  ...([[4884, 1088, 'pine'], [4926, 1080, 'pine'], [4870, 1130, 'pine'], [4970, 1098, 'birch'], [4990, 1108, 'birch'], [4876, 1250, 'pine'], [4890, 1284, 'oak'], [4872, 1410, 'pine'], [4900, 1446, 'pine'], [4934, 1470, 'maple'], [4920, 1536, 'pine'], [4946, 1590, 'oak'], [4900, 1620, 'pine'], [4930, 1656, 'birch'], [4884, 1690, 'birch'], [4890, 1822, 'oak'], [4930, 1790, 'maple'], [4964, 1850, 'oak'], [4912, 1880, 'willow'], [4956, 1766, 'birch']] as [number, number, string][]).flatMap(([x, y, k], i) => [tree(x, y, k, i % 12), ...kin(x, y, i % 3, ['shrub', 'fern', 'tuft'])]), tree(4958, 1452, 'shrub', 2), tree(4946, 1428, 'shrub', 0), tree(4952, 1408, 'oak', 4),
  // the shore above the homes: wind-bent pines in twos and threes
  ...([[5090, 1110, 'pine'], [5112, 1122, 'pine'], [5226, 1112, 'pine'], [5238, 1168, 'cherry'], [5372, 1176, 'oak'], [5450, 1192, 'pine'], [5470, 1204, 'pine'], [5486, 1186, 'pine'], [5616, 1196, 'pine'], [5634, 1210, 'birch'], [5770, 1250, 'pine'], [5792, 1262, 'pine'], [5830, 1300, 'pine'], [5880, 1290, 'oak'], [5760, 1330, 'birch'], [5920, 1350, 'pine'], [5730, 1210, 'pine']] as [number, number, string][]).flatMap(([x, y, k], i) => [tree(x, y, k, i % 12), ...kin(x, y, (i * 5) % 3, ['shrub', 'tuft', 'bloom'])]),
  // between the museum and the inn: garden trees
  tree(5262, 1330, 'cherry', 1), tree(5212, 1296, 'maple', 1), tree(5366, 1322, 'maple', 2), tree(5386, 1350, 'shrub', 1), tree(5470, 1340, 'oak', 2), tree(5486, 1366, 'shrub', 3), tree(5472, 1290, 'birch', 0), tree(5700, 1356, 'cherry', 2), tree(5722, 1364, 'shrub', 2), tree(4968, 1330, 'birch', 2),
  // under the wall: the slope garden
  tree(5072, 1492, 'maple', 0), tree(5130, 1480, 'shrub', 1), tree(5160, 1500, 'birch', 1), tree(5176, 1494, 'birch', 2), tree(5306, 1500, 'oak', 1), tree(5280, 1512, 'shrub', 0), tree(5346, 1476, 'bloom', 1), tree(5500, 1500, 'cherry', 0), tree(5524, 1486, 'shrub', 2), tree(5600, 1470, 'birch', 0), tree(5616, 1480, 'birch', 1), tree(5480, 1476, 'bloom', 2), tree(5106, 1478, 'bloom', 0),
  tree(5730, 1520, 'pine', 1), tree(5752, 1512, 'shrub', 1), tree(5806, 1510, 'pine', 2), tree(5836, 1498, 'pine', 0), tree(5150, 1640, 'cherry', 1), tree(5172, 1646, 'shrub', 0), tree(5304, 1640, 'maple', 2), tree(5058, 1640, 'bloom', 1), tree(5500, 1636, 'shrub', 2),
  tree(5322, 1580, 'cherry', 3), tree(5506, 1578, 'maple', 4), tree(5328, 1640, 'shrub', 2), tree(5516, 1606, 'shrub', 0),
  // dune grass behind the long beach
  ...[1760, 1794, 1830, 1874, 1902, 1948, 2010, 2064, 2110, 2146, 2204, 2240, 2296, 2330].map((x, i) => tree(x, 4134 - Math.round((x - 1760) * 0.045) + (i * 7) % 11, ['tuft', 'bloom', 'tuft', 'shrub'][i % 4], i % 4)),
  // round 15: green between the yards, where slabs were
  tree(5046, 1730, 'pine', 5), tree(5070, 1712, 'shrub', 1), tree(5104, 1722, 'larch', 1), tree(5132, 1716, 'tuft', 1), tree(5204, 1724, 'birch', 3), tree(5222, 1712, 'shrub', 3), tree(5268, 1720, 'pine', 8), tree(5284, 1708, 'bloom', 1), tree(5190, 1740, 'fern', 2),
  tree(5640, 1762, 'maple', 5), tree(5700, 1752, 'cherry', 4), tree(5722, 1738, 'shrub', 0), tree(5660, 1772, 'shrub', 2), tree(5640, 1786, 'bloom', 2), tree(5804, 1738, 'pine', 5), tree(5786, 1724, 'shrub', 1), tree(5816, 1748, 'tuft', 3), tree(5806, 1600, 'poplar', 1), tree(5812, 1624, 'shrub', 3), tree(5688, 1566, 'birch', 4), tree(5702, 1580, 'shrub', 1), tree(5782, 1554, 'larch', 0), tree(5744, 1552, 'cherry', 2), tree(5720, 1720, 'bloom', 0),
];
export const POST14 = [{ id: 'harbour', name: ['Harbor Town', '海港小镇'] as [string, string], x: 4958, y: 1720 }];
const row = (k: string, xs: number[], y: number): [string, number, number, number?][] => xs.map((x) => [k, x, y]);
export const YARD14: [string, number, number, number?][] = [
  // the public garden, the two homes' yards
  ...([[3642, 3694, 1], [3666, 3694, 2], [3716, 3694, 3], [3740, 3694, 4], [3642, 3748, 3], [3666, 3748, 4], [3716, 3748, 1], [3740, 3748, 2]] as [number, number, number][]).map(([x, y, v]) => ['flowerbed', x, y, v] as [string, number, number, number]), ['trellis', 3690, 3676, 2], ['bench', 3668, 3716], ['bench', 3712, 3716], ['lamppost', 3700, 3766], ['lamppost', 3768, 3712],
  ...row('picket', [2284, 2300, 2352, 2368], 3420), ['flowerbed', 2300, 3408, 2], ['trellis', 2280, 3390], ['bookcart', 2366, 3400], ...row('fence', [2288, 2304, 2356], 3588), ['flowerbed', 2352, 3572, 3], ['woodpile', 2294, 3566],
  // the sea wall's walk: lamps and seats that look over the roofs
  ...row('lamppost', [5060, 5180, 5290, 5366, 5458, 5630, 5720], 1404), ...row('bench', [5240, 5330, 5490, 5690, 5770], 1406), ['flowerbed', 5280, 1376], ['flowerbed', 5352, 1376, 2], ['flowerbed', 5462, 1378, 3], ['flowerbed', 5630, 1376, 1], ['signpost', 5806, 1420],
  // the square: lamps and seats round the fountain, trees outside the ring
  ['planter', 5336, 1536], ['planter', 5488, 1536, 3], ['bench', 5368, 1552], ['bench', 5456, 1552], ['bench', 5366, 1604], ['bench', 5458, 1604], ['lamppost', 5342, 1566], ['lamppost', 5482, 1566], ['lamppost', 5376, 1634], ['lamppost', 5448, 1634], ['noticeboard', 5324, 1622],
  ['lamppost', 5130, 1650], ['lamppost', 5010, 1650], ['lamppost', 5540, 1648], ['lamppost', 5200, 1692],
  // the west quay: the yard's timber, the market's catch
  ['woodpile', 5022, 1812], ['ropecoil', 5130, 1838], ['fishbasket', 5196, 1822], ['fishbasket', 5282, 1822], ['barrel', 5144, 1782], ['crates', 5148, 1800],
  ...row('bollard', [5046, 5180, 5300], 1849), ...row('bollard', [5400, 5480], 1716), ...row('bollard', [5590, 5670, 5740, 5806], 1865), ['bollard', 5340, 1752], ['bollard', 5544, 1796],
  ['bench', 5410, 1702], ['bench', 5474, 1702], ['lamppost', 5330, 1716], ['lamppost', 5554, 1716], ['lamppost', 5440, 1700],
  // the east quay: cargo by the warehouse, tables by the restaurant
  ['crates', 5842, 1786], ['crates', 5846, 1802], ['crates', 5680, 1826], ['barrel', 5696, 1828], ['ropecoil', 5796, 1860], ['trap', 5636, 1836], ['lamppost', 5626, 1836], ['lamppost', 5812, 1834], ['lamppost', 5576, 1730], ['signpost', 5614, 1862],
  ['cafetable', 5700, 1672], ['cafetable', 5788, 1674, 2], ['aboard', 5668, 1660], ['planter', 5826, 1650], ['planter', 5822, 1580, 2], ['cafetable', 5846, 1636, 2], ['cafetable', 5846, 1676], ['bench', 5662, 1744], ['flowerbed', 5700, 1700, 2], ['flowerbed', 5632, 1716], ['lamppost', 5840, 1730],
  ['lamppost', 5900, 1804], ['lamppost', 5956, 1870], ['bench', 5976, 1900], ['lamppost', 5984, 1950], ['bollard', 5956, 1910], ['bollard', 5956, 1946],
  // the homes' own yards
  ...row('picket', [5120, 5136, 5184, 5200], 1222), ...row('fence', [4934, 4950], 1206), ...row('fence', [5258, 5274, 5328, 5344], 1222), ...row('picket', [5500, 5516, 5574, 5590], 1234), ['trellis', 5098, 1186], ['trellis', 5362, 1190, 2], ['netrack', 4950, 1190], ['netrack', 5070, 1202], ['barrel', 5078, 1196], ['well', 5400, 1218], ['bench', 5646, 1240], ['woodpile', 5742, 1240], ['flowerbed', 5500, 1222, 2], ['flowerbed', 5596, 1224], ['lamppost', 5100, 1240], ['lamppost', 5250, 1244], ['lamppost', 5480, 1252], ['lamppost', 4976, 1232],
];
/** Front walls of what moved here from the academy's shore. */
export const FRONT14: Record<string, P2> = { B12: [5570, 1368], B13: [5744, 1636], B16: [5090, 1592], B17: [5240, 1806], B18: [5770, 1812], B19: [5240, 1590] };
const at = (id: string, name: string, x: number, y: number, w: number, d = 40): Building => ({ id, name, x, y, w, d, kind: 'r14', roof: null, face: 'S', refs: '', graybox: false });
export const BUILD14: Building[] = [
  at('A01', '学院餐厅', 3150, 3772, 88), at('A02', '书店', 3304, 3757, 58), at('A03', '家具店', 3552, 3734, 68), at('A04', '学院渡口', 3724, 3790, 36), at('H09', '柳巷·教师之家', 2330, 3396, 68), at('H10', '柳巷·职员家', 2336, 3560, 64),
  at('S01', '海洋博物馆', 5110, 1366, 150), at('S02', '船只维修工坊', 5080, 1806, 106), at('S03', '海边杂货店', 4926, 1368, 70), at('S04', '纪念品商店', 5310, 1368, 66), at('S05', '海边咖啡馆', 5584, 1590, 72),
  at('S11', '海景坡·渔家', 5300, 1206, 72), at('S12', '海景坡·渔民家', 4906, 1180, 48), at('S13', '海景坡·渔夫家', 5030, 1200, 56), at('S14', '海景坡·船长家', 5545, 1216, 68), at('S15', '海景坡·船匠家', 5692, 1238, 60), at('S16', '海景坡·研究员家', 5160, 1202, 70),
  at('S20', '防波堤灯', 5962, 1996, 20, 2),
];
export const FERRY14: Ferry[] = [{ a: [3521, 3900], b: [5620, 1880], name: '学院港—海港小镇', quayB: [5630, 1868, 's', 92, 1] }];
/** The fishers' pier, and where their boats lie. */
export const JETTIES14: [number, number, 's' | 'e' | 'w', number, number][] = [[5120, 1852, 's', 96, 1], [5442, 1720, 's', 88, 1]];
/** What lies at the quay and in the basin. */
export const BOATS14: [number, number, number, ('fishing' | 'trawler' | 'sail' | 'skiff' | 'rowboat')?][] = [[5230, 1920, 1], [5404, 1786, 1, 'sail'], [5480, 1792, -1, 'skiff'], [5424, 1874, 1, 'trawler'], [5520, 1884, -1], [5890, 1900, -1, 'sail'], [5700, 1934, 1, 'trawler'], [5900, 1690, 1, 'skiff']];
/** The working harbour's own things (play/quayside.ts). */
export const THINGS14: [string, number, number][] = [
  ['rose', 5412, 1584], ['mast', 5412, 1584], ['slip', 5070, 1834], ['crane', 5152, 1850], ['netframe', 5296, 1760], ['netframe', 5296, 1800], ['pots', 5262, 1850], ['handcart', 5206, 1842],
  ['fishstall', 5344, 1690], ['shellstall', 5522, 1690], ['bunting', 5440, 1690], ['lifering', 5364, 1712], ['lifering', 5572, 1860], ['gull', 5341, 1743], ['gull', 5671, 1856], ['gull', 5181, 1840], ['gull', 5957, 1901],
  ['anchor', 5676, 1730], ['crane', 5652, 1862], ['pots', 5724, 1862], ['netframe', 5650, 1808], ['handcart', 5640, 1688],
  // the fishing village, and the long beach of the south shore
  ['netframe', 4214, 3916], ['upturned', 4298, 3934], ['pots', 4456, 3936], ['gull', 4400, 3948], ['netframe', 4506, 3930],
  ['parasol', 1968, 4168], ['deckchair', 1948, 4176], ['deckchair', 1990, 4176], ['parasol', 2168, 4150], ['deckchair', 2188, 4158], ['upturned', 2076, 4152], ['netframe', 1846, 4174], ['campfire', 2262, 4128], ['log', 2262, 4146], ['gull', 2120, 4166], ['gull', 1906, 4186], ['lifering', 2042, 4148], ['drift', 1806, 4192],
  // rough stone against the swell, on the mole's sea side and at the quay's ends
...Array.from({ length: 17 }, (_, i): [string, number, number] => ['riprap' + ['', '1', '2'][(i * 5 + (i >> 1)) % 3], 5998 + [4, 13, 0, 9, 17, 6][i % 6], 1790 + i * 15]), ...[5938, 5968, 5992].map((x, i): [string, number, number] => ['riprap' + ['', '1', '2'][i], x, 2038 + (i % 2) * 7]), ['riprap', 5010, 1888], ['riprap2', 5040, 1896], ['riprap1', 5884, 1560], ['riprap2', 5880, 1536], ['riprap', 5886, 1770], ['dolphin', 5386, 1920], ['dolphin', 5572, 1930], ['dolphin', 5840, 1916],
];
