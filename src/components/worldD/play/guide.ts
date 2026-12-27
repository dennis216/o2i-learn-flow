// Round 17: the first days, told by doing them. One thing at a time, each
// ticked off by what the player really did, none of it timed, all of it can
// be put aside and taken up again. Everything it knows is in the save: a
// step is either true of the farm or it is not, so leaving in the middle
// costs nothing. It also keeps the list of what can be followed on the map.
import * as S from './sim.ts';
import type { State } from './sim.ts';
import type { Game } from './game.ts';
import { CHAPTERS, openSteps, stageOf } from './story.ts';
import { sideList } from './favours.ts';
import { fill } from './names.ts';
import { keyName, keyOf, type KeyId } from './keys.ts';
import { cue } from './cue.ts';
import { ITEMS } from './items.ts';
import { placeOf } from './places.ts';
type T2 = [string, string];
/** Where something is: b: a house, i: a spot in a room, p: a person, xy: a point, s: a thing out of doors. */
export type Aim = string;
export type Glow = 'bag' | 'map' | 'act' | 'use' | 'hoe' | 'can' | 'seed' | 'guide';
export type Step = { id: string; goal: T2; how: (k: Keys) => T2; at?: Aim; done: (s: State) => boolean; glow?: Glow; /** how far along, of how many */ n?: (s: State) => [number, number]; /** what it comes to just now, if that changes from day to day */ now?: (s: State, k: Keys) => { how: T2; at: Aim } };
export type Phase = { id: string; title: T2; gold: number; items?: [string, number][]; steps: Step[]; /** any so many of them, in any order */ any?: number };
export type Keys = { touch: boolean; k: (id: KeyId) => string; z: (id: KeyId) => string };
export const keysOf = (g: Game): Keys => { const m = g.cfg.keys; return { touch: typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, k: (id) => keyName(keyOf(id, m), (e) => e), z: (id) => keyName(keyOf(id, m), (_e, z) => z) }; };
const did = (s: State, k: string) => !!s.tips['g_' + k];
/** Something was done that nothing else in the save remembers. */
export const mark = (s: State, k: string) => { if (did(s, k)) return false; s.tips['g_' + k] = true; return true; };
const act = (k: Keys): T2 => (k.touch ? ['tap the hand button', '点右下角的小手'] : [`press ${k.k('act')}`, `按 ${k.z('act')}`]);
const use = (k: Keys): T2 => (k.touch ? ['tap the big button', '点右下角的大按钮'] : [`click it or press ${k.k('use')}`, `点一下或按${k.z('use')}`]);
const tiles = (s: State, f: (t: S.Tile) => boolean) => Object.values(s.tiles).filter(f).length;
const BED = 6;
const some = (s: State, f: (t: S.Tile) => boolean) => Object.values(s.tiles).some(f);
export const FIELD: Aim = 'xy:2992,2704';
/** The next bit of ground a job is about: the nearest one still waiting for it. */
export function soilAt(s: State, job: string, x: number, y: number): [number, number] {
  let out: [number, number] | null = null, bd = 1e9;
  for (const [k, t] of Object.entries(s.tiles)) {
    if (job === 'till' || (job === 'sow' ? t.crop : job === 'water' ? !t.crop || t.st === 'wet' : !S.ripe(t))) continue;
    const [i, j] = S.un(k), px = i * 16 + 8, py = j * 16 + 8, d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; out = [px, py]; }
  }
  if (out) return out; const [a, b] = FIELD.slice(3).split(',').map(Number);
  // the open ground is all one field: standing anywhere on it is being there
  return x > 2928 && x < 3216 && y > 2656 && y < 2944 ? [x, y] : [a, b];
}
export const PHASES: Phase[] = [
  { id: 'morning', title: ['Your first morning', '第一个早晨'], gold: 0, steps: [
    { id: 'out', goal: ['Go outside', '走到屋外'], at: 'p:mira', done: (s) => did(s, 'out') || !!s.tale.grant17, how: (k) => (k.touch ? ['Press and hold where you want to walk. The door is at the bottom of the room.', '按住想去的方向就会走过去。门在屋子下边。'] : ['Walk with WASD or the arrow keys, or hold the mouse button. Hold Shift to run. The door is at the bottom of the room.', '用 WASD 或方向键走路，按住鼠标也行；按住 Shift 会跑。门在屋子下边。']) },
    { id: 'meet', goal: ['Talk to {mira} by the house', '和屋外的{mira}说话'], at: 'p:mira', done: (s) => !!s.tale.grant17, glow: 'act', how: (k) => [`Walk up to someone and ${act(k)[0]}. The small arrow at your feet shows the way.`, `走到人身边，${act(k)[1]}。脚边的小箭头会一直给你指路。`] },
    { id: 'map', goal: ['Open the map and find the general store', '打开地图，找到杂货店'], done: (s) => did(s, 'map') || did(s, 'in_B05'), glow: 'map', how: (k) => (k.touch ? ['Tap the map button at the top right. The store has a basket of vegetables on its sign.', '点右上角的地图。招牌上画着一篮菜的就是杂货店。'] : [`Press ${k.k('map')}. The store has a basket of vegetables on its sign.`, `按 ${k.z('map')}。招牌上画着一篮菜的就是杂货店。`]) },
  ] },
  { id: 'shop', title: ['Your first tools', '买齐第一套工具'], gold: 0, items: [['bread', 2]], steps: [
    { id: 'store', goal: ['Follow {mira} to the general store', '跟着{mira}去杂货店'], at: 'b:B05', done: (s) => did(s, 'in_B05') || S.NEEDS.every((q) => S.owns(s, q)), how: (k) => [`She waits if you stop to look around. At the door, ${act(k)[0]} to go in.`, `她会停下来等你，路上想看什么都行。到了门口${act(k)[1]}${k.touch ? '' : ' '}进去。`] },
    { id: 'keeper', goal: ['Talk to {bao} at the counter', '和柜台后的{bao}说话'], at: 'i:B05:shop', done: (s) => did(s, 'shop') || S.NEEDS.every((q) => S.owns(s, q)), glow: 'act', how: (k) => [`Walk up to the counter and ${act(k)[0]}.`, `走到柜台前，${act(k)[1]}。`] },
    { id: 'hoe', goal: ['Buy a hoe', '买一把锄头'], at: 'i:B05:shop', done: (s) => S.owns(s, 'hoe'), how: () => ['The things you need are at the top of the list. The rest can wait.', '今天用得上的都排在最前面，别的以后再买。'] },
    { id: 'can', goal: ['Buy a watering can', '买一个水壶'], at: 'i:B05:shop', done: (s) => S.owns(s, 'can'), how: () => ['Crops only grow on the days you water them.', '作物哪天浇了水，哪天才会长。'] },
    { id: 'seed', goal: ['Buy six carrot seeds', '买 6 粒胡萝卜种子'], at: 'i:B05:shop', done: (s) => s.bag.some((b) => !!b && ITEMS[b.id].cat === 'seed') || some(s, (t) => !!t.crop) || !!s.tale.first17, how: () => ['Carrots are quick to grow. You’ll have coins left over; keep them.', '胡萝卜长得快。买完还会剩些金币，先留着。'] },
    { id: 'bar', goal: ['Put them on your toolbar', '把它们放进快捷栏'], done: (s) => !!s.tale.bar17, glow: 'bag', how: (k) => (k.touch ? ['Open the bag at the top right. Tap a tool, then “Move to toolbar”.', '点右上角的背包，点一下工具，再点「放到快捷栏」。'] : [`Press ${k.k('bag')} to open the bag. Click a tool, then “Move to toolbar”, or drag it to the top row.`, `按 ${k.z('bag')} 打开背包，点一下工具，再点「放到快捷栏」，直接拖到第一行也行。`]) },
  ] },
  { id: 'plant', title: ['A bed of your own', '种下第一块地'], gold: 30, steps: [
    { id: 'back', goal: ['Go back to the open ground by your house', '回到屋前的空地'], at: FIELD, done: (s) => did(s, 'field') || some(s, () => true), how: () => ['Walk, or take the free coach: the stop is just west of the store.', '可以走回去，也可以坐免费马车：驿站就在杂货店西边。'] },
    { id: 'till', goal: ['Pick the hoe and till six tiles', '拿起锄头，翻六格地'], at: 'f:till', n: (s) => [tiles(s, () => true), BED], done: (s) => tiles(s, () => true) >= BED || some(s, (t) => !!t.crop) || !!s.tale.first17, glow: 'hoe', how: (k) => (k.touch ? [`Tap the hoe on the toolbar, face the grass and ${use(k)[0]}.`, `点快捷栏上的锄头，面向草地，${use(k)[1]}。`] : [`Choose the hoe with the number keys or the wheel, stand on grass, then ${use(k)[0]}.`, `按数字键或滚轮选锄头，站在草地上，${use(k)[1]}。`]) },
    { id: 'sow', goal: ['Plant the seeds in the tilled soil', '把种子种进翻好的土里'], at: 'f:sow', n: (s) => [tiles(s, (t) => !!t.crop), BED], done: (s) => tiles(s, (t) => !!t.crop) >= BED || (some(s, (t) => !!t.crop) && !s.bag.some((b) => !!b && b.id.startsWith('seed_'))) || !!s.tale.first17, glow: 'seed', how: (k) => [`Choose the seeds, face the soil and ${use(k)[0]}.`, `选中种子，对着翻好的土${use(k)[1]}。`] },
    { id: 'water', goal: ['Water every one of them', '每一株都浇上水'], at: 'f:water', n: (s) => [tiles(s, (t) => !!t.crop && t.st === 'wet'), Math.max(1, tiles(s, (t) => !!t.crop))], done: (s) => (some(s, (t) => !!t.crop) && !some(s, (t) => !!t.crop && t.st !== 'wet')) || !!s.tale.first17 || s.day > 1, glow: 'can', how: (k) => [`Choose the watering can and ${use(k)[0]}. Wet soil turns dark. It never runs dry.`, `选中水壶，对着种子${use(k)[1]}。浇过的土颜色会变深，水壶里的水用不完。`] },
  ] },
  { id: 'academy', title: ['The Math Academy', '第一次去数学学院'], gold: 40, steps: [
    { id: 'hall', goal: ['Go to the Math Academy', '去数学学院'], at: 'b:B02', done: (s) => did(s, 'in_B02') || did(s, 'lesson'), how: () => ['North of the square in town. The sign is an open book. The arrow knows the way.', '在镇上广场北边，招牌是一本打开的书。跟着箭头走就能到。'] },
    { id: 'prof', goal: ['Say hello to {chen}', '和{chen}打个招呼'], at: 'p:chen', done: (s) => did(s, 'prof') || did(s, 'lesson'), glow: 'act', how: () => ['He’ll explain how lessons work here, and let you choose a topic.', '他会告诉你这儿怎么上课，再让你挑一个主题。'] },
    { id: 'first', goal: ['Try one problem', '做一道题试试'], at: 'p:chen', done: (s) => did(s, 'lesson'), how: () => ['Wrong answers cost nothing. Every problem has hints, and a worked solution afterward.', '做错不扣东西。每道题都有提示，答完能看完整解法。'] },
    { id: 'star', goal: ['See what stars can buy', '看看学习星能换什么'], at: 'i:B02:stars', done: (s) => did(s, 'stars'), how: () => ['Each right answer earns a star, and coins the first time. The exchange desk is in the lower left of the hall.', '答对一题得一颗学习星，第一次答对还有金币。兑换台在大厅左下角。'] },
  ] },
  { id: 'home', title: ['A place to come home to', '把日子过起来'], gold: 60, items: [['seed_wheat', 6]], steps: [
    { id: 'chest', goal: ['Open the cupboard in the farmhouse', '打开农舍里的储物柜'], at: 'i:F01:chest', done: (s) => did(s, 'chest'), how: () => ['What you don’t need to carry can wait here. The bed is next to it.', '暂时用不上的东西都能放在这儿，旁边就是床。'] },
    { id: 'decor', goal: ['Move something in the house', '在屋里挪一件家具'], at: 'i:F01:decor', done: (s) => did(s, 'decor'), how: (k) => (k.touch ? ['Open the book by the door to arrange the house.', '打开门边的册子就能布置屋子。'] : ['Press H indoors, or open the book by the door.', '在屋里按 H，或者翻开门边的册子。']) },
    { id: 'sleep', goal: ['Sleep till morning', '上床睡一觉'], at: 'i:F01:bed', done: (s) => s.day > 1, how: () => ['You can sleep at any hour. Overnight, watered crops grow and the shipping box is paid out.', '什么时候想睡都行。过一夜，浇过水的作物会长大，出售箱也会结账。'] },
    { id: 'reap', goal: ['Water each morning, then harvest', '每天早上浇水，熟了就收'], at: 'f:reap', now: (s, k) => {
      if (some(s, (t) => S.ripe(t))) return { at: 'f:reap', how: [`They’re ready. Walk up and ${act(k)[0]}.`, `熟了！走过去${act(k)[1]}，收下来。`] };
      if (some(s, (t) => !!t.crop && t.st !== 'wet')) return { at: 'f:water', how: ['They’re thirsty this morning. Water each one.', '今天还没浇水，每一株都浇一遍。'] };
      if (some(s, (t) => !!t.crop)) return { at: 'i:F01:bed', how: ['All watered. They grow overnight, so look around town, then sleep and check tomorrow.', '今天都浇过了，作物夜里才长。想逛就逛逛，睡一觉明天再来看。'] };
      return s.bag.some((b) => !!b && b.id.startsWith('seed_')) ? { at: 'f:sow', how: ['Nothing is growing yet. Plant some seeds.', '地里还没有作物，先种几粒种子。'] } : { at: 'i:B05:shop', how: ['Out of seeds? {bao} has more, and helps newcomers who are short of coins.', '种子用完了就去找{bao}，手头紧也能先赊给新来的。'] };
    }, done: (s) => !!s.tale.first17 || s.stats.harvested > 0, how: (k) => [`The first crop comes up fast: about two nights. When the carrots stand tall, walk up and ${act(k)[0]}.`, `歇了多年的地，第一茬长得特别快，两夜就熟。胡萝卜长高了就走过去${act(k)[1]}。`] },
    { id: 'sell', goal: ['Sell some of the harvest', '卖掉一些收成'], at: 's:bin', done: (s) => s.stats.earned > 0 || s.bin.length > 0 || did(s, 'sold'), how: () => ['Drop it in the shipping box by the house, or sell it to {bao}. Same price.', '放进屋前的出售箱，或者卖给{bao}，价钱一样。'] },
  ] },
  { id: 'free', title: ['Wherever you like', '想去哪儿就去哪儿'], gold: 120, any: 3, steps: [
    { id: 'v_B09', goal: ['Meet the animals at the pet shop', '去宠物店看看小动物'], at: 'b:B09', done: (s) => did(s, 'in_B09'), how: () => ['Any three of these. There’s no hurry, and nothing closes.', '任选三处就行。不赶时间，什么时候去都可以。'] },
    { id: 'v_B03', goal: ['Read in the library', '去图书馆坐坐'], at: 'b:B03', done: (s) => did(s, 'in_B03'), how: () => ['Problems you’ve missed can be redone here for double stars.', '做错的题可以在这里重做，学习星翻倍。'] },
    { id: 'v_MUS', goal: ['Visit the museum', '逛逛博物馆'], at: 'b:MUS', done: (s) => did(s, 'in_MUS'), how: () => ['Half the cases are still empty.', '一半的展柜还空着。'] },
    { id: 'v_harbor', goal: ['See the harbor town', '去海港小镇看看'], at: 'b:B12', done: (s) => did(s, 'harbor'), how: () => ['On foot along the coast road, or by ferry from the town pier.', '可以沿海边的路走，也可以从镇上码头坐船。'] },
    { id: 'v_mine', goal: ['Look into the north mine', '去北岭矿洞探一探'], at: 'b:F16', done: (s) => did(s, 'mine') || s.mine.deepest > 0, how: () => ['Bring a pickaxe if you want the ore.', '想挖矿的话，记得先买把镐子。'] },
    { id: 'v_W01', goal: ['Climb to the observatory', '爬到天文观测站'], at: 'b:W01', done: (s) => did(s, 'in_W01'), how: () => ['Go after dark if you can. That’s when the telescope is worth the climb.', '晚上去最好，望远镜里看得最清楚。'] },
    { id: 'v_W03', goal: ['Walk to the forest museum', '走去森林自然博物馆'], at: 'b:W03', done: (s) => did(s, 'in_W03'), how: () => ['West of the farm, under the old trees.', '在农场西边的老树林里。'] },
    { id: 'v_isle', goal: ['Take a boat to another island', '坐船去别的小岛'], at: 's:ferry0a', done: (s) => did(s, 'isle'), how: () => ['Every ferry is free. The nearest pier is south of town.', '渡船都不收钱，最近的码头在小镇南边。'] },
  ] },
];
const phaseDone = (p: Phase, s: State) => (p.any ? p.steps.filter((q) => q.done(s)).length >= p.any : p.steps.every((q) => q.done(s)));
/** 1 going on, 2 finished, 3 put aside. Farms from before have none. */
export const guideOn = (s: State) => s.tale.guide === 1;
export function guideNow(s: State): { p: Phase; n: number; at: Step } | null {
  if (!guideOn(s)) return null;
  const n = PHASES.findIndex((p) => !s.tale['g17_' + p.id]); if (n < 0) return null;
  const p = PHASES[n]; return { p, n, at: p.steps.find((q) => !q.done(s)) ?? p.steps[p.steps.length - 1] };
}
/** Is the player at this step (or before it)? */
const upTo = (s: State, phase: string, step?: string) => { const w = guideNow(s); if (!w || w.p.id !== phase) return false; if (!step) return true; const i = w.p.steps.findIndex((q) => q.id === step), j = w.p.steps.indexOf(w.at); return j <= i; };
let last = '';
/** Look over what has been done: ticks, and what a finished part gives. */
export function settleGuide(g: Game) {
  const s = g.s, w = guideNow(s); if (!w) { last = ''; return; }
  if (phaseDone(w.p, s)) {
    s.tale['g17_' + w.p.id] = s.day; if (w.p.gold) s.gold += w.p.gold; for (const [id, n] of w.p.items ?? []) S.grant(s, id, n);
    g.feats.push({ k: 'guide', id: w.p.id }); cue('morning');
    if (!guideNow(s)) s.tale.guide = 2;
    last = ''; g.save(); return;
  }
  const at = w.p.id + ':' + w.at.id, was = last; last = at;
  if (was && was !== at && was.startsWith(w.p.id + ':')) { const q = w.p.steps.find((x) => was === w.p.id + ':' + x.id); if (q?.done(s)) { g.ticked = { id: q.id, at: performance.now() }; cue('right'); } }
}
/** Coins for settling in: by hand, or from whoever the player meets first. */
export function grant17(g: Game) { const s = g.s; if (!s.tale.new17 || s.tale.grant17) return false; s.tale.grant17 = s.day; s.gold += S.GRANT; g.say(['Settling-in grant', '安家补贴'], { icon: 'coin', n: S.GRANT }); cue('coin'); return true; }
export function skipGuide(g: Game) { const s = g.s; s.tale.guide = 3; grant17(g); s.tale.bar17 ??= s.day; delete s.track; g.say(['The guide is put away. Your handbook has it whenever you want it.', '引导已收起，想看随时翻岛屿手册'], { icon: 'handbook' }); g.save(); g.touch(); }
export function resumeGuide(g: Game) { const s = g.s; s.tale.guide = 1; delete s.track; g.save(); g.touch(); }
/** Nothing more to do in this part, or not in the mood for it. */
export function skipPhase(g: Game) { const s = g.s, w = guideNow(s); if (!w) return; if (w.n < 2) grant17(g); if (w.p.id === 'shop') s.tale.bar17 ??= s.day; s.tale['g17_' + w.p.id] = s.day; if (!guideNow(s)) s.tale.guide = 2; cue('page'); g.save(); g.touch(); }

