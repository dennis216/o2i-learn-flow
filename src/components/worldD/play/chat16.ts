// What neighbours say about neighbours, and the day somebody asks the player
// to stop being so polite. {id} is filled in by the speaker's own way of
// naming people (who.ts), so the same words suit a child and an old friend.
import type { State } from './sim.ts';
import { WHO, call, close } from './who.ts';
type T2 = [string, string];
/** Added to each person's own lines (folk.ts, cast14.ts). */
export const NEAR: Record<string, T2[]> = {
  chen: [['{quill} and I have been having the same argument for thirty years. I’d miss it.', '我和{quill}为同一件事争了三十年。真要不争了，我还会不习惯。'], ['{n21} still owes me a lab report from school. He pays in soup.', '{n21}上学那会儿欠我一份实验报告，到现在还拿汤来抵。']],
  mira: [['{chen} reads every answer twice, even the right ones.', '每份答案{chen}都要看两遍，做对的也一样。'], ['{chen} says my drawings are proofs that haven’t put their coats on yet.', '{chen}说我画的图就是证明，只是还没穿外套。']],
  n01: [['{mira} says to show every step. So I show every step. All four of them.', '{mira}让我把步骤写全，我就写全了，一共四步。']],
  lin: [['{wen} reads faster than I can shelve. She’s back on the mysteries.', '{wen}看书比我上架还快，这阵子又迷上侦探小说了。']],
  toby: [['{bao} lets me work the scales on Saturdays. I’m allowed to say “anything else?”', '星期六{bao}让我管秤，我还可以问客人：“还要点别的吗？”']],
  ivy: [['{iris} says I count petals before I smell them. Is that wrong?', '{iris}说我看见花总是先数花瓣再闻香味。这样不对吗？']],
  mei: [['{sol} keeps my calendar, my keys, and the ends of most of my sentences.', '我的日程、钥匙，还有我说了一半的话，都归{sol}管。'], ['If you need anything stamped, see {sol}. If you need anything decided, bring him along.', '要盖章就去找{sol}。要拿主意，就把他也一起叫来。']],
  sol: [['“Yes, sir,” I say to {mei}, and then I do it the way that works.', '我跟{mei}说“好的，先生”，然后按行得通的办法去办。'], ['{lark} laughs at my jokes before she’s read them. That’s friendship.', '我的笑话{lark}还没看完就先笑了。这就叫朋友。']],
  quill: [['{fern} carries the rope and I carry the sandwiches. That’s what we call an expedition.', '{fern}背绳子，我背三明治，这就叫野外考察。']],
  xu: [['{n09} grows half of what’s in my cupboard. The other half is patience.', '我药柜里一半的东西是{n09}种的，另一半是耐心。']],
  kit: [['{n10} knows more about beetles than anybody. I wrote to {n07} about it.', '全岛就数{n10}最懂甲虫。我还专门写信告诉了{n07}。']],
  wen: [['When we were girls, {n13} and I rolled a cheese down that hill. It’s the reason there’s a fence.', '小时候我和{n13}把一整块奶酪从那座山坡上滚了下去。那道栅栏就是这么来的。']],
  bao: [['When I was a boy the ferry came once a week. You’d hear the dogs before you saw the boat.', '我小时候，渡船一个星期才来一趟。还没看见船，就先听见狗叫了。'], ['{toby} did the till on Saturday. We were over by two coins, so he kept one and I kept one.', '星期六是{toby}收的钱，最后多出来两块，他一块，我一块。']],
  pip: [['{milo} leaves the flour on my step before it’s light. We’ve hardly ever seen each other awake.', '天不亮{milo}就把面粉放在我门口。我俩几乎没在清醒的时候见过面。']],
  cora: [['The beans come from {n06}, over at the harbor. He roasts them in three-four time.', '豆子是海港那边{n06}给的，他烘豆子都按四三拍来。']],
  iris: [['{wen} gets the first tulips every spring. She says they last longer if you talk near them.', '每年春天头一把郁金香都给{wen}。她说在花旁边多说说话，花开得久。']],
  gard: [['Every door in this town is half {bram} and half me.', '镇上的每扇门，一半是{bram}做的，一半是我做的。']],
  bram: [['{n11} draws a roof in one line. I’m the one who has to hold it up.', '{n11}一笔就能画好一个屋顶，把它撑起来的可是我。']],
  tang: [['{iris} keeps the bruised petals for my rabbits. They think she’s a genius.', '{iris}会把碰坏的花瓣留给我的兔子。在兔子眼里，她是个天才。'], ['{toby} and {ivy} come by after school. He walks the dogs, and she counts them back in.', '{toby}和{ivy}放学就过来。一个遛狗，一个在门口数数，看少没少。'], ['If something’s been chewed, tell me before you tell {bram}. I like to get there first.', '要是什么东西被啃了，先告诉我，再告诉{bram}。我想赶在前头。']],
  lark: [['{n19} does have an address. Finding it took me three pairs of boots.', '{n19}是有地址的，我为了找它走坏了三双靴子。']],
  n20: [['I can still tell an engine’s mood by ear. {n02} and I used to bet on it.', '机器今天心情好不好，我一听就知道。以前我还常跟{n02}打赌呢。']],
  n21: [['{chen} sat in front of me at school. I learned optics from the back of his head.', '上学的时候{chen}坐在我前面，我的光学就是对着他后脑勺学会的。']],
  hale: [['{n07} inspected the pier this morning. I’m told it may stay open.', '今早{n07}检查过码头了，说可以继续开放。']],
  ada: [['{n06} used to play while my mother did the dishes. Some nights I still wash up in time.', '从前{n06}弹琴，我母亲洗碗。到现在，有些晚上我洗碗还踩着拍子。']],
  rosa: [['{mok} keeps the best crate under the counter for me. I pretend I don’t know he says that to everyone.', '{mok}总把最好的一筐鱼藏在柜台下面留给我。他跟谁都这么说，我就当不知道。']],
  nan: [['{fen} taught me one rule: the fish is allowed to win.', '{fen}只教过我一条规矩：鱼也可以赢。']],
  mok: [['{rosa} picks up a fish and looks it in the eye. The fish always blinks first.', '{rosa}挑鱼要跟鱼对视，每次都是鱼先眨眼。']],
  suli: [['{n07} salutes when I say it’s bedtime. Then she stays up.', '我说该睡觉了，{n07}就给我敬个礼，然后接着玩。']],
  fen: [['Before the pier we tied up to that rock. You waded in with your boots around your neck.', '还没有码头的时候，船就拴在那块石头上，人把靴子挂在脖子上蹚水上岸。']],
  lys: [['{n08} and I are the only two people here who think three in the morning is a sensible hour.', '岛上只有我和{n08}觉得，凌晨三点是个正经时间。']],
  n02: [['{hale} brings the boat in every spring and says it’s just a scratch. It’s never just a scratch.', '每年春天{hale}都把船开来，说只是蹭破点漆。从来都不只是蹭破点漆。']],
  n03: [['{n16} sends me the turtle numbers every month, in pencil, with sand in the envelope.', '{n16}每个月把海龟的数目寄给我，用铅笔写的，信封里还有沙子。'], ['{quill} taught me to label things. “If it has no label, it’s furniture.”', '贴标签是{quill}教我的。“没有标签的，那叫家具。”']],
  n04: [['{n05} pays part of the rent in paintings. I’m running out of wall.', '{n05}拿画抵一部分房租，我的墙都快不够用了。']],
  n05: [['{n04} brings soup up when I forget to eat. She calls it checking on the paint.', '我忘了吃饭，{n04}就端汤上来，还说自己是来看看油漆干没干。'], ['{lys} let me paint from the top of the lighthouse. The sea has seven different blacks at night.', '{lys}让我到灯塔顶上去画画。夜里的海，光是黑色就有七种。'], ['{suli} mends nets right outside my window. I’ve drawn those hands forty times.', '{suli}就在我窗外补网，那双手我画了四十遍了。']],
  n06: [['{ada}’s mother used to put a candle on my piano, so I’d know when to stop.', '从前{ada}的母亲会在我的钢琴上放一支蜡烛，烧完了我就知道该停了。'], ['I was eighty before I learned to play slowly. You can start today.', '我八十岁才学会弹得慢一点。你今天就可以学起来了。']],
  n07: [['{kit} writes to me about beetles, and I write back about gulls. It’s official business.', '{kit}写信跟我讲甲虫，我回信跟他讲海鸥。这是公务。']],
  otto: [['This whole slope was thistles when I came. My back remembers every one.', '我刚来的时候，这片坡上全是蓟草。每一棵我的腰都记得。'], ['{june} waves from the mill when the wind’s about to turn. Saves me looking up.', '风要转向的时候，{june}会在风车那边冲我招手，省得我抬头看天。']],
  june: [['{otto} brings a cabbage every time he wants to borrow my ladder. I have so many cabbages.', '{otto}每次来借梯子都带一颗卷心菜。我家的卷心菜已经多得放不下了。']],
  milo: [['{n13} sends honey, I send flour, {pip} sends us both a cake. Nobody has ever written a bill.', '{n13}送蜂蜜，我送面粉，{pip}给我俩各送一个蛋糕。谁也没开过账单。']],
  fern: [['{n10} wants to name every beetle we find. We’re up to the letter Q.', '{n10}非要给找到的每只甲虫都取名字，已经排到字母 Q 了。']],
  n08: [['{n11} drew this dome so the wind would slide off it. He still climbs up here to listen.', '这个圆顶是{n11}设计的，风吹上来会自己滑开。他现在还常爬上来听。'], ['{n12} comes by at dusk to argue with the clouds. I supply the soup.', '傍晚{n12}常过来跟云讲道理，我负责煮汤。']],
  n09: [['{xu} comes for the mint and stays for the quiet.', '{xu}是来摘薄荷的，摘完总要再坐一会儿，图个清静。']],
  n10: [['{fern} can walk past a deer. I can’t walk past a beetle. Together we manage forty steps an hour.', '{fern}见了鹿也能照样往前走，我见了甲虫就走不动。我俩一起，一个钟头能走四十步。']],
  n11: [['{bram} says my roofs are show-offs. He’s been up on every one of them, all the same.', '{bram}说我的屋顶爱显摆。可每一个他都亲自爬上去过。']],
  n12: [['{n15} asks me for the weather and then looks at the mountain instead.', '{n15}问完我天气，转头还是去看山。']],
  n13: [['{milo} says the mill runs better on honey cake. I’ve seen no proof, but I keep sending it.', '{milo}说水车吃了蜂蜜蛋糕转得更快。我没见过证据，不过还是照送。']],
  dov: [['{gard} sharpened my pick and wouldn’t take money. So I left a lump of coal with a bow on it.', '{gard}给我磨了镐子，说什么也不收钱。我就放下一块煤，还系了个蝴蝶结。']],
  n14: [['{dov} brings me a stone every Friday. He calls them all “pretty.” That’s not a classification.', '{dov}每星期五给我带块石头，每一块都说“好看”。那可不叫分类。']],
  n15: [['{fern} and I learned to climb on the same rock. She came down first. She always does.', '我和{fern}是在同一块岩石上学的攀岩。她先下来的，她每次都知道什么时候该下来。']],
  n16: [['{n03} answers every one of my turtle letters. Sometimes she forgets to say which turtle.', '我寄去的海龟记录，{n03}每封都回。就是有时候忘了写是哪一只。']],
  n17: [['{n04} tells me my coconuts cost too much. Then she buys two dozen.', '{n04}每次都嫌我的椰子贵，然后买走两打。']],
  n19: [['{lark} found me once. I’d only moved the path a little.', '{lark}找到过我一次。我也就把小路挪了一点点。']],
};
/** Said once, when the two have got to know each other. */
const INVITE: Record<string, T2> = {
  mira: ['“Ms. Olivia” is for the classroom, {me}. Out here it’s just Olivia.', '“老师”是在教室里叫的，{me}。出了门，叫我奥利维亚就行。'],
  lin: ['You’ve never once been late with a book. You may call me Chloe. Quietly.', '你借书从来没有逾期过。以后叫我克洛伊吧，小点声就行。'],
  sol: ['Nobody but the letterhead calls me “mister.” Barnett, please.', '只有公文抬头才叫我“先生”。叫我巴内特吧。'],
  bao: ['“Mr. Henry” makes me look around for a customer. Uncle Henry will do, {me}.', '你一叫“先生”，我就以为来了客人。叫亨利叔叔吧，{me}。'],
  iris: ['The young ones around here call me Auntie Calista. You can too, if you like.', '镇上的年轻人都叫我卡莉斯塔阿姨。你愿意的话，也这么叫吧。'],
  gard: ['You bring back your tools clean. That makes it Uncle Alex.', '你用完工具都会擦干净。行，以后叫我亚历克斯叔叔。'],
  bram: ['Half the town calls me Uncle Chandler. The half I built, probably.', '半个镇子的人都叫我钱德勒叔叔，大概就是我盖的那半个。你也这么叫吧。'],
  n20: ['Auntie Alice, dear. “Ms.” sounds like a bill.', '叫阿丽丝阿姨吧，孩子。叫“女士”听着像来催账的。'],
  n21: ['First law of my kitchen: regulars call me Uncle George.', '我这厨房的第一定律：老顾客都得叫我乔治叔叔。'],
  ada: ['You’ve stopped knocking. Good. Then it’s Auntie Nora from now on.', '你进门都不敲门了，这就对了。以后就叫诺拉阿姨。'],
  rosa: ['“Chef” is for when something’s burning. Call me Monica.', '锅里着火的时候才喊“主厨”。平时叫我莫妮卡。'],
  mok: ['Uncle Ben, that’s what the whole quay says. Louder if the gulls are out.', '码头上的人都叫我本叔叔。海鸥多的时候，叫大声点。'],
  fen: ['That’s a lot of name to carry with a “mister” on it. Uncle Wolliamson. Still long. Better, though.', '名字本来就长，再加个“先生”太累了。叫沃利亚姆森叔叔吧。还是长，不过好多了。'],
  lys: ['Up here there’s nobody to be formal for. Auntie Celine is fine.', '这上头又没有外人，用不着客气。叫塞琳阿姨就好。'],
  n03: ['Oh! Kate. Just Kate. I keep looking for whoever “Ms. Kate” is.', '啊，叫凯特，叫凯特就行！你一喊“馆长”，我还东张西望找是谁呢。'],
  n04: ['Neighbors call me Auntie Rose. It doesn’t come with a discount. All right, a small one.', '街坊都叫我罗丝阿姨。这么叫可不打折。好吧，打一点点。'],
  otto: ['Mister? I’ve got mud to the knees. Uncle Nick.', '还“先生”呢，我泥都糊到膝盖了。叫尼克叔叔。'],
  fern: ['Leave the “Ranger” for people who light fires. I’m Hazel.', '碰上乱点火的人，我才是护林员。对你，叫我黑泽尔就行。'],
  n08: ['The stars don’t use titles, and they’re older than I am. David will do.', '星星年纪比我大，也没让谁叫它们“先生”。叫我大卫吧。'],
  n09: ['You’ve kept a seedling alive for a week. Call me Joseph.', '你能把一棵小苗照顾得好好的，那就叫我约瑟夫吧。'],
  n11: ['You’ve sat in most of my chairs by now. Jackson, please.', '我这儿的椅子，你差不多都坐过一遍了。叫我杰克逊吧。'],
  n13: ['Auntie Iris. The bees don’t mind, and neither do I.', '叫我艾丽丝阿姨吧。蜜蜂不介意，我也不介意。'],
  n14: ['Formality is not evidence. Claire.', '客气不能当证据。叫我克莱尔。'],
  n18: ['Forty years without a name, and now everybody’s using it. The little ones have settled on Grandma Audrey. I like that best.', '四十年没人叫我的名字，如今人人都在叫。孩子们商量好了，叫我奥黛丽奶奶，我最喜欢这个。'],
};
export const KNOWN_AT = 10;
/** The line that changes how the player speaks to them, on the day it is due. */
export function invite(s: State, id: string): T2 | null {
  if (!INVITE[id] || close(id, s) || (s.friends[id]?.pts ?? 0) < KNOWN_AT || (id === 'n18' && !s.tale.c6fair)) return null;
  s.tale['call_' + id] = s.day; return INVITE[id];
}
/** The player's own good morning, the first time they stop to talk that day. */
export function hello(s: State, id: string, first: boolean): T2 {
  const n = call(id, 'me'), h = s.min / 60, warm = !first && (!!close(id, s) || !WHO[id].formal || (WHO[id].titled && (s.friends[id]?.pts ?? 0) >= KNOWN_AT));
  const T: [T2, T2] = h < 12 ? [['Good morning, ', '早上好，'], ['Morning, ', '早呀，']] : h < 18 ? [['Good afternoon, ', '下午好，'], ['Hi, ', '你好呀，']] : [['Good evening, ', '晚上好，'], ['Evening, ', '晚上好呀，']];
  const lead = T[warm ? 1 : 0], end: T2 = warm ? ['!', '！'] : ['.', '。'];
  return [lead[0] + (n[0].startsWith('The ') ? 'hello' : n[0]) + end[0], lead[1] + (n[1] === '守灯人' ? '打扰了' : n[1]) + end[1]];
}
