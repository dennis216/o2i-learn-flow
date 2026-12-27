// What can be done where (round 9): the doors that open, everything E does
// inside a room or the mine, the shops, and the three sample farms.
import * as S from './sim.ts';
import type { State } from './sim.ts';
import type { Game } from './game.ts';
import { ITEMS, CROP_RULES } from './items.ts';
import type { Crop } from './crops9.ts';
import type { Spot } from './room.ts';
import type { Folk } from './folk.ts';
import { ROOMS } from './rooms.ts';
import type { Room } from './room.ts';
import { storySpot } from './story.ts';
import { caveAct } from './sites.ts';
import { roomAct2 } from './deeds2.ts';
import { MineLevel } from './mine.ts';
import { FARM_LAYOUTS, TILE } from '../farmPlan';
import { cue, toolSound } from '../../islandAudio';
type T2 = [string, string];
export type Ctx = { g: Game; enter: (id: string | null, at?: { x: number; y: number }) => void; who: (id: string) => Folk | null; chat: (p: Folk, extra?: { label: T2; run: () => void }[]) => void };
/** The room behind a building's door. */
export const doorOf = (b: string) => (b === 'F16' ? 'mine1' : ROOMS[b] ? b : null);
const SEEDS = (s: State) => (Object.keys(CROP_RULES) as Crop[]).map((c) => 'seed_' + c).sort((a, b) => +S.inSeason(b, s.day) - +S.inSeason(a, s.day));
type Shop = { name: T2; who: string; stock: (s: State) => string[]; kind?: 'smith' | 'star' };
const SHOPS: Record<string, Shop> = {
  shop: { name: ['General store', '杂货店'], who: 'bao', stock: (s) => ['hoe', 'can', 'scythe', 'axe', 'pick', 'basket', ...SEEDS(s), 'sapling_apple', 'sapling_orange', 'sapling_peach', 'sapling_pear', 'sapling_cherry', 'fert', 'hay', 'wood', 'stone'] },
  smith: { name: ['Blacksmith', '铁匠铺'], who: 'gard', stock: () => ['copperbar', 'ironbar', 'copper', 'iron', 'coal', 'stone', 'hoe', 'pick', 'axe', 'scythe'], kind: 'smith' },
  bakery: { name: ['Bakery', '面包店'], who: 'pip', stock: () => ['bread'] },
  eatery: { name: ['Restaurant', '海鲜餐厅'], who: 'rosa', stock: () => ['soup', 'salad', 'bread'] },
  tackle: { name: ['Tackle shop', '渔具店'], who: 'nan', stock: () => ['rod'] },
};
export const openShop = (g: Game, k: string) => { const q = SHOPS[k]; g.open({ k: 'shop', name: q.name, who: q.who, stock: q.stock(g.s), kind: q.kind }); };
const quizWith = (g: Game, unit?: number): { label: T2; run: () => void } => ({ label: ['Give me a problem', '出道题吧'], run: () => g.open({ k: 'quiz', ask: { where: ['With a teacher', '跟老师做题'], unit, count: 3 } }) });
/** What a person offers besides talk. */
export function slotTalk(id: string, g: Game): { label: T2; run: () => void }[] {
  if (id === 'mira' || id === 'chen') return [quizWith(g)];
  if (id === 'lin') return [{ label: ['Review my mistakes', '复习错题'], run: () => g.open({ k: 'quiz', ask: { where: ['Library', '图书馆'], review: true } }) }];
  if (id === 'toby' || id === 'ivy') return [{ label: ['Race you: two problems', '比一比：两道题'], run: () => g.open({ k: 'quiz', ask: { where: ['A friendly race', '和小伙伴比赛'], level: 0, need: 2, done: (n) => { if (n >= 2) { S.give(g.s.bag, 'bread'); g.say(['They share their bread', '小伙伴分你一块面包'], { icon: 'bread' }); } } } }) }];
  if (id === 'dov') return [{ label: ['What’s down there?', '下面有什么？'], run: () => g.open({ k: 'talk', i: 0, talk: { who: 'dov', lines: [['Copper and coal down to level three, iron and crystals down to six, gold below that. The ore is new every morning.', '三层以上是铜和煤，六层以上是铁和水晶，再往下有金子。矿石每天早上都会有新的。'], ['There’s a sealed door every third level. Solve the problem on it and it opens.', '每三层有一道石门，解开上面的题就能过。']] } }) }];
  return [];
}
const gather = (g: Game, id: string, key: 'egg' | 'duckegg' | 'milk' | 'wool', none: T2) => { const a = g.s.animals, n = a[key]; if (!n) { g.say(none); return; } const left = S.give(g.s.bag, id, n); a[key] = left; if (left === n) { g.say(['The bag is full', '背包满了'], { warn: true }); return; } g.got([{ id, n: n - left }]); cue('loot'); g.touch(); };
export function roomAct(spot: Spot, room: Room | MineLevel, c: Ctx) {
  const { g } = c, s = g.s, id = spot.id;
  if (storySpot(g, id) || caveAct(g, id)) return;
  if (room instanceof MineLevel) { mineAct(spot, room, c); return; }
  const at = (who: string, k: string) => { const p = c.who(who); if (p) c.chat(p, [{ label: ['Buy and sell', '买卖东西'], run: () => openShop(g, k) }]); else g.say(['No one is here now. Come back in the day.', '现在没人，白天再来吧。']); };
  switch (id) {
    case 'bed': g.open({ k: 'choice', title: ['Sleep till morning?', '睡到明天早上？'], body: s.min < 18 * 60 ? ['It’s still early, but a rest never hurt.', '现在还早，不过想睡也行。'] : ['The day ends, your crops grow, and you get paid for the shipping box.', '一天结束：作物生长，出售箱结算。'], options: [{ label: ['Sleep', '睡觉'], run: () => g.on.night?.() }, { label: ['Not yet', '再等等'], run: () => g.open(null) }] }); return;
    case 'desk': g.open({ k: 'quiz', ask: { where: ['At home, by the lamp', '自家书桌'], count: 3 } }); return;
    case 'quiz': g.open({ k: 'quiz', ask: { where: ['Library', '图书馆'], count: 3 } }); return;
    case 'cook': cook(g); return;
    case 'read': g.open({ k: 'talk', i: 0, talk: { who: '', note: { title: ['The farm’s old almanac', '农场旧历书'], icon: 'page3' }, lines: [['“Plants wait for you. They only grow on the days you water.”', '「庄稼会等你的，哪天浇了水，哪天就长。」'], ['“Compost first, then seeds. A sprinkler waters the eight tiles around it.”', '「先撒堆肥再播种。洒水器管周围八格。」'], ['“Out of season, plants won’t grow outside. The greenhouse has no seasons.”', '「过了季节就会枯，温室里不分季节。」——这是{wen}的字迹。']] } }); return;
    case 'chest': { const k = 'home', p = (s.placed[k] ??= { k: 'chest', box: Array(S.CHEST).fill(null) }); void p; g.open({ k: 'chest', at: k }); return; }
    case 'feed': { const n = Math.min(5, S.count(s, 'hay')); if (!n) { g.say([`${s.animals.hay} days of hay in the loft. Bring more from the wheat field.`, `草棚里还有 ${s.animals.hay} 天的草。收小麦能攒干草，店里也有卖。`], { icon: 'hay' }); return; } S.take(s.bag, 'hay', n); s.animals.hay += n; toolSound('swish'); g.say([`Troughs filled: ${s.animals.hay} days of feed`, `添好了，够吃 ${s.animals.hay} 天`], { icon: 'hay' }); g.touch(); return; }
    case 'eggs': gather(g, 'egg', 'egg', ['No eggs just now', '现在没有蛋，明早再来']); return;
    case 'duckeggs': gather(g, 'duckegg', 'duckegg', ['The nests are empty', '窝里是空的']); return;
    case 'milk': gather(g, 'milk', 'milk', ['Already milked today', '今天挤过奶了']); return;
    case 'wool': gather(g, 'wool', 'wool', ['The fleece is still short', '羊毛还没长够']); return;
    case 'brush': g.say(['The horse leans into the brush', '马舒服地靠了过来'], { icon: 'heart' }); cue('rest'); return;
    case 'tank': s.can = S.CAN_MAX; cue('water'); toolSound('splash'); g.say(['The can is full', '水壶装满了'], { icon: 'drop' }); g.touch(); return;
    case 'nursery': nursery(g); return;
    case 'craft': g.open({ k: 'book', tab: 'craft' }); return;
    case 'gate': gate(g); return;
    case 'stars': g.open({ k: 'shop', name: ['Star exchange', '学习星兑换台'], who: 'mira', stock: S.PRIZES.map((_, i) => String(i)), kind: 'star' }); return;
    case 'progress': g.open({ k: 'book', tab: 'learn' }); return;
    case 'unit1': case 'unit2': case 'unit3': case 'unit4': {
      const u = +id[4], got = s.certs['u' + u];
      g.open({ k: 'choice', title: spot.label, body: got ? ['You’ve earned the certificate for this course.', '这门课的结业证书已经在你手里了。'] : ['Practice for a while, or take the unit challenge: eight problems. Get six right on the first try and you earn a certificate.', '可以先练几道，也可以直接参加单元挑战：8 道题里一次答对 6 道，学院就给你发结业证书。'], options: [
        { label: ['Practice', '练一练'], run: () => g.open({ k: 'quiz', ask: { where: ['Classroom', '学院教室'], unit: u, count: 5 } }) },
        { label: ['Unit challenge', '单元挑战'], run: () => g.open({ k: 'quiz', ask: { where: ['Unit challenge', '单元挑战'], unit: u, count: 8, need: 6, done: (n) => { if (n < 6 || s.certs['u' + u]) return; s.certs['u' + u] = s.day; S.bump(s, 'cert'); cue('level'); g.say(['Certificate received', '拿到结业证书了'], { icon: 'star' }); g.save(); g.touch(); } } }) },
        { label: ['Not now', '算了'], run: () => g.open(null) }] });
      return;
    }
    case 'review': g.open({ k: 'quiz', ask: { where: ['Reviewing mistakes', '错题复习'], review: true } }); return;
    case 'shop': at('bao', 'shop'); return;
    case 'smith': at('gard', 'smith'); return;
    case 'bakery': at('pip', 'bakery'); return;
    case 'eatery': at('rosa', 'eatery'); return;
    case 'tackle': at('nan', 'tackle'); return;
    case 'inn': g.open({ k: 'choice', title: ['Sit an hour by the fire?', '在炉火边坐一小时？'], body: ['Tea is on the house. One hour will pass.', '茶不收钱，时间会过去一小时。'], options: [{ label: ['Sit down', '坐一会儿'], run: () => { s.min += 60; g.open(null); cue('rest'); g.say(['The rain sounds nice from in here', '在屋里听外头的声音真舒服'], { icon: 'heart' }); g.touch(); } }, { label: ['Not now', '先不了'], run: () => g.open(null) }] }); return;
    case 'ferrydesk': g.open({ k: 'talk', i: 0, talk: { who: 'hale', lines: [['From the Academy Town pier you can sail to Turtle Isle, Star Sand and Harbor Town. Coconut Isle is a hop from the fishing village or the rainforest shore.', '学院小镇码头有船去龟岛、星沙洲和海港小镇。椰林岛从渔村或雨林海岸过去都很近。'], ['Bay Isle from the lighthouse pier, Mist Isle from Misty Cape. All free, and no schedule: the boat leaves when you board.', '湾心岛从灯塔码头走，雾岛从雾岬走。不收钱，也没有时刻表，你一上船就开。']] } }); return;
    case 'crates': g.open({ k: 'quiz', ask: { where: ['Counting the cargo', '清点货箱'], unit: 1, need: 1, done: (n) => { if (n && !s.log.includes('crate' + s.day)) { s.log.push('crate' + s.day); S.give(s.bag, 'wood', 5); g.say(NAME5, { icon: 'wood', n: 5 }); } } } }); return;
    default: if (!roomAct2(id, room.id, c)) g.say(['Nothing to do here', '这里没什么可做的']);
  }
}
const NAME5: T2 = ['Spare timber', '多出来的木头'];
function cook(g: Game) {
  const s = g.s, menu: { id: string; need: [string, number][] }[] = [{ id: 'soup', need: [['pumpkin', 1], ['milk', 1]] }, { id: 'salad', need: [['cabbage', 1], ['carrot', 1]] }, { id: 'bread', need: [['wheat', 3]] }];
  g.open({ k: 'choice', title: ['What shall we cook?', '今天做点什么？'], body: ['Pick a dish. It goes into the bag, still hot.', '选一道，做好就放进背包。'], options: menu.map((m) => ({ label: [`${ITEMS[m.id].en} (${m.need.map(([i, n]) => `${ITEMS[i].en} ${S.count(s, i)}/${n}`).join(', ')})`, `${ITEMS[m.id].zh}（${m.need.map(([i, n]) => `${ITEMS[i].zh} ${S.count(s, i)}/${n}`).join('、')}）`] as T2, run: () => { if (g.tell(S.craft(s, { id: m.id, n: 1, need: m.need }))) { cue('kettle'); g.open(null); } } })) });
}
function nursery(g: Game) {
  // the bench: a tray of seedlings already past the first two stages
  const s = g.s, h = S.held(s), crop = h?.id.startsWith('seed_') ? (h.id.slice(5) as Crop) : null;
  if (!crop) { g.say(['Hold some seeds: the bench gives them a two-stage head start in an empty bed', '手里拿着种子来：育苗台会把苗直接种进空畦，早两个阶段'], { icon: 'seed_tomato' }); return; }
  const k = Object.keys(s.green).find((q) => !s.green[q].crop && !s.green[q].sprinkler && s.green[q].st !== 'harvested');
  if (!k) { g.say(['Till an empty bed in here first', '先在温室里翻一格空畦'], { warn: true }); return; }
  if (g.tell(S.sow(s, s.green, k, h!.id))) { s.green[k].stage = 2; s.green[k].d = 0; cue('sow'); g.on.field2?.(); g.say(['A seedling set out', '一株苗移栽好了'], { icon: crop }); }
}
function gate(g: Game) {
  const d = g.s.learn.daily, left = 3 - d.right;
  if (d.claimed) { g.say(['You finished today’s three. New ones tomorrow.', '今天的三题做完了，明天有新的。'], { icon: 'star' }); return; }
  if (left <= 0) { d.claimed = true; g.s.learn.stars += 3; g.say(['Daily challenge: three stars', '每日三题完成：学习星 +3'], { icon: 'star', n: 3 }); cue('level'); g.touch(); return; }
  g.open({ k: 'quiz', ask: { where: ['Today’s three', '今日三题'], need: left, done: () => { if (d.right >= 3 && !d.claimed) gate(g); } } });
}
function mineAct(spot: Spot, m: MineLevel, c: Ctx) {
  const { g } = c, s = g.s, day = s.day;
  if (spot.id === 'up') { if (m.level === 1) c.enter(null); else lift(m, c, -1); return; }
  if (spot.id === 'down') { c.enter('mine' + (m.level + 1)); return; }
  if (spot.id === 'seal') {
    if (m.door!.open) { if (m.level < 9) c.enter('mine' + (m.level + 1)); else vault(m, g); return; }
    g.open({ k: 'quiz', ask: { where: ['The sealed door', '石门上的题'], seal: m.level, level: Math.min(2, Math.floor(m.level / 3) - 1), need: 1, done: (n) => {
      if (!n) return; s.mine.seals.push(m.level); m.door!.open = true; spot.label = m.level < 9 ? ['Through the door, down', '穿过石门往下走'] : ['The treasure vault', '宝库']; if (m.level === 3) S.bump(s, 'mine', 3); cue('level'); toolSound('clink'); g.say(['The stone door grinds open', '石门轰隆隆地开了'], { icon: 'stone' }); g.save(); g.touch();
    } } }); return;
  }
  if (spot.id === 'mchest') { if (m.box!.open) { g.say(['Empty', '已经空了']); return; } const got = [[{ id: 'copper', n: 6 }, { id: 'coal', n: 3 }], [{ id: 'iron', n: 6 }, { id: 'amethyst', n: 1 }], [{ id: 'gold', n: 5 }, { id: 'topaz', n: 1 }]][m.zone]; if (!got.every((q) => S.room(s.bag, q.id, q.n))) { g.say(['The bag is full', '背包满了'], { warn: true }); return; } for (const q of got) S.give(s.bag, q.id, q.n); g.got(got); m.box!.open = true; s.log.push(`chest${m.level}@${day}`); cue('coin'); g.touch(); return; }
  if (spot.id === 'rune') { if (m.stone!.done) { g.say(['The runes are quiet for the rest of the day', '石碑今天安静了']); return; } g.open({ k: 'quiz', ask: { where: ['The rune stone', '发光的石碑'], level: m.zone === 0 ? 0 : 1, need: 1, done: (n) => { if (!n) return; m.stone!.done = true; s.log.push(`rune${m.level}@${day}`); const id = ['quartz', 'amethyst', 'topaz'][m.zone]; S.give(s.bag, id); g.got([{ id, n: 1 }]); cue('level'); g.touch(); } } }); }
}
function vault(m: MineLevel, g: Game) { const s = g.s, k = 'vault'; if (s.log.includes(k)) { g.say(['Only an echo now', '里面只剩回声了']); return; } s.log.push(k); for (const [id, n] of [['gold', 10], ['topaz', 3], ['amethyst', 3]] as [string, number][]) { S.give(s.bag, id, n); g.got([{ id, n }]); } cue('level'); g.touch(); void m; }
/** On the ladder: one level up, or all the way out. */
function lift(m: MineLevel, c: Ctx, d: number) { c.g.open({ k: 'choice', title: ['The ladder', '梯子'], body: ['The basket on the rope goes straight to the surface.', '旁边的吊篮可以直接回到地面。'], options: [{ label: ['One level up', '上一层'], run: () => { c.g.open(null); c.enter('mine' + (m.level + d)); } }, { label: ['To the surface', '回到地面'], run: () => { c.g.open(null); c.enter(null); } }] }); }
/** At the mouth: down the ladder, or the basket to a level already sealed open. */
export function mineDoor(g: Game, enter: (id: string) => void) {
  const stops = g.s.mine.seals.filter((x) => x < 9).map((x) => x + 1);
  if (!stops.length) { enter('mine1'); return; }
  g.open({ k: 'choice', title: ['North mine', '北岭矿洞'], body: ['The basket stops below every door you have opened.', '吊篮能停在你打开过的石门下面一层。'], options: [1, ...stops].map((n) => ({ label: [`Level ${n}`, `第 ${n} 层`] as T2, run: () => { g.open(null); enter('mine' + n); } })) });
}
// ------------------------------------------------------- sample farms
const STAGE = [0, 1, 2, 3, 4, 5, 5];
/** Lay one of the three sample farms (or clear the fields). Only the trial farm changes. */
export function layField(s: State, id: 'A' | 'B' | 'C' | null) {
  const hash = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const home = s.placed.home; s.tiles = {}; s.placed = home ? { home } : {};
  if (!id) return;
  for (const p of FARM_LAYOUTS[id].patches) p.map.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const tx = p.tx + i, ty = p.ty + j, k = S.tk(tx, ty), t: S.Tile = { st: ch === 'W' || ch === 'o' ? 'wet' : ch === 'D' ? 'dry' : ch === 'H' ? 'harvested' : 'tilled', d: 0, stage: 0, bare: 0, seed: hash(tx, ty) };
    delete s.debris[k];
    if (ch === 'o') t.sprinkler = true;
    const r = p.rows[j];
    if (r && ch !== 'o' && (ch === 'W' || ch === 'D') && !(r[0] === 'pumpkin' && (i + j) % 2) && hash(tx * 3, ty * 7) > 0.06) { t.crop = r[0] as Crop; t.stage = Math.max(0, STAGE[r[1]] - (hash(tx * 5, ty * 3) < 0.16 ? 1 : 0)); if (CROP_RULES[t.crop].support) t.trellis = true; }
    s.tiles[k] = t;
  }));
  for (const [k, x, y] of FARM_LAYOUTS[id].props) if (k === 'scarecrow' || k === 'chest') { const key = S.tk(Math.floor(x / TILE), Math.floor((y - 4) / TILE)); if (!s.tiles[key]) { delete s.debris[key]; s.placed[key] = k === 'chest' ? { k: 'chest', box: Array(S.CHEST).fill(null) } : { k: 'scarecrow' }; } }
}
