// The player's own farmhouse: what stands where. The walls' things, the
// kitchen fittings, the bed and whatever the story or a daily habit needs stay
// put; everything else can be moved, changed or packed away.
import { hang } from './rooms15.ts';
import { Room, type Put } from './room.ts';
import { ROOMS } from './rooms.ts';
import { furn } from './furn.ts';
import type { State, Stood } from './sim.ts';
import * as S from './sim.ts';
type T2 = [string, string];
/** name, price at the carpenter's (0: only ever a gift), how many looks */
export const PIECES: Record<string, { name: T2; price: number; looks: number }> = {
  plant: { name: ['Potted plant', '盆栽'], price: 40, looks: 6 }, chair: { name: ['Chair', '椅子'], price: 60, looks: 2 }, stool: { name: ['Stool', '凳子'], price: 40, looks: 1 }, rug: { name: ['Rug', '地毯'], price: 80, looks: 9 },
  lowshelf: { name: ['Low shelf', '矮书柜'], price: 90, looks: 1 }, table: { name: ['Table', '餐桌'], price: 110, looks: 2 }, roundtable: { name: ['Round table', '圆桌'], price: 110, looks: 1 }, armchair: { name: ['Armchair', '扶手椅'], price: 120, looks: 3 }, sofa: { name: ['Sofa', '沙发'], price: 180, looks: 4 },
  desk: { name: ['Writing desk', '书桌'], price: 140, looks: 2 }, bookcase: { name: ['Bookcase', '书柜'], price: 160, looks: 3 }, vase: { name: ['Vase', '花瓶'], price: 50, looks: 1 }, nightstand: { name: ['Nightstand', '床头柜'], price: 70, looks: 1 }, dresser: { name: ['Dresser', '斗柜'], price: 130, looks: 1 },
  easel: { name: ['Easel', '画架'], price: 100, looks: 1 }, cattree: { name: ['Cat tree', '猫爬架'], price: 120, looks: 1 }, petbed: { name: ['Pet bed', '宠物窝'], price: 60, looks: 1 }, aquarium: { name: ['Fish tank', '鱼缸'], price: 260, looks: 1 }, piano: { name: ['Piano', '钢琴'], price: 400, looks: 1 },
  globe: { name: ['Globe', '地球仪'], price: 0, looks: 1 }, islemodel: { name: ['Model of the island', '全岛模型'], price: 0, looks: 1 }, trophy: { name: ['Trophy cabinet', '奖杯柜'], price: 0, looks: 1 }, fireplace: { name: ['Stone fireplace', '石壁炉'], price: 0, looks: 1 }, telescope: { name: ['Telescope', '望远镜'], price: 0, looks: 1 },
};
export const furniName = (k: string, _v = 0): T2 => PIECES[k]?.name ?? ['Furniture', '家具'];
export const PAPERS: [string, T2][] = [['rose', ['Rose', '蔷薇']], ['sage', ['Sage', '鼠尾草']], ['blue', ['Blue', '海蓝']], ['cream', ['Cream', '奶油']], ['plum', ['Plum', '梅紫']], ['hall', ['Hall', '学院绿']]];
export const FLOORS: [string, T2][] = [['plank', ['Oak', '橡木']], ['darkplank', ['Dark oak', '深木']], ['pale', ['Pale pine', '浅松木']], ['parquet', ['Parquet', '拼花']], ['check', ['Tiles', '方砖']], ['carpet', ['Carpet', '地毯']]];
// kept where they are, by kind or by place (desk and shelf have a use there)
hang(ROOMS.F01);
const base = ROOMS.F01, FIXED = new Set(['oldbox', 'bed', 'wardrobe', 'counter', 'stove', 'fridge', 'shelf', 'window', 'picture', 'clock', 'homebook', 'fireplace']);
const stays = ([k, x, y]: Put) => FIXED.has(k) || !PIECES[k] || (k === 'desk' && x === 28) || (k === 'lowshelf' && x === 166) || (k === 'bookcase' && y === 12);
const FIX = base.put.filter(stays), FREE: Stood[] = base.put.filter((q) => !stays(q)).map(([k, x, y, v = 0]) => ({ k, v, x, y }));
export const standing = (s: State): Stood[] => (s.house.put ?? FREE).filter((p) => PIECES[p.k]);
const defOf = (s: State, put: Stood[]) => ({ ...base, put: [...FIX, ...put.map((p): Put => [p.k, p.x, p.y, p.v])], rects: base.rects.map((r, i) => (i === 0 || i === 2 ? { ...r, paper: s.house.paper as typeof r.paper, floor: s.house.floor as typeof r.floor } : r)) });
let kept: { key: string; room: Room } | null = null;
/** The farmhouse as it is now; built again only when something has moved. */
export function homeRoom(s: State): Room {
  const put = standing(s), key = JSON.stringify([put, s.house.paper, s.house.floor]);
  if (kept?.key !== key) kept = { key, room: new Room(defOf(s, put)) };
  return kept.room;
}
const bare = new Room({ ...base, put: FIX });
/** Why a piece cannot stand there, or null when it can. */
export function cannot(put: Stood[], i: number): T2 | null {
  const p = put[i], f = furn(p.k, p.v), box = (q: Stood) => { const t = furn(q.k, q.v).foot; return t && [q.x + t[0], q.y + t[1], q.x + t[2], q.y + t[3]]; };
  const a = f.flat ? [p.x - f.ox + 6, p.y - f.oy + 6, p.x - f.ox + f.c.width - 6, p.y - f.oy + f.c.height - 6] : box(p); if (!a) return null;
  // rugs only need floor under them
  if (f.flat) return base.rects.some((r) => a[0] >= r.x && a[2] <= r.x + r.w && a[1] >= r.y && a[3] <= r.y + r.h) ? null : ['It needs open floor space', '地毯要铺在地板上'];
  for (let y = a[1]; y <= a[3]; y += 2) for (let x = a[0]; x <= a[2]; x += 2) if (!bare.stand(x + bare.ox, y + bare.oy)) return ['Something is in the way', '这里放不下'];
  for (const q of put) if (q !== p) { const b = box(q); if (b && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]) return ['Something is in the way', '这里放不下']; }
  // everything with a use, and the way out, must still be reached on foot
  const cut = put.map(box).filter(Boolean) as number[][], ok = (x: number, y: number) => bare.feet(x, y) && !cut.some((b) => x + 4 >= b[0] + bare.ox && x - 4 <= b[2] + bare.ox && y >= b[1] + bare.oy && y - 2 <= b[3] + bare.oy);
  const seen = new Set<number>(), todo: [number, number][] = [], go = (x: number, y: number) => { const k = y * 4096 + x; if (!seen.has(k) && ok(x, y)) { seen.add(k); todo.push([x, y]); } };
  const sx = Math.round(bare.spawn.x / 3) * 3, sy = Math.round(bare.spawn.y / 3) * 3; for (let j = -2; j < 3; j++) for (let k = -2; k < 3; k++) go(sx + k * 3, sy + j * 3);
  while (todo.length) { const [x, y] = todo.pop()!; go(x + 3, y); go(x - 3, y); go(x, y + 3); go(x, y - 3); }
  const at = [...seen].map((k) => [k % 4096, Math.floor(k / 4096)]);
  return bare.spots.every((q) => at.some(([x, y]) => Math.hypot(x - q.x, y - q.y) < (q.r ?? 24) - 3)) ? null : ['That would block the way', '会挡住走路的地方'];
}
/** What is packed away, as kind, look and how many. */
export const packed = (s: State) => Object.entries(s.house.own).filter(([q, n]) => n > 0 && PIECES[q.split(':')[0]]).map(([q, n]) => ({ k: q.split(':')[0], v: +q.split(':')[1] || 0, n }));
export function keep(s: State, put: Stood[]) { s.house.put = put.map((p) => ({ ...p })); }
export function store(s: State, p: Stood) { S.own(s, p.k, p.v); }
export function unpack(s: State, k: string, v: number) { const q = k + ':' + v; if (!(s.house.own[q] > 0)) return false; if (!--s.house.own[q]) delete s.house.own[q]; return true; }
export const plain = () => bare;
