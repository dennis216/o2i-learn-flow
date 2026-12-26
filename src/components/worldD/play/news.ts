// What people say to you in the days after something has changed: each line
// is heard once, from one person, and only while it is still news.
import type { State } from './sim.ts';
type T2 = [string, string];
/** The step that made it news, how many days it stays so, and who says what. */
const NEWS: [string, number, Record<string, T2>][] = [
  ['c1meet', 3, {
    bao: ['You’re the one with the farmhouse? Here, take the end off this loaf. Everyone new gets the end.', '你就是搬进老农舍的那位？来，面包头给你。新来的都有份。'],
    rosa: ['A light in that window! I nearly dropped a crate of beets.', '那扇窗里居然亮灯了！我差点把一箱甜菜摔地上。'],
    kit: ['Is it true there’s a locked box in your house? Can I see it? Can I shake it?', '你家真的有只锁着的箱子吗？能看看吗？能摇一摇吗？'],
    hale: ['Found your sea legs yet? Your land legs, then?', '晕船好了没有？那晕地呢？'],
  }],
  ['c2gear', 5, {
    pip: ['Flour again! I’ve been up since three and I don’t mind a bit.', '又有面粉了！我三点就起来了，可一点都不觉得累。'],
    june: ['When the wheel’s going, I can hear it under the wind. I hadn’t noticed I missed it.', '水车一转，风里就能听见它的声音。原来我一直惦记着。'],
    bao: ['Smell that? That’s your wheel. I’ve just added butter.', '闻见没有？那是你的水车的功劳，我不过加了点黄油。'],
    rosa: ['The wheat’s standing up again. Whatever you did up that river, thank you.', '麦子又挺起来了。不管你在上游做了什么，都谢谢你。'],
    milo: ['One, and five. I hum it in my sleep now.', '一圈，五圈。我现在做梦都在哼。'],
    wen: ['He used to set his watch by that wheel, your grandfather.', '你爷爷以前就是听着水车声对表的。'],
  }],
  ['c3light', 6, {
    fen: ['I sat outside last night, just looking at two lights. My tea went cold.', '昨晚我就坐在外头看那两盏灯，茶都放凉了。'],
    lys: ['I don’t have to be the only one now. You’ve no idea how nice that is.', '以后不用我一个人守着了。你都不知道这感觉有多好。'],
    ada: ['I aired out room four this morning. I don’t know why. I just did.', '今天早上我给四号房通了通风。也说不上为什么，就是想通一通。'],
    n04: ['Boats out before dawn, and every one of them home by noon!', '天没亮船就出去了，中午一条不少全回来了！'],
    hale: ['I’ve drawn a second line on the chart. I pressed so hard I went through the paper.', '我在海图上添了第二条线。太用力了，把纸都划破了。'],
    n06: ['I played the slow waltz last night. All the way through, for once.', '昨晚我弹了那首慢华尔兹。头一回从头弹到了尾。'],
    suli: ['You can mend a net by that light. I tried.', '那灯亮得都能补网了，我试过。'],
  }],
  ['c4seal', 5, {
    dov: ['I took my lunch down there. It’s good company, that wall.', '我把午饭带下去吃了。对着那面墙，还挺有伴的。'],
    gard: ['{dov} talks. He hasn’t talked this much since the wedding. Not his wedding.', '{dov}一直在说话，上回说这么多还是在婚礼上。不是他自己的婚礼。'],
    quill: ['Seven hollows! And I’ve been telling visitors that badge was a button!', '七个小坑！亏我一直跟游客说那徽章是颗扣子！'],
    kit: ['I drew the seven stones on my wall. Mom says it’s fine because it’s history.', '我把七块石头画在我家墙上了。妈妈说没关系，因为这是历史。'],
  }],
  ['c3star', 5, {
    n08: ['I’ve started a new page in the log. First new page in forty years.', '我在记录本上翻了新的一页。四十年来头一回。'],
    mira: ['I taught the whole class with one flat line today. Nobody yawned.', '今天整节课我就讲了一条水平的直线，居然没人打哈欠。'],
    chen: ['A constant function, on a headland, for eighty years. She’d have called it her best lecture.', '一个常数函数，在海岬上亮了那么多年。她准会说，这是她最好的一堂课。'],
  }],
  ['c5keeper', 6, {
    mei: ['The list has reached four pages. One of them is just lanterns.', '清单已经写到第四页了，有一页全是灯笼。'],
    wen: ['She’ll want her tea strong. I’d forgotten I knew that.', '她喝茶要浓的。我还以为自己早忘了。'],
    ada: ['Breakfast. I have to think about breakfast!', '早饭！我得想想做什么早饭！'],
    n02: ['I’ve been practicing what to say. So far I’ve got “hello”.', '我一直在练该怎么开口。目前练好了“你好”。'],
  }],
  ['c6fair', 12, {
    chen: ['She came to my class. Sat at the back. Put her hand up!', '她来听我的课了，坐最后一排，还举手了！'],
    ada: ['Two eggs, brown toast, and she reads the paper aloud. Every morning.', '两个煎蛋，烤得焦黄的面包，还要大声念报纸。每天早上都这样。'],
    kit: ['She says nobody knows how many numbers there are. Then she said, “How would you find out?”', '她说没人知道数一共有多少个。然后她问我：“那你打算怎么弄清楚？”'],
    lark: ['I had a letter for her today. From you. She read it standing up.', '今天有一封她的信，是你寄的。她站在门口就看完了。'],
    lys: ['Seven. Still seven. I check every night, just for the pleasure of it.', '七颗，还是七颗。我每天晚上都数一遍，就图个高兴。'],
    mira: ['Come in with a question, I told you. You certainly did.', '我跟你说过，带着问题来。你还真带来了。'],
  }],
];
/** Something they have been wanting to say since it happened, or nothing. Marks it as said. */
export function newsFrom(s: State, id: string): T2 | null {
  for (let i = NEWS.length - 1; i >= 0; i--) {
    const [k, n, L] = NEWS[i], at = s.tale[k]; if (!at || s.day - at > n || !L[id]) continue;
    const key = `n${i}_${id}`; if (s.tale[key]) continue; s.tale[key] = s.day; return L[id];
  }
  return null;
}
