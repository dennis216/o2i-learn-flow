// Everyone on the island, by the number they have on the roster (01–54; 37 is
// the player). This is the one place where names, ages and titles are
// written. The short ids (chen, n08 …) are internal and never change: saves,
// timetables, tasks and rooms all go by them.
//   name    the plain name, [English, Chinese]
//   formal  how one speaks to them on business, or for the first time
//   warm    how a neighbour speaks to them once they know each other
//   titled  the title is part of how everybody refers to them
import type { State } from './sim.ts';
type T2 = [string, string];
export type Area = 'town' | 'harbor' | 'farm' | 'west' | 'hills' | 'isles' | 'special';
export type Who = { no: number; area: Area; name: T2; sex: 'm' | 'f' | '?'; age: number | null; job: T2; formal?: T2; warm?: T2; titled?: boolean; /** …but a family sort of title, which people nearer their age do without */ kin?: boolean; /** a surprise: listed only once met */ egg?: boolean };
const w = (no: number, area: Area, en: string, zh: string, sex: Who['sex'], age: number | null, job: T2, o: Partial<Pick<Who, 'formal' | 'warm' | 'titled' | 'kin' | 'egg'>> = {}): Who => ({ no, area, name: [en, zh], sex, age, job, ...o });
export const WHO: Record<string, Who> = {
  // ---- academy town
  chen: w(1, 'town', 'Dennis', '丹尼斯', 'm', 59, ['Head of the Math Academy', '数学学院院长'], { formal: ['Dr. Dennis', '丹尼斯博士'], titled: true }),
  mira: w(2, 'town', 'Olivia', '奥利维亚', 'f', 34, ['Teacher at the academy', '学院教师'], { formal: ['Ms. Olivia', '奥利维亚老师'] }),
  n01: w(3, 'town', 'Hannah', '汉娜', 'f', 18, ['Teaching assistant', '学院助教']),
  lin: w(4, 'town', 'Chloe', '克洛伊', 'f', 41, ['Head librarian', '图书馆馆长'], { formal: ['Ms. Chloe', '克洛伊馆长'] }),
  toby: w(5, 'town', 'Kai', 'Kai', 'm', 11, ['Student at the academy', '学院学生']),
  ivy: w(6, 'town', 'Noni', '诺妮', 'f', 11, ['Student at the academy', '学院学生']),
  mei: w(7, 'town', 'Brian', '布莱恩', 'm', 55, ['Mayor', '镇长'], { formal: ['Mayor Brian', '布莱恩镇长'], titled: true }),
  sol: w(8, 'town', 'Barnett', '巴内特', 'm', 26, ['Town clerk', '镇政府文书'], { formal: ['Mr. Barnett', '巴内特先生'] }),
  quill: w(9, 'town', 'Danny', '丹尼', 'm', 58, ['Museum curator', '博物馆馆长'], { formal: ['Dr. Danny', '丹尼馆长'], titled: true }),
  xu: w(10, 'town', 'Michelle', '米歇尔', 'f', 39, ['Doctor at the clinic', '诊所医生'], { formal: ['Dr. Michelle', '米歇尔医生'], titled: true }),
  kit: w(11, 'town', 'Oscar', '奥斯卡', 'm', 7, ['Pupil at the small school', '小学生']),
  wen: w(12, 'town', 'Eleanor', '埃莉诺', 'f', 74, ['Retired; loves to knit', '退休居民，爱织毛衣'], { formal: ['Grandma Eleanor', '埃莉诺奶奶'], titled: true, kin: true }),
  bao: w(13, 'town', 'Henry', '亨利', 'm', 66, ['Runs the general store', '杂货店老板'], { formal: ['Mr. Henry', '亨利先生'], warm: ['Uncle Henry', '亨利叔叔'] }),
  pip: w(14, 'town', 'Piero', '皮耶罗', 'm', 29, ['Baker', '面包师']),
  cora: w(15, 'town', 'Emily', '艾米莉', 'f', 36, ['Runs the café', '咖啡馆店主']),
  iris: w(16, 'town', 'Calista', '卡莉斯塔', 'f', 43, ['Florist', '花店店主'], { warm: ['Auntie Calista', '卡莉斯塔阿姨'] }),
  gard: w(17, 'town', 'Alex', '亚历克斯', 'm', 48, ['Blacksmith', '铁匠'], { warm: ['Uncle Alex', '亚历克斯叔叔'] }),
  bram: w(18, 'town', 'Chandler', '钱德勒', 'm', 64, ['Carpenter; runs the furniture shop', '木匠兼家具店老板'], { formal: ['Mr. Chandler', '钱德勒先生'], warm: ['Uncle Chandler', '钱德勒叔叔'] }),
  tang: w(19, 'town', 'Kelly', '凯莉', 'f', 19, ['Runs the pet shop', '宠物店店主']),
  lark: w(20, 'town', 'Lucy', '露西', 'f', 27, ['Letter carrier', '邮递员']),
  n20: w(21, 'town', 'Alice', '阿丽丝', 'f', 52, ['Runs the bookshop', '书店店主'], { formal: ['Ms. Alice', '阿丽丝女士'], warm: ['Auntie Alice', '阿丽丝阿姨'] }),
  n21: w(22, 'town', 'George', '乔治', 'm', 57, ['Runs the academy restaurant', '学院餐厅老板'], { formal: ['Mr. George', '乔治先生'], warm: ['Uncle George', '乔治叔叔'] }),
  // ---- the harbour
  hale: w(23, 'harbor', 'Oneil', '奥尼尔', 'm', 63, ['Harbor master', '港务长'], { formal: ['Captain Oneil', '奥尼尔船长'], titled: true }),
  ada: w(24, 'harbor', 'Nora', '诺拉', 'f', 49, ['Innkeeper', '旅馆老板'], { formal: ['Ms. Nora', '诺拉女士'], warm: ['Auntie Nora', '诺拉阿姨'] }),
  rosa: w(25, 'harbor', 'Monica', '莫妮卡', 'f', 45, ['Head chef at the seafood restaurant', '海鲜餐厅主厨'], { formal: ['Chef Monica', '莫妮卡主厨'] }),
  nan: w(26, 'harbor', 'Ruby', '露比', 'f', 30, ['Runs the tackle shop', '渔具店店主']),
  mok: w(27, 'harbor', 'Ben', '本', 'm', 52, ['Fishmonger', '鱼市摊主'], { warm: ['Uncle Ben', '本叔叔'] }),
  suli: w(28, 'harbor', 'Maya', '玛雅', 'f', 37, ['Mends nets', '补网人']),
  fen: w(29, 'harbor', 'Wolliamson', '沃利亚姆森', 'm', 71, ['Old fisherman', '老渔民'], { formal: ['Mr. Wolliamson', '沃利亚姆森先生'], warm: ['Uncle Wolliamson', '沃利亚姆森叔叔'] }),
  lys: w(30, 'harbor', 'Celine', '塞琳', 'f', 56, ['Lighthouse keeper', '灯塔看守'], { formal: ['Ms. Celine', '塞琳女士'], warm: ['Auntie Celine', '塞琳阿姨'] }),
  n02: w(31, 'harbor', 'Mikel', '米克尔', 'm', 46, ['Shipwright', '船匠']),
  n03: w(32, 'harbor', 'Kate', '凯特', 'f', 33, ['Marine researcher; heads the ocean museum', '海洋研究员，海洋博物馆馆长'], { formal: ['Ms. Kate', '凯特馆长'] }),
  n04: w(33, 'harbor', 'Rose', '罗丝', 'f', 60, ['Runs the seaside store', '海边杂货店老板'], { formal: ['Ms. Rose', '罗丝女士'], warm: ['Auntie Rose', '罗丝阿姨'] }),
  n05: w(34, 'harbor', 'Stella', '斯黛拉', 'f', 24, ['Painter; runs the souvenir shop', '画家，纪念品店店主']),
  n06: w(35, 'harbor', 'Martin', '马丁', 'm', 88, ['Runs the seaside café; retired musician', '咖啡馆老板，退休乐手'], { formal: ['Grandpa Martin', '马丁爷爷'], titled: true, kin: true }),
  n07: w(36, 'harbor', 'Lily', '莉莉', 'f', 9, ['Schoolgirl; will be a captain', '小学生，想当船长']),
  // ---- around the farm (37 is the player)
  otto: w(38, 'farm', 'Nick', '尼克', 'm', 71, ['Farmer on the west slope', '西坡农夫'], { formal: ['Mr. Nick', '尼克先生'], warm: ['Uncle Nick', '尼克叔叔'] }),
  june: w(39, 'farm', 'Sophie', '索菲', 'f', 28, ['Keeps the windmill', '风车看守人']),
  milo: w(40, 'farm', 'Stevie', '史蒂维', 'm', 35, ['Miller', '磨坊主人']),
  // ---- the west
  fern: w(41, 'west', 'Hazel', '黑泽尔', 'f', 32, ['Forest ranger', '护林员'], { formal: ['Ranger Hazel', '护林员黑泽尔'] }),
  n08: w(42, 'west', 'David', '大卫', 'm', 66, ['Astronomer', '天文学家'], { formal: ['Mr. David', '大卫先生'] }),
  n09: w(43, 'west', 'Joseph', '约瑟夫', 'm', 66, ['Botanist', '植物学家'], { formal: ['Mr. Joseph', '约瑟夫先生'] }),
  n10: w(44, 'west', 'Coco', 'Coco', 'f', 25, ['Guide at the nature museum', '自然博物馆讲解员']),
  n11: w(45, 'west', 'Jackson', '杰克逊', 'm', 72, ['Retired architect; keeps the lakeside manor', '湖畔庄园主人，退休建筑师'], { formal: ['Mr. Jackson', '杰克逊先生'] }),
  n12: w(46, 'west', 'Justin', '贾斯汀', 'm', 27, ['Weather observer', '气象员']),
  n13: w(47, 'west', 'Iris', '艾丽丝', 'f', 67, ['Keeps bees and the flower field', '养蜂人兼花田管理者'], { warm: ['Auntie Iris', '艾丽丝阿姨'] }),
  // ---- the hills and the mine
  dov: w(48, 'hills', 'Bruno', '布鲁诺', 'm', 44, ['Miner', '矿工']),
  n14: w(49, 'hills', 'Claire', '克莱尔', 'f', 38, ['Mineralogist', '矿物学家'], { formal: ['Ms. Claire', '克莱尔女士'] }),
  n15: w(50, 'hills', 'Blazer', '布雷泽', 'm', 36, ['Runs the mountain lodge; climbing guide', '山屋主人兼登山向导']),
  // ---- the isles
  n16: w(51, 'isles', 'Amelia', '阿米莉亚', 'f', 31, ['Looks after the turtles', '海龟保护员']),
  n17: w(52, 'isles', 'Allen', '艾伦', 'm', 40, ['Runs a stall and a ferry on Star Sand', '小岛摊主，兼开摆渡船']),
  // ---- two of whom little is said
  n18: w(53, 'special', 'Audrey', '奥黛丽', 'f', 78, ['Founder of the academy; keeps the light on Mist Isle', '学院创办人，雾岛守灯人'], { formal: ['Professor Audrey', '奥黛丽教授'], warm: ['Grandma Audrey', '奥黛丽奶奶'] }),
  n19: w(54, 'special', 'Ezri', '埃兹里', '?', null, ['Wandering mapmaker', '云游制图人']),
  // ---- not on the roster: whoever finds his cottage finds him
  n22: w(55, 'isles', 'Uncle Jiang', '中正', 'm', 76, ['Lives on Coconut Isle with his dog', '和狗一起住在椰林岛'], { egg: true }),
};
export const PLAYER_NO = 37;
/** Until she says who she is, all anyone can call her is what she does. */
const SHADE: T2 = ['The keeper of the light', '守灯人'];
let now: () => State | null = () => null;
export const watch = (f: () => State | null) => { now = f; };
export const unmasked = (s: State | null = now()) => !!(s && (s.tale.c5keeper || s.tale.told));
/** The day they asked the player to drop the title, or 0. */
export const close = (id: string, s: State | null = now()) => (s && s.tale['call_' + id]) || 0;
// What a few people call each other whatever their ages: family, and long habit.
const OWN: Record<string, Record<string, T2 | 'name' | 'formal' | 'warm'>> = {
  toby: { bao: ['Grandpa', '爷爷'] }, kit: { xu: ['Mom', '妈妈'] }, ivy: { iris: 'warm' }, n01: { mira: 'formal' },
  chen: { n18: 'formal' }, n05: { n04: 'warm' }, tang: { xu: 'formal' }, n07: { suli: ['Mom', '妈妈'] },
};
/**
 * What `by` calls `id`. Without `by` it is the narrator, a task or a sign;
 * 'me' is the player, whose way of speaking changes as people get closer.
 * Officials keep their title with everyone but people of their own age.
 */
