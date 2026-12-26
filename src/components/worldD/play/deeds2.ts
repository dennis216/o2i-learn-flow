// Everything the town's, the harbour's and the west's rooms do when E is
// pressed at one of their spots (round 14). Problems always come from the
// site's own bank through the quiz panel; what is written here is only what
// the islanders have to show or tell.
import * as S from './sim.ts';
import type { State } from './sim.ts';
import type { Game } from './game.ts';
import { ITEMS, CROP_RULES } from './items.ts';
import type { Crop } from './crops9.ts';
import type { Ctx } from './deeds.ts';
import { openWork, openWorks } from './works.ts';
import { cue, toolSound } from '../../islandAudio';
type T2 = [string, string];
type Opt = { label: T2; run: () => void };
// ------------------------------------------------------------- helpers
/** Once a day, once ever: kept in the save's log. */
const did = (s: State, k: string) => s.log.includes(`${k}@${s.day}`);
const note = (s: State, k: string) => { s.log = s.log.filter((q) => !q.startsWith(k + '@')); s.log.push(`${k}@${s.day}`); };
/** Something to read or look at: no one speaks, so no portrait. */
export const show = (g: Game, title: T2, icon: string, lines: T2[], then?: Opt[]) => g.open({ k: 'talk', i: 0, talk: { who: '', note: { title, icon }, lines, then: then && [...then, { label: ['Leave it alone', '离开'], run: () => g.open(null) }] } });
export const speak = (g: Game, who: string, lines: T2[], then?: Opt[]) => g.open({ k: 'talk', i: 0, talk: { who, lines, then: then && [...then, { label: ['Goodbye', '再见'], run: () => g.open(null) }] } });
const pass = (g: Game, title: T2, body: T2, options: Opt[]) => g.open({ k: 'choice', title, body, options: [...options, { label: ['Not now', '算了'], run: () => g.open(null) }] });
const problem = (g: Game, where: T2, unit?: number, prize?: [string, number], key?: string): Opt => ({ label: ['Try a problem about it', '做一道相关的题'], run: () => g.open({ k: 'quiz', ask: { where, unit, need: 1, done: (n) => { if (n && prize && key && !did(g.s, key)) { note(g.s, key); S.grant(g.s, ...prize); g.got([{ id: prize[0], n: prize[1] }]); } } } }) });
/** The little booth by the harbour steps: nobody stands in it, there is a tin for the coins. */
export const icebooth = (g: Game) => pass(g, ['Ice cream booth', '冰淇淋小亭'], ['Nobody’s at the counter. A card on the jar says: “Take one, leave the coins. We trust you.”', '柜台后面没有人。铁盒上贴着一张卡片：“自己拿，钱放进来就好，信得过你。”'], [sellOne(g, 'icecream')]);
const POLY = 1, EXP = 2, TRIG = 3, VEC = 4;
/** Buy one thing over a small counter. */
function sellOne(g: Game, id: string): Opt {
  const it = ITEMS[id];
  return { label: [`${it.en} (${it.buy} coins)`, `${it.zh}（${it.buy} 金币）`], run: () => { if (g.tell(S.buy(g.s, id))) { cue('coin'); g.open(null); } } };
}
/** Turn some of one thing into another. */
function make(g: Game, title: T2, body: T2, rows: { from: [string, number][]; to: string; n?: number; label?: T2 }[], sound = 'kettle') {
  const s = g.s, can = rows.filter((r) => r.from.every(([i, n]) => S.count(s, i) >= n));
  if (!can.length) { const r = rows[0]; g.say([`Bring ${r.from.map(([i, n]) => `${ITEMS[i].en} ×${n}`).join(' and ')}`, `带${r.from.map(([i, n]) => `${ITEMS[i].zh} ×${n}`).join('和')}来`], { icon: r.from[0][0] }); return; }
  pass(g, title, body, can.slice(0, 6).map((r) => ({ label: [`${r.from.map(([i, n]) => `${ITEMS[i].en} ×${n}`).join(' + ')} → ${ITEMS[r.to].en}`, `${r.from.map(([i, n]) => `${ITEMS[i].zh} ×${n}`).join(' + ')} → ${ITEMS[r.to].zh}`], run: () => {
    if (!S.room(s.bag, r.to, r.n ?? 1)) { g.say(['The bag is full', '背包满了'], { warn: true }); return; }
    for (const [i, n] of r.from) S.take(s.bag, i, n);
    S.give(s.bag, r.to, r.n ?? 1); g.open(null); cue(sound); g.got([{ id: r.to, n: r.n ?? 1 }]); g.touch();
  } })));
}
// ------------------------------------------------------------- the museums
const CATS: Record<string, string[]> = { MUS: ['relic', 'rare', 'ore'], S01: ['fish'], W03: ['bug'] };
const KEEPER: Record<string, string> = { MUS: 'quill', S01: 'n03', W03: 'n10' };
const wanted = (room: string, id: string) => { const it = ITEMS[id]; return CATS[room].includes(it.cat) && !(it.cat === 'ore' && !['quartz', 'amethyst', 'topaz'].includes(id)) && id !== 'oldkey'; };
export const shownIn = (s: State, room: string) => Object.keys(s.museum).filter((id) => ITEMS[id] && wanted(room, id));
/** Every find has its own place, for good: three to a long case, in the order the cases stand; the four manuscripts hang on the wall. */
export const PLACES: Record<string, string[]> = {
  MUS: ['ammonite', 'trilobite', 'leaffossil', 'shard', 'rods', 'oldcoin', 'quartz', 'amethyst', 'topaz', 'clover', 'orchid', 'snowlotus', 'pearl', 'seaglass', 'starsand', 'stonebell', 'glowshroom'],
  W03: ['whitefly', 'morpho', 'dragonfly', 'ladybug', 'firefly', 'beetle', 'cricket', 'snowmoth'],
};
export const SHEETS: [string, number][] = [['page1', 62], ['page2', 88], ['page3', 148], ['page4', 174]];
const whole = (room: string) => Object.keys(ITEMS).filter((id) => wanted(room, id)).length;
const MARKS: [number, string, number][] = [[3, 'fert', 5], [8, 'sprinkler', 2], [16, 'topaz', 1], [28, 'pearl', 1]];
export function donate(g: Game, room: string) {
  const s = g.s, have = shownIn(s, room), can = [...new Set(s.bag.filter((b) => b && wanted(room, b.id) && !s.museum[b.id]).map((b) => b!.id))], n = whole(room);
  if (!can.length) {
    speak(g, KEEPER[room], [[`${have.length} of ${n} on show here. ${have.length ? 'The latest: ' + ITEMS[have[have.length - 1]].en + '.' : 'Every case is waiting.'}`, `这里已经展出 ${have.length} / ${n} 件。${have.length ? '最新的一件是' + ITEMS[have[have.length - 1]].zh + '。' : '每个展柜都在等第一件展品。'}`], room === 'S01' ? ['One of every fish is all I ask.', '每种鱼来一条就够了，不用多。'] : room === 'W03' ? ['Bring me beetles! Or moths. Anything with six legs.', '带虫子来！甲虫、蛾子，只要六条腿的都行。'] : ['Bones, shards, crystals, old pages: bring what the island hides.', '骨头、陶片、水晶、旧手稿，岛上藏着的都可以拿来。']]);
    return;
  }
  pass(g, ['Give to the museum', '捐给博物馆'], [`${have.length} of ${n} on show. A gift stays here for good.`, `已展出 ${have.length} / ${n} 件。捐出的东西会一直留在这里。`], can.slice(0, 8).map((id) => ({ label: [ITEMS[id].en, ITEMS[id].zh], run: () => {
    S.take(s.bag, id); s.museum[id] = s.day; S.bump(s, 'museum');
    const pay = Math.round((ITEMS[id].sell ?? 60) * 1.2), total = Object.keys(s.museum).length, m = MARKS.find((q) => q[0] === total);
    s.gold += pay; if (m) S.grant(s, m[1], m[2]);
    (s.friends[KEEPER[room]] ??= { talk: 0, pts: 0, gift: 0 }).pts += 4;
    cue('level'); g.save();
    speak(g, KEEPER[room], [[`${ITEMS[id].en}! ${ITEMS[id].d[0]} The town pays ${pay} coins for it.`, `${ITEMS[id].zh}！${ITEMS[id].d[1]}镇上付你 ${pay} 金币。`], ...(m ? [[`That makes ${total} gifts. This is for you: ${ITEMS[m[1]].en} ×${m[2]}.`, `这是你捐的第 ${total} 件了。这个送给你：${ITEMS[m[1]].zh} ×${m[2]}。`] as T2] : [])]);
  } })));
}
// ------------------------------------------------------------- goods
/** The carpenter's pieces, with their pictures. */
const furniture = (g: Game) => g.open({ k: 'furni' });
/** All the fish in the bag at once, a tenth over the usual price. */
function fishmarket(g: Game, c: Ctx) {
  const s = g.s, fish = s.bag.filter((b) => b && ITEMS[b.id].cat === 'fish') as S.Stack[], base = fish.reduce((a, b) => a + ITEMS[b.id].sell! * b.n, 0), pay = Math.round(base * 1.1), n = fish.reduce((a, b) => a + b.n, 0);
  if (!c.who('mok')) { g.say(['The stall is shut. Come by day.', '摊子收了，白天再来吧。']); return; }
  if (!n) { speak(g, 'mok', [['No fish from you today? I pay 10% more than anywhere else on the island.', '你今天没带鱼来。在我这儿卖鱼，比别处多一成。']]); return; }
  pass(g, ['Sell the catch', '卖鱼'], [`${n} fish. That’s ${base} coins anywhere else. Here you get 10% more: ${pay}.`, `一共 ${n} 条鱼。别处给 ${base} 金币，这里多一成，给 ${pay}。`], [{ label: [`Sell all for ${pay}`, `全部卖掉，得 ${pay} 金币`], run: () => { for (const b of fish) S.take(s.bag, b.id, b.n); s.gold += pay; s.stats.earned += pay; g.open(null); cue('coin'); g.say([`Sold: ${pay} coins`, `卖了 ${pay} 金币`], { icon: 'coin' }); g.touch(); } }]);
}
/** Rest an hour, or the night, away from home. */
function rest(g: Game, title: T2, price = 0) {
  const s = g.s;
  pass(g, title, price ? [`A night costs ${price} coins. You’ll wake up at home, rested.`, `住一晚 ${price} 金币。第二天早上会在家里醒来。`] : ['The day ends here, and you’ll wake up at home in the morning.', '今天就到这里，明早会在家里醒来。'], [
    { label: price ? [`Stay the night (${price})`, `住一晚（${price}）`] : ['Sleep', '睡觉'], run: () => { if (s.gold < price) { g.say(['Not enough coins', '金币不够'], { warn: true }); return; } s.gold -= price; g.on.night?.(); } },
    { label: ['Rest an hour', '歇一个小时'], run: () => { s.min = Math.min(S.DAY_END - 1, s.min + 60); g.open(null); cue('rest'); g.say(['An hour goes by', '一个小时过去了'], { icon: 'heart' }); } },
  ]);
}
const WX: Record<S.Weather, T2> = { sun: ['sunshine', '晴天'], rain: ['rain', '下雨'], cloud: ['cloud', '多云'], snow: ['snow', '下雪'], wind: ['wind', '有风'] };
/** Sea level through the day: high water at six and at half past eighteen. */
export const tideAt = (min: number) => 1.2 * Math.cos(((min / 60 - 6) / 12.4) * 2 * Math.PI);
const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
// ------------------------------------------------------------- the spots
/** True when the spot was one of these. */
export function roomAct2(id: string, room: string, c: Ctx): boolean {
  const { g } = c, s = g.s, day = s.day;
  const at = (who: string, f: () => void) => { if (c.who(who)) f(); else g.say(['No one is here now. Come back in the day.', '现在没人，白天再来吧。']); };
  const once = (k: string, item: string, n: number, line: T2) => { if (did(s, k)) return false; note(s, k); S.grant(s, item, n); cue('loot'); g.got([{ id: item, n }]); g.say(line); g.touch(); return true; };
  switch (id) {
    // ---- the town hall
    case 'decor': cue('page'); g.open({ k: 'decor' }); return true;
    case 'oldbox': show(g, s.tale.c5box ? ['Forty letters', '四十封信'] : ['A locked wooden box', '上锁的木箱'], 'oldkey', [s.tale.c5box ? ['“To whoever comes next.” One for each year. The last begins with your name.', '「给下一个来的人。」一年一封。最后那封的开头，写的是你的名字。'] : ['Oak, iron, and ∞ on the lid. Half a key won’t turn it.', '橡木箱，包着铁条，盖子上刻着 ∞。半截钥匙打不开它。']]); return true;
    case 'oldnotes': show(g, ['An unfinished notebook', '没写完的研究笔记'], 'page3', [s.tale.c5keeper ? ['The last line is finished now, in your own hand: “… = 1.”', '最后一行现在写完了，是你的字：「……＝ 1。」'] : ['“Walk half the way home. Then half of what is left…” The last line stops in the middle.', '「先走完回家路的一半，再走剩下的一半……」最后一行写到一半就停了。']]); return true;
    case 'mistdesk': show(g, ['Forty years of letters', '四十年的信'], 'postcard', [['Drafts, all of them. Every one begins with an apology and ends with a problem.', '全是草稿。每一封都以道歉开头，以一道题结尾。']]); return true;
    case 'mistwall': show(g, ['The proof on the wall', '墙上的证明'], 'page2', [['½ + ¼ + ⅛ + … It climbs the wall in chalk, line above line, and never quite reaches the ceiling beam.', '½ ＋ ¼ ＋ ⅛ ＋……粉笔字一行一行往墙上爬，总差那么一点点才够到房梁。'], ['Somebody has drawn one small square around all of it and written a 1 in the corner.', '有人把整面算式框进一个小方块里，在角上写了个 1。']], [{ label: ['Try one like it', '做一道类似的题'], run: () => g.open({ k: 'quiz', ask: { where: ['The hut in the mist', '雾岛小屋'], unit: 2, count: 1 } }) }]); return true;
    case 'revival': openWorks(g); return true;
    case 'notice': if (!did(s, 'board')) { note(s, 'board'); cue('page'); g.open({ k: 'board' }); return true; } { const jokes: T2[] = [['Lost: one minus sign. If found, please don’t add it to anything.', '寻物启事：丢了一个负号。拾到者请勿随意相加。'], ['Parallel lines have so much in common. A pity they’ll never meet.', '两条平行线有那么多共同点，可惜一辈子也见不着面。'], ['The town clock is right. The rest of you’re early.', '钟楼的钟是准的，是你们都来早了。'], ['Why was six afraid of seven? Seven ate nine. The council regrets the incident.', '有人把 7、8、9 念成了“7 吃了 9”。镇政厅对此深表遗憾。']];
      show(g, ['Bulletin board', '公告栏'], 'page1', [[`Day ${day}. Tomorrow: ${WX[s.tomorrow][0]}.`, `第 ${day} 天。明天：${WX[s.tomorrow][1]}。`], ['Coaches run between the stops. Ferries leave from every pier. Both are free.', '马车站之间可以坐马车，每个码头都有渡船，都不收钱。'], jokes[day % jokes.length]]); return true; }
    case 'goals': show(g, ['Island records', '岛屿档案'], 'page2', [[`Harvested ${s.stats.harvested}, caught ${s.stats.caught}, mined ${s.stats.mined}, earned ${s.stats.earned} coins.`, `收获 ${s.stats.harvested} 件，钓到 ${s.stats.caught} 条，采矿 ${s.stats.mined} 块，赚了 ${s.stats.earned} 金币。`], [`Things found: ${Object.keys(s.codex).length}. On show in the museums: ${Object.keys(s.museum).length}. Problems solved: ${s.learn.right}.`, `见过 ${Object.keys(s.codex).length} 种东西，博物馆展出 ${Object.keys(s.museum).length} 件，答对 ${s.learn.right} 道题。`]]); return true;
    // ---- food and drink
    case 'cafe': at('cora', () => pass(g, ['The café', '咖啡馆'], ['What will it be?', '想来点什么？'], [sellOne(g, 'coffee'), sellOne(g, 'cake')])); return true;
    case 'seacafe': at('n06', () => pass(g, ['Seaside café', '海边咖啡馆'], ['The window seat is free.', '靠窗的位子还空着。'], [sellOne(g, 'icecream'), sellOne(g, 'coffee'), sellOne(g, 'cake')])); return true;
    case 'academymeal': at('n21', () => pass(g, ['Academy restaurant', '学院餐厅'], ['Today’s soup was a lecture before it was a soup.', '今天的汤，下锅之前先讲了一课。'], [sellOne(g, 'soup'), sellOne(g, 'salad'), sellOne(g, 'bread')])); return true;
    case 'splitbill': show(g, ['A check left on the table', '桌上的账单'], 'page3', [['Four friends, one lunch: 3 soups at 110 and 4 breads at 45. Someone wrote “÷ 4” and a little face.', '四个朋友吃一顿午饭：3 碗汤，每碗 110；4 个面包，每个 45。旁边写着“÷4”，还画了个笑脸。'], ['330 and 180 make 510, so each person pays 127 and a half. The face looks worried about the half.', '330 加 180 是 510，每人付 127.5。难怪那个笑脸看着有点发愁。']]); return true;
    case 'coaster': show(g, ['The coaster', '杯垫'], 'coffee', [['A problem is printed around the rim, right where somebody’s cup left a ring.', '杯垫边上印着一道题，正好压着谁的杯子印。']], [problem(g, ['On a coaster', '杯垫上的题'], undefined, ['coffee', 1], 'coaster')]); return true;
    case 'piano': case 'song': cue('morning'); if (id === 'song') speak(g, 'n06', [['Each octave doubles how fast the string vibrates. Your ears have been taking logarithms your whole life.', '每高一个八度，琴弦振动的次数就翻一倍。你的耳朵一辈子都在算对数。']], [problem(g, ['By the piano', '钢琴边'], EXP, ['cake', 1], 'song')]); else g.say(['One key is out of tune. You’re nearly sure which.', '有一个键走音了，你差不多听出来是哪个。'], { icon: 'heart' }); return true;
    case 'tea': if (!once('tea', 'tea', 1, ['Bitter first, then sweet.', '先苦后甘。'])) g.say(['One cup a day, doctor’s orders', '医生说了，一天一杯'], { icon: 'tea' }); return true;
    case 'pickles': g.say(['Three weeks in brine, says the lid. It’s been two.', '盖子上写着“腌三周”。现在才两周。']); return true;
    // ---- shops
    case 'florist': at('iris', () => g.open({ k: 'shop', name: ['Florist', '花店'], who: 'iris', stock: ['seed_tulip', 'seed_sunflower', 'tulip', 'sunflower'].filter((q) => ITEMS[q].buy).concat(['sapling_cherry', 'sapling_peach']) })); return true;
    case 'seastore': at('n04', () => g.open({ k: 'shop', name: ['Seaside store', '海边杂货店'], who: 'n04', stock: ['bread', 'rod', 'net', 'coconut', ...(Object.keys(CROP_RULES) as Crop[]).filter((q) => S.inSeason('seed_' + q, day)).slice(0, 4).map((q) => 'seed_' + q), 'wood'] })); return true;
    case 'souvenir': at('n05', () => g.open({ k: 'shop', name: ['Souvenir shop', '纪念品商店'], who: 'n05', stock: ['postcard', 'seashellbox'] })); return true;
    case 'honey': at('n13', () => g.open({ k: 'shop', name: ['Honey cottage', '蜂蜜小屋'], who: 'n13', stock: ['honey', 'seed_sunflower'] })); return true;
    case 'furniture': case 'carpenter': at('bram', () => furniture(g)); return true;
    case 'bookshop': at('n20', () => { const L: [string, number, T2][] = [['Curves for the impatient', POLY, ['Curves for the Impatient', '《给急性子的曲线书》']], ['x', EXP, ['The Rice on the Chessboard', '《棋盘上的米粒》']], ['x', TRIG, ['How High Is That Tower?', '《那座塔有多高》']], ['x', VEC, ['A Sailor’s Arrows', '《水手的箭头》']]];
      pass(g, ['The bookshop', '书店'], ['Every book here ends with a problem. No spoilers, please.', '这里每本书的最后一页都是一道题。请勿剧透。'], L.map(([, u, name]) => ({ label: name, run: () => g.open({ k: 'quiz', ask: { where: name, unit: u, count: 3 } }) }))); }); return true;
    case 'nook': s.min = Math.min(S.DAY_END - 1, s.min + 30); cue('rest'); g.say(['Half an hour and two chapters go by', '半个钟头，读完两章'], { icon: 'heart' }); return true;
    case 'fishmarket': fishmarket(g, c); return true;
    case 'weigh': speak(g, 'mok', [['Balance it for me, will you?', '来，帮我把秤配平。']], [problem(g, ['At the scales', '鱼市的秤边'], POLY, ['sardine', 2], 'weigh')]); return true;
    // ---- mill, smoke, oven
    case 'mill': make(g, ['The millstone', '石磨'], ['Three wheat make one flour.', '三份小麦磨一份面粉。'], [{ from: [['wheat', 3]], to: 'flour' }], 'loot'); return true;
    case 'bakefresh': make(g, ['The big oven', '大烤炉'], ['Your own flour bakes best.', '自己种、自己磨的面粉，烤出来最香。'], [{ from: [['flour', 1], ['strawberry', 1]], to: 'cake', n: 2 }, { from: [['flour', 1]], to: 'bread', n: 3 }]); return true;
    case 'smoke': make(g, ['The smoke racks', '熏架'], ['One fish, one log, a slow morning.', '一条鱼，一根木头，慢慢熏。'], Object.values(ITEMS).filter((i) => i.cat === 'fish').map((i) => ({ from: [[i.id, 1], ['wood', 1]] as [string, number][], to: 'smokedfish' }))); return true;
    // ---- museums
    case 'donate': donate(g, 'MUS'); return true;
    case 'tanks': donate(g, 'S01'); return true;
    case 'exhibits': donate(g, 'W03'); return true;
    case 'whale': show(g, ['Gray whale, washed ashore', '灰鲸骨架'], 'bigbone', [['Eleven meters, nose to tail. A third of that’s head.', '从头到尾十一米，光是头就占了三分之一左右。'], ['The label adds, in smaller writing: “Counted this year: one fewer than there should be. Again.”', '说明牌底下有行小字：“今年的鲸又少数了一条。又是这样。”']]); return true;
    case 'seadesk': case 'tidelog': case 'tide': show(g, ['Tide table', '潮汐表'], 'page4', [[`${clock(s.min)}: the sea is ${Math.abs(tideAt(s.min)).toFixed(2)} m ${tideAt(s.min) >= 0 ? 'above' : 'below'} its average level.`, `现在 ${clock(s.min)}，海面比平均水位${tideAt(s.min) >= 0 ? '高' : '低'} ${Math.abs(tideAt(s.min)).toFixed(2)} 米。`], ['High tide at 6:00, and again 12.4 hours later. On a graph it’s a cosine: amplitude 1.2, period 12.4.', '早上六点满潮，过 12.4 小时再满一次。画到纸上就是余弦曲线：振幅 1.2，周期 12.4。']], [problem(g, ['Reading the tide', '看潮汐表'], TRIG)]); return true;
    // ---- learning help
    case 'checkup': { const u = [1, 2, 3, 4].map((k) => { const [r, n] = s.learn.units['u' + k] ?? [0, 0]; return { k, n, p: n ? r / n : 1 }; }), tried = u.filter((q) => q.n), low = tried.sort((a, b) => a.p - b.p)[0], names: T2[] = [['polynomials and rational functions', '多项式与有理函数'], ['exponentials and logarithms', '指数与对数'], ['trigonometry and polar form', '三角与极坐标'], ['vectors and matrices', '向量与矩阵']];
      if (!low) speak(g, 'xu', [['Nothing to examine yet. Do a few problems and come back. I only read results; I never scold.', '还没有东西可查。先做几道题再来，我只看结果，不训人。']]);
      else speak(g, 'xu', [[`Your weakest area right now: ${names[low.k - 1][0]}, ${Math.round(low.p * 100)}% correct out of ${low.n}. Very treatable.`, `目前最弱的是“${names[low.k - 1][1]}”：做了 ${low.n} 道，对了 ${Math.round(low.p * 100)}%。完全治得好。`], [`${s.learn.wrong.length} missed problems are waiting. Three a day, after tea.`, `还有 ${s.learn.wrong.length} 道错题在等你。一天三道，喝完茶再做。`]], [{ label: ['Take the medicine: three problems', '对症下药：三道题'], run: () => g.open({ k: 'quiz', ask: { where: ['The clinic', '诊所'], unit: low.k, count: 3 } }) }]); return true; }
    case 'lessonplan': case 'jokes': show(g, id === 'jokes' ? ['Drafts', '草稿'] : ['Tomorrow’s lesson', '明天的教案'], 'page1', id === 'jokes' ? [['“Why is the circle so well educated? It has 360 degrees.” Crossed out. Written again. Crossed out.', '“圆为什么学历最高？因为它有 360 度。”划掉了，又写了一遍，又划掉了。']] : [['“Do not start with the formula. Start with the ladder against the wall.” Underlined twice.', '“别从公式讲起，先讲靠在墙上的那架梯子。”底下划了两道线。']]); return true;
    // ---- the post, the notes
    case 'mail': { if (did(s, 'mail')) { g.say(['No more letters today', '今天没有别的信了'], { icon: 'postcard' }); return true; } note(s, 'mail'); const best = Object.entries(s.friends).sort((a, b) => b[1].pts - a[1].pts)[0], L: T2[] = [['“The first tomatoes are always for someone else. These seeds are for you.”', '“第一茬番茄总要送人，这包种子送你。”'], ['“I counted the days. You have been here longer than you think.”', '“我数过日子了，你来岛上的时间，比你以为的要长。”'], ['“If the path forks, take the one with more birds.”', '“遇到岔路，就走鸟多的那条。”']];
      if (best && best[1].pts >= 10) { S.grant(s, 'fert', 2); speak(g, best[0], [['I left you a note at the post office, so that you would have one.', '我在邮局给你留了张字条，省得你每次都空着手回去。'], L[day % 3]]); g.got([{ id: 'fert', n: 2 }]); } else show(g, ['Your mailbox', '你的信格'], 'postcard', [['Empty. People write to people they know, so go say hello to a few of them.', '空的。人们只给认识的人写信，多去和大家打打招呼吧。']]); return true; }
    case 'stamps': show(g, ['Letters that never arrived', '没送到的信'], 'postcard', [['A shoebox of envelopes the storm smeared. She has worked out all the addresses but one.', '一鞋盒被暴风雨泡花的信封。地址她都猜出来了，只剩一封。']]); return true;
    case 'cabinlog': case 'cabinnote': case 'guestbook': { const L: T2[] = [['“Climbed to the snow line. It moves down forty paces a week. I measured.”', '“爬到了雪线。它每星期往下挪四十步，我量过。”'], ['“Came for two nights. It is now the ninth.”', '“本来只住两晚，今天是第九晚。”'], ['“The kettle whistles in A. Bring a flute.”', '“水壶响的是 A 音，记得带笛子来。”'], ['“Saw the light in the west blink back. Nobody believes me.”', '“看见西边那盏灯闪了回来，没人信我。”']]; show(g, ['The guest book', '留言簿'], 'page2', [L[(day + id.length) % 4], L[(day + id.length + 1) % 4]]); return true; }
    case 'ruinbook': show(g, ['A dusty notebook', '落灰的笔记本'], 'page3', [['Rows of long division, then a sketch of the ruins with one line drawn through three stones.', '前面几页全是演算，后面画着那片遗迹，一条直线穿过三块石头。'], ['The line runs west. It’s labeled with the symbol ∞ and nothing else.', '直线朝西，旁边只写了一个符号：∞。']]); return true;
    case 'cellar': c.enter('F10B'); return true;
    case 'upstairs': c.enter('F10'); return true;
    case 'oldcrate': if (!s.log.includes('oldcrate')) { s.log.push('oldcrate'); S.grant(s, 'oldcoin'); S.grant(s, 'coal', 4); cue('loot'); g.got([{ id: 'oldcoin', n: 1 }, { id: 'coal', n: 4 }]); g.touch(); } else g.say(['Only straw now', '只剩稻草了']); return true;
    case 'dig': show(g, ['Notes on the ruins', '关于遗迹的笔记'], 'shard', [['“Twelve stones. The gaps are all alike, so whoever set them could divide a circle by twelve.”', '“十二块石头，间距一样大。摆石头的人，会把圆分成十二等份。”'], ['“Not a temple. The floor is worn down where students would sit.”', '“这里不是神庙。地面磨损的地方，正是学生坐的位置。”']]); return true;
    // ---- homes of the town
    case 'petals': show(g, ['Counting petals', '数花瓣'], 'tulip', [['Lilies three, buttercups five, delphiniums eight, marigolds thirteen. Each is the two before it added together.', '百合三瓣，毛茛五瓣，飞燕草八瓣，万寿菊常有十三瓣。后一个数正好是前两个数的和。']], [problem(g, ['Among the flowers', '花丛里'], EXP, ['seed_tulip', 3], 'petals')]); return true;
    case 'chairs': show(g, ['A chair half made', '做了一半的椅子'], 'wood', [['Three legs, and it stands without a wobble. Three points always share one plane; the fourth leg is where the trouble starts.', '只装了三条腿，却稳得很。三个点总在同一个平面上，麻烦都是从第四条腿开始的。']]); return true;
    case 'recipes': show(g, ['Cake proportions', '蛋糕的比例'], 'cake', [['Flour, sugar, butter: three to two to one. For a wider pan, her note says, multiply by the square of the width ratio.', '面粉、糖、黄油，三比二比一。换大模子时要小心：直径变成两倍，料要变成四倍。']]); return true;
    case 'kite': show(g, ['A drawing pinned to the wall', '墙上的画'], 'page1', [['A kite as tall as the clock, with the string drawn at thirty degrees. “How long is the string?” is written four times.', '一只和钟楼一样高的风筝，风筝线和地面成三十度角。旁边写了四遍：“线要多长？”']], [problem(g, ['Kite string', '风筝线有多长'], TRIG)]); return true;
    case 'portraits': g.say(['Seven mayors. Six of them look as if the painter was slow.', '七位镇长。其中六位看起来等画家等得不耐烦了。']); return true;
    case 'cats': cue('rest'); g.say([['It purrs', '它打起了呼噜'], ['It leans into your hand', '它把头往你手心里蹭'], ['It pretends not to notice', '它假装没注意到你']][day % 3] as T2, { icon: 'heart' }); return true;
    case 'petshop': at('tang', () => { g.open({ k: 'book', tab: 'pets' }); }); return true;
    case 'gears': show(g, ['The great gears', '大齿轮'], 'hammer', [['Sixty teeth drive twelve: the small wheel turns five times for each turn of the large.', '六十齿的大轮带着十二齿的小轮：大轮转一圈，小轮转五圈。'], s.works.clock ? ['The third gear is new and bright. The bell rope hangs free.', '第三个齿轮又新又亮，钟绳也松开了。'] : ['The third gear is worn. The bell rope has been tied up.', '第三个齿轮磨坏了，钟绳被绑了起来。']], s.works.clock ? undefined : [{ label: ['About the third gear', '修理第三个齿轮'], run: () => openWork(g, 'clock') }]); return true;
    // ---- the harbour and the stilts
    case 'lens': show(g, ['The great lamp', '大灯'], 'topaz', [['One turn in nine seconds: forty degrees every second. Behind the glass the flame is no bigger than a thumb.', '九秒转一圈，每秒转四十度。玻璃后面的火苗，其实只有拇指那么大。']], [problem(g, ['In the lamp room', '灯室里'], TRIG)]); return true;
    case 'flash': g.say(['Two short, one long, then dark for four seconds', '两短一长，再暗四秒'], { icon: 'topaz' }); return true;
    case 'capelog': show(g, ['The old keeper’s log', '老看守的日志'], 'page4', [['The last entry is forty years old: “Wind rising. One boat still out. I will leave the lamp lit.”', '最后一页是四十年前写的：“起风了。还有一条船没回来。灯我就不熄了。”']]); return true;
    case 'tales': case 'seachart': show(g, ['Marks on the wall', '墙上的刻痕'], 'seaglass', [['Forty notches for forty spring tides. The highest is as tall as you are, and dated the night of the storm.', '四十年大潮，四十道刻痕。最高的一道和你一样高，日期是风暴那一夜。']]); return true;
    case 'knots': speak(g, 'suli', [['A tear is a missing shape. I look at the holes around it and tie the one that fits.', '破口就是少了一块形状。看看旁边的网眼，再补上合适的那个就行。']]); return true;
    case 'shellbox': case 'shells': show(g, ['A shelf of shells', '贝壳'], 'starsand', [['Sorted by how many times they turn: one, two, two and a half. The rarest turns the other way.', '按转了几圈排好：一圈、两圈、两圈半。最稀罕的那枚，是反着转的。']]); return true;
    case 'handscale': g.say(['His first scale. It still weighs true, to the gram.', '他的第一杆秤，到现在还是一克不差。']); return true;
    case 'charts': show(g, ['Charts of the isles', '离岛海图'], 'page2', [['Every island is inked but one. In the west, in the fog, there’s only a question mark in pencil.', '每座岛都描了墨线，只有一座没有。最西边的雾里，只用铅笔画了个问号。']]); return true;
    case 'shipmodel': case 'boatplan': show(g, ['One to forty', '一比四十'], 'wood', [['At a scale of 1 to 40, 30 cm of model is 12 m of ship. The sail’s area shrinks by a factor of forty, twice.', '按一比四十缩小，30 厘米的模型就是 12 米的船。帆的面积要除以两次四十。']]); return true;
    case 'hull': if (!s.works.boat) openWork(g, 'boat'); else g.say(['Watertight. All it needs now is the sea.', '一点缝都没有，就等下水了。'], { icon: 'wood' }); return true;
    case 'keel': show(g, ['The boat on the blocks', '架上的小船'], 'wood', [['The ribs are spaced evenly, but each is bent a little more than the last: a curve, built from straight planks.', '肋骨的间距都一样，弯度却一根比一根大。直木板就这样拼出了曲线。']]); return true;
    case 'paint': show(g, ['On the easel', '画架上'], 'postcard', [['The harbor at dusk. The rails of the pier all run to one point on the horizon, and she’s marked it with a dot.', '黄昏的港口。码头的栏杆都往地平线上的一个点收拢，她在那儿点了一个小点。']]); return true;
    case 'ferrytimes': show(g, ['Where the ferries go', '渡船航线'], 'postcard', [['Academy pier – Harbor Town, both ways.', '学院港和海港小镇之间有对开的船。'], ['Harbor: Turtle Isle, Star Sand. Fishing village: Coconut Isle. Lighthouse: Bay Isle. Misty Cape: Mist Isle.', '海港去龟岛、星沙洲；渔村去椰林岛；灯塔去湾心岛；迷雾角去雾岛。'], ['All free. The boat leaves when you board.', '都不收钱，你上船就开。']]); return true;
    // ---- the farms and huts of the plain
    case 'trees': show(g, ['The tree survey', '树木普查'], 'wood', [['She counts ten small squares, takes the mean, and multiplies. “4,100, give or take 300.” The give-or-take is underlined.', '她只数十个小方块，取平均再放大。“约 4100 棵，误差 300。”误差那两个字下面画了线。']]); return true;
    case 'sails': show(g, ['The sails', '风叶'], 'wheat', [['Four sails, a right angle between each. In a good wind they turn twelve times a minute: once every five seconds.', '四片风叶，两两成直角。风好的时候一分钟转十二圈，也就是五秒一圈。']]); return true;
    case 'orelist': show(g, ['{dov}’s ore list', '矿石单'], 'iron', [['Levels 1–3: copper, coal, quartz. 4–6: iron, amethyst. 7–9: gold, topaz.', '1 到 3 层：铜、煤、石英。4 到 6 层：铁、紫晶。7 到 9 层：金、黄玉。'], ['And in pencil: “Lunch at every third level.”', '旁边用铅笔写着：“每下三层，吃一顿饭。”']]); return true;
    case 'swap': { if (did(s, 'swap')) { g.say(['One trade a day', '一天换一次']); return true; } const from = s.bag.filter((b) => b && b.id.startsWith('seed_') && b.n >= 3) as S.Stack[], to = (Object.keys(CROP_RULES) as Crop[]).filter((q) => S.inSeason('seed_' + q, day)); if (!from.length) { g.say(['Bring three of the same seed to trade', '带三颗同样的种子来换'], { icon: 'seed_corn' }); return true; }
      pass(g, ['Trade seeds', '换种子'], ['Three of yours for three in-season ones, picked from the jar.', '拿三颗你的，从罐子里换三颗当季的。'], from.slice(0, 5).map((b) => ({ label: [`${ITEMS[b.id].en} ×3`, `${ITEMS[b.id].zh} ×3`], run: () => { const pick = 'seed_' + to[(day * 7 + b.id.length) % to.length]; S.take(s.bag, b.id, 3); S.grant(s, pick, 3); note(s, 'swap'); g.open(null); cue('loot'); g.got([{ id: pick, n: 3 }]); g.touch(); } }))); return true; }
    case 'quilt': show(g, ['The quilt', '拼布'], 'wool', [['Hexagons, triangles, and squares, and never a gap: around every corner the angles add up to 360.', '六边形、三角形和正方形拼在一起，一条缝都没有：每个顶点周围的角加起来正好 360 度。']]); return true;
    case 'graph': show(g, ['A curve on the easel', '画架上的曲线'], 'page4', [['Someone plotted the storm: wind against hours. It climbs, folds over and falls, and the last point is missing.', '有人把那场风暴画成了曲线：横轴是时间，纵轴是风力。升上去，转弯，落下来，最后一个点没有画。']], [problem(g, ['The unfinished curve', '没画完的曲线'], POLY)]); return true;
    case 'nap': rest(g, ['A bed for the night', '在这儿过夜']); return true;
    case 'stars2': case 'starchart': show(g, ['The star chart', '星图'], 'starsand', [['Each star has two numbers, a distance and an angle. No squares needed: that’s a polar map.', '每颗星只标两个数：一个距离，一个角度。不用画格子，这就是极坐标。']], [problem(g, ['The star chart', '星图桌'], TRIG)]); return true;
    case 'stargaze': if (!s.works.telescope) { openWork(g, 'telescope'); return true; } if (s.min < 19 * 60 && s.min > 5 * 60) { g.say(['Too light. Come back after seven in the evening.', '天还亮着，晚上七点以后再来。']); return true; } if (s.weather === 'rain' || s.weather === 'snow') { g.say(['Nothing but cloud tonight', '今晚只有云']); return true; }
      { const sky: T2[] = [['Saturn, tilted, wearing its rings like a hat at a party.', '土星歪着身子，光环像聚会上戴歪的帽子。'], ['The moon’s edge: craters inside craters, each a circle.', '月亮的边缘，坑里套着坑，每个都是圆的。'], ['A double star. One is gold and one is blue, and they orbit each other.', '一对双星，一颗金，一颗蓝，互相绕着转。'], ['A smudge that turns out to be a galaxy. Its arms are spirals.', '一小团雾，原来是个星系，旋臂一圈一圈往外甩。']], first = !did(s, 'gaze'); if (first) { note(s, 'gaze'); s.learn.stars++; g.say(['Learning star +1', '学习星 +1'], { icon: 'star' }); } show(g, ['Through the telescope', '望远镜里'], 'star', [sky[day % 4]]); g.touch(); } return true;
    case 'birds': show(g, ['Watching the birds', '看鸟'], 'heart', [['She catches fifty birds, bands them, and lets them go. The next week, ten out of fifty have bands: about 250 in all.', '先抓五十只，戴上脚环放走。下星期再看五十只，有十只戴着环，那一共大约二百五十只。']]); return true;
    case 'coconutcount': show(g, ['Duty log', '值班记录'], 'scroll', [['Coconuts: 30. Boats: 1. Visitors: see over. Signed with a paw print.', '椰子：30 个。小船：1 条。访客：见背面。落款是一个爪印。']]); return true;
    case 'coconuts': show(g, ['A pyramid of coconuts', '椰子塔'], 'coconut', [['Sixteen, nine, four, and one: thirty in all. Take one from the top, not the bottom.', '十六、九、四、一，一共三十个。要拿就拿最上面的，千万别从底下抽。']], [{ label: ['Take one', '拿一个'], run: () => { g.open(null); if (!once('coconut', 'coconut', 1, ['Heavy, and it sloshes', '沉甸甸的，晃一晃有水声'])) g.say(['One a day is fair', '一天一个，才公道']); } }]); return true;
    // ---- the west
    case 'rareplants': if (!s.works.garden) { openWork(g, 'garden'); return true; } { const l = (Object.keys(CROP_RULES) as Crop[]).filter((q) => S.inSeason('seed_' + q, day)), id2 = 'seed_' + (l[day % l.length] ?? 'cabbage'); if (!once('garden', id2, 3, ['Today’s packet, with his compliments', '今天的种子，拿去种吧'])) g.say(['Tomorrow there will be another packet', '明天还有一包'], { icon: 'seed_tulip' }); } return true;
    case 'leafcount': show(g, ['How leaves turn', '叶子的转角'], 'leaffossil', [['Each new leaf grows about 137.5 degrees around from the last. No two ever quite line up, so they all get rain and light.', '每片新叶都比前一片多转大约 137.5 度。这样谁也不会正好挡住谁，都能晒到太阳、淋到雨。']], [problem(g, ['In the greenhouse', '玻璃温室里'], TRIG, ['seed_sunflower', 2], 'leaf')]); return true;
    case 'rings': show(g, ['Count the rings', '数年轮'], 'wood', [['Two hundred twelve rings. The forty-first from the bark is as thin as a hair: the year of the storm.', '二百一十二圈。从树皮往里数第四十一圈，细得像头发丝，那是风暴的那一年。']]); return true;
    case 'manor': at('n11', () => rest(g, ['Lakeside manor', '湖畔庄园'], 30)); return true;
    case 'treehouse': show(g, ['The children’s log', '孩子们的观察本'], 'beetle', [['“Beetles: 6. Owls: 1, asleep. Grown-ups who can climb up here: 0.”', '“甲虫 6 只。猫头鹰 1 只，在睡觉。爬得上来的大人：0 个。”'], ['The last line has been changed to a 1.', '最后那个 0，后来被改成了 1。']]); return true;
    case 'minerals': at('n14', () => { const gems = ['quartz', 'amethyst', 'topaz'].filter((q) => S.count(s, q)); if (!gems.length) speak(g, 'n14', [['Bring me crystals and I’ll pay 10% more than the store. I pay for evidence.', '带水晶来，我比店里多出一成。我只为证据付钱。']]); else pass(g, ['Sell to the institute', '卖给研究所'], ['10% above the usual price.', '比平常价多一成。'], gems.map((q) => { const n = S.count(s, q), pay = Math.round(ITEMS[q].sell! * n * 1.1); return { label: [`${ITEMS[q].en} ×${n}: ${pay} coins`, `${ITEMS[q].zh} ×${n}：${pay} 金币`] as T2, run: () => { S.take(s.bag, q, n); s.gold += pay; s.stats.earned += pay; cue('coin'); g.open(null); g.say([`Sold: ${pay} coins`, `卖了 ${pay} 金币`], { icon: 'coin' }); g.touch(); } }; })); }); return true;
    case 'crystalform': show(g, ['The great crystal', '大水晶'], 'amethyst', [['However it’s broken, the faces meet at 120 degrees. The shape was decided by something far too small to see.', '不管怎么敲，柱面之间总是 120 度。决定这个形状的东西，小得根本看不见。']]); return true;
    case 'forecast': show(g, ['Tomorrow’s weather', '明天的天气'], 'drop', [[`Tomorrow: ${WX[s.tomorrow][0]}. He has added “probably”.`, `明天：${WX[s.tomorrow][1]}。后面他还加了“大概”两个字。`]]); return true;
    case 'rainlog': { const n = Array.from({ length: 14 }, (_, i) => S.weatherFor(day + i)).filter((w) => w === 'rain').length; show(g, ['Two weeks ahead', '未来两周'], 'drop', [[`His model says ${n} wet days in the next fourteen: about ${Math.round((n / 14) * 100)}%.`, `按他的推算，接下来十四天有 ${n} 天下雨，大约 ${Math.round((n / 14) * 100)}%。`]]); return true; }
    case 'comb': show(g, ['Why six sides?', '为什么是六边形'], 'honey', [['Triangles, squares, and hexagons all fill a wall without gaps. For the same area inside, the hexagon needs the least wax.', '三角形、正方形、六边形都能铺满，不留缝。装一样多的蜜，六边形用的蜡最少。']]); return true;
    case 'lakefish': show(g, ['What bites in the lake', '湖里的鱼'], 'carp', [['Carp all year. The board also lists “the big one”, with a length that has been corrected upward four times.', '一年四季都有鲤鱼。板上还记着“那条大的”，长度被人改了四次，越改越长。']]); return true;
    case 'mapdraft': show(g, ['A map half drawn', '画了一半的地图'], 'page2', [['Every corner of the island is there. In each, one small thing has been left out.', '岛上每个角落都画了，可每处都少画了一样小东西。']]); return true;
  }
  void room; void toolSound;
  return false;
}