// ---- the people who help with it
/** Where someone waits while the guide needs them. */
export function guidePost(s: State, id: string): string | null {
  if (id === 'mira' && upTo(s, 'morning', 'meet')) return '=2846,2588';
  if (id === 'bao' && (upTo(s, 'morning') || upTo(s, 'shop', 'seed'))) return 'B05';
  if (id === 'chen' && upTo(s, 'academy')) return 'B02';
  return null;
}
/** Somebody walks ahead, and to where. */
export const guideLead = (s: State): { who: string; to: Aim } | null => (s.tale.grant17 && !did(s, 'in_B05') && (upTo(s, 'morning') || upTo(s, 'shop', 'store')) ? { who: 'mira', to: 'b:B05' } : null);
const UNIT: T2[] = [['Polynomials and rational functions', '多项式与有理函数'], ['Exponentials and logarithms', '指数与对数函数'], ['Trig and polar coordinates', '三角函数与极坐标'], ['Parametrics, vectors, matrices', '参数、向量与矩阵']];
/** The first problem: a topic of one's own choosing, an easy one, as many goes as one likes. */
export function firstLesson(g: Game) {
  g.open({ k: 'choice', title: ['What would you like to start with?', '想从哪个主题开始？'], body: ['Just one easy problem to see how it works. You can change topics any time.', '先来一道基础题熟悉一下，主题以后随时能换。'], options: UNIT.map((label, u) => ({ label, run: () => { const n = g.s.learn.asked; g.open({ k: 'quiz', ask: { where: ['First lesson', '第一课'], unit: u + 1, level: 0, need: 1, done: () => { if (g.s.learn.asked > n) mark(g.s, 'lesson'); g.touch(); } } }); } })) });
}
export function guideTalk(g: Game, id: string): boolean {
  const s = g.s, w = guideNow(s); if (!w) return false;
  if (id === 'mira' && upTo(s, 'morning', 'meet')) {
    S.meet(s, 'mira'); mark(s, 'out');
    g.open({ k: 'talk', i: 0, talk: { who: 'mira', lines: [
      ['Good morning, {me}! Did the old house let you sleep?', '早呀，{me}！老房子睡得还习惯吗？'],
      ['The town gives everyone who moves here a settling-in grant. Three hundred coins. This one’s yours.', '镇上给每位新住户准备了一笔安家补贴，三百金币，这份是你的。'],
      ['All this ground is yours to plant. But your grandfather’s hoe rusted through years ago, so you’ll want a new one.', '屋前这片地都归你，想种什么都行。只是你爷爷那把锄头早就锈断了，得买把新的。'],
      ['{bao} runs the general store in town. I’m heading that way. Shall we walk?', '镇上{bao}的杂货店里都有。我正好要过去，一起走吧？'],
    ], then: [{ label: ['Let’s go', '走吧'], run: () => { grant17(g); g.open(null); g.save(); } }] } });
    return true;
  }
  if (id === 'mira' && guideLead(s)) { g.open({ k: 'talk', i: 0, talk: { who: 'mira', lines: [['This way. No hurry; the road’s nicer slowly.', '走这边。不着急，这条路慢慢走才好看。'], ['Look for the sign with the vegetables on it. Every shop here hangs out a picture.', '看见画着一篮菜的招牌就到了。岛上每家店都挂着自己的招牌，好认。']] } }); return true; }
  if (id === 'bao' && w.p.id === 'shop' && !did(s, 'shop')) {
    S.meet(s, 'bao');
    g.open({ k: 'talk', i: 0, talk: { who: 'bao', lines: [
      ['New face! You’ll be the one from the farmhouse.', '生面孔呀！你就是住进老农舍的那位吧。'],
      ['Don’t buy the whole shop. A hoe, a can and a few seeds, and you’re a farmer. Keep the rest of your coins.', '别一口气全买了。一把锄头、一个水壶，再带几粒种子，就能开张了。剩下的钱留着。'],
      ['And if you ever run dry, come and see me. I lend tools. Nobody on this island goes without a hoe.', '哪天要是手头空了，就来找我，工具可以先借你用。在这岛上，谁也不会没有锄头使。'],
    ], then: [{ label: ['See what’s for sale', '看看货架'], run: () => { mark(s, 'shop'); g.on.shop?.('shop'); } }] } });
    return true;
  }
  if (id === 'chen' && upTo(s, 'academy', 'first')) {
    S.meet(s, 'chen'); const again = did(s, 'prof'); mark(s, 'prof');
    g.open({ k: 'talk', i: 0, talk: { who: 'chen', lines: again ? [['Ready? Pick whatever you’re curious about.', '准备好了？挑一个你好奇的。']] : [
      ['Ah, the farmhouse. Sit anywhere. We don’t take attendance, and nobody is ranked.', '哦，农舍那位。随便坐，这儿不点名，也不排名次。'],
      ['Pick a topic you want to understand. If you’re stuck, take a hint. Every problem comes with its full solution.', '想弄懂哪一块就挑哪一块。卡住了就看提示，每道题答完都有完整的解法。'],
      ['Right answers earn stars, and stars can be traded for things your farm will like. A wrong one costs nothing. It only shows you where to dig.', '答对得学习星，星星能换农场用得上的东西。答错什么也不扣，只是告诉你该往哪儿挖。'],
    ], then: [{ label: ['Pick a topic', '挑一个主题'], run: () => firstLesson(g) }, { label: ['Later', '等会儿再来'], run: () => g.open(null) }] } });
    return true;
  }
  return false;
}
/** What the shop puts at the top of its list for a beginner. */
export const wantsOf = (s: State): string[] => (upTo(s, 'shop') || upTo(s, 'morning') ? ['hoe', 'can', 'seed_carrot'] : []);

