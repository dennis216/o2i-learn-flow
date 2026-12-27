// Round 17: every crossing on the island, as built things. One table says
// where each bridge stands, which way it runs and what it is made of; the
// grid, the roads, the walkers, the painters and the map all read it.
//   timber  the farms: planks on beams and piles, a rail and posts
//   stone   the town: one arch over the water, parapets, end posts, lamps
//   log     the woods: whole logs, stumps, a pole or a rope to hold
//   rope    the valley and the rainforest: planks hung from two cables
//   board   lakes and marsh: a low walk on short piles
// A bridge stands square to the water: `axis` is the way one walks.
import type { Grid, Road, WorldData } from './world';
type P2 = [number, number];
export type Kind = 'timber' | 'stone' | 'log' | 'rope' | 'board';
export type Span = { id: string; kind: Kind; axis: 'x' | 'y'; /** its middle across the way */ c: number; w: number; a: number; b: number; /** an end that stands in the water */ end?: 'a' | 'b'; lamps?: boolean; /** a rope to hold instead of a pole */ rope?: boolean; name?: [string, string] };
const s = (id: string, kind: Kind, axis: 'x' | 'y', c: number, w: number, a: number, b: number, o: Partial<Span> = {}): Span => ({ id, kind, axis, c, w, a, b, ...o });
export const SPANS: Span[] = [
  s('summit', 'board', 'x', 1076, 20, 3312, 3352, { end: 'a' }),
  s('north', 'log', 'x', 1398, 20, 3301, 3353),
  s('north2', 'log', 'y', 3246, 20, 1620, 1664, { rope: true }),
  s('canyon', 'rope', 'x', 1776, 20, 3196, 3296, { name: ['Silver Creek suspension bridge', '银溪吊桥'] }),
  s('fallfoot', 'log', 'y', 3240, 22, 1900, 1964),
  s('eastwood', 'log', 'x', 1858, 20, 4735, 4765),
  s('westwood', 'log', 'y', 1700, 22, 1872, 1920, { rope: true }),
  s('lakehead', 'log', 'x', 2032, 22, 1492, 1549),
  s('lakedeck', 'board', 'x', 2178, 38, 1334, 1396, { end: 'b' }),
  s('lakewalk', 'board', 'y', 1660, 22, 2070, 2272),
  s('marsh1', 'board', 'y', 3850, 20, 2114, 2146),
  s('marsh2', 'board', 'y', 3422, 20, 2258, 2290),
  s('manor', 'log', 'y', 1248, 22, 2335, 2389, { rope: true }),
  s('ranch', 'timber', 'x', 2444, 25, 3240, 3297),
  s('farm', 'timber', 'x', 2616, 30, 3279, 3330, { name: ['Farm bridge', '农场木桥'] }),
  s('pondwalk', 'board', 'y', 2124, 20, 2520, 2612),
  s('jungle1', 'log', 'x', 2876, 22, 4740, 4782, { rope: true }),
  s('jungle2', 'rope', 'y', 4838, 20, 2966, 3018),
  s('jungle3', 'log', 'x', 3086, 22, 4939, 5001),
  s('mill', 'timber', 'x', 3120, 25, 3256, 3306),
  s('park', 'stone', 'x', 3364, 26, 3423, 3479, { name: ['Willow Bridge', '柳桥'] }),
  s('jungle4', 'log', 'x', 3484, 22, 4891, 4949, { rope: true }),
  s('meadow', 'log', 'y', 1866, 20, 3532, 3562),
  s('main', 'stone', 'x', 3606, 34, 3443, 3497, { lamps: true, name: ['Stone Bridge', '石桥'] }),
  s('mouth', 'stone', 'x', 3764, 26, 3454, 3510, { lamps: true, name: ['Harbour Bridge', '港口桥'] }),
  s('seawalk', 'board', 'x', 3976, 20, 4731, 4795),
  s('west', 'timber', 'x', 3866, 29, 1687, 1737),
];
/** Roads that ran down a stream's bed or stopped at its edge: their new course between two of their old points. */
const DETOUR: [name: string, from: P2, to: P2, via: P2[]][] = [
  ['峡谷谷底', [3238, 2000], [3250, 1488], [[3240, 1976], [3240, 1900], [3222, 1850], [3204, 1806], [3184, 1776], [3308, 1776], [3292, 1738], [3266, 1700], [3246, 1676], [3246, 1610], [3248, 1560]]],
  ['木屋—天池', [2975, 1175], [3050, 1100], [[3036, 1106]]], ['天池—观景台', [3050, 1100], [3031, 1000], [[3036, 1090]]],
  ['湿地栈道', [3420, 2280], [3500, 2210], [[3422, 2300], [3422, 2248]]], ['河湾休息处小路', [3222, 2620], [3360, 2380], [[3240, 2606], [3240, 2540], [3232, 2486], [3226, 2446], [3308, 2444]]],
  ['河湾休息处小路', [3360, 2380], [3420, 2290], [[3422, 2304]]], ['庄园南路', [1190, 2326], [1238, 2356], [[1244, 2326]]],
  ['雨林步道', [4724, 2813], [4842, 3003], [[4722, 2850], [4728, 2876], [4794, 2876], [4820, 2920], [4838, 2954], [4838, 3030]]], ['雨林步道', [4838, 3030], [4999, 3088], [[4866, 3058], [4904, 3078], [4927, 3086], [5013, 3086]]], ['雨林西缘', [4691, 3040], [4842, 3003], [[4790, 3040], [4838, 3034]]],
  ['遗迹—翠潭', [5123, 3450], [4961, 3416], [[5040, 3476], [4990, 3484]]], ['翠潭—渔村', [4961, 3416], [4844, 3492], [[4990, 3484], [4961, 3484], [4879, 3484]]],
  ['学院东侧小路', [3410, 3380], [3436, 3352], [[3411, 3364], [3491, 3364]]], ['海滨步行街', [3300, 3772], [3442, 3766], [[3380, 3768], [3442, 3764], [3522, 3764]]],
  ['镜湖环线', [1632, 2076], [1363, 2125], [[1660, 2058], [1625, 2044], [1561, 2032], [1480, 2032], [1440, 2046], [1396, 2068], [1354, 2094], [1328, 2130], [1318, 2164], [1322, 2178]]],
  ['西林', [1692, 2286], [1674, 2240], [[1662, 2284]]],
];
const near = (p: P2, q: P2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 9;
/** A way laid over the bridges it meets: it comes up to each square on, and leaves it so. */
export function overBridges(name: string, pts: P2[]): P2[] {
  let P = pts.slice();
  for (const [n, from, to, via] of DETOUR) if (n === name) {
    const i = P.findIndex((p) => near(p, from)), j = P.findIndex((p) => near(p, to)); if (i < 0 || j < 0) continue;
    if (i < j) P = [...P.slice(0, i + 1), ...via, ...P.slice(DEAD.has(n + to) ? j + 1 : j)]; else P = [...P.slice(0, DEAD.has(n + to) ? j : j + 1), ...via.slice().reverse(), ...P.slice(i)];
  }
  for (const b of SPANS) {
    if (b.end) continue;
    const e1: P2 = b.axis === 'x' ? [b.a - 12, b.c] : [b.c, b.a - 12], e2: P2 = b.axis === 'x' ? [b.b + 12, b.c] : [b.c, b.b + 12];
    if (P.some((p) => near(p, e1)) || P.some((p) => near(p, e2))) continue;
    const m = 14, [x0, y0, x1, y1] = b.axis === 'x' ? [b.a, b.c - b.w / 2 - m, b.b, b.c + b.w / 2 + m] : [b.c - b.w / 2 - m, b.a, b.c + b.w / 2 + m, b.b];
    // walk along it in short steps: where does it go in, where does it come out?
    let first = -1, last = -1, n = 0; const S: { p: P2; i: number }[] = [];
    for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], k = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 3)); for (let q = 0; q < k; q++, n++) { const p: P2 = [ax + ((bx - ax) * q) / k, ay + ((by - ay) * q) / k]; S.push({ p, i }); if (p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1) { if (first < 0) first = n; last = n; } } }
    if (first < 0) continue;
    const A = S[Math.max(0, first - 10)], B = S[Math.min(S.length - 1, last + 10)], t = b.axis === 'x' ? 0 : 1;
    if (Math.sign(A.p[t] - (b.a + b.b) / 2) === Math.sign(B.p[t] - (b.a + b.b) / 2)) continue; // passes by
    const [u, v] = A.p[t] < B.p[t] ? [e1, e2] : [e2, e1];
    P = [...P.slice(0, A.i), ...(first > 10 ? [A.p] : []), u, v, ...(last + 10 < S.length ? [B.p] : []), ...P.slice(B.i)];
  }
  return P;
}
/** Detours that take the place of the road's old last point as well. */
const DEAD = new Set(['木屋—天池', '天池—观景台', '湿地栈道', '河湾休息处小路', '庄园南路', '雨林步道', '雨林西缘', '遗迹—翠潭', '翠潭—渔村', '学院东侧小路', '海滨步行街', '镜湖环线', '西林'].flatMap((n) => DETOUR.filter((d) => d[0] === n).map((d) => n + d[2])).filter((k) => !['河湾休息处小路3360,2380', '雨林步道4999,3088', '天池—观景台3031,1000', '湿地栈道3500,2210'].includes(k)));
/** Fits the roads to the bridges. Once, when the land is laid out. */
let fresh: P2[][] = [];
export function bridgeRoads(data: WorldData) {
  fresh = []; const named = new Set(DETOUR.map((d) => d[0]));
  for (const r of data.roads as Road[]) { if (r.kind === 'tunnel' || r.kind === 'rail') continue; const was = r.pts; r.pts = overBridges(r.name, r.pts); if (named.has(r.name) || r.pts.length !== was.length || r.pts.some((p, i) => p !== was[i])) fresh.push(r.pts); }
  // the ones that began in the water begin on its bank
  for (const [n, p] of [['湿地栈道', [3420, 2280]], ['翠潭—渔村', [4961, 3416]], ['镜湖环线', [1632, 2076]]] as [string, P2][]) { const r = data.roads.find((q) => q.name === n); if (r && near(r.pts[0], p)) r.pts.shift(); }
  const marsh = data.roads.find((q) => q.name === '湿地栈道'); if (marsh) marsh.pts.shift(); // the bridge itself brings you to the walk
  const top = data.roads.find((r) => r.name === '天池—观景台'); if (top) top.pts[0] = [3036, 1106];
  data.roads.push({ kind: 'trail', name: '', pts: [[2124, 2624], [2130, 2660], [2150, 2690]] } as Road);
}
/** Clears what grew on the roads' new course and beside the bridges: no branch hangs over a deck, no trunk stands in a landing. */
export function bridgeTrees(data: WorldData) {
  data.props = data.props.filter((p) => !(p.k === 'dock' && near([p.x, p.y], [3352, 2295]))); // a stray landing-stage over the end of the marsh stream
  const sea = (data.roads as Road[]).filter((r) => r.name === '海边栈道').map((r) => r.pts);
  const LOW = /shrub|bush|fern|mushroom|bloom|sapling/;
  data.trees = data.trees.filter(([x, y, k]) => {
    const low = LOW.test(k), big = /jungle|jbig|palm/.test(k), m = low ? 9 : 15;
    for (const b of SPANS) { const [x0, y0, x1, y1] = b.axis === 'x' ? [b.a - (big ? 60 : 14), b.c - b.w / 2 - 6, b.b + (big ? 60 : 14), b.c + b.w / 2 + (low ? 16 : big ? 84 : 66)] : [b.c - b.w / 2 - (low ? 10 : 24), b.a - 12, b.c + b.w / 2 + (low ? 10 : 24), b.b + (low ? 16 : 66)]; if (x > x0 && x < x1 && y > y0 && y < y1) return false; }
    if (!low) for (const q of sea) for (let i = 1; i < q.length; i++) { const [ax, ay] = q[i - 1], [bx, by] = q[i]; if (x < ax - 12 || x > bx + 12) continue; const v = y - ay - ((by - ay) * (x - ax)) / (bx - ax); if (v > -10 && v < 74) return false; } // the shore walk keeps its view
    return !fresh.some((q) => { for (let i = 1; i < q.length; i++) { const [ax, ay] = q[i - 1], [bx, by] = q[i]; if (x < Math.min(ax, bx) - 20 || x > Math.max(ax, bx) + 20 || y < Math.min(ay, by) - 20 || y > Math.max(ay, by) + 20 || Math.hypot(bx - ax, by - ay) > 260) continue; const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - ax - t * dx, y - ay - t * dy) < m) return true; } return false; });
  });
}
const inside = (b: Span, x: number, y: number, m = 0) => { const [t, q] = b.axis === 'x' ? [x, y] : [y, x]; return t >= b.a - m && t < b.b + m && q >= b.c - b.w / 2 - m && q < b.c + b.w / 2 + m; };
export const spanAt = (x: number, y: number) => { for (const b of SPANS) if (inside(b, x, y)) return b; return null; };
/** Land won from the water where a road only grazed it: [x0, y0, x1, y1], and a cell to take the ground from. */
const FILL: [number, number, number, number, number, number][] = [[3040, 1056, 3064, 1124, 3030, 1096], [4640, 1612, 4672, 1652, 4636, 1632], [4612, 1936, 4644, 1964, 4608, 1950]];
/** The crossings in the grid: the old planks out, the new decks in. */
export function spanGrid(g: Grid) {
  const at = (x: number, y: number) => (y >> 2) * g.W + (x >> 2), wet = (i: number) => g.mat[i] === 15 || g.mat[i] === 16;
  for (let i = 0; i < g.flag.length; i++) if (g.flag[i] & 16 && wet(i)) g.flag[i] &= ~16;
  for (const [x0, y0, x1, y1, rx, ry] of FILL) { const r = at(rx, ry); for (let y = y0; y < y1; y += 4) for (let x = x0; x < x1; x += 4) { const i = at(x, y); if (wet(i)) { g.mat[i] = g.mat[r]; g.flag[i] = g.flag[r]; g.val[i] = g.val[r]; } } }
  // the rainforest stream runs out under the shore walk into the sea; it used to stop short of it
  for (let y = 3964; y < 4012; y += 4) for (let x = 4732; x < 4800; x += 4) { const i = at(x, y), l = 4737 + Math.max(0, y - 3990) * -0.4 + Math.sin(y / 9) * 2, r = 4788 + Math.max(0, y - 3984) * 0.5 + Math.sin(y / 7) * 2, d = Math.min(x + 2 - l, r - x - 2); if (d > 0 && g.mat[i] > 5) { g.mat[i] = 15; g.flag[i] &= 7; g.val[i] = Math.min(60, 6 + d * 3); } }
  // the gorge: above its little fall the stream has cut itself a wide bed, which the hanging bridge spans
  const half = (y: number) => { const t = Math.min(1, Math.max(0, (y - 1724) / 24)), u = Math.min(1, Math.max(0, (1830 - y) / 26)), v = Math.min(t, u); return v * v * (3 - 2 * v) * 34; };
  for (let y = 1728; y < 1832; y += 4) { const m = 3242 + Math.max(0, y - 1776) * 0.45, h = half(y); for (let x = 3192; x < 3312; x += 4) { const d = h - Math.abs(x + 2 - m), i = at(x, y); if (d > 0 && !wet(i)) { g.mat[i] = 15; g.flag[i] &= 7; g.val[i] = Math.min(60, 6 + d * 3); } else if (d > 0) g.val[i] = Math.max(g.val[i], Math.min(60, 6 + d * 3)); } }
  for (const b of SPANS) {
    const [x0, y0, x1, y1] = b.axis === 'x' ? [b.a, b.c - b.w / 2, b.b, b.c + b.w / 2] : [b.c - b.w / 2, b.a, b.c + b.w / 2, b.b], e = b.axis === 'x' ? [at(b.a - 6, b.c), at(b.b + 6, b.c)] : [at(b.c, b.a - 6), at(b.c, b.b + 6)], la = g.flag[b.end === 'a' ? e[1] : e[0]] & 7, lb = b.end ? la : g.flag[e[1]] & 7;
    for (let y = Math.floor(y0 / 4) * 4; y < y1; y += 4) for (let x = Math.floor(x0 / 4) * 4; x < x1; x += 4) { const i = at(x, y), t = b.axis === 'x' ? x : y; if (wet(i) || t > b.a + 2 && t < b.b - 6) g.flag[i] = 16 | Math.round(la + ((lb - la) * (t + 2 - b.a)) / (b.b - b.a)); }
  }
}
/** The rails, for the walkers: one cannot step through them into the water. */
export function railBoxes() {
  const out: { x0: number; y0: number; x1: number; y1: number }[] = [];
  for (const b of SPANS) {
    const q0 = b.c - b.w / 2, q1 = b.c + b.w / 2; out.push(b.axis === 'x' ? { x0: b.a, y0: q0 - 3, x1: b.b, y1: q0 } : { x0: q0 - 3, y0: b.a, x1: q0, y1: b.b }, b.axis === 'x' ? { x0: b.a, y0: q1, x1: b.b, y1: q1 + 3 } : { x0: q1, y0: b.a, x1: q1 + 3, y1: b.b });
    if (b.end) { const t = b.end === 'a' ? b.a - 1 : b.b - 2; out.push(b.axis === 'x' ? { x0: t, y0: q0, x1: t + 3, y1: q1 } : { x0: q0, y0: t, x1: q1, y1: t + 3 }); }
  }
  return out;
}
/** Would something this tall, standing here, come up through a bridge? (reeds, grass, lilies, stones) */
export const byBridge = (x: number, y: number, tall = 0, m = 8) => SPANS.some((b) => { const [x0, y0, x1, y1] = b.axis === 'x' ? [b.a, b.c - b.w / 2, b.b, b.c + b.w / 2] : [b.c - b.w / 2, b.a, b.c + b.w / 2, b.b]; return x > x0 - m && x < x1 + m && y > y0 - 6 && y < y1 + 6 + tall; });