export function call(id: string, by?: string): T2 {
  const p = WHO[id];
  // signs, letters and memories speak too, without being anyone on the list
  if (!p) return id === 'gramp' ? ['Grandpa', '爷爷'] : ['', ''];
  if (id === 'n18' && !unmasked() && by !== 'chen') return SHADE;
  if (!by) return p.titled ? p.formal! : p.name;
  if (by === 'me') return close(id) ? p.warm ?? (p.titled ? p.formal! : p.name) : p.formal ?? p.name;
  const own = OWN[by]?.[id]; if (own) return typeof own === 'string' ? (own === 'name' ? p.name : p[own] ?? p.name) : own;
  const a = WHO[by]?.age ?? 40, b = p.age ?? 40;
  if (a < 13) return b < 20 ? p.name : p.warm ?? p.formal ?? p.name;
  if (p.titled) return b - a > 12 && !(p.kin && a >= 45) ? p.formal! : p.name;
  return b - a >= (a < 30 ? 18 : 30) ? p.warm ?? p.formal ?? p.name : p.name;
}
export type Way = 'name' | 'formal' | 'warm';
export const said = (id: string, way: Way): T2 => (!WHO[id] ? call(id) : id === 'n18' && !unmasked() ? SHADE : WHO[id][way] ?? WHO[id].name);
export const talkLabel = (id: string): T2 => { const [e, z] = call(id, 'me'); return ['Talk to ' + e.replace(/^The /, 'the '), '和' + z + '说话']; };