// ---- what can be followed
export type Track = { key: string; kind: 'guide' | 'story' | 'task' | 'side'; tag: T2; icon: string; title: T2; steps: { text: T2; done: boolean; now: boolean; aim?: Aim; id?: string }[]; how?: T2; gold?: number; items?: [string, number][]; at?: Aim; count?: [number, number] };
const QUEST_AT: Partial<Record<S.QuestId, Aim>> = { harvest: 'f:reap', plant: 'f:till', learn: 's:desk', neighbors: 'b:B04', home: 'i:F01:decor', museum: 'b:MUS', cert: 'b:B02', works: 'i:B01:revival', mine: 'b:F16', ferry: 's:ferry0a' };
const aimOf = (x: { who?: string; spot?: string; at?: string | [number, number] }): Aim | undefined => (x.who ? 'p:' + x.who : x.spot && typeof x.at === 'string' ? `i:${x.at}:${x.spot}` : typeof x.at === 'string' ? 'b:' + x.at : x.at ? `xy:${x.at[0]},${x.at[1]}` : undefined);
export function tracks(g: Game): Track[] {
  const s = g.s, out: Track[] = [], w = guideNow(s), K = keysOf(g);
  if (w) {
    const pick = w.p.any ? w.p.steps.find((q) => 'step:' + q.id === s.trackStep && !q.done(s)) ?? w.at : w.at;
    const nw = pick.now?.(s, K);
    out.push({ key: 'guide', kind: 'guide', tag: ['Getting started', '新手引导'], icon: 'handbook', title: w.p.title, gold: w.p.gold || undefined, items: w.p.items, how: fill(nw?.how ?? pick.how(K)), at: nw?.at ?? pick.at, count: w.p.any ? [w.p.steps.filter((q) => q.done(s)).length, w.p.any] : undefined,
      steps: w.p.steps.map((q) => ({ text: ((g2) => (q.n && q === pick && !q.done(s) ? (g2.map((x) => `${x}  ${Math.min(...q.n!(s))}/${q.n!(s)[1]}`) as T2) : g2))(fill(q.goal)), done: q.done(s), now: q === pick, aim: q === pick ? nw?.at ?? q.at : q.at, id: q.id })) });
  }
  const st = openSteps(s), ch = stageOf(s);
  if (st.length && ch) out.push({ key: 'story', kind: 'story', tag: [`Chapter ${ch.c.n}`, `主线 · 第${'一二三四五六'[ch.c.n - 1]}章`], icon: 'star', title: ch.c.title, gold: ch.c.n * 100, at: aimOf((st.find((q) => 'step:' + q.id === s.trackStep) ?? st[0]) as never), steps: st.map((q, i) => ({ text: fill(q.goal), done: false, now: s.trackStep ? 'step:' + q.id === s.trackStep : !i, aim: aimOf(q as never), id: q.id })) });
  // while the guide speaks of the same thing, the list does not say it twice
  const hush = w && w.n < 5 ? ['harvest', 'plant', 'learn', 'home', 'neighbors'] : [];
  for (const q of S.openQuests(s)) if (!hush.includes(q.id)) { const e = s.quests[q.id]!; out.push({ key: 'q:' + q.id, kind: 'task', tag: ['Island task', '岛上的事'], icon: 'scroll', title: [q.en, q.zh], gold: q.gold, items: q.items?.map((i) => [i.id, i.n] as [string, number]), at: QUEST_AT[q.id], how: [q.de, q.dz], count: [e.n, q.goal], steps: [] }); }
  for (const d of sideList(s)) out.push({ key: 'side_' + d.id, kind: 'side', tag: ['Side story', '支线'], icon: d.icon, title: d.title, steps: [] });
  return out;
}
/** The one followed now: the player's choice, or the first there is. */
export function tracked(g: Game): Track | null {
  const all = tracks(g), k = g.s.track; if (k === 'none') return null;
  return all.find((q) => q.key === k) ?? all[0] ?? null;
}
/** Where the arrow points: a place picked on the map comes before the task. */
export function aimNow(g: Game): { aim: Aim; pin: boolean } | null { const s = g.s; if (s.pin) return { aim: s.pin, pin: true }; const q = tracked(g); return q?.at ? { aim: q.at, pin: false } : null; }
export function pinTo(g: Game, aim: Aim | null) { if (aim) g.s.pin = aim; else delete g.s.pin; g.auto = false; g.save(); g.touch(); }
export const aimName = (g: Game, aim: Aim): T2 | null => { const [k, a] = aim.split(':'); if (k === 'b' || k === 'i') return fill(placeOf(a)?.name ?? [a, a]); if (k === 'p') return fill([`{${a}}`, `{${a}}`]); if (k === 'xy' || k === 'f') return k === 'f' || aim === FIELD ? ['your field', '屋前空地'] : ['the marked spot', '标记的地点']; void g; return null; };
/** For the handbook: the parts already behind. */
export const partsDone = (s: State) => PHASES.filter((p) => s.tale['g17_' + p.id]).length;
void CHAPTERS;