// ------------------------------------------------------------ how high the deck stands
const H: Record<Kind, number> = { timber: 3, stone: 8, log: 1, rope: -5, board: 0 };
const rise = (b: Span, t: number) => { const u = Math.max(0, Math.min(1, (t - b.a) / (b.b - b.a))), k = b.axis === 'x' ? 1 : 0.6; return H[b.kind] * k * (b.kind === 'stone' ? Math.pow(Math.sin(u * Math.PI), 0.8) : Math.sin(u * Math.PI)); };
/** A hanging bridge gives a little under whoever walks on it. */
const load: { b: Span | null; t: number; k: number } = { b: null, t: 0, k: 0 };
export function tread(x: number, y: number, moving: boolean, dt: number) { const b = spanAt(x, y); if (b?.kind === 'rope') { load.b = b; load.t = b.axis === 'x' ? x : y; load.k = Math.min(1, load.k + dt * 4); if (moving) load.k = 0.7 + 0.3 * Math.sin(performance.now() / 110); } else load.k = Math.max(0, load.k - dt * 2); }
const give = (b: Span, t: number) => (load.b === b && load.k > 0 ? 2.2 * load.k * Math.exp(-(((t - load.t) / 20) ** 2)) * Math.min(1, (t - b.a) / 14, (b.b - t) / 14) : 0);
/** How far above the plan someone on a bridge is drawn. */
export function liftAt(x: number, y: number) { const b = spanAt(x, y); if (!b) return 0; const t = b.axis === 'x' ? x : y; return Math.round(rise(b, t) - give(b, t)); }

