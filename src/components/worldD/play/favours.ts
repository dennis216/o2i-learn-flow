// Small things people ask for (the board in the town hall), and ten little
// stories of the islanders' own. Neither ever runs out of time.
import type { Game } from './game.ts';
import * as S from './sim.ts';
import type { State } from './sim.ts';
import { ITEMS } from './items.ts';
import { cue } from './cue.ts';
import { PIECES } from './home.ts';
type T2 = [string, string];
type Opt = { label: T2; run: () => void };
const NAME = (id: string): T2 => [ITEMS[id].en, ITEMS[id].zh];
// ------------------------------------------------------------- the board
export type Ask = { id: number; who: string; item: string; n: number; w: number };
/** who asks, for what, how many, and why; `when` keeps out what cannot be had yet */
const POOL: { who: string; item: string; n: number; why: T2; when?: (s: State) => boolean }[] = [
  { who: 'pip', item: 'egg', n: 3, why: ['The hens of this town have formed a union. Three eggs would save breakfast.', '镇上的母鸡好像集体罢工了。给我三个鸡蛋，早饭就有救。'] },
  { who: 'cora', item: 'milk', n: 2, why: ['Eleven orders for milk coffee and no milk.', '收了十一杯奶咖的单子，牛奶却没了。'] },
  { who: 'rosa', item: 'carrot', n: 5, why: ['Five carrots. Not four. The sauce can count.', '五根胡萝卜，四根不行，酱汁会数数。'], when: (s) => [0, 2].includes(S.seasonOf(s.day)) },
  { who: 'rosa', item: 'potato', n: 4, why: ['Potatoes, the kind with earth still on.', '要土豆，带泥的那种。'], when: (s) => S.inSeason('seed_potato', s.day) },
  { who: 'milo', item: 'wheat', n: 6, why: ['The stones are turning on nothing, and it hurts to listen to.', '石磨在空转，听着心疼。'], when: (s) => S.inSeason('seed_wheat', s.day) },
  { who: 'bram', item: 'wood', n: 8, why: ['A bench wants four legs. I have wood for three.', '长凳要四条腿，我的木头只够三条。'] },
  { who: 'gard', item: 'coal', n: 3, why: ['Coal. Please.', '要煤。拜托了。'], when: (s) => s.mine.deepest > 0 },
  { who: 'gard', item: 'copper', n: 5, why: ['New hinges for the school gate.', '给学校大门换新合页。'], when: (s) => s.mine.deepest > 0 },
  { who: 'mok', item: 'sardine', n: 3, why: ['Sold out by eight, and there’s a line of cats at the door.', '八点就卖光了，门口还排着一队猫。'] },
  { who: 'nan', item: 'trout', n: 1, why: ['One trout, to settle an argument about length.', '要一条鳟鱼，好了结一场关于长度的争论。'] },
  { who: 'wen', item: 'wool', n: 2, why: ['There’s always someone on this island without a scarf.', '岛上总有人缺一条围巾。'] },
  { who: 'suli', item: 'fiber', n: 8, why: ['The big net has a hole a seal could read a book in.', '大渔网破了个洞，海豹都能坐进去看书。'] },
  { who: 'sol', item: 'stone', n: 8, why: ['Paperweights. The town hall is drafty.', '要做镇纸，镇政厅漏风。'] },
  { who: 'xu', item: 'honey', n: 1, why: ['Honey, for the brave ones who drink their medicine.', '要一罐蜂蜜，奖励肯乖乖喝药的人。'] },
  { who: 'iris', item: 'tulip', n: 3, why: ['A wedding has moved up a day.', '有场婚礼提前了一天。'], when: (s) => S.inSeason('seed_tulip', s.day) },
  { who: 'tang', item: 'carrot', n: 4, why: ['Four carrots for eleven rabbits. They’re good at sharing.', '四根胡萝卜喂十一只兔子，它们很会分。'], when: (s) => [0, 2].includes(S.seasonOf(s.day)) },
  { who: 'n21', item: 'cabbage', n: 3, why: ['Soup for sixty. The recipe is a proof by exhaustion.', '要煮六十人份的汤，算是一种穷举证明。'], when: (s) => S.inSeason('seed_cabbage', s.day) },
  { who: 'n14', item: 'quartz', n: 1, why: ['One whole quartz crystal, not a pretty one. An honest one.', '要一块完整的石英，不用好看，要老实。'], when: (s) => s.mine.deepest >= 4 },
  { who: 'n04', item: 'bread', n: 2, why: ['My brother’s bread is cheaper today. Buy two for me and say nothing.', '我哥店里的面包今天便宜。替我买两个，别说是我要的。'] },
  { who: 'n02', item: 'wood', n: 6, why: ['Planks for a hull. Straight ones, if the trees allow.', '要几块船板，树要是愿意，就挑直的。'] },
  { who: 'ada', item: 'fiber', n: 6, why: ['New stuffing for the guest pillows.', '客房的枕头该换芯了。'] },
  { who: 'quill', item: 'seaglass', n: 2, why: ['Sea glass, any color. The label is already written.', '海玻璃，什么颜色都行，标签我已经写好了。'] },
];
const seed = (n: number) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5; return x - Math.floor(x); };
/** Three notices are up at most; one more is pinned up each morning. */
export function board(s: State): Ask[] {
  const l = (s.asks ??= []).filter((a) => ITEMS[a.item] && POOL[a.w]?.who === a.who); s.asks = l;
  while (l.length < 3 && (s.asked ?? 0) < s.day + 2) {
    const k = (s.asked ?? 0) + 1, can = POOL.map((p, w) => ({ p, w })).filter(({ p }) => ITEMS[p.item] && (!p.when || p.when(s)) && !l.some((a) => a.who === p.who || a.item === p.item));
    s.asked = k; const q = can[Math.floor(seed(k) * can.length)]; if (!q) break;
    l.push({ id: k, who: q.p.who, item: q.p.item, n: q.p.n, w: q.w });
  }
  if ((s.asked ?? 0) < s.day) s.asked = s.day; // nothing piles up while three are waiting
  return l;
}
export const pay = (a: Ask) => Math.round((ITEMS[a.item].sell ?? 10) * a.n * 1.5 / 5) * 5 + 30;
export const why = (a: Ask) => POOL[a.w].why;
export const wants = (a: Ask): T2 => [`${NAME(a.item)[0]} ×${a.n}`, `${NAME(a.item)[1]} ×${a.n}`];
function deliver(g: Game, a: Ask) {
  const s = g.s; if (S.count(s, a.item) < a.n) return;
  S.take(s.bag, a.item, a.n); const p = pay(a); s.gold += p; s.stats.earned += p; s.asks = s.asks!.filter((x) => x.id !== a.id); (s.friends[a.who] ??= { talk: 0, pts: 0, gift: 0 }).pts += 8; s.stats.helped = (s.stats.helped ?? 0) + 1;
  g.open({ k: 'talk', i: 0, talk: { who: a.who, lines: [THANKS[a.id % THANKS.length]] } }); cue('coin'); g.say([`Thanks: ${p} coins`, `谢礼：${p} 金币`], { icon: 'coin' }); g.save(); g.touch();
}
const THANKS: T2[] = [['Exactly what I needed. You saved me a walk and a worry.', '就是这个！省了我一趟腿，也省了一桩心事。'], ['You read the board! Nobody reads the board.', '你还真看公告栏啊！平时都没人看的。'], ['Take this, and don’t argue.', '这个拿着，不许推。'], ['I’ll tell everyone. Then they’ll all want something, sorry.', '我要到处夸你。不过到时候大家都会来找你，先说声抱歉。']];

