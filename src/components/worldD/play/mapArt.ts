// The island chart: the real terrain grid redrawn as an ink-and-wash map,
// 800 x 600, one pixel to eight of the world.
import { data, M, F, isFace, type Grid } from '../world';
export const FOG = { w: 40, h: 30 };
/** The squares of the island that can be walked in, islets too (flooded from every pier over the real ground, 160 px to a square; one bit a square, one row a word). */
const GROUND = '0000000000 0000000000 00067fc000 007e7fe000 60ff7ffc00 e1fffffe00 73ffffffc0 7ffffffffe 7fffffffff 7ffffffffe 3ffffffff8 3ffffffffc 3fffffff44 3ffffffe60 3ffffffe60 1ffffffff0 0ffffffff0 0ffffffff8 0ffffffff8 1ffffffffc 1ffffffffc 3ffffffff0 7ffffffff8 7dfffffff8 19fff9ffc0 19ff800000 003f0000c0 03dc0001c0 03c00001c0 0000000000'.split(' ').flatMap((r) => [...r].flatMap((h) => [8, 4, 2, 1].map((b) => !!(parseInt(h, 16) & b))));
const ALL = GROUND.filter(Boolean).length;
/** How much of the island has been seen: open water does not count. */
export const explored = (e: Record<string, unknown>) => { let n = 0; for (const k in e) { const [x, y] = k.split(',').map(Number); if (x >= 0 && y >= 0 && x < FOG.w && y < FOG.h && GROUND[y * FOG.w + x]) n++; } return n / ALL; };
/** The names of the lands. at: a name is written once any of these is walked. */
export const REGIONS: { zh: string; en: string; x: number; y: number; at: [number, number][] }[] = [
  { zh: '我的农场', en: 'Home Farm', x: 2850, y: 2800, at: [[2836, 2604]] }, { zh: '学院小镇', en: 'Academy Town', x: 3220, y: 3300, at: [[3240, 3600], [2900, 3600]] },
  { zh: '北部高山', en: 'North Peaks', x: 3560, y: 760, at: [[3300, 640], [3700, 800], [3040, 520]] }, { zh: '西部森林', en: 'West Forest', x: 1100, y: 1560, at: [[1350, 1812], [1100, 1700], [1720, 1900]] },
  { zh: '东南雨林', en: 'Rainforest', x: 5000, y: 3200, at: [[5225, 3475], [4700, 2700], [4900, 3000]] }, { zh: '灯塔荒原', en: 'Lighthouse Heath', x: 5120, y: 1240, at: [[5500, 1250], [5000, 1200]] },
  { zh: '海港小镇', en: 'Harbor Town', x: 5400, y: 1600, at: [[5440, 1690], [5200, 1500], [5620, 1870]] },
  { zh: '河东草原', en: 'East Meadow', x: 3960, y: 2360, at: [[3757, 2300], [3900, 2500]] }, { zh: '西南海岸', en: 'Southwest Coast', x: 1240, y: 3280, at: [[1837, 3932], [1300, 3400], [700, 3400]] },
];
const INK = [74, 48, 28];
const WASH: Partial<Record<number, number[]>> = { [M.deep]: [150, 186, 184], [M.sea]: [164, 198, 192], [M.shallow]: [184, 212, 200], [M.reef]: [172, 200, 184], [M.sand]: [240, 216, 156], [M.grass]: [186, 200, 122], [M.meadow]: [200, 208, 130], [M.jungle]: [112, 150, 96], [M.river]: [130, 176, 188], [M.lake]: [130, 176, 188] };
type Mark = { x: number; y: number; zh: string; en: string; icon?: string; big?: boolean; g: 'town' | 'farm' | 'nature' | 'travel' };
let marks: Mark[] | null = null;
export function mapMarks(): Mark[] {
  if (marks) return marks;
  const b = (id: string) => data.buildings.find((x) => x.id === id), m: Mark[] = [];
  const add = (id: string, zh: string, en: string, icon: string, g: Mark['g'], big = false) => { const x = b(id); if (x) m.push({ x: x.x, y: x.y, zh, en, icon, g, big }); };
  add('F01', '农舍', 'Farmhouse', 'heart', 'farm', true); add('F02', '温室', 'Greenhouse', 'tomato', 'farm'); add('F03', '谷仓', 'Barn', 'hay', 'farm'); add('F04', '鸡舍', 'Coop', 'egg', 'farm'); add('F06', '风车', 'Windmill', 'wheat', 'farm', true);
  add('B02', '数学学院', 'Math Academy', 'book', 'town', true); add('B03', '图书馆', 'Library', 'scroll', 'town'); add('B05', '杂货店', 'Store', 'coin', 'town'); add('B06', '面包店', 'Bakery', 'bread', 'town'); add('B13', '餐厅', 'Restaurant', 'soup', 'town'); add('B14', '铁匠铺', 'Smithy', 'hammer', 'town'); add('B12', '旅馆', 'Inn', 'moon', 'town'); add('B16', '渔具店', 'Tackle', 'rod', 'town'); add('B19', '港务小屋', 'Harbor', 'sardine', 'travel', true);
  // round 14: the college's own street, the harbour town, the west
  add('A01', '学院餐厅', 'Refectory', 'soup', 'town'); add('A02', '书店', 'Bookshop', 'scroll', 'town'); add('A03', '家具店', 'Furniture', 'wood', 'town'); add('A04', '学院渡口', 'College Pier', 'sardine', 'travel', true);
  add('S01', '海洋博物馆', 'Ocean Museum', 'trout', 'town', true); add('S02', '船只维修工坊', 'Boatyard', 'hammer', 'town'); add('S03', '海边杂货店', 'Seaside Store', 'coin', 'town'); add('S04', '纪念品商店', 'Souvenirs', 'star', 'town'); add('S05', '海边咖啡馆', 'Seaside Café', 'bread', 'town'); add('S20', '防波堤灯', 'Mole Light', 'sun', 'nature');
  add('W01', '天文观测站', 'Observatory', 'star', 'nature', true); add('W02', '大型植物园', 'Botanic Garden', 'tulip', 'nature', true); add('W03', '森林自然博物馆', 'Forest Museum', 'fiber', 'nature'); add('W04', '湖畔度假庄园', 'Lakeside Manor', 'moon', 'nature', true); add('W05', '磨坊面包工坊', 'Mill Bakery', 'bread', 'nature'); add('W06', '树屋', 'Tree House', 'wood', 'nature'); add('W07', '矿石研究所', 'Mineral Institute', 'pick', 'nature'); add('W08', '气象小站', 'Weather Station', 'drop', 'nature'); add('W09', '蜂蜜小屋', 'Honey House', 'tulip', 'nature'); add('W10', '船屋', 'Boathouse', 'rod', 'nature'); add('W13', '岬角小灯塔', 'Cape Light', 'sun', 'nature');
  add('F16', '北岭矿洞', 'Mine', 'pick', 'travel', true); add('F09', '灯塔', 'Lighthouse', 'sun', 'nature', true); add('F12', '古代遗迹', 'Ruins', 'stone', 'nature', true);
  const pl: [string, string, string?, boolean?][] = [['千年古树', 'The old tree', 'fiber', true], ['镜湖', 'Mirror Lake', 'trout', true], ['天池', 'Sky Pool', 'drop'], ['三叠瀑', 'Triple Falls', 'drop', true], ['翠瀑与翠潭', 'Jade Falls', 'drop'], ['长滩', 'Long Beach', 'sun', true], ['山顶观景台', 'Summit view', 'star', true], ['蘑菇林', 'Mushroom woods'], ['潮汐水池', 'Tide pools'], ['野花草甸', 'Flower meadow', 'tulip'], ['风筝坡', 'Kite hill'], ['茶园梯田', 'Tea terraces'], ['鹦鹉林', 'Parrot woods'], ['丛林河谷', 'Jungle valley', undefined, true]];
  for (const [zh, en, icon, big] of pl) { const p = data.places.find((q) => q.name === zh); if (p) m.push({ x: p.x, y: p.y, zh, en, icon, big, g: 'nature' }); }
  const isle: [string, string][] = [['龟岛', 'Turtle Isle'], ['湾心岛', 'Bay Isle'], ['星沙洲', 'Star Sand'], ['椰林岛', 'Coconut Isle'], ['雾岛', 'Mist Isle']];
  data.ferries.forEach((f, i) => { if (isle[i]) m.push({ x: f.b[0], y: f.b[1], zh: isle[i][0], en: isle[i][1], icon: 'rod', g: 'travel', big: true }); });
  return (marks = m);
}
export function paintMap(grid: Grid): HTMLCanvasElement {
  const W = 800, H = 600, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!, im = g.createImageData(W, H), h = (x: number, y: number) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const at = (x: number, y: number) => Math.min(grid.H - 1, Math.max(0, y * 2)) * grid.W + Math.min(grid.W - 1, Math.max(0, x * 2)), wet = (m: number) => m <= M.reef || m === M.river || m === M.lake;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = at(x, y), m = grid.mat[i], f = grid.flag[i];
    let col = WASH[m] ?? (m === M.jungle ? WASH[M.jungle]! : [178, 184, 128]);
    if (isFace(m)) col = [134, 108, 82]; else if (!wet(m) && m !== M.sand && !WASH[m]) { const lv = f & 7; col = lv >= 4 ? [214, 206, 186] : lv >= 2 ? [196, 190, 142] : [172, 184, 116]; }
    if (f & F.bridge) col = [150, 96, 52]; else if (f & F.stairs) col = [206, 180, 132];
    let k = 1;
    const w = wet(m) && !(f & F.bridge), e = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some((j) => wet(grid.mat[j]) !== wet(m));
    if (e && !w) { col = INK; }
    else if (w) { const near = [[4, 0], [-4, 0], [0, 4], [0, -4]].some(([a, b]) => !wet(grid.mat[at(x + a, y + b)])); if (near && (x + y) % 3 === 0) col = [120, 156, 158]; else if (m <= M.shallow && y % 14 === 0 && h(x >> 4, y) > 0.72 && (x >> 1) % 8 < 6) col = [128, 164, 164]; }
    k = 0.965 + h(x >> 1, y >> 1) * 0.07;
    const o = (y * W + x) * 4; im.data[o] = col[0] * k; im.data[o + 1] = col[1] * k; im.data[o + 2] = col[2] * k; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  // roads: a dotted ink line
  g.fillStyle = '#9a6a3a';
  data.roads.forEach((r: unknown) => { const pts = (Array.isArray(r) ? r : (r as { pts: [number, number][] }).pts) as [number, number][]; let d = 0; if (!Array.isArray(pts?.[0])) return; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay) / 8; for (let s = 0; s < l; s++, d++) if (d % 5 < 3) g.fillRect(Math.round(ax / 8 + ((bx - ax) / 8 / l) * s), Math.round(ay / 8 + ((by - ay) / 8 / l) * s), 2, 1); } });
  // trees and peaks as little signs
  const used = new Set<number>(), sign: [number, number, string][] = [];
  for (const tr of data.trees) { const X = Math.floor(tr[0] / 8), Y = Math.floor(tr[1] / 8), k = Math.floor(Y / 9) * 200 + Math.floor(X / 9); if (!used.has(k)) { used.add(k); sign.push([X, Y, tr[2]]); } }
  sign.sort((a, b) => a[1] - b[1]);
  for (const [x, y, k] of sign) {
    const pine = k === 'pine', palm = k === 'palm';
    g.fillStyle = '#4a301c'; g.fillRect(x, y - 2, 1, 3);
    if (pine) for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#3c6a4a' : '#2e5640'; g.fillRect(x - Math.floor(i / 2), y - 8 + i, 1 + 2 * Math.floor(i / 2), 1); }
    else { g.fillStyle = '#3c5a2c'; g.fillRect(x - 3, y - 6, 7, 4); g.fillRect(x - 2, y - 7, 5, 6); g.fillStyle = palm ? '#8cb060' : k === 'jungle' || k === 'dark' ? '#54864e' : '#7ca448'; g.fillRect(x - 2, y - 6, 4, 3); g.fillStyle = '#a8c868'; g.fillRect(x - 2, y - 6, 2, 1); }
  }
  for (const b of data.buildings) { const x = Math.round(b.x / 8), y = Math.round(b.y / 8), w = Math.max(6, Math.round(b.w / 9)); g.fillStyle = '#4a301c'; g.fillRect(x - w / 2 - 1, y - 7, w + 2, 9); g.fillStyle = '#f2dfb0'; g.fillRect(x - w / 2, y - 2, w, 3); g.fillStyle = b.id.startsWith('F') ? '#b8503a' : b.id.startsWith('B') ? '#5a7894' : '#a8744a'; g.fillRect(x - w / 2, y - 6, w, 4); g.fillStyle = 'rgba(255,240,200,.4)'; g.fillRect(x - w / 2, y - 6, w, 1); g.fillStyle = '#4a301c'; g.fillRect(x, y - 1, 1, 2); }
  // compass rose
  g.save(); g.translate(738, 60); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillStyle = i % 2 ? '#c89c5c' : '#7a4a28'; g.beginPath(); g.moveTo(0, i % 2 ? -14 : -26); g.lineTo(4, -4); g.lineTo(-4, -4); g.fill(); } g.fillStyle = '#f6e6bc'; g.fillRect(-3, -3, 6, 6); g.restore(); g.fillStyle = '#5a3620'; g.font = '14px serif'; g.fillText('N', 733, 28);
  return c;
}