// ------------------------------------------------------------ drawing
const P = ['#4a2e1c', '#6e4628', '#8f6036', '#ab7a48', '#c8975e', '#e2b880'], L = ['#3d2a1c', '#5f4229', '#7f5b38', '#9c7549', '#b8915f', '#d4b283'], G = ['#5d564e', '#827a6e', '#a39a8b', '#bfb6a5', '#d6cebd', '#ebe5d6'], ROPE = ['#6b5230', '#a88a54', '#d8c088'], MOSS = ['#4d6b34', '#6b8f42', '#8db356'], SNOW = ['#b9c8dd', '#dce6f1', '#f6fafd'], RING = '#a9dcd8';
const hash = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
type G2 = CanvasRenderingContext2D;
const R = (g: G2, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
type Pic = { c: HTMLCanvasElement; x: number; y: number };
const pics = new Map<string, Pic>();

function deckOf(b: Span, cold: boolean): Pic {
  const key = b.id + +cold, had = pics.get(key); if (had) return had;
  const c = document.createElement('canvas'), g = c.getContext('2d')!, X = b.axis === 'x' ? b.a - 8 : b.c - b.w / 2 - 12, Y = b.axis === 'x' ? b.c - b.w / 2 - 16 : b.a - 12;
  c.width = b.axis === 'x' ? b.b - b.a + 16 : b.w + 24; c.height = b.axis === 'x' ? b.w + 46 : b.b - b.a + 34; g.translate(-X, -Y);
  if (b.axis === 'x') acrossX(g, b); else alongY(g, b);
  if (cold) {
    // snow keeps to the sides and in the joints; the middle is trodden
    for (let t = b.a + 1; t < b.b - 1; t++) for (let q = 0; q < b.w; q++) { const e = Math.min(q, b.w - 1 - q) / (b.w / 2), n = hash(t >> 1, q >> 1) * 0.5 + hash(t >> 3, q >> 2) * 0.5; if (n < e * 1.35 - 0.1) continue; const [x, y] = b.axis === 'x' ? [t, b.c - b.w / 2 + q] : [b.c - b.w / 2 + q, t]; if (b.kind === 'rope' && (t - b.a) % 6 === 5) continue; R(g, x, y - Math.round(rise(b, t)), 1, 1, SNOW[n > 0.72 ? 2 : 1]); }
  }
  const pic = { c, x: X, y: Y }; pics.set(key, pic); return pic;
}
/** The plank a point of the deck belongs to: tone, and where in it the point lies. */
function planks(b: Span, g: G2, across: (i: number, u: number, tone: number, q: number) => string | null) {
  const pw = b.kind === 'log' ? 6 : b.kind === 'rope' ? 6 : b.kind === 'board' ? 4 : 5, q0 = b.c - b.w / 2;
  for (let t = b.a; t < b.b; t++) { const i = Math.floor((t - b.a) / pw), u = (t - b.a) % pw, tone = hash(i, b.a), r = Math.round(rise(b, t)); const j0 = b.kind === 'log' || b.kind === 'rope' ? Math.floor(hash(i, 3) * 2.4) : 0, j1 = b.kind === 'log' || b.kind === 'rope' ? Math.floor(hash(i, 5) * 2.4) : 0; for (let q = -j0; q < b.w + j1; q++) { const col = across(i, u, tone, q); if (!col) continue; if (b.axis === 'x') R(g, t, q0 + q - r, 1, 1, col); else R(g, q0 + q, t - r, 1, 2, col); } }
}
function plankTone(b: Span) {
  return (i: number, u: number, tone: number, q: number): string | null => {
    if (b.kind === 'log') { const k = [0, 4, 3, 3, 2, 1][u], worn = q > b.w * 0.28 && q < b.w * 0.72 && u > 0 && u < 5; if (tone > 0.72 && hash(i * 3 + u, q) < (q < 5 || q > b.w - 6 ? 0.4 : 0.05)) return MOSS[u < 3 ? 2 : 1]; if (hash(i, 9) > 0.7 && Math.abs(q - b.w * hash(i, 2)) < 1.4 && u > 1 && u < 5) return L[0]; return L[Math.max(0, Math.min(5, k + (worn ? 1 : 0) - (tone < 0.25 && u ? 1 : 0)))]; }
    if (b.kind === 'rope') { if (u === 5) return null; if (tone > 0.93 && q > 3 && q < 8) return null; const k = u === 0 ? 4 : u === 4 ? 1 : tone < 0.3 ? 2 : 3; if ((q === 2 || q === b.w - 3) && u === 2) return ROPE[2]; return P[hash(i * 7 + u, q >> 2) < 0.16 ? Math.max(0, k - 1) : k]; }
    const pw = b.kind === 'board' ? 4 : 5, D = b.kind === 'board' ? L : P, base = tone < 0.22 ? 2 : tone > 0.8 ? 4 : 3;
    let k = base; if (u === pw - 1) k = 1; else if (u === 0) k = Math.min(5, base + 1); else if (hash(i * 7 + u, Math.floor(q / 6)) < 0.14) k = base - 1;
    if ((q === 3 || q === b.w - 4) && u === 1) k = 0;
    // a board sawn in two, a knot, a lighter one put in later
    if (b.w > 23 && u < pw - 1 && q === Math.floor(b.w * (0.35 + hash(i, 8) * 0.3)) && tone > 0.4) k = 1;
    if (q < 2 && u !== pw - 1) k = Math.max(1, k - 1);
    if (b.kind === 'board' && tone > 0.86 && hash(q, i) < 0.3) return MOSS[1];
    return D[k];
  };
}
const stones = (g: G2, x0: number, y0: number, w: number, h: number, warm = 0) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const row = Math.floor(y / 4), o = row % 2 ? 4 : 0, sx = Math.floor((x + o) / 8), m = y % 4 === 3 || (x + o) % 8 === 7; R(g, x0 + x, y0 + y, 1, 1, m ? G[0] : y % 4 === 0 ? G[4 - warm] : G[2 + Math.floor(hash(sx, row + x0) * 1.8)]); } };

