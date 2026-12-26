// Putting the island right: a handful of places fallen idle since the storm.
// Each asks for materials and coins once, and then does something that can
// be seen or used from that day on (`State.works`: id to the day).
import * as S from './sim.ts';
import type { State } from './sim.ts';
import type { Game } from './game.ts';
import { ITEMS } from './items.ts';
import { cue } from '../../islandAudio';
type T2 = [string, string];
export type Work = { id: string; name: T2; d: T2; done: T2; need: [string, number][]; gold: number };
export const WORKS: Work[] = [
  { id: 'telescope', name: ['The great telescope', '修好大望远镜'], d: ['The observatory’s telescope hasn’t moved since the storm: a seized gear and two lost lenses.', '观测站的望远镜从风暴那年起就没动过：一个齿轮卡死，少了两片镜片。'], done: ['The telescope turns again. Look through it on a clear night.', '望远镜又能转了。晴朗的晚上去看看吧。'], need: [['copperbar', 1], ['quartz', 2]], gold: 100 },
  { id: 'garden', name: ['The botanic garden', '重开植物园'], d: ['The west wing has new glass, but its beds are bare.', '西翼的玻璃已经换好了，苗床还空着。'], done: ['The garden gives away one packet of seeds a day.', '植物园每天会送一包当季种子。'], need: [['wood', 12], ['fert', 5]], gold: 120 },
  { id: 'lamps', name: ['Lamps for the west trail', '西部步道的路灯'], d: ['The posts still stand along the trail. They need new fittings and fuel.', '步道边的灯柱都还在，缺的是灯头和燃料。'], done: ['The west trail is lit from dusk.', '天一黑，西部步道就会亮灯。'], need: [['copperbar', 1], ['coal', 4]], gold: 80 },
  { id: 'clock', name: ['The clock’s third gear', '钟楼的第三个齿轮'], d: ['The smith has never been happy with it. The bell has been silent since.', '铁匠一直不满意这个齿轮，大钟也就一直没响过。'], done: ['The bell rings at eight, noon and six.', '每天八点、正午和六点，钟声会响起来。'], need: [['ironbar', 1]], gold: 100 },
  { id: 'camp', name: ['The forest camp', '林间露营地'], d: ['A clearing with a cold fire pit. Two tents would bring people back.', '一片空地，火塘早凉了。搭好帐篷，大家就会回来。'], done: ['You can sleep at the forest camp now.', '现在可以在露营地过夜了。'], need: [['wood', 15], ['fiber', 10]], gold: 60 },
  { id: 'boat', name: ['A boat for the far isles', '去外岛的小船'], d: ['The hull in the boatyard needs planks and a new keel band.', '工坊里那条船，还缺船板和一道龙骨箍。'], done: ['The boat is ready for the far isles.', '小船修好了，可以去最远的岛。'], need: [['wood', 20], ['copperbar', 1]], gold: 120 },
];
export const workOf = (id: string) => WORKS.find((w) => w.id === id)!;
const list = (s: State, w: Work): T2 => {
  const f = (l: 0 | 1) => [...w.need.map(([i, n]) => `${l ? ITEMS[i].zh : ITEMS[i].en} ${Math.min(n, S.count(s, i))}/${n}`), `${l ? '金币' : 'coins'} ${Math.min(w.gold, s.gold)}/${w.gold}`].join(l ? '、' : ', ');
  return [f(0), f(1)];
};
/** Where to find the first thing still missing. */
const FIND: Record<string, T2> = {
  wood: ['Split the branches and stumps on your farm with the axe. The general store sells wood too.', '农场上的枯枝和木桩用斧头劈开就有木头，杂货店也卖。'], fiber: ['Cut the weeds on your farm with the scythe for fiber.', '用镰刀割掉农场上的杂草，就有草纤维。'], fert: ['The general store sells compost.', '杂货店有卖堆肥。'],
  copperbar: ['Dig copper on the upper mine levels, then smelt it at the blacksmith’s.', '到矿洞上面几层挖铜矿石，再去铁匠铺熔炼。'], ironbar: ['Iron lies deeper in the mine. The blacksmith smelts it.', '铁矿石在矿洞深一些的地方，拿到铁匠铺熔炼。'],
  quartz: ['Quartz turns up in the mine, more often the deeper you go.', '矿洞里能挖到石英，越往下越多。'], coal: ['The upper mine levels have plenty of coal.', '矿洞上面几层有很多煤。'],
};
const hint = (s: State, w: Work): T2 => { const m = w.need.find(([i, n]) => S.count(s, i) < n), h = m ? FIND[m[0]] : s.gold < w.gold ? (['You’re a little short of coins. Selling crops is the quickest way.', '金币还差一点，卖掉收成最快。'] as T2) : null; return h ? [' ' + h[0], h[1]] : ['', '']; };
export const ready = (s: State, w: Work) => s.gold >= w.gold && w.need.every(([i, n]) => S.count(s, i) >= n);
/** The last of the six: the mayor will want to hear of it. (Also asked on loading, for a save that finished them earlier.) */
export function wholeIsle(g: Game) {
  const s = g.s; if (!WORKS.every((w) => s.works[w.id]) || s.tale.heard_side_whole_0) return;
  s.tale.heard_side_whole_0 = s.day; g.say(['All six places are mended. The mayor should hear this from you.', '六处地方全修好了，这个好消息该由你亲口告诉镇长。'], { icon: 'scroll' });
}
/** One project: what it needs, and the button when it is all there. */
export function openWork(g: Game, id: string, back?: () => void) {
  const s = g.s, w = workOf(id);
  if (s.works[id]) { g.open({ k: 'choice', title: w.name, body: w.done, options: [{ label: back ? ['Back', '返回'] : ['Good', '好'], run: () => (back ? back() : g.open(null)) }] }); return; }
  const need = list(s, w), ok = ready(s, w), h = hint(s, w);
  g.open({ k: 'choice', title: w.name, body: [`${w.d[0]} Needs: ${need[0]}.${h[0]}`, `${w.d[1]}需要：${need[1]}。${h[1]}`], options: [
    ...(ok ? [{ label: ['Hand everything over', '交出材料，开工'] as T2, run: () => { for (const [i, n] of w.need) S.take(s.bag, i, n); s.gold -= w.gold; s.works[id] = s.day; S.bump(s, 'works'); g.open(null); cue('level'); g.say(w.done, { icon: 'hammer' }); g.save(); g.touch(); } }] : []),
    { label: back ? ['Back', '返回'] : ok ? ['Not yet', '再等等'] : ['I’ll bring them', '我去准备'], run: () => (back ? back() : g.open(null)) },
  ] });
}
/** The board in the town hall. */
export function openWorks(g: Game) {
  const s = g.s, n = WORKS.filter((w) => s.works[w.id]).length, any = WORKS.some((w) => !s.works[w.id] && ready(s, w));
  g.open({ k: 'choice', title: ['Plans for the island', '岛屿复兴计划'], body: [`${n} of ${WORKS.length} restored. Pick one; there’s no rush with any of them.${any ? ' A dot means you already have everything it needs.' : ''}`, `已经修好 ${n} / ${WORKS.length} 处。挑一处来修吧，哪件都不急。${any ? '带圆点的，材料已经齐了。' : ''}`], options: [...WORKS].sort((a, b) => +!!s.works[a.id] - +!!s.works[b.id]).map((w) => ({ label: [`${s.works[w.id] ? '✓ ' : ready(s, w) ? '● ' : ''}${w.name[0]}`, `${s.works[w.id] ? '✓ ' : ready(s, w) ? '● ' : ''}${w.name[1]}`], run: () => openWork(g, w.id, () => openWorks(g)) })) });
}