// ------------------------------------------------------------- their own stories
type Beat = { who: string; goal: T2; lines: T2[]; /** what they need before it goes on */ ask?: [string, number][]; reply?: T2[]; when?: (s: State) => boolean; gold?: number; gift?: [string, number]; furni?: string; work?: string };
export type Side = { id: string; title: T2; icon: string; /** the opening words, when it is the player who has something to say */ open?: T2; /** friendship it takes to begin */ pts?: number; when?: (s: State) => boolean; beats: Beat[] };
const ch = (s: State, step: string) => !!s.tale[step];
export const SIDES: Side[] = [
  // all six projects done (works.ts starts this one the moment the last is finished)
  { id: 'whole', title: ['Six out of six', '六处全修好了'], icon: 'hammer', open: ['All six places are mended.', '六处地方全修好了。'], pts: 0, when: (s) => !!s.tale.heard_side_whole_0, beats: [
    { who: 'mei', goal: ['Tell {mei} that all six places are mended', '告诉{mei}，六处地方全修好了'], lines: [
      ['All six? Let me sit down. That list has been on my wall longer than I’ve been mayor.', '六处都修好了？让我坐下来缓缓。那张清单贴在墙上的日子，比我当镇长的日子还长。'],
      ['My mother wrote it. She crossed out nothing, not once. She said the pencil was for whoever finished.', '清单是我母亲写的，她一项也没划掉过。她说，那支铅笔要留给做完的人。'],
      ['Here’s the pencil. Go on. Six lines. Take your time, I want to watch.', '铅笔给你。划吧，一共六道。慢慢来，我想看着。'],
      ['And this is for your house. {bram} carved it: every roof, every bridge, even your scarecrow. The lamps on the west trail are real brass.', '还有这个，拿回家摆着。是{bram}刻的，每个屋顶、每座桥都有，连你家的稻草人都在。西部步道的灯是真的黄铜。'],
    ], gold: 300, furni: 'islemodel' } ] },
  { id: 'kite', title: ['A kite taller than the clock', '比钟楼还高的风筝'], icon: 'page1', beats: [
    { who: 'kit', goal: ['Bring {kit} 4 wood and 6 fiber', '给{kit}带 4 根木头和 6 份草纤维'], lines: [['Why can’t a kite be taller than the clock? Nobody will say. They only say “because”.', '风筝为什么不能比钟楼高？谁都不肯说，光会说“就是不行”。'], ['I need sticks and string. A lot of string. Will you?', '我缺木棍和绳子，要好多好多绳子。你帮我吗？']], ask: [['wood', 4], ['fiber', 6]], reply: [['It’s so big! It doesn’t fit through the door. We built it in the wrong room.', '好大呀！……出不了门了，我们在屋里做错了。']], gold: 60 },
    { who: 'toby', goal: ['Ask {toby} how high it really flies', '问问{toby}，风筝到底能飞多高'], lines: [['Forty meters of string, straight up, so forty meters high. Easy.', '四十米的绳子，直直往上，那就是四十米高。简单。'], ['…{ivy} is shaking her head at me. It leans? Thirty degrees? Then it’s only half. Twenty meters.', '……{ivy}在冲我摇头。它是斜的？和地面夹三十度？那就只有一半，二十米。'], ['The clock is eighteen. It still wins! Don’t tell {kit} it was close.', '钟楼是十八米，还是赢了！别告诉{kit}只赢了一点点。']], gold: 60 },
    { who: 'kit', goal: ['Tell {kit} the answer', '把答案告诉{kit}'], lines: [['Two meters taller! I knew it.', '高两米！我就知道。'], ['Why is it half, though? Why thirty? Why is it always triangles?', '可为什么是一半呀？为什么是三十度？为什么老是三角形？'], ['This is for you. It’s a picture of the kite. The small thing at the bottom is the clock.', '这个送你，是风筝的画。底下那个小小的，是钟楼。']], gift: ['cake', 1], gold: 40 } ] },
  { id: 'thirds', title: ['A Loaf in Three', '三等分的面包'], icon: 'bread', beats: [
    { who: 'pip', goal: ['Bring {pip} 3 flour for the experiment', '给{pip}带 3 份面粉做实验'], lines: [['My mom, my sister, and me. One loaf. Every morning somebody got the small end, and it was always whoever complained last.', '小时候我妈、我姐和我，三个人分一条面包。每天总有一个人拿到小的那头，而且总是最后抱怨的那个。'], ['I want a loaf that cuts into three the same. I’ve had this dream since I was six. I’m out of flour.', '我想烤一条能正好分成三份的面包，从六岁想到现在。可面粉用完了。']], ask: [['flour', 3]], reply: [['Not length. Everyone measures length! The ends are round. It’s the bread inside that has to match.', '不能量长度！大家都去量长度，可两头是圆的。要一样多的，是里面的面包。'], ['So the end pieces must be cut longer. Look at them. Look! The same!', '所以两头那两块得切长一点。你看，你看！一样多了！']], gold: 90 },
    { who: 'pip', goal: ['Come by the bakery another day', '改天再去{pip}的面包房看看'], when: (s) => s.day > (s.tale['side_thirds_0'] ?? 0), lines: [['I sent one to my sister across the sea, cut in three.', '我给海那边的姐姐寄了一条，切成三份的。'], ['She wrote back: “Which one is mine?” I’ve never been so proud.', '她回信问：“哪块是我的？”我这辈子没这么得意过。']], gift: ['bread', 3], gold: 60 } ] },
  { id: 'gear', title: ['The gear he’s ashamed of', '那个不满意的齿轮'], icon: 'hammer', pts: 4, beats: [
    { who: 'gard', goal: ['Bring {gard} an iron bar', '给{gard}带 1 块铁锭'], lines: [['The clock. Third wheel. Fifty-nine teeth.', '钟楼。第三个轮子。五十九个齿。'], ['Should be sixty. I miscounted, the night my daughter was born. Every clock on this island has been a hair off for thirty years.', '本来该是六十个。女儿出生那晚，我数错了。三十年了，全岛的钟都差那么一丝。'], ['Need good iron.', '要块好铁。']], ask: [['ironbar', 1]], reply: [['Sixty. Count them. I did, four times.', '六十个。你数数。我数了四遍。']], gold: 200 },
    { who: 'sol', goal: ['Tell {sol} the clock runs true', '告诉{sol}，钟准了'], lines: [['The old wheel lost us one minute in every hour, and nobody ever noticed?', '旧轮子每个钟头差一分钟，竟然谁也没发现？'], ['We did, actually. We set it by {lys}’s light every night and never told him. He was so happy that week.', '其实都发现了。我们每天晚上照{lys}那边的灯悄悄拨准，从来没告诉他。那个星期他高兴坏了。'], ['Let’s keep not telling him.', '咱们接着别告诉他。']], gold: 80 } ] },
  { id: 'tulip', title: ['Eight petals', '八片花瓣'], icon: 'tulip', pts: 4, beats: [
    { who: 'iris', goal: ['Bring {iris} 3 tulips and 2 compost', '给{iris}带 3 枝郁金香和 2 份堆肥'], lines: [['Tulips have six petals. They’ve always had six. I’d like one with eight.', '郁金香都是六片花瓣，从来都是。我想种一枝八片的。'], ['No reason. {ivy} says eight shows up in her spirals, and tulips got left out. I felt bad for them.', '没什么理由。{ivy}说她的螺线里有八，郁金香却没份。我就想，它们多可怜呀。']], ask: [['tulip', 3], ['fert', 2]], reply: [['Now we wait. I’m very good at waiting. I forget I’m doing it.', '接下来就是等。我很会等，等着等着就忘了自己在等。']], gold: 60 },
    { who: 'iris', goal: ['Visit {iris} again in three days', '过三天再去看看{iris}'], when: (s) => s.day >= (s.tale['side_tulip_0'] ?? 0) + 3, lines: [['It opened! Count with me. Six… seven!', '开了！跟我一起数。六……七！'], ['Seven. Well. That isn’t in the spiral at all. {ivy} says it’s “its own thing”.', '七片。好吧，这个数根本不在螺线里。{ivy}说它“自成一派”。'], ['I like it better. Take one home.', '我反而更喜欢了。带一枝回家吧。']], furni: 'vase', gold: 60 } ] },
  { id: 'pumpkin', title: ['A pumpkin he can’t lift', '抱不动的南瓜'], icon: 'pumpkin', beats: [
    { who: 'otto', goal: ['Bring {otto} 5 compost', '给{otto}带 5 份堆肥'], lines: [['My father grew one so big he had to roll it to town. I’m seventy-one and I have lifted every pumpkin I ever grew.', '我爹种过一个大南瓜，只能滚着去镇上。我七十一了，自己种的每个南瓜我都抱得动。'], ['It’s humiliating. Bring me compost. The good kind.', '丢人哪。给我弄点堆肥来，要好的。']], ask: [['fert', 5]], reply: [['Twice as wide means eight times as heavy, says the kid from the academy. So I don’t need a giant. I need one a little wider than the last.', '学院那小子说，宽一倍就重八倍。那我用不着种个巨的，比上回宽一点就行。']], gold: 80 },
    { who: 'june', goal: ['Ask {june} how the pumpkin is doing', '向{june}打听南瓜怎么样了'], when: (s) => s.day >= (s.tale['side_pumpkin_0'] ?? 0) + 2, lines: [['He tried this morning. He got his arms around it, and he pulled, and nothing happened at all.', '他今早试了。两只胳膊抱住，使劲一拔，纹丝不动。'], ['Then he sat down against it and laughed until the chickens came to look.', '然后他靠着南瓜坐下来，笑得连鸡都跑过来看。'], ['He says you should have the seeds.', '他说种子要留给你。']], gift: ['seed_pumpkin', 6], gold: 100 } ] },
  { id: 'fish', title: ['The blank line', '空着的那一行'], icon: 'trout', pts: 4, beats: [
    { who: 'nan', goal: ['Bring {nan} a red snapper', '给{nan}带 1 条红鲷'], lines: [['Forty-one kinds of fish have been caught off this island. I’ve written each one down.', '这座岛边上钓到过四十一种鱼，每一种我都记下来了。'], ['Line forty-two is blank. I saw it once, at night, from the pier. It had lights along its side, like a little ferry.', '第四十二行空着。我见过它一次，夜里，在码头上。它身上有一排亮点，像一条小渡船。'], ['It follows the snapper. I’d like to try again.', '它跟着红鲷走。我想再试一回。']], ask: [['snapper', 1]], reply: [['Tonight, then.', '那就今晚。']], gold: 100 },
    { who: 'nan', goal: ['Ask {nan} what happened', '问问{nan}那晚怎么样了'], when: (s) => s.day > (s.tale['side_fish_0'] ?? 0), lines: [['It came. It looked at me. Then it went.', '它来了，看了看我，又走了。'], ['I had the net in my hand, you know.', '当时网就在我手里。'], ['I wrote line forty-two: “Seen twice.” That’s plenty for a list.', '第四十二行我写好了：“见过两次。”对一张清单来说，这就够了。']], gift: ['pearl', 1], gold: 60 } ] },
  { id: 'whale', title: ['The missing whale', '少掉的那头鲸'], icon: 'bigbone', pts: 2, beats: [
    { who: 'n03', goal: ['Ask {fen} about whales, for {n03}', '替{n03}向{fen}打听鲸鱼'], lines: [['For six winters I’ve counted them passing the cape. Thirty-one. Thirty. Twenty-nine. One fewer each year.', '我在海角数了六个冬天。三十一，三十，二十九……每年都少一头。'], ['A straight line going down reaches zero. I don’t want to draw the rest of it.', '一条往下走的直线，总会走到零。剩下那段我不想画。'], ['{fen} has watched that water longer than anyone. I’ve been afraid to ask.', '那片海{fen}看得比谁都久。我一直没敢去问。']], gold: 40 },
    { who: 'fen', goal: ['Ask {fen} about the whales', '向{fen}打听鲸鱼'], lines: [['Fewer? No. Earlier.', '变少？没有。是变早了。'], ['The water warms a day or two sooner each year, and they leave with it. By the time she sits down to count, the first ones have gone by.', '海水一年比一年早暖一两天，它们就跟着早走。等那孩子坐下来数，头几头早就过去了。'], ['Tell her to bring a chair in the last week of winter. I’ll bring the tea.', '叫她冬天最后一个星期就搬椅子来，茶我带。']], gold: 40 },
    { who: 'n03', goal: ['Bring {n03} the good news', '把好消息带给{n03}'], lines: [['Earlier… I was counting the end of a line and thought it was the whole of it.', '变早了……我数的是队尾，却以为那是整支队伍。'], ['A sample taken at the same hour every year is still a sample. I teach that. I teach it!', '每年都在同一个时间取样，那也只是个样本。这课还是我自己讲的，我自己讲的！'], ['Come and count with us this winter.', '今年冬天，来跟我们一起数吧。']], gift: ['starsand', 1], gold: 120 } ] },
  { id: 'turtle', title: ['The one with a name', '有名字的那只'], icon: 'starsand', when: (s) => ch(s, 'c3ruin'), beats: [
    { who: 'n16', goal: ['Bring {n16} 6 stones for the nest', '给{n16}带 6 块石头围住窝'], lines: [['Number 1 to number 212. You don’t name what you count. It makes the arithmetic sad.', '从 1 号到 212 号。要数的东西不能取名字，不然算起来会难过。'], ['But one came up the beach the night after the storm, with half a shell, and I wasn’t doing arithmetic that night.', '可风暴过后那晚，有一只拖着半边壳爬上沙滩。那晚我没在算数。'], ['She’s back to lay. The gulls know it. Bring me stones for a ring.', '她回来产卵了，海鸥也知道。帮我带些石头，围一圈。']], ask: [['stone', 6]], reply: [['A circle. The shortest wall around the most sand.', '围成圆的。同样长的墙，圆圈里的沙子最多。']], gold: 90 },
    { who: 'n16', goal: ['Go back to {n16} in two days', '过两天再去找{n16}'], when: (s) => s.day >= (s.tale['side_turtle_0'] ?? 0) + 2, lines: [['Ninety-four went down to the water this morning. One in a hundred comes back, they say. So: nearly one.', '今早有九十四只下了海。都说一百只里能回来一只，那就是，差不多一只。'], ['I’ve been thinking of a name for her. For “nearly one”.', '我一直在想给她取什么名字，给那个“差不多一只”。'], ['You found the stones. You get to choose. Don’t tell me yet. I’ll see her in twenty years, and you can tell me then.', '石头是你找来的，名字就由你取。先别告诉我，等二十年后见到她，你再说。']], gift: ['pearl', 1], gold: 120 } ] },
  { id: 'price', title: ['Twenty years of price war', '二十年的价格战'], icon: 'coin', when: (s) => ch(s, 'c1chen'), beats: [
    { who: 'n04', goal: ['Ask {bao} what bread costs today', '问问{bao}今天面包卖多少钱'], lines: [['My brother sells bread for forty-four. So I sell it for forty-three. So he sells it for forty-two.', '我哥的面包卖四十四，我就卖四十三，他就卖四十二。'], ['Twenty years. We have both reached the price of flour. Go and see what he’s asking today.', '二十年了，两边都快卖到面粉的价了。你去看看他今天标多少。']], gold: 30 },
    { who: 'bao', goal: ['Hear {bao}’s side of it', '听听{bao}怎么说'], lines: [['Thirty-nine! Tell her thirty-nine. Ha.', '三十九！告诉她三十九。哈。'], ['…She used to stand on a crate behind this counter to reach the scales. If prices go up again, what would she come over to shout about?', '……她小时候得踩着箱子才够得到柜台上的秤。价钱要是涨回去，她还拿什么由头过来跟我吵？'], ['Don’t tell her that part.', '这句别跟她说。']], gold: 30 },
    { who: 'n04', goal: ['Report back to {n04}', '回去告诉{n04}'], lines: [['Thirty-nine! That old fox. Thirty-eight, then.', '三十九！这老狐狸。那我三十八。'], ['He said something else, did he? You have the face of someone who was told not to say.', '他还说别的了吧？你脸上写着“他不让我说”。'], ['It’s Thursday. I’m bringing the fish; he makes the rice. Here, you’ve earned your bread.', '今天轮到一起吃饭，我带鱼，他煮饭。来，这面包是你该得的。']], gift: ['bread', 4], gold: 80 } ] },
  { id: 'song', title: ['Singing below the ninth level', '第九层下面的歌声'], icon: 'amethyst', when: (s) => s.mine.deepest >= 5, beats: [
    { who: 'dov', goal: ['Ask {n14} to listen, for {dov}', '替{dov}去请{n14}听一听'], lines: [['Below nine. Always the same four notes. {n14} says rock doesn’t sing.', '九层往下，老是那四个音。{n14}说石头不会唱歌。'], ['I say, bring that recorder, then. I’m too proud to ask twice, so you ask.', '我说，那你带录音机来嘛。我拉不下脸再问一回，你去问。']], gold: 40 },
    { who: 'n14', goal: ['Bring {n14} an amethyst', '给{n14}带 1 块紫晶'], lines: [['I’ve forty tapes of water dripping. No singing.', '滴水声我录了四十盘，没有歌声。'], ['Unless… a hollow crystal in a draft would ring. Bring me an amethyst and I’ll find its note.', '除非……空心的水晶碰上穿堂风，是会响的。带块紫晶来，我测测它的音。']], ask: [['amethyst', 1]], reply: [['Four crystals, each one and a half times as long as the last. That’s not a noise. That’s a chord.', '四根水晶，每根都比前一根长一半。这不是杂音，这是和弦。'], ['Tell {dov} that rock doesn’t sing. It hums.', '告诉{dov}，石头不会唱歌。它会哼。']], gold: 180 },
    { who: 'dov', goal: ['Tell {dov} what {n14} heard', '把{n14}听到的告诉{dov}'], lines: [['Hums! Ha! Hums is singing with the mouth shut. I win.', '哼！哈！哼就是闭着嘴唱歌。我赢了。'], ['We’re going down together on Sunday, the two of us, with soup. Don’t make a big deal of it.', '星期天我们俩一起下去，带上汤。你可别到处说。']], gift: ['topaz', 1], gold: 100 } ] },
];
const key = (d: Side, i: number) => `side_${d.id}_${i}`;
/** How far a story has gone: the beat that is open, or null when it is told (or not begun yet and out of reach). */
export function beatOf(s: State, d: Side): { b: Beat; i: number } | null { const i = d.beats.findIndex((_, k) => !s.tale[key(d, k)]); return i < 0 ? null : { b: d.beats[i], i }; }
export const begun = (s: State, d: Side) => !!s.tale[key(d, 0)] || !!s.tale['heard_' + key(d, 0)];
export const told = (s: State, d: Side) => !beatOf(s, d);
export const sideList = (s: State) => SIDES.filter((d) => begun(s, d));
const ready = (s: State, d: Side) => { const q = beatOf(s, d); return !!q && (q.i > 0 || ((s.friends[d.beats[0].who]?.pts ?? 0) >= (d.pts ?? 2) && (!d.when || d.when(s)))) && (!q.b.when || q.b.when(s)); };
export const has = (s: State, b: Beat) => !b.ask || b.ask.every(([i, n]) => S.count(s, i) >= n);
function close(g: Game, d: Side, i: number) {
  const s = g.s, b = d.beats[i]; s.tale[key(d, i)] = s.day; (s.friends[b.who] ??= { talk: 0, pts: 0, gift: 0 }).pts += 6;
  if (b.gold) { s.gold += b.gold; s.stats.earned += b.gold; g.say([`${b.gold} coins`, `${b.gold} 金币`], { icon: 'coin' }); }
  if (b.gift) { S.grant(s, b.gift[0], b.gift[1]); g.got([{ id: b.gift[0], n: b.gift[1] }]); }
  if (b.furni) { S.own(s, b.furni); const n = PIECES[b.furni]?.name; if (n) g.say([`${n[0]}: waiting in your storage at home`, `${n[1]}：已经送到你家，收着了`], { icon: 'hammer' }); }
  if (told(s, d)) { cue('right'); g.say([`Story complete: ${d.title[0]}`, `「${d.title[1]}」讲完了`], { icon: 'star' }); }
  g.save(); g.touch();
}
/** What someone has on their mind, as answers to choose when talking to them. */
export function mind(g: Game, id: string): Opt[] {
  const s = g.s, out: Opt[] = [];
  for (const a of board(s)) if (a.who === id && S.count(s, a.item) >= a.n) out.push({ label: [`Hand over: ${wants(a)[0]}`, `给你：${wants(a)[1]}`], run: () => deliver(g, a) });
  for (const d of SIDES) {
    const q = beatOf(s, d); if (!q || q.b.who !== id || !ready(s, d)) continue;
    const { b, i } = q, heard = !!s.tale['heard_' + key(d, i)];
    if (b.ask && heard) { if (has(s, b)) out.push({ label: [`Give: ${d.title[0]}`, `东西带来了：${d.title[1]}`], run: () => { for (const [x, n] of b.ask!) S.take(s.bag, x, n); g.open({ k: 'talk', i: 0, talk: { who: id, lines: b.reply! } }); close(g, d, i); } }); continue; }
    out.push({ label: i ? d.title : d.open ?? ['Is something on your mind?', '你好像有心事？'], run: () => { g.open({ k: 'talk', i: 0, talk: { who: id, lines: b.lines.map((l) => [...l] as T2) } }); if (b.ask) { s.tale['heard_' + key(d, i)] = s.day; g.say([`New: ${d.title[0]}`, `记下了：${d.title[1]}`], { icon: 'scroll' }); g.save(); g.touch(); } else close(g, d, i); } });
  }
  return out;
}