function acrossX(g: G2, b: Span) {
  const q1 = b.c + b.w / 2, wet = (x: number) => x > b.a + (b.end === 'a' ? 0 : 7) && x < b.b - (b.end === 'b' ? 0 : 7), up = (x: number) => Math.round(rise(b, x));
  if (b.kind === 'stone') return arch(g, b);
  const low = b.kind === 'board', hang = b.kind === 'rope';
  // its shade on the water
  for (let x = b.a + 2; x < b.b - 2; x++) if (wet(x)) { g.fillStyle = 'rgba(14,42,58,.40)'; if (hang) g.fillRect(x, q1 + 8 - Math.round(Math.sin((x - b.a) / 5) * 0.5), 1, 9); else g.fillRect(x, q1 - up(x), 1, low ? 8 : 13); }
  if (hang) { g.fillStyle = 'rgba(14,42,58,.30)'; for (let x = b.a + 8; x < b.b - 8; x++) g.fillRect(x, b.c - b.w / 2 + 8, 1, b.w); }
  if (!hang) {
    const step = low ? 18 : b.kind === 'log' ? 0 : Math.max(16, Math.round((b.b - b.a - 14) / Math.max(2, Math.round((b.b - b.a - 14) / 19))));
    if (step) for (let x = b.a + (b.end === 'a' ? 2 : 9), n = 0; x <= b.b - (b.end === 'b' ? 5 : 11); x += step, n++) {
      const y = q1 - up(x) + (low ? 2 : 4), h = low ? 7 : 10;
      if (!low && x + step <= b.b - 9) for (let k = 0; k < step; k++) { const yy = Math.round(h * 0.75 * (n % 2 ? 1 - k / step : k / step)); R(g, x + k, y + yy, 1, 2, P[1]); } // a brace from pile to pile
      R(g, x - 1, y, 5, h, P[0]); R(g, x, y, 3, h, P[2]); R(g, x, y, 1, h, P[3]); R(g, x, y + h - 4, 3, 3, '#4b5a3a'); R(g, x, y + h - 5, 3, 1, P[1]); R(g, x - 2, y + h, 7, 1, RING);
    }
  }
  if (b.kind === 'log') { // two great trunks carry it from bank to bank
    for (let x = b.a + 1; x < b.b - 1; x++) { const y = q1 - up(x) + 2; R(g, x, y, 1, 1, L[3]); R(g, x, y + 1, 1, 2, L[2]); R(g, x, y + 3, 1, 1, L[1]); R(g, x, y + 4, 1, 1, L[0]); if (hash(x >> 1, 4) < 0.2) R(g, x, y, 1, 1, MOSS[1]); }
  }
  planks(b, g, plankTone(b));
  for (let x = b.a; x < b.b; x++) {
    const y = q1 - up(x);
    if (b.kind === 'log') { const i = Math.floor((x - b.a) / 6), u = (x - b.a) % 6, j = Math.floor(hash(i, 5) * 2.4); if (u > 0 && u < 6) { R(g, x, y + j, 1, 3, u === 1 || u === 5 ? L[1] : L[4]); if (u === 3) R(g, x, y + j + 1, 1, 1, L[2]); R(g, x, y + j + 3, 1, 1, L[0]); } continue; }
    if (hang) { const u = (x - b.a) % 6; if (u < 5) R(g, x, y + Math.floor(hash(Math.floor((x - b.a) / 6), 5) * 2.4), 1, 1, P[0]); continue; }
    // the boards' ends, then the side beam
    const u = (x - b.a) % (low ? 4 : 5), D = low ? L : P; R(g, x, y, 1, low ? 1 : 2, u === (low ? 3 : 4) ? D[0] : D[2]); R(g, x, y + (low ? 1 : 2), 1, low ? 1 : 2, D[1]); R(g, x, y + (low ? 2 : 4), 1, 1, D[0]);
  }
  // where it lands: a sill of stone, or for a log bridge packed earth
  for (const [e, x0] of [['a', b.a - 3], ['b', b.b - 6]] as const) if (b.end !== e) {
    if (b.kind === 'timber') { stones(g, x0, q1 - 1, 9, 9); R(g, e === 'a' ? b.a : b.b - 2, b.c - b.w / 2, 2, b.w, P[1]); }
    else if (hang) { stones(g, x0, q1 + 1, 9, 7); }
    for (let k = 0; k < b.w; k++) if (hash(k, x0) < 0.5) R(g, e === 'a' ? b.a - (hash(k, 2) < 0.4 ? 1 : 0) : b.b - 1 + (hash(k, 2) < 0.4 ? 1 : 0), b.c - b.w / 2 + k, 1, 1, '#c4a266');
  }
}
function arch(g: G2, b: Span) {
  const q0 = b.c - b.w / 2, q1 = b.c + b.w / 2, yW = q1 + 11, m = (b.a + b.b) / 2, rx = (b.b - b.a) / 2 - 9, ry = yW - (q1 - H.stone) - 4;
  // the paving: rows of setts over the hump, lightest where it is highest
  for (let x = b.a; x < b.b; x++) { const r = Math.round(rise(b, x)), hi = rise(b, x) / H.stone; for (let q = 0; q < b.w; q++) { const o = Math.floor(q / 5) % 2 ? 4 : 0, sx = Math.floor((x + o) / 9), row = Math.floor(q / 5), j = q % 5 === 4 || (x + o) % 9 === 8, n = hash(sx, row + b.a); let k = j ? 1 : 2 + Math.floor(n * 1.5 + hi * 0.9); if (!j && q % 5 === 0) k++; if (!j && hash(x, q) < 0.03) k--; if (j && hash(x >> 1, q) < 0.1) { R(g, x, q0 + q - r, 1, 1, MOSS[1]); continue; } R(g, x, q0 + q - r, 1, 1, G[Math.max(1, Math.min(5, k))]); } }
  // the face towards us, with the opening the water runs through
  for (let x = b.a - 2; x < b.b + 2; x++) {
    const top = q1 - Math.round(rise(b, x));
    for (let y = top; y <= yW + 2; y++) {
      const dx = x + 0.5 - m, dy = yW - y, e = (dx / rx) ** 2 + (dy / ry) ** 2, e2 = (dx / (rx + 4)) ** 2 + (dy / (ry + 4)) ** 2;
      if (y > yW && (e < 1 || Math.abs(dx) > rx + 6)) continue;
      if (e < 1 && dy > -1) {
        const back = ((dx - 4) / rx) ** 2 + ((dy + 1) / ry) ** 2; // the arch's own underside, on the shady side
        if (back > 1 && dx < 0) R(g, x, y, 1, 1, (x + y) % 5 === 0 ? G[0] : '#6f675d'); else { g.fillStyle = `rgba(9,30,44,${0.68 - dy * -0.001 - (1 - dy / ry) * 0.28})`; g.fillRect(x, y, 1, 1); }
      } else if (e2 < 1 && dy > -1) { const ang = Math.atan2(dy * rx / ry, dx) * 9 / Math.PI; R(g, x, y, 1, 1, ang - Math.floor(ang) < 0.12 ? G[1] : e2 > 0.9 ? G[5] : G[4]); }
      else { const yy = y - q1 + 20, row = Math.floor(yy / 4), o = row % 2 ? 4 : 0, sx = Math.floor((x + o) / 8), j = yy % 4 === 3 || (x + o) % 8 === 7; const wet = dy < 3; if (dy < 6 && hash(x >> 1, y) < 0.22) R(g, x, y, 1, 1, MOSS[dy < 3 ? 0 : 1]); else R(g, x, y, 1, 1, G[Math.max(0, (j ? 1 : 2 + Math.floor(hash(sx, row + b.a) * 1.9)) - (wet ? 1 : 0))]); }
    }
  }
  for (let x = Math.round(m - rx) - 6; x < m + rx + 6; x++) if (Math.abs(x - m) > rx - 1 && hash(x, 1) < 0.8) R(g, x, yW + 1, 1, 1, RING);
}
function alongY(g: G2, b: Span) {
  const q0 = b.c - b.w / 2, q1 = b.c + b.w / 2, low = b.kind === 'board', hang = b.kind === 'rope', wet0 = b.a + 7, wet1 = b.b - (b.end === 'b' ? 0 : 7);
  g.fillStyle = 'rgba(14,42,58,.38)'; g.fillRect(q1, wet0, hang ? 7 : low ? 3 : 5, wet1 - wet0); g.fillRect(q0 - (low ? 1 : 2), wet0, 2, wet1 - wet0); if (hang) g.fillRect(q0, wet0, b.w, wet1 - wet0);
  if (!hang) for (let y = b.a + 12; y < wet1 - 3; y += low ? 18 : 20) for (const x of [q0 - 3, q1 - 1]) { R(g, x - 1, y - 2, 6, 11, L[0]); R(g, x, y - 1, 4, 9, L[2]); R(g, x, y - 1, 1, 9, L[4]); R(g, x, y + 5, 4, 3, '#4b5a3a'); R(g, x - 2, y + 9, 8, 1, RING); }
  // the bearers showing at the sides
  for (let y = b.a; y < b.b; y++) { const yy = y - Math.round(rise(b, y)); if (hang) { if ((y - b.a) % 6 < 5) R(g, q0 - 1, yy, b.w + 2, 1, P[0]); } else { const D = b.kind === 'timber' ? P : L; R(g, q0 - 2, yy, 2, 2, D[1]); R(g, q0 - 3, yy, 1, 2, D[0]); R(g, q1, yy, 2, 2, D[1]); R(g, q1 + 2, yy, 1, 2, D[0]); } }
  planks(b, g, plankTone(b));
  // the ends: a sill across the way, stones to either hand; the nearer end shows its thickness
  for (const [e, y] of [['a', b.a - 1], ['b', b.b - 1]] as const) {
    if (b.end === e) { for (let x = q0; x < q1; x++) R(g, x, y, 1, 3, (x - q0) % 7 === 6 ? P[0] : P[2]); R(g, q0, y + 3, b.w, 1, P[0]); g.fillStyle = 'rgba(14,42,58,.40)'; g.fillRect(q0, y + 4, b.w, 6); for (const x of [q0 + 1, q1 - 5]) { R(g, x, y + 3, 4, 8, P[1]); R(g, x, y + 3, 1, 8, P[3]); R(g, x - 1, y + 11, 6, 1, RING); } continue; }
    R(g, q0 - 1, y, b.w + 2, 1, b.kind === 'timber' ? P[0] : L[0]); R(g, q0, y + 1, b.w, e === 'b' ? 2 : 1, b.kind === 'log' ? L[2] : P[2]);
    for (const x of [q0 - 6, q1 + 1]) stones(g, x, y - 2, 6, 6);
  }
}

