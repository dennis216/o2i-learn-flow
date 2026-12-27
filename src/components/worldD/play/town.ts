// Who lives where, what they do all day, and the walks between (round 11).
// A stop is the hour it begins and a place:
//   'B07'     in that building, at the person's own post (ROOMS people)
//   'B07#1'   in that building, at one of its visitors' places (SEATS)
//   '~B05'    at home behind a shop: they go in by its door and are not seen
//   '@B04,-40,24'  outdoors, that far from the building's doorstep
//   '=3600,3700'   outdoors, at a point of the map
// A day has three forms: a working day, a day off (Saturday, Sunday), and
// rain, when every outdoor stop becomes the person's `wet` place.
import { SEATS15 } from './rooms15.ts';
import { LIFE14, MOVED, SEATS14 } from './cast14.ts';
import { fillAll } from './names.ts';
export type Stop = [from: number, at: string];
export type Life = { home: string; job: [string, string]; wet: string; work: Stop[]; off?: Stop[]; nature: [string, string]; ties?: string[]; tale: [string, string] };
export const LIFE: Record<string, Life> = {
  chen: { home: '~B02', job: ['Runs the academy', '主持数学学院'], wet: 'B03#0', nature: ['Precise, dry, kinder than he sounds', '严谨，嘴硬心软'], ties: ['mira', 'quill'], tale: ['He’s looking for a proof his own teacher left unfinished.', '他一直想补完老师没写完的一个证明。'],
    work: [[0, '~B02'], [8, 'B02'], [12, 'B07#0'], [13.3, 'B02'], [17, '@B04,-40,24'], [19, 'B13#0'], [20.5, '~B02']], off: [[0, '~B02'], [9.5, 'MUS#0'], [12, 'B07#0'], [14, 'B03#0'], [17.5, '@B04,-40,24'], [20, '~B02']] },
  mira: { home: '~B12', job: ['Teaches at the academy', '学院老师'], wet: 'B07#2', nature: ['Patient, draws everything', '有耐心，什么都要画出来'], ties: ['chen', 'toby', 'ivy'], tale: ['She came for one summer, nine years ago.', '她本来只打算来过一个夏天，那是九年前。'],
    work: [[0, '~B12'], [7.7, 'B02'], [16.5, '@B03,26,22'], [18, 'B07#2'], [20, '~B12']], off: [[0, '~B12'], [9, '=3560,3860'], [12, 'B13#1'], [14, 'B08#0'], [16, '@B07,-26,26'], [19.5, '~B12']] },
  lin: { home: '~B03', job: ['Keeps the library', '图书馆馆长'], wet: 'B03', nature: ['Quiet, remembers every borrower', '安静，记得每个借书的人'], ties: ['wen'], tale: ['She repairs an atlas that shows an island nobody has found.', '她在修一本地图册，里面有一座没人找到过的岛。'],
    work: [[0, '~B03'], [8, 'B03'], [18, '@B03,-24,20'], [20, '~B03']], off: [[0, '~B03'], [10, 'B03'], [15, 'H02#0'], [18, '@B03,-24,20'], [20, '~B03']] },
  bao: { home: '~B05', job: ['General store', '杂货店老板'], wet: 'B05', nature: ['Talks prices, gives discounts anyway', '嘴上算账，手上总给便宜'], ties: ['toby'], tale: ['{toby}’s grandfather; the store was a boat shed once.', '{toby}的爷爷。这店从前是间船棚。'],
    work: [[0, '~B05'], [7, 'B05'], [18.5, '@B05,30,22'], [20.5, '~B05']], off: [[0, '~B05'], [8, 'B05'], [16, '=3600,3850'], [19, 'B13#2'], [21, '~B05']] },
  rosa: { home: '~B13', job: ['Cooks at the restaurant', '餐厅主厨'], wet: 'B13', nature: ['Loud, generous, tastes everything', '嗓门大，心肠热，什么都要尝'], ties: ['mok', 'pip'], tale: ['Writes a cookbook in which every recipe is a ratio.', '在写一本菜谱，每道菜都是一个比例。'],
    work: [[0, '~B13'], [7, 'B17#0'], [9.5, 'B13'], [21.5, '~B13']], off: [[0, '~B13'], [8, 'B06#0'], [10, 'B13'], [21.5, '~B13']] },
  gard: { home: '~B14', job: ['Blacksmith', '铁匠'], wet: 'B14', nature: ['Few words, good hands', '话少，手艺好'], ties: ['dov', 'bram'], tale: ['Forged the gears of the clock and is ashamed of one of them.', '钟楼的齿轮是他打的，其中一个他至今不满意。'],
    work: [[0, '~B14'], [8, 'B14'], [18, '@B14,24,20'], [20, '~B14']], off: [[0, '~B14'], [9, 'B14'], [13, 'H03#0'], [16, '@B14,24,20'], [20, '~B14']] },
  ada: { home: '~B12', job: ['Innkeeper', '旅馆老板'], wet: 'B12', nature: ['Cheerful, predicts weather by knee', '爽朗，用膝盖预报天气'], ties: ['hale'], tale: ['Keeps a room for a guest who hasn’t come back yet.', '她一直给一位还没回来的客人留着房间。'],
    work: [[0, '~B12'], [6.5, 'B12'], [15, '@B12,30,20'], [16.5, 'B12'], [22.5, '~B12']] },
  hale: { home: '~B19', job: ['Harbor master', '港务长'], wet: 'B19', nature: ['Tells long stories, gives short orders', '故事很长，命令很短'], ties: ['ada', 'fen'], tale: ['Charted every islet but one.', '每座小岛他都画过海图，只差一座。'],
    work: [[0, '~B19'], [7, 'B19'], [12, '@B19,30,22'], [13.5, 'B19'], [18, 'B13#0'], [19.5, '@B19,60,26'], [21, '~B19']], off: [[0, '~B19'], [8, 'B19'], [12, 'B12#0'], [15, 'B19'], [18, '@B19,60,26'], [21, '~B19']] },
  nan: { home: '~B16', job: ['Sells fishing tackle', '渔具店主'], wet: 'B16', nature: ['Calm until a fish bites', '平时很淡定，直到鱼上钩'], ties: ['fen', 'mok'], tale: ['Has a list of every fish seen here, and one blank line.', '她有张清单，记着这里见过的每种鱼，只空着一行。'],
    work: [[0, '~B16'], [7, 'B16'], [18, '@B16,-26,24'], [20, '~B16']], off: [[0, '~B16'], [6, '=3640,3880'], [10, 'B16'], [18, '@B16,-26,24'], [20, '~B16']] },
  wen: { home: 'H02', job: ['Retired; knits', '退休了，织毛衣'], wet: 'H02', nature: ['Sharp eyes, soft voice', '眼尖，声音软'], ties: ['lin'], tale: ['She knew the farm’s first owner very well.', '她和农场第一任主人很熟。'],
    work: [[0, 'H02'], [9, '@H02,24,18'], [11.5, 'H02'], [15, 'B07#1'], [17, 'H02']], off: [[0, 'H02'], [9, 'B08#1'], [11, 'B07#1'], [13, 'H02']] },
  toby: { home: '~B05', job: ['Student', '学院学生'], wet: 'B03#1', nature: ['Fast, confident, usually wrong once', '快，自信，常错一道'], ties: ['ivy', 'kit', 'bao'], tale: ['Counts the flagstones of the whole town.', '在数全镇一共有多少块石板。'],
    work: [[0, '~B05'], [7.4, '@B01,14,30'], [9, 'B02'], [15, '@B04,30,34'], [18, 'B06#0'], [19.5, '~B05']], off: [[0, '~B05'], [9, '@B04,30,34'], [12, 'B09#0'], [14, '=3560,3870'], [18, '~B05']] },
  ivy: { home: '~B08', job: ['Student', '学院学生'], wet: 'B03#2', nature: ['Notices patterns', '总能看出规律'], ties: ['toby', 'iris'], tale: ['{iris}’s niece. Draws spirals in every margin.', '{iris}的侄女，每页边上都画着螺线。'],
    work: [[0, '~B08'], [7.6, '@B02,-40,34'], [9, 'B02'], [15.5, 'B09#0'], [18, '@B04,-16,44'], [20, '~B08']], off: [[0, '~B08'], [10, 'MUS#1'], [13, '@B08,-24,20'], [16, '@B04,-16,44'], [20, '~B08']] },
  dov: { home: 'F17', job: ['Miner', '矿工'], wet: 'F17', nature: ['Unhurried, superstitious about lunch', '不急不忙，午饭绝不能晚'], ties: ['gard'], tale: ['Heard singing below the ninth level.', '他说第九层下面有人唱歌。'],
    work: [[0, 'F17'], [7, '@F16,34,30'], [18.5, 'F17']] },
  fern: { home: 'F11', job: ['Forest ranger', '护林员'], wet: 'F11', nature: ['Walks softly, speaks to trees', '脚步轻，会和树说话'], ties: ['quill'], tale: ['Is counting the oldest tree’s rings without cutting it.', '她想不砍树就数出老树的年轮。'],
    work: [[0, 'F11'], [7, '@F11,20,24'], [10, '=1740,2520'], [15, '@F11,-44,40'], [19, 'F11']] },
  pip: { home: '~B06', job: ['Baker', '面包师'], wet: 'B06', nature: ['Sleepy after noon', '一过中午就犯困'], ties: ['rosa', 'cora'], tale: ['Trying to bake a loaf that slices into equal thirds.', '想烤出一条能正好三等分的面包。'],
    work: [[0, '~B06'], [5, 'B06'], [17, '@B06,24,22'], [19, '~B06']], off: [[0, '~B06'], [6, 'B06'], [15, 'B07#0'], [17, '@B06,24,22'], [19, '~B06']] },
  iris: { home: '~B08', job: ['Florist', '花店店主'], wet: 'B08', nature: ['Warm, forgetful of time', '热情，常忘了时间'], ties: ['ivy', 'wen'], tale: ['Breeds a tulip with exactly eight petals.', '想培育一种正好八片花瓣的郁金香。'],
    work: [[0, '~B08'], [7, 'B08'], [18, '@B08,-26,18'], [20, '~B08']] },
  mei: { home: 'H07', job: ['Mayor', '镇长'], wet: 'B01', nature: ['Hopeful, keeps lists', '乐观，什么都列清单'], ties: ['sol'], tale: ['Promised to reopen everything the storm closed.', '她答应过，要把风暴关掉的地方一处处重开。'],
    work: [[0, 'H07'], [8, 'B01'], [12, 'B07#2'], [13.3, 'B01'], [17, '@B01,-30,30'], [18.5, 'H07']], off: [[0, 'H07'], [10, '@B04,-60,40'], [13, 'MUS#0'], [15, 'H07']] },
  sol: { home: '~B12', job: ['Town clerk', '镇政厅文书'], wet: 'B01', nature: ['Tidy, shy, funny on paper', '爱整洁，害羞，文字里很好笑'], ties: ['mei', 'lark'], tale: ['Writes the jokes on the bulletin board.', '公告栏上的笑话都是他写的。'],
    work: [[0, '~B12'], [8, 'B01'], [17.5, 'B07#1'], [19.5, '~B12']], off: [[0, '~B12'], [10, 'B03#1'], [13, 'B07#1'], [15, '@B12,-30,20'], [18, '~B12']] },
  cora: { home: 'H05', job: ['Runs the café', '咖啡馆店主'], wet: 'B07', nature: ['Hears everything, repeats nothing', '什么都听见，什么都不说'], ties: ['pip', 'mira'], tale: ['Can tell you exactly how many beans are in every cup.', '每杯用多少颗豆子，她都报得出来。'],
    work: [[0, 'H05'], [6.5, 'B07'], [20, 'H05']] },
  quill: { home: 'H04', job: ['Museum curator', '博物馆馆长'], wet: 'MUS', nature: ['Excited by dust', '看见灰尘就兴奋'], ties: ['chen', 'fern'], tale: ['Certain the ruins were a school.', '他坚信那片遗迹从前是所学校。'],
    work: [[0, 'H04'], [8.5, 'MUS'], [18, '@MUS,-36,24'], [19.5, 'H04']] },
  xu: { home: 'H06', job: ['Doctor', '诊所医生'], wet: 'B11', nature: ['Calm, asks good questions', '沉稳，很会提问'], ties: ['kit'], tale: ['Prescribes walks, tea, and one problem a day.', '她的药方通常是散步、喝茶、每天一道题。'],
    work: [[0, 'H06'], [8, 'B11'], [17.5, '@B11,20,26'], [19, 'H06']], off: [[0, 'H06'], [9, 'B11'], [13, 'H06'], [16, '=3700,3860'], [18.5, 'H06']] },
  kit: { home: 'H06', job: ['Goes to the small school', '上小学'], wet: 'H06', nature: ['Asks why four times', '一个问题连问四个为什么'], ties: ['toby', 'xu'], tale: ['Building a kite taller than the clock.', '想做一只比钟楼还高的风筝。'],
    work: [[0, 'H06'], [8, 'B03#2'], [14, '@H06,30,30'], [18, 'H06']], off: [[0, 'H06'], [9.5, '=3720,3870'], [12.5, 'H06'], [15, '@H06,30,30'], [18, 'H06']] },
  lark: { home: 'H01', job: ['Carries the letters', '邮递员'], wet: 'B10', nature: ['Always walking', '一刻不停地走'], ties: ['sol'], tale: ['Has one letter with no address, and keeps it dry.', '她有封没写地址的信，一直替人保管着。'],
    work: [[0, 'H01'], [7, 'B10'], [9.5, '@B05,-30,24'], [10.5, '@B06,24,24'], [11.5, '@B16,16,24'], [12.5, 'B10'], [17, 'H01']], off: [[0, 'H01'], [10, 'B10'], [13, '@B04,50,40'], [16, 'H01']] },
  bram: { home: 'H03', job: ['Carpenter', '木匠'], wet: 'B15', nature: ['Measures twice, hums once', '量两遍，哼一句'], ties: ['gard'], tale: ['Built half the town; won’t say which half.', '半个镇子是他盖的，但不肯说是哪一半。'],
    work: [[0, 'H03'], [7.5, 'B15'], [18, 'H03']], off: [[0, 'H03'], [9, 'B15'], [13, 'H03'], [17, '@H03,-24,20'], [19, 'H03']] },
  tang: { home: 'H08', job: ['Pet shop', '宠物店店主'], wet: 'B09', nature: ['Speaks fluent dog', '精通狗语'], ties: ['ivy', 'toby'], tale: ['Finds homes for strays; has never said no.', '给流浪的小家伙找家，从来没拒绝过谁。'],
    work: [[0, 'H08'], [8, 'B09'], [18, '@B09,-24,24'], [19, 'H08']] },
  mok: { home: '~B17', job: ['Fishmonger', '鱼市摊主'], wet: 'B17', nature: ['Jokes at dawn', '天不亮就开始讲笑话'], ties: ['rosa', 'nan'], tale: ['Weighs fish by eye to within ten grams.', '他用眼睛称鱼，误差不超过十克。'],
    work: [[0, '~B17'], [5.5, 'B17'], [16, '@B17,-30,24'], [18, 'B13#2'], [20, '~B17']] },
  fen: { home: 'V01', job: ['Fishes from the stilts', '在高脚屋钓鱼'], wet: 'V01', nature: ['Tells the time by gulls', '看海鸥报时'], ties: ['hale', 'suli'], tale: ['Notched the wall at every high tide for forty years.', '四十年来，每次大潮他都在墙上刻一道。'],
    work: [[0, 'V01'], [6, '@V01,26,20'], [12, 'V01'], [14, '@V03,-24,20'], [18, 'V01']] },
  suli: { home: 'V02', job: ['Mends nets', '补网'], wet: 'V02', nature: ['Hums, counts knots', '一边哼歌一边数绳结'], ties: ['fen'], tale: ['Can tell a net’s age by its knots.', '看绳结就知道一张网多大年纪。'],
    work: [[0, 'V02'], [7, '@V04,-20,20'], [12, 'V02'], [14, '@V02,-24,22'], [18, 'V02']] },
  otto: { home: 'N01', job: ['Farms the west slope', '种西坡的地'], wet: 'N01', nature: ['Stubborn, shares seeds', '倔，但种子随便拿'], ties: ['june'], tale: ['Wants a pumpkin he can’t lift.', '他想种出一个自己抱不动的南瓜。'],
    work: [[0, 'N01'], [6.5, '@N01,-40,50'], [12, 'N01'], [14, '@N01,40,40'], [18.5, 'N01']] },
  june: { home: 'N03', job: ['Keeps the windmill', '看风车'], wet: 'F06', nature: ['Bright, always outdoors', '开朗，总在外头'], ties: ['otto', 'milo'], tale: ['Counts the turns of the sails to fall asleep.', '她数风叶转了几圈来催眠。'],
    work: [[0, 'N03'], [7, 'F06'], [12, '@F06,30,30'], [14, 'F06'], [17.5, 'N03']] },
  milo: { home: 'F15', job: ['Miller', '磨坊主'], wet: 'F15', nature: ['White with flour, red with laughter', '一身白面，一脸笑'], ties: ['june', 'pip'], tale: ['The wheel has turned 1,200,000 times. He says.', '他说水轮已经转了一百二十万圈。'],
    work: [[0, 'F15'], [12, '@F15,30,30'], [14, 'F15'], [17, '@F15,44,24'], [19, 'F15']] },
  lys: { home: 'F09', job: ['Lighthouse keeper', '灯塔看守'], wet: 'F09', nature: ['Awake when others sleep', '别人睡觉的时候她醒着'], ties: ['hale'], tale: ['Signals to a light that sometimes answers.', '她向海上打信号，偶尔会有一盏灯回应。'],
    work: [[0, 'F09'], [10, '@F09,30,30'], [16, 'F09']] },
};
/** Visitors' places in a room: x, y, facing. */
export const SEATS: Record<string, [number, number, 'side' | 'down' | 'up', (1 | -1)?][]> = {
  B01: [[110, 146, 'up'], [196, 146, 'up']], B02: [[150, 130, 'up'], [214, 130, 'up']], B03: [[74, 96, 'side', 1], [148, 100, 'side', -1], [172, 100, 'down']], B05: [[60, 104, 'up'], [120, 104, 'up']], B06: [[80, 92, 'up'], [24, 80, 'up']], B07: [[110, 84, 'side', 1], [190, 84, 'side', -1], [86, 104, 'side', 1]], B08: [[116, 140, 'up'], [20, 66, 'up']],
  B09: [[92, 96, 'side', -1], [112, 40, 'side', 1]], B12: [[80, 96, 'side', 1], [100, 120, 'up']], B13: [[110, 90, 'side', 1], [92, 112, 'side', -1], [130, 116, 'side', 1]], B17: [[92, 74, 'up'], [168, 76, 'up']], MUS: [[190, 104, 'up'], [70, 80, 'up'], [236, 100, 'up']], H02: [[96, 84, 'side', -1]], H03: [[100, 84, 'side', -1]],
};
for (const [id, l] of Object.entries(LIFE14)) LIFE[id] = l;
for (const [id, l] of Object.entries(MOVED)) Object.assign(LIFE[id], l);
Object.assign(SEATS, SEATS14, SEATS15); fillAll(Object.values(LIFE).map((l) => [l.tale, l.job]));
export const isOff = (day: number) => { const d = (day - 1) % 7; return d === 5 || d === 6; };
export function dayOf(id: string, day: number, rain: boolean): Stop[] {
  const l = LIFE[id], s = isOff(day) && l.off ? l.off : l.work;
  return rain ? s.map(([h, at]) => [h, at[0] === '@' || at[0] === '=' ? l.wet : at] as Stop) : s;
}
export const stopAt = (list: Stop[], min: number) => { let i = 0; list.forEach((q, k) => { if (q[0] * 60 <= min) i = k; }); return i; };
/** The spot on the open map that belongs to a place. */
export const groundOf = (at: string) => (at[0] === '@' || at[0] === '=' ? at : '@' + at.replace(/^~/, '').split('#')[0] + ',0,0');
export const legKey = (a: string, b: string) => groundOf(a) + '>' + groundOf(b);
/** Every walk any day can ask for (the route file must hold them all). */
export function legsNeeded(): string[] {
  const out = new Set<string>();
  for (const id of Object.keys(LIFE)) {
    const all = [dayOf(id, 1, false), dayOf(id, 6, false), dayOf(id, 1, true), dayOf(id, 6, true)];
    for (const l of all) for (let i = 1; i < l.length; i++) { const a = groundOf(l[i - 1][1]), b = groundOf(l[i][1]); if (a !== b) out.add(a < b ? a + '>' + b : b + '>' + a); }
  }
  return [...out].sort();
}
