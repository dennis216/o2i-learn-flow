// Round 17: what every house on the island is for. The sign by its door, the
// name over it, the card about it, the map's marks and its search all read
// from here. Hours are not written down twice: they come from the day of
// whoever keeps the place (town.ts).
import { data } from '../world';
import { ROOMS } from './rooms.ts';
import { dayOf } from './town.ts';
import type { State } from './sim.ts';
type T2 = [string, string];
export type Group = 'shop' | 'learn' | 'home' | 'farm' | 'travel' | 'explore';
export type Place = { id: string; name: T2; sign: string; g: Group; what: T2; offer?: T2; who?: string };
const P: Record<string, [sign: string, g: Group, what: T2, offer?: T2, who?: string]> = {
  // ---- the town
  B01: ['medal', 'explore', ['The mayor’s office and the community hall', '镇长办公的地方，也是大家议事的社区中心'], ['The notice board, and the places on the island waiting to be restored', '公告板、岛上待修复的地方'], 'mei'],
  B02: ['academy', 'learn', ['Where math is taught, one good question at a time', '学数学的地方，带着问题来就行'], ['Lessons by topic, today’s three, mistake review, star exchange', '分主题练习、今日三题、错题复习、学习星兑换'], 'chen'],
  B03: ['library', 'learn', ['Quiet rooms, old charts and long tables', '安静的阅览室，有旧海图和长桌'], ['Redo the problems you missed for double stars', '重做错题，学习星翻倍'], 'lin'],
  B04: ['clock', 'explore', ['The town clock, on the square', '广场上的大钟'], ['Climb in and look at the gears', '进去看看齿轮']],
  B05: ['grocery', 'shop', ['The first shop to visit: tools, seeds and saplings', '新来的第一站：工具、种子、树苗都有'], ['Buys your harvest, too', '也收购你的收成'], 'bao'],
  B06: ['bakery', 'shop', ['Fresh bread from six in the morning', '早上六点就有刚出炉的面包'], ['Bread', '面包'], 'pip'],
  B07: ['cafe', 'shop', ['Coffee, tea, and a problem on every coaster', '咖啡、茶，还有印在杯垫上的题'], ['Drinks and a coaster puzzle', '饮品和杯垫小题'], 'cora'],
  B08: ['florist', 'shop', ['Flowers for the house, and for friends', '买束花，摆家里或送朋友'], ['Flowers and flower seeds', '鲜花和花种'], 'iris'],
  B09: ['pets', 'shop', ['Meet the animals looking for a home', '看看等着回家的小动物'], ['Adopt a companion, change its collar', '领养伙伴、换项圈'], 'tang'],
  B10: ['postcard', 'explore', ['Letters come and go from here', '岛上的信都从这儿进出'], ['Mail and postcards', '收寄信件、明信片'], 'lark'],
  B11: ['clinic', 'explore', ['Bandages, herbal tea and good advice', '包扎、草药茶，还有几句叮嘱'], ['A checkup and a cup of tea', '看诊、喝杯茶'], 'xu'],
  B14: ['smith', 'shop', ['Ore goes in, bars come out', '矿石送进去，锭子拿出来'], ['Smelting, metal, and every farm tool', '熔炼、金属，各种农具'], 'gard'],
  B15: ['toolshop', 'shop', ['Anything made of wood, or mended with it', '木头做的、用木头修的，都在这儿'], ['Woodwork and repairs', '木工活和修缮'], 'bram'],
  B21: ['icecream', 'shop', ['A little booth with an honesty box', '自己取、自己投币的小亭子'], ['Ice cream', '冰淇淋']],
  A01: ['cutlery', 'shop', ['The academy’s dining hall, open to everyone', '学院的食堂，谁都可以来吃'], ['Hot meals', '热饭热菜'], 'n21'],
  A02: ['books', 'learn', ['Shelves to the ceiling, and a corner to read in', '书架顶到天花板，还有个看书的角落'], ['Books', '买书、看书'], 'n20'],
  A03: ['sofaicon', 'shop', ['Furniture for the farmhouse', '给农舍添家具'], ['Furniture, wallpaper and floors', '家具、墙纸和地板'], 'bram'],
  A04: ['anchor', 'travel', ['Tickets for the boats at the town pier. All free.', '镇上码头的船都从这儿走，不收钱'], ['The ferry timetable', '渡船时刻']],
  MUS: ['fossil', 'learn', ['Fossils, relics and minerals from all over the island', '收着全岛找到的化石、文物和矿石'], ['Bring something you found for the empty cases', '带上找到的东西，填满空展柜'], 'quill'],
  // ---- the harbour
  B12: ['inn', 'explore', ['Rooms with a view of the sea', '推窗就能看见海'], ['Rest by the fire', '在炉火边歇会儿'], 'ada'],
  B13: ['cutlery', 'shop', ['The day’s catch, cooked the same day', '当天打的鱼当天做'], ['Soup, salad and bread', '汤、沙拉、面包'], 'rosa'],
  B16: ['rod', 'shop', ['Rods, floats and advice', '鱼竿、浮漂，外加几句指点'], ['Fishing rods', '钓竿'], 'nan'],
  B17: ['sardine', 'shop', ['Fish weighed and sold off the boat', '鱼从船上下来就过秤'], ['Buys your catch', '收购你钓的鱼'], 'mok'],
  B18: ['chest', 'explore', ['Cargo waiting for a boat', '等着装船的货都堆在这儿'], ['Help count the crates', '帮忙清点货箱']],
  B19: ['anchor', 'travel', ['{hale} works here', '{hale}在这儿办公'], ['Which boat goes where', '问问哪条船去哪儿'], 'hale'],
  S01: ['trout', 'learn', ['Whale bones, tanks and tide tables', '鲸骨、水族箱和潮汐表'], ['Bring fish for the tanks', '带鱼来，填满水族箱'], 'n03'],
  S02: ['hammer', 'explore', ['Boats are built and mended here', '造船和修船的地方'], ['See the boat on the slip', '看看船台上的船'], 'n02'],
  S03: ['grocery', 'shop', ['The harbor’s corner store', '海港的小卖部'], ['Snacks, bait and pickles', '零食、鱼饵和腌菜'], 'n04'],
  S04: ['seashellbox', 'shop', ['Shells, postcards and paint', '贝壳、明信片和颜料'], ['Souvenirs', '纪念品'], 'n05'],
  S05: ['cafe', 'shop', ['Music, coffee and gulls', '音乐、咖啡和海鸥'], ['Drinks', '饮品'], 'n06'],
  S20: ['light', 'explore', ['The small light at the end of the breakwater', '防波堤尽头的小灯']],
  F09: ['light', 'explore', ['The big lighthouse over the heath', '荒原尽头的大灯塔'], ['The lamp, the lens and the tides', '看看灯、透镜和潮汐'], 'lys'],
  // ---- the west and the hills
  W01: ['telescope', 'learn', ['Clear skies on the highest road', '山路尽头，夜空最干净的地方'], ['Look through the big telescope', '用大望远镜看星星'], 'n08'],
  W02: ['florist', 'explore', ['Glasshouses full of rare plants', '温室里种满少见的植物'], ['Rare plants and leaf counting', '认植物、数叶片'], 'n09'],
  W03: ['leaffossil', 'learn', ['Rings, leaves and insects of the forest', '森林里的年轮、叶子和昆虫'], ['Bring insects for the display', '带昆虫来布置展柜'], 'n10'],
  W04: ['inn', 'explore', ['An old manor on the lake', '湖边的老庄园'], ['A quiet hour by the water', '在湖边清静一会儿'], 'n11'],
  W05: ['bakery', 'shop', ['A bakery run by a water wheel', '靠水车磨面的面包坊'], ['Bread and flour', '面包和面粉'], 'milo'],
  W06: ['treeicon', 'explore', ['A house in the old tree', '老树上的小屋']],
  W07: ['amethyst', 'learn', ['Crystals, sorted by their angles', '按棱角分好类的晶体'], ['Learn about the minerals you found', '认识你找到的矿石'], 'n14'],
  W08: ['cloud', 'learn', ['Rain gauges, wind vanes and old logs', '雨量筒、风向标和旧记录'], ['Tomorrow’s weather', '明天的天气'], 'n12'],
  W09: ['honey', 'shop', ['Hives in the clover', '苜蓿地里的蜂房'], ['Honey', '蜂蜜'], 'n13'],
  W10: ['sardine', 'explore', ['Boats and nets for the lake', '湖上用的船和网']],
  W11: ['inn', 'explore', ['An empty cabin anyone may rest in', '谁都可以进去歇脚的空木屋']],
  W13: ['light', 'explore', ['The little light on the cape', '海岬上的小灯塔'], ['It has been dark since the storm', '风暴以后一直没亮过']],
  F07: ['inn', 'explore', ['A cabin on the mountain road', '山路边的木屋'], ['Rest and read the log', '歇脚、翻翻山间日志'], 'n15'],
  F11: ['treeicon', 'explore', ['The ranger’s hut', '护林员的小屋'], ['Trees of the forest', '认识森林里的树'], 'fern'],
  F16: ['mine', 'explore', ['The north mine: copper above, iron and gold below', '北岭矿洞：上层出铜，往下有铁和金'], ['Ore, crystals and sealed doors. Bring a pickaxe.', '矿石、水晶、刻着题的石门。记得带镐子。']],
  F17: ['mine', 'home', ['The miner lives next to his work', '矿工就住在矿洞旁边'], undefined, 'dov'],
  F15: ['wheat', 'explore', ['The mill on the river', '河边的磨坊'], ['Turns wheat into flour', '把小麦磨成面粉'], 'milo'],
  F06: ['wheat', 'explore', ['The windmill on the east meadow', '河东草原上的风车'], ['Look at the sails', '看看风车的叶片'], 'june'],
  F10: ['oldkey', 'explore', ['A cabin nobody has lived in for years', '很多年没人住的木屋']],
  F12: ['bigbone', 'explore', ['Pillars older than the town', '比小镇还老的石柱']],
  F13: ['seashellbox', 'explore', ['A hut on the long beach', '长滩上的小屋']],
  F14: ['stonebell', 'explore', ['A little shrine on Bay Isle', '湾心岛上的小祠']],
  F08: ['telescope', 'explore', ['A lookout over the highland', '高地上的观景台'], ['Look out over the island', '眺望全岛']],
  N06: ['telescope', 'explore', ['A lookout on a low hill', '小山丘上的望台'], ['Look out over the plain', '眺望平原']],
  N05: ['oldkey', 'explore', ['An empty cabin on the prairie', '平原上的空木屋']],
  I04: ['coal', 'explore', ['A cave the sea made', '海水凿出来的洞']],
  X01: ['coal', 'explore', ['A cave behind the falls', '瀑布后面的山洞']], X02: ['coal', 'explore', ['A cave in the rainforest', '雨林深处的山洞']], X03: ['coal', 'explore', ['A cave at the tide line', '潮水边的山洞']],
  // ---- the farm
  F01: ['home', 'farm', ['Your home. Sleep, cook, store things, make it yours.', '你的家。睡觉、做饭、存东西、随意布置。'], ['Bed, kitchen, chest, desk', '床、厨房、储物柜、书桌']],
  F02: ['sapling_apple', 'farm', ['Plants grow here in any season', '一年四季都能种'], ['Seedling bench and beds', '育苗台和菜畦']],
  F03: ['hay', 'farm', ['Cows and hay', '奶牛和干草'], ['Milk', '挤奶']], F04: ['egg', 'farm', ['The hens’ house', '母鸡住的地方'], ['Eggs every morning', '每天早上有鸡蛋']],
  F21: ['hay', 'farm', ['The horse’s stable', '马住的地方'], ['Brush the horse', '给马刷毛']], F22: ['toolshop', 'farm', ['A bench for making things', '做东西用的工作台'], ['Crafting', '制作']],
  F23: ['wool', 'farm', ['Cows and sheep', '牛和羊住的地方'], ['Wool', '剪羊毛']], F24: ['duckegg', 'farm', ['The ducks’ house', '鸭子住的地方'], ['Duck eggs', '鸭蛋']],
  N01: ['wheat', 'farm', ['{otto} runs this small farm', '{otto}的小农庄'], ['Swap crops', '交换作物'], 'otto'], N03: ['wheat', 'farm', ['{june} runs this small farm', '{june}的小农庄'], undefined, 'june'],
  I01: ['starsand', 'explore', ['A hut on Star Sand', '星沙洲上的小屋'], undefined, 'n17'], I02: ['anchor', 'explore', ['An old boat shed', '旧船棚']], I03: ['telescope', 'explore', ['A blind for watching birds', '看鸟用的小屋'], ['Watch the birds', '观鸟'], 'n16'], I05: ['coconut', 'explore', ['A shack under the palms', '椰子树下的棚屋']],
};
/** Whose house it is, where nobody else says. */
const LIVES: Record<string, string> = { H01: 'lark', H02: 'wen', H03: 'bram', H04: 'quill', H05: 'cora', H06: 'xu', H07: 'mei', H08: 'tang', V01: 'fen', V02: 'suli', S11: 'suli', S12: 'fen', S13: 'mok', S14: 'hale', S15: 'n02', S16: 'n03', H09: 'mira', H10: 'sol', W12: 'n19', M01: 'n18', I06: 'n22' };
const NAMES: Record<string, T2> = { B21: ['Ice cream booth', '冰淇淋小亭'], F16: ['North mine', '北岭矿洞'], F08: ['Highland lookout', '高地观景台'], N06: ['Hill lookout', '小丘望台'], F12: ['The old ruins', '古代遗迹'], F14: ['The shrine', '小祠'], I04: ['The sea cave', '海蚀洞'], F01: ['Your farmhouse', '你的农舍'] };
const none = new Set(['V04', 'F18', 'N02', 'N04']);
let all: Place[] | null = null;
export function places(): Place[] {
  return (all ??= data.buildings.filter((b) => !none.has(b.id)).map((b): Place => {
    const q = P[b.id], who = q?.[4] ?? LIVES[b.id], name = NAMES[b.id] ?? ROOMS[b.id]?.name ?? [b.name, b.name];
    if (q) return { id: b.id, name, sign: q[0], g: q[1], what: q[2], offer: q[3], who };
    return { id: b.id, name, sign: 'home', g: 'home', what: ['Somebody’s home. Knock and come in; everyone does.', '岛上居民的家，敲敲门就能进去坐坐。'], who };
  }));
}
export const placeOf = (id: string) => places().find((p) => p.id === id);
/** Houses that hang a sign out; a home only has its name on the door. */
export const signed = (p: Place) => p.sign !== 'home';
/** When the one who keeps the place is there today, as hours; null: nobody keeps it, it is always open. */
export function hoursOf(p: Place, s: State): [number, number][] | null {
  if (!p.who || p.g === 'home') return null;
  const day = dayOf(p.who, s.day, s.weather === 'rain'), out: [number, number][] = [];
  day.forEach((q, i) => { if (q[1].split('#')[0] !== p.id) return; const a = q[0], b = day[i + 1]?.[0] ?? 24; const last = out[out.length - 1]; if (last && last[1] === a) last[1] = b; else out.push([a, b]); });
  return out;
}
export const openNow = (p: Place, s: State) => { const h = hoursOf(p, s); return !h || h.some(([a, b]) => s.min >= a * 60 && s.min < b * 60); };
const hh = (h: number) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
export const hoursText = (p: Place, s: State): T2 => { const h = hoursOf(p, s); if (!h) return p.g === 'home' ? ['Visitors welcome', '欢迎来坐坐'] : ['Open day and night', '全天开放']; if (!h.length) return ['Nobody at the counter today', '今天没有人看店']; const q = h.map(([a, b]) => hh(a) + '–' + hh(b)).join(', '); return [q, q.replace(/, /g, '、')]; };
/** For the map's search: anything in either tongue. */
export const matches = (p: Place, word: string) => { const w = word.trim().toLowerCase(); return !w || [...p.name, ...p.what, ...(p.offer ?? [])].some((x) => x.toLowerCase().includes(w)); };