// ------------------------------------------------------------ the rails, in slices sorted by their own foot
export type Slice = { y: number; draw: (g: G2) => void };
const lampOn: { x: number; y: number }[] = [];
export const bridgeLamps = () => { if (!lampOn.length) for (const b of SPANS) if (b.lamps) for (const x of [b.a + 1, b.b - 2]) for (const q of [b.c - b.w / 2, b.c + b.w / 2]) lampOn.push({ x, y: q }); return lampOn; };
export function spanDecks(g: G2, ox: number, oy: number, vw: number, vh: number, cold: (x: number, y: number) => boolean) {
  for (const b of SPANS) {
    const [x0, y0, x1, y1] = b.axis === 'x' ? [b.a, b.c - b.w, b.b, b.c + b.w] : [b.c - b.w, b.a, b.c + b.w, b.b]; if (x1 < ox - 12 || x0 > ox + vw + 12 || y1 < oy - 30 || y0 > oy + vh + 30) continue;
    const d = deckOf(b, cold((x0 + x1) / 2, (y0 + y1) / 2));
    if (load.b === b && load.k > 0.02) { // the planks give under a step
      if (b.axis === 'x') for (let x = 0; x < d.c.width; x += 6) g.drawImage(d.c, x, 0, 6, d.c.height, d.x + x, d.y + Math.round(give(b, d.x + x + 3)), 6, d.c.height);
      else for (let y = 0; y < d.c.height; y += 6) g.drawImage(d.c, 0, y, d.c.width, 6, d.x, d.y + y + Math.round(give(b, d.y + y + 3)), d.c.width, 6);
    } else g.drawImage(d.c, d.x, d.y);
  }
}
export function railItems(ox: number, oy: number, vw: number, vh: number, cold: (x: number, y: number) => boolean, dark = 0): Slice[] {
  const out: Slice[] = [];
  for (const b of SPANS) {
    const [x0, y0, x1, y1] = b.axis === 'x' ? [b.a, b.c - b.w, b.b, b.c + b.w] : [b.c - b.w, b.a, b.c + b.w, b.b]; if (x1 < ox - 12 || x0 > ox + vw + 12 || y1 < oy - 10 || y0 > oy + vh + 40) continue;
    const snow = cold((x0 + x1) / 2, (y0 + y1) / 2);
    for (const side of [-1, 1] as const) { if (b.kind === 'stone') parapet(b, side, out, snow, dark); else rail(b, side, out, snow); }
    if (b.end) endRail(b, out, snow);
  }
  return out;
}
const footOf = (b: Span, side: number, t: number): [number, number] => { const r = Math.round(rise(b, t) - give(b, t)), q = b.c + (side * b.w) / 2; return b.axis === 'x' ? [t, Math.round(q - r + (side > 0 ? 0 : 1))] : [Math.round(side > 0 ? q - 1 : q - 1), t - r]; };
function post(g: G2, k: Kind, x: number, y: number, h: number, end: boolean, snow: boolean) {
  const D = k === 'log' ? L : k === 'board' ? L : P, w = k === 'log' ? 5 : k === 'rope' && end ? 5 : 4;
  R(g, x - 2, y - h - 1, w + 1, h + 3, D[0]); R(g, x - 1, y - h, w - 1, h + 1, D[2]); R(g, x - 1, y - h, 1, h + 1, D[4]); R(g, x + w - 3, y - h + 1, 1, h, D[1]); R(g, x - 1, y - h, w - 1, 1, D[5]);
  if (k === 'log') { R(g, x, y - h, 2, 1, D[3]); R(g, x - 1, y - 2, 1, 2, MOSS[1]); }
  if (end && k !== 'log') { R(g, x - 1, y - h + 4, w - 1, 1, k === 'rope' ? ROPE[2] : D[0]); if (k === 'rope') R(g, x - 1, y - h + 5, w - 1, 1, ROPE[1]); }
  if (snow) { R(g, x - 2, y - h - 2, w + 1, 2, SNOW[2]); R(g, x - 1, y - h, w - 1, 1, SNOW[0]); }
}
function rail(b: Span, side: -1 | 1, out: Slice[], snow: boolean) {
  const len = b.b - b.a - 5, k = b.kind, hang = k === 'rope', n = hang ? 1 : Math.max(2, Math.round(len / (k === 'timber' ? 18 : k === 'log' ? 20 : 20))), step = len / n, ph = hang ? 19 : k === 'timber' ? 12 : k === 'log' ? 11 : 9, D = k === 'timber' ? P : L, soft = hang || k === 'board' || !!b.rope;
  const at = (i: number) => b.a + 2 + Math.round(i * step);
  // the line one holds: a height above the deck at t between posts i and i + 1
  const hold = (t: number, i: number) => { const u = (t - at(i)) / (at(i + 1) - at(i)); return hang ? ph - 3 - Math.sin(u * Math.PI) * 9 : soft ? ph - 2 - Math.sin(u * Math.PI) * 3 : ph - 2; };
  for (let i = 0; i <= n; i++) {
    const t = at(i), end = i === 0 || i === n, [px, py] = footOf(b, side, t), sy = b.axis === 'x' ? b.c + (side * b.w) / 2 + (side > 0 ? 1 : -1) : t;
    out.push({ y: sy + 0.2, draw: (g) => post(g, k, px, py, end ? ph + (hang ? 0 : 2) : ph, end, snow) });
    if (i === n) continue;
    const t1 = at(i + 1);
    if (b.axis === 'x') out.push({ y: sy, draw: (g) => {
      for (let x = t + 1; x < t1; x++) {
        const [, y] = footOf(b, side, x), h = Math.round(hold(x, i));
        if (soft) { R(g, x, y - h, 1, 1, ROPE[2]); R(g, x, y - h + 1, 1, 1, ROPE[1]); if (hang) { if ((x - b.a) % 9 === 4) R(g, x, y - h + 2, 1, h - 2, ROPE[1]); if (snow && x % 3) R(g, x, y - h - 1, 1, 1, SNOW[2]); R(g, x, y, 1, 1, ROPE[0]); } else if (!hang && k === 'log') { const h2 = Math.round(h * 0.45); R(g, x, y - h2, 1, 1, ROPE[1]); } continue; }
        R(g, x, y - h, 1, 1, snow ? SNOW[2] : D[5]); R(g, x, y - h + 1, 1, 1, D[3]); R(g, x, y - h + 2, 1, 1, D[0]);
        if (k === 'timber') { R(g, x, y - h + 5, 1, 1, D[3]); R(g, x, y - h + 6, 1, 1, D[0]); }
      }
    } });
    else for (let y = t + 1; y < t1; y += 6) { // running away from us: short lengths, each sorted by itself
      const y2 = Math.min(t1, y + 6);
      out.push({ y: y2, draw: (g) => { for (let q = y; q < y2; q++) { const [x, yy] = footOf(b, side, q), h = Math.round(hold(q, i)); if (soft) { R(g, x, yy - h, 1, 2, ROPE[2]); R(g, x + 1, yy - h, 1, 2, ROPE[1]); if (hang && (q - b.a) % 9 === 4) R(g, x, yy - h + 2, 1, h - 2, ROPE[1]); } else { R(g, x - 1, yy - h, 3, 2, D[0]); R(g, x - 1, yy - h, 1, 2, snow ? SNOW[2] : D[5]); R(g, x, yy - h, 1, 2, snow ? SNOW[1] : D[3]); if (k === 'timber') R(g, side > 0 ? x : x, yy - h + 5, 1, 2, D[1]); } } } });
    }
  }
}
function endRail(b: Span, out: Slice[], snow: boolean) {
  const t = b.end === 'a' ? b.a + 2 : b.b - 3, q0 = b.c - b.w / 2, q1 = b.c + b.w / 2;
  if (b.axis === 'x') for (let y = Math.ceil(q0); y < q1; y += 6) { const y2 = Math.min(q1, y + 6), u = (q: number) => Math.round(7 - Math.sin(((q - q0) / b.w) * Math.PI) * 3); out.push({ y: y2, draw: (g) => { for (let q = y; q < y2; q++) { R(g, t, q - u(q), 1, 2, ROPE[2]); R(g, t + 1, q - u(q), 1, 2, ROPE[1]); } } }); }
  else { const x0 = Math.round(q0), n = b.w; out.push({ y: t + 1, draw: (g) => { for (let x = 1; x < n - 1; x++) { const h = Math.round(7 - Math.sin((x / n) * Math.PI) * 3); R(g, x0 + x, t - h, 1, 1, ROPE[2]); R(g, x0 + x, t - h + 1, 1, 1, ROPE[1]); } if (snow) R(g, x0, t - 9, 1, 1, SNOW[2]); } }); }
}
/** The town's low walls: the far one shows its inner face, the near one its outer. */
function parapet(b: Span, side: -1 | 1, out: Slice[], snow: boolean, dark: number) {
  const q = b.c + (side * b.w) / 2, sy = q + (side > 0 ? 2 : -1), h = 7;
  out.push({ y: sy, draw: (g) => {
    for (let x = b.a; x < b.b; x++) {
      const y = Math.round(q - rise(b, x)) + (side > 0 ? 2 : 0), o = Math.floor((x - b.a) / 9), j = (x - b.a) % 9 === 8;
      R(g, x, y - h - 3, 1, 1, G[0]); R(g, x, y - h - 2, 1, 2, snow ? SNOW[2] : j ? G[3] : G[5]); R(g, x, y - h, 1, 1, snow ? SNOW[0] : G[3]);
      for (let k = 1; k < h; k++) { const m = k === 4 || (x + (k > 4 ? 4 : 0)) % 9 === 0; R(g, x, y - h + k, 1, 1, G[Math.max(0, (m ? 1 : k === 1 || k === 5 ? 3 : 2) - (side < 0 ? 0 : 0))]); }
      if (hash(x >> 1, o + side) < 0.12) R(g, x, y - 1, 1, 1, MOSS[1]); R(g, x, y, 1, 1, side > 0 ? G[1] : 'rgba(40,34,30,.45)');
    }
  } });
  for (const x of [b.a + 1, b.b - 2]) out.push({ y: sy + 0.3, draw: (g) => {
    const y = q + (side > 0 ? 3 : 1), t = b.lamps ? 13 : 12;
    R(g, x - 5, y - t - 3, 11, t + 4, G[0]); R(g, x - 4, y - t, 9, t, G[2]); R(g, x - 4, y - t, 2, t, G[4]); R(g, x + 3, y - t, 2, t, G[1]); for (const k of [4, 9]) R(g, x - 4, y - k, 9, 1, G[1]);
    R(g, x - 5, y - t - 2, 11, 2, snow ? SNOW[2] : G[5]); R(g, x - 5, y - t, 11, 1, G[1]); R(g, x - 4, y - 1, 2, 1, MOSS[1]);
    if (!b.lamps) { R(g, x - 2, y - t - 6, 5, 4, G[0]); R(g, x - 1, y - t - 5, 3, 3, G[4]); R(g, x - 1, y - t - 5, 1, 1, G[5]); return; }
    const l = y - t - 3; R(g, x, l - 7, 1, 7, '#2b2f38'); R(g, x - 3, l - 16, 7, 10, '#23262e'); R(g, x - 2, l - 15, 5, 8, dark > 0.12 ? '#ffe9a0' : '#e6d49a'); R(g, x, l - 15, 1, 8, dark > 0.12 ? '#fffbe0' : '#f4ead0'); R(g, x - 4, l - 17, 9, 2, '#3a404c'); R(g, x - 1, l - 19, 3, 2, '#23262e'); if (snow) R(g, x - 4, l - 18, 9, 1, SNOW[2]);
  } });
}
