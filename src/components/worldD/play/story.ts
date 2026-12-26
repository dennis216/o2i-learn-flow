// The main story (round 14): six chapters, told by the people of the island
// and by what is found. A chapter is a row of stages; the steps of a stage
// may be done in any order. Nothing here is timed and nothing blocks farming,
// lessons or walks. Problems always come from the site's own bank.
// Progress lives in the save as `tale[step] = day`. {id} is a person's name.
import { DARK } from './fair.ts';
import * as S from './sim.ts';
import type { State } from './sim.ts';
import type { Game } from './game.ts';
import { cue } from './cue.ts';
type T2 = [string, string];
/** en, zh, and who says it when it is not the one being talked to ('' = nobody: what is seen). */
export type Line = [string, string, string?];
export type Step = {
  id: string; goal: T2; /** building, or a point of the map, for the mark on the chart */ at?: string | [number, number];
  who?: string; spot?: string; /** done by itself once this is true */ auto?: (s: State) => boolean;
  /** not yet, and what is said meanwhile */ need?: (s: State) => T2 | null;
  title?: T2; icon?: string; lines?: Line[]; quiz?: { where: T2; count: number; need: number; level?: number; unit?: number };
  then?: (g: Game) => void;
};
export type Chapter = { n: number; title: T2; sub: T2; stages: Step[][] };
const give = (id: string, n = 1) => (g: Game) => { S.grant(g.s, id, n); g.got([{ id, n }]); };
const fixed = (s: State) => Object.keys(s.works).length;
export const CHAPTERS: Chapter[] = [
  { n: 1, title: ['A Letter from Infinity Island', '来自无穷岛的信'], sub: ['A key that won’t turn, and a house that has been waiting.', '一把转不动的钥匙，一间等了很久的农舍。'], stages: [
    [{ id: 'c1meet', who: 'mira', at: 'A04', goal: ['Find {mira}, who promised to meet you', '找到来接你的{mira}'], lines: [
      ['You came! I was starting to think the letter got wet.', '你真的来了！我还以为那封信被海水泡坏了。'],
      ['I’m {mira}. I teach at the academy. We mailed your letter for someone. We don’t know who.', '我是{mira}，在学院教书。那封信是有人托我们寄的，不过是谁托的，我们也不知道。'],
      ['The old farmhouse is yours, if you want it. Nobody has lived there for forty years, but somebody kept paying to fix the roof.', '你要是愿意，那间老农舍就归你了。四十年没人住，可一直有人出钱修屋顶。'],
    ] }],
    [
      { id: 'c1box', spot: 'oldbox', at: 'F01', title: ['A locked wooden box', '上锁的木箱'], icon: 'oldkey', goal: ['Look at the locked box in the farmhouse', '看看农舍里上锁的木箱'], lines: [
        ['An oak box, under forty years of dust. A sideways eight is cut into the lid: ∞.', '一只橡木箱，积了四十年的灰。盖子上刻着一个横过来的 8：∞。', ''],
        ['Your key slides in, and stops. It’s only half a key: the end was filed flat, on purpose.', '你的钥匙插得进去，却转不动。它只有半截：另一头是有人特意锉平的。', ''],
      ] },
      { id: 'c1notes', spot: 'oldnotes', at: 'F01', title: ['An unfinished notebook', '没写完的研究笔记'], icon: 'page3', goal: ['Read the notebook on the shelf', '翻一翻书架上的旧笔记'], lines: [
        ['“Walk half the way home. Then half of what is left. Then half again. You will take infinitely many steps.”', '「先走完回家路的一半，再走剩下的一半，再走一半。这样要走无穷多步。」', ''],
        ['“And yet, every evening, I get home.”', '「可是每天傍晚，我都到家了。」', ''],
        ['Three pages near the end are torn out. The last line just stops in the middle.', '靠后的地方撕掉了三页。最后一行写到一半就停了。', ''],
      ] },
    ],
    [
      { id: 'c1crop', at: 'F01', goal: ['Bring in the ripe carrots by the house', '收下屋前熟了的胡萝卜'], auto: (s) => !!s.quests.harvest?.done },
      { id: 'c1learn', at: [2948, 2548], goal: ['Solve two problems at the table in the study courtyard', '在学习庭院答对两道题'], auto: (s) => !!s.quests.learn?.done || s.learn.right >= 2 },
    ],
    [{ id: 'c1chen', who: 'chen', at: 'B02', goal: ['Show the hand-drawn map to {chen} at the academy', '把手绘地图拿给学院的{chen}看'], lines: [
      ['A map? Let me find my glasses. …Where did you get this?', '地图？等我找找眼镜。……这是哪儿来的？'],
      ['The bar through the sevens, the way the hills are drawn. My teacher drew like this. He taught in this very room.', '这种带横杠的 7，这种画山的画法……我老师就是这么画的。他当年就在这间教室里上课。'],
      ['He went out in a small boat on the night of the great storm. That was forty years ago. We never found it.', '大风暴那天夜里，他一个人划着小船出了海。那是四十年前的事了，我们一直没找到他。'],
      ['The ink on your map isn’t forty years old.', '可你这张地图上的墨，绝对没有四十年。'],
    ], then: give('fert', 5) }],
  ] },
  { n: 2, title: ['Days on the Island', '岛屿的日常'], sub: ['Everyone remembers one small piece.', '每个人都记得一小块。'], stages: [
    [
      { id: 'c2wen', who: 'wen', at: 'H02', goal: ['Ask {wen}, who knew the farm’s first owner', '问问认识农场第一任主人的{wen}'], lines: [
        ['So you’re the one in the farmhouse. Turn around. Yes. You walk like your grandfather.', '住进农舍的就是你呀。转个身我看看。嗯，走路的样子跟你爷爷一模一样。'],
        ['He planted the first carrots by the south wall, and he did math on the fence in chalk. The rain graded it, he said.', '南墙根第一茬胡萝卜就是他种的。他还拿粉笔在栅栏上算题，说反正雨水会来批改。'],
        ['There’s more, dear. But let me look for the right words first. Come and see me again.', '还有些事……让我想想该怎么说。你下回再来坐坐。'],
      ], then: give('jam') },
      { id: 'c2lark', who: 'lark', at: 'B10', goal: ['Ask the mail carrier, {lark}, where your letter came from', '向邮递员{lark}打听那封信的来历'], lines: [
        ['Your letter? It was in the mailbox at Misty Cape. Nobody lives at Misty Cape.', '你那封信？是从雾岬的信箱里收来的。可雾岬根本没人住。'],
        ['There was a second one with it, no address at all, just that sideways eight. I’ve kept it dry ever since.', '跟它一起的还有一封，没写地址，只画了个横过来的 8。我一直好好收着呢。'],
        ['If you ever find a door with that mark on it, tell me, and I’ll deliver it.', '你要是找到画着这个记号的门，就告诉我一声，我去送。'],
      ] },
      { id: 'c2mei', who: 'mei', at: 'B01', goal: ['Visit the mayor, {mei}, at the town hall', '去镇政厅拜访{mei}'], lines: [
        ['Welcome! I would give you a speech, but I would rather give you a list.', '欢迎！本来该致个辞，不过我还是直接给你一张清单吧。'],
        ['The storm shut half the island. The observatory, the garden, the lamps on the west trail. I promised to open them again, one by one.', '那场风暴关掉了半座岛。观测站、植物园、西边步道的路灯……我答应过大家，要一处一处重新开起来。'],
        ['It’s all on the board, over there. Pick any one. There’s no hurry; it has waited forty years, it can wait for lunch.', '都写在那边的板子上了，随便挑一件。不用急，都等了四十年，不差一顿午饭。'],
      ] },
    ],
    [{ id: 'c2work', at: 'B01', goal: ['Restore one place on the mayor’s board', '从镇政厅的复兴计划里挑一处修好'], auto: (s) => fixed(s) >= 1 }],
    [{ id: 'c2lin', who: 'lin', at: 'B03', goal: ['Take the notebook to {lin} at the library', '把旧笔记带给图书馆的{lin}看'], lines: [
      ['The binding is ours. He borrowed the blank book and never returned it. I’ll waive the fine.', '这是我们馆的装订。他借走一本空白簿子，一直没还。罚款就免了吧。'],
      ['Look at the stubs. Each torn page left a word behind: “star”, “leaf”, “stone”.', '你看撕剩的边。每一页都留下了一个字：「星」「叶」「石」。'],
      ['He didn’t lose those pages. He put them where they belonged.', '这几页不是弄丢的，是他自己放到该放的地方去了。'],
      ['Star, leaf, stone… The observatory, the garden, the mine. If you can get them open.', '星、叶、石……观测站、植物园、矿洞。只要你能让它们重新开门。'],
    ] }],
  ] },
  { n: 3, title: ['The Lost Research', '失落的研究'], sub: ['Star, leaf and stone.', '星、叶、石。'], stages: [
    [
      { id: 'c3star', who: 'n08', at: 'W01', goal: ['Star: repair the telescope, then ask {n08} at the observatory', '「星」：修好望远镜，再去问观测站的{n08}'], need: (s) => (s.works.telescope ? null : ['A page? It’s inside the mounting, if I remember. And the mounting has been jammed for forty years.', '那一页？我记得塞在镜架里头。可这镜架卡了四十年，谁也打不开。']), lines: [
        ['It moved. You heard it too. Forty years, and it moved.', '它动了。你也听见了吧。四十年了，它动了。'],
        ['And this was folded into the gearbox. I think he used it to stop a rattle. Or he wanted it found by someone who’d fix the thing.', '齿轮箱里夹着这张纸。也许他是拿来垫响动的，也许他就想让修好它的人找到。'],
        ['“Star: one bright one over the old school in the forest, at midnight, on the longest day.”', '「星：夏至午夜，最亮的那颗正好在林中老学校的上空。」', ''],
      ], then: give('page4') },
      { id: 'c3leaf', who: 'n09', at: 'W02', goal: ['Leaf: open the garden again, then ask {n09}', '「叶」：重开植物园，再去问{n09}'], need: (s) => (s.works.garden ? null : ['His page? The old plant press is under those empty beds. I can’t lift them alone, and I won’t lift them for nothing.', '他那一页？老标本夹就压在这些空苗床下面。我一个人搬不动，也不想白搬一场。']), lines: [
        ['There, under the first bed: his flower press. And in it, between two ferns…', '你看，第一张苗床下面，是他的标本夹。两片蕨叶中间夹着……'],
        ['“Leaf: 1, 1, 2, 3, 5, 8. The floor of the school counts the same way. Step on it in order.”', '「叶：1，1，2，3，5，8。老学校的地板也是这么数的，要按顺序踩。」', ''],
        ['He taught plants to count. Or the other way round. We argued about it every spring.', '他教会了植物数数，或者反过来。为这个，我们每年春天都要吵一架。'],
      ], then: give('page3') },
      { id: 'c3stone', who: 'n14', at: 'W07', goal: ['Stone: open the sealed door on level 3 of the mine, then ask {n14}', '「石」：打开矿洞第三层的石门，再去问{n14}'], need: (s) => (s.mine.seals.length ? null : ['The door on the third level. Nobody has opened it since he shut it. Bring me proof, not stories.', '第三层那扇石门，自从他关上以后就没人打开过。别跟我讲故事，拿证据来。']), lines: [
        ['You opened it? Then the rubbing on my wall is finally worth something.', '你打开了？那我墙上这张拓片总算有用了。'],
        ['Same hand, same mark. I peeled this off the back of that door’s twin, years ago, and couldn’t read it alone.', '同样的笔迹，同样的记号。这是好些年前从另一扇一模一样的门背后拓下来的，光看这一张，我读不懂。'],
        ['“Stone: the arch is the door. It opens for whoever can answer three.”', '「石：拱门就是门。答得上三个问题的人，它就为谁开。」', ''],
        ['And no, there’s no singing on the ninth level. I have eleven tapes of {dov} humming.', '还有，第九层没有人唱歌。我录了十一盘带子，全是{dov}在哼。'],
      ], then: give('page1') },
    ],
    [{ id: 'c3quill', who: 'quill', at: 'MUS', goal: ['Show the three pages to {quill} at the museum', '把三页手稿拿给博物馆的{quill}'], lines: [
      ['An old school, in the forest! I’ve been saying so for thirty years. They laughed. {hale} laughed the longest.', '林子里的老学校！我说了三十年！他们都笑我，{hale}笑得最久。'],
      ['It’s the ring of pillars in the rainforest. Not a temple. A classroom, open to the sky.', '就是雨林里那圈石柱。那不是神庙，是一间没有屋顶的教室。'],
      ['Take the boardwalk from the east road. And don’t touch anything. No, do. Touch everything. Then tell me.', '从东边大路走木栈道进去。千万别乱碰……不，你尽管碰，全都碰一遍，回来告诉我。'],
    ] }],
    [{ id: 'c3ruin', spot: 'ruingate', at: 'F12', title: ['The arch among the pillars', '石柱间的拱门'], icon: 'stone', goal: ['Go to the old ruins in the rainforest', '去雨林深处的古代遗迹'], lines: [
      ['The arch is filled with one smooth slab. In the middle of it, the mark: ∞.', '拱门中间嵌着一整块光滑的石板，正中刻着那个记号：∞。', ''],
      ['Below it, in chalk that should have washed off long ago: “Not yet. First find out why I left. Ask the ones who were at sea.”', '下面有一行粉笔字，照理早该被雨水冲掉了：「先别急。先弄清楚我为什么走，去问那天在海上的人。」', ''],
      ['The chalk comes off on your finger. It’s fresh.', '你伸手一摸，沾了一指头粉笔灰。字是新写的。', ''],
    ], then: give('amethyst') }],
  ] },
  { n: 4, title: ['Across the Water', '海的另一边'], sub: ['Someone answers the light.', '有一盏灯在回应。'], stages: [
    [
      { id: 'c4ada', who: 'ada', at: 'B12', goal: ['Ask {ada} at the seaside inn about the room she keeps', '问问海景旅馆的{ada}，她留着的那间客房'], lines: [
        ['Room four. My mother made me promise: never rent it, never clear it out. He left a bag and said he’d be back by breakfast.', '四号房。我母亲让我答应过，不租出去，也不收拾。那位客人放下行李，说早饭前就回来。'],
        ['I looked inside once. I shouldn’t have. Chalk, a spare shirt, and a lens as big as a dinner plate, wrapped in the shirt.', '我偷偷打开看过一次，本来不该看的。里头有粉笔、一件换洗的衬衫，还有一块盘子那么大的镜片，用衬衫包着。'],
        ['It was the lens from a lighthouse. Now why would a teacher carry that around?', '那是灯塔用的镜片。你说，一个教书的带着它做什么？'],
      ] },
      { id: 'c4last', who: 'n06', at: 'S05', goal: ['Hear about the last crossing from {n06} at the seaside café', '在海边咖啡馆听{n06}讲最后一班船'], lines: [
        ['The last crossing, yes. I was at the piano. Slow waltz, big waves, three against four.', '最后一班船，对，我当时在弹琴。慢华尔兹，大浪头，三拍对四拍。'],
        ['The cape light should have been on our left. It was dark. We hit the rocks a little before midnight.', '左边本来该看见雾岬的灯。可那天是黑的。快到半夜的时候，我们触礁了。'],
        ['Everyone lived. Small boats came out of the harbor, one after another. One of them didn’t go back in with the rest.', '人都救上来了。港口的小船一条接一条开出来接我们。其中有一条，后来没跟大家一起回去。'],
        ['He was rowing the other way. Toward the dark lighthouse. He was shouting that he was sorry.', '他往反方向划，朝着那盏没亮的灯。他一边划一边喊，说对不起。'],
      ] },
    ],
    [
      { id: 'c4lys', who: 'lys', at: 'F09', goal: ['Climb up to {lys} at the lighthouse', '去灯塔找{lys}'], lines: [
        ['Every night I flash once for each day of the week. And every night something out in the mist flashes the next number.', '每天夜里，星期几我就闪几下。每天夜里，雾里头都会有一盏灯，闪出下一个数。'],
        ['On Sundays I flash seven. It answers eight. It has never once made a mistake.', '星期天我闪七下，它回八下，从来没错过一次。'],
        ['Fishermen say it’s a reflection. Reflections don’t add one.', '渔民都说那是倒影。可倒影是不会加一的。'],
      ] },
      { id: 'c4fen', who: 'fen', at: 'S12', goal: ['Ask {fen} when a boat can land on Mist Isle', '问问{fen}，什么时候能在雾岛靠岸'], lines: [
        ['Mist Isle? Rocks all around. You land at high tide or you don’t land.', '雾岛？四面都是礁石。要么赶在潮水最高的时候靠岸，要么别想靠。'],
        ['High tide comes fifty minutes later each day. Read it off my wall; forty years of notches don’t lie.', '满潮每天晚五十分钟。看我墙上刻的就行，四十年的刻痕骗不了人。'],
        ['Funny thing. Once a month somebody leaves a fish on my step. Cleaned. And there’s chalk on the string.', '说来也怪，每个月总有人在我门口放条鱼，收拾得干干净净，绳子上还沾着粉笔灰。'],
      ] },
      { id: 'c4sea', who: 'n03', at: 'S01', goal: ['Ask {n03} at the ocean museum why he came to this island at all', '去海洋博物馆问{n03}，当年他为什么会来这座岛'], lines: [
        ['He came for this. A slate. It came up in a net sixty years ago, and nobody could read it.', '他是冲这块石板来的。六十年前有人撒网，把它捞了上来，谁也看不懂。'],
        ['Look closely. One long line. Half of it is marked. Then half of what’s left. Then half again.', '你凑近看。这是一条长线，先标出一半，再标剩下的一半，再标一半。', ''],
        ['The people who cut it came by boat, long before any of us. They held school in the forest and taught four things: stars, leaves, stones, and the sea.', '刻它的人很久以前坐船来到这里。他们在林子里办学，只教四样东西：星星、草木、石头和海。'],
        ['The marks run right off the edge. He said, “Either they never finished, or they knew something we don’t.” He built the academy here to find out which.', '刻痕一直排到石板边上，断了。他说：“要么他们没算完，要么他们知道一些我们不知道的事。”他把学院建在这座岛上，就是想弄明白究竟是哪一种。'],
      ], then: give('seaglass', 3) },
    ],
    [
      { id: 'c4boat', at: 'S02', goal: ['Help {n02} finish the boat for the far isles', '帮{n02}修好去外岛的小船'], auto: (s) => !!s.works.boat },
      { id: 'c4stall', who: 'n17', at: 'I01', goal: ['Sail to Star Sand and ask {n17} about Mist Isle', '坐船去星沙洲，向{n17}打听雾岛'], lines: [
        ['Mist Isle! Ha. Empty. Nothing there. Have a coconut.', '雾岛！哈，空的，什么也没有。来个椰子吧。'],
        ['…All right. I bring him flour, lamp oil, and chalk. A lot of chalk. He pays in fish and riddles.', '……好吧好吧。我给他送面粉、灯油和粉笔，好多粉笔。他拿鱼付账，外加谜语。'],
        ['He made me swear not to tell. But he did ask me to mail two letters. A man who mails letters wants to be found.', '他让我发誓不说出去。可他又托我寄了两封信。会寄信的人，心里还是想被人找到的。'],
      ] },
    ],
    [{ id: 'c4hale', who: 'hale', at: 'B19', goal: ['Tell {hale} at the harbor office what you know', '把打听到的事告诉港务处的{hale}'], lines: [
      ['Alive. On my own chart. The one island I left blank, because the mist wouldn’t hold still.', '还活着，就在我的海图上。整张图只有那一座岛是空白的，因为雾一直不散。'],
      ['I rowed in one of those boats, you know. I heard him shouting. I told everyone it was the wind.', '那天夜里我也在划船。我听见他在喊。后来我跟所有人说，那是风声。'],
      ['Go and bring him home. But a man who hides for forty years wants a question answered first. See what he left at that school of his.', '去把他接回来吧。不过，一个躲了四十年的人，心里一定有个问题。先去看看他在那间老学校里留了什么。'],
    ], then: give('oldcoin', 2) }],
  ] },
  { n: 5, title: ['The Secret of Infinity', '无穷的秘密'], sub: ['Infinitely many steps, and yet you get home.', '走无穷多步，还是能到家。'], stages: [
    [{ id: 'c5gate', spot: 'ruingate', at: 'F12', title: ['The arch that opens for three answers', '答对三题就会打开的拱门'], icon: 'stone', goal: ['Return to the ruins and answer the arch', '回到遗迹，回答拱门的问题'], quiz: { where: ['The arch in the ruins', '遗迹的拱门'], count: 5, need: 3, level: 1 }, lines: [
      ['The slab slides down into the ground without a sound. Behind it’s a niche the size of a loaf.', '石板无声无息地沉进地里。后面是一个面包大小的壁龛。', ''],
      ['Inside is the other half of your key, and a slate: “Good. Now you may read my letters.”', '里面放着钥匙的另外半截，还有一块石板：「很好。现在，你可以看我的信了。」', ''],
    ] }],
    [{ id: 'c5box', spot: 'oldbox', at: 'F01', title: ['The box opens', '木箱打开了'], icon: 'oldkey', goal: ['Open the box in the farmhouse with the whole key', '用拼好的钥匙打开农舍的木箱'], lines: [
      ['The two halves click together. The lock turns as if it had been oiled yesterday.', '两截钥匙咔哒一声合上了。锁一拧就开，好像昨天刚上过油。', ''],
      ['Letters. Forty of them, one for each year, all beginning “To whoever comes next.” None was ever sent.', '是信，四十封，一年一封，开头都写着「给下一个来的人」。一封也没寄出去。', ''],
      ['“I took the lens out of the cape light for one evening, to test an idea about infinity. That was the evening of the storm.”', '「为了验证一个关于无穷的想法，我把雾岬灯上的镜片借走了一个晚上。偏偏就是起风暴的那个晚上。」', ''],
      ['“I cannot give them back that night. But I can keep a light. So I will, until someone comes who can finish the problem.”', '「那一夜我赔不了。但我可以守一盏灯。我会一直守下去，直到有人来把这道题算完。」', ''],
      ['On the last sheet is a chart to a hut on Mist Isle.', '最后一张纸，是去雾岛小屋的海图。', ''],
    ] }],
    [{ id: 'c5keeper', who: 'n18', at: 'M01', goal: ['Sail to Mist Isle and knock on the door of the hut', '去雾岛，敲开小屋的门'], lines: [
      ['The tide is right, so it must be you. Mind the third step. I’ve been meaning to mend it since before you were born.', '潮水正好，那来的一定是你。小心第三级台阶，你还没出生我就打算修它了。'],
      ['You have your grandfather’s walk. He was my best friend. When I couldn’t write to the island, I wrote to him. And after him, to you.', '你走路跟你爷爷一个样，他是我最好的朋友。我没脸给岛上写信，就写给他。他不在了，就写给你。'],
      ['I kept the light. Fourteen thousand six hundred nights. I thought if I counted high enough, it would come out even.', '我一直守着这盏灯，一万四千六百夜。我总以为只要数得够多，就能还清。'],
      ['Half the way, then half of what’s left, then half again… I wrote that it never ends. What do you say?', '走一半，再走剩下的一半，再一半……我写的是，这条路永远走不完。你怎么看？'],
      ['You say: half, and a quarter, and an eighth. All of it together is exactly one. The road isn’t endless. It’s just one road home.', '你说：二分之一，加四分之一，加八分之一……全部加起来，正好是一。这条路并不是没有尽头，它就是一条回家的路。', ''],
      ['…Exactly one. Forty years, and I never thought to add it up.', '……正好是一。四十年了，我竟然从来没想过要把它加起来。'],
      ['Give this to {chen}, would you? Tell him his teacher finished his homework. I’ll need a day or two to pack. There’s a lot of chalk.', '把这个带给{chen}好吗？就说他老师的作业写完了。我得收拾一两天，粉笔实在太多了。'],
    ], then: give('page2') }],
    [{ id: 'c5chen', who: 'chen', at: 'B02', goal: ['Bring the finished proof to {chen}', '把写完的证明带给{chen}'], lines: [
      ['This is the last line. It’s only the last line. I’ve been trying to write this since I was nineteen.', '这是最后一行。就差这最后一行。从十九岁起，我就一直想把它写出来。'],
      ['He’s well? He’s eating? He’s fussing about his chalk? …Good. Good.', '他还好吗？有好好吃饭吗？还在心疼他的粉笔？……好，那就好。'],
      ['Excuse me. It’s just dust. There’s a lot of dust in this room.', '抱歉，只是灰尘迷了眼。这屋里灰尘太多了。'],
      ['I’ve copied it out. You keep the original. Put it in the museum one day, where people can see how it ends.', '我抄下来了，原稿你收着。哪天放进博物馆吧，让大家都看看它的结尾。'],
    ], then: give('topaz') }],
  ] },
  { n: 6, title: ['A New Beginning', '新的开始'], sub: ['Every lamp lit.', '每一盏灯都亮起来。'], stages: [
    [{ id: 'c6mei', who: 'mei', at: 'B01', goal: ['Tell {mei} that he’s coming home', '告诉{mei}，他要回来了'], lines: [
      ['He taught me my times tables over the garden wall. I thought I’d made him up.', '小时候，他隔着院墙教我背乘法表。我一度以为那是我自己编出来的。'],
      ['Then we do it properly. A lantern night, at the clock. The whole island. I’ve already started a list.', '那就好好办一场。钟楼广场，灯会，全岛的人都来。我已经开始列清单了。'],
      ['But he won’t come home to a broken island. Three places mended, at the very least, and then we light the lamps.', '不过，不能让他回到一座破破烂烂的岛上。至少得有三处地方修好了，我们才点灯。'],
    ] }],
    [
      { id: 'c6works', at: 'B01', goal: ['Restore three places on the island', '岛上一共修好三处地方'], auto: (s) => fixed(s) >= 3 },
      { id: 'c6lark', who: 'lark', at: 'B10', goal: ['Tell {lark} whose door the last letter belongs to', '告诉{lark}，最后那封信该送到哪扇门'], lines: [
        ['Mist Isle? There’s an actual door? With an actual step?', '雾岛？真的有门？真的有台阶？'],
        ['Do you know what’s in it? I held it up to the lamp once. I’m not proud of that. It says “Is it still all right to come back?”', '你知道里头写了什么吗？有一次我对着灯照过，挺不好意思的。上面写着：「现在回来，还来得及吗？」'],
        ['I’m going to run all the way to the boat. I’m going to knock on that door and say yes.', '我要一路跑到码头，坐船过去，敲开那扇门告诉他：来得及。'],
      ] },
      { id: 'c6wen', who: 'wen', at: 'H02', goal: ['Sit with {wen} for a while', '去{wen}家坐一会儿'], lines: [
        ['I knew he took that lens. I held the ladder. I have wanted to tell somebody for forty years.', '镜片的事我一直知道，那天的梯子就是我扶的。这话我憋了四十年，总想跟谁说说。'],
        ['We were all so ashamed that nobody asked anybody anything. That’s how a man gets lost on a small island.', '大家都觉得对不起谁，所以谁也不问谁。一座这么小的岛，人就是这么弄丢的。'],
        ['I knitted him a scarf. It’s pretty long. I started it early.', '我给他织了条围巾，有点长，因为我很早就开始织了。'],
      ], then: give('wool', 2) },
    ],
    [{ id: 'c6fair', spot: 'clockfair', at: 'B04', title: ['Lantern night', '灯会'], icon: 'star', goal: ['Give him a night to pack, then come to the clock plaza after six in the evening', '等老人收拾好行李，晚上六点以后去钟楼广场'], need: (s) => (s.day <= (s.tale.c5keeper || 0) ? ['He needs tonight to pack his chalk. The lamps go up tomorrow, after six in the evening.', '他今晚还要收拾粉笔。灯会定在明天，晚上六点以后开始。'] : s.min >= 18 * 60 ? null : ['They’re still hanging the lamps. Come back after six this evening.', '大家还在挂灯，晚上六点以后再来吧。']), lines: [
      ['The plaza is full. There are lamps on the clock, on the fountain, on the hat of {hale}.', '广场上站满了人。钟楼上挂着灯，喷泉边挂着灯，{hale}的帽子上也挂着一盏。', ''],
      ['An old man steps down from the coach. He’s wearing a scarf. It goes around him four times.', '一位老人从马车上下来，脖子上的围巾足足绕了四圈。', ''],
      ['I’m late for breakfast, {ada}. I’m sorry.', '{ada}，早饭我回来晚了，对不起。', 'n18'],
      ['Room four is made up. It has always been made up.', '四号房收拾好了。一直都是收拾好的。', 'ada'],
      ['My father built that boat. He used to say the sea took it, not a man. I should have come out to tell you.', '那条船是我父亲造的。他总说，带走它的是海，不是哪个人。我早该去告诉你的。', 'n02'],
      ['Sir. Question seven. I still say your method is too long.', '老师，第七题，我还是觉得您的解法太长了。', 'chen'],
      ['It is. Yours is better. I’ve had time to think about it.', '是太长了，你的更好。我有的是时间想明白。', 'n18'],
      ['Out on the water a lamp answers from Misty Cape, though there’s no one there now. {lys} counts the flashes, and laughs, and won’t say how many.', '海面上，雾岬那边有一盏灯闪了闪，可现在那里已经没有人了。{lys}数了数，笑起来，却不肯说一共闪了几下。', ''],
      ['And the farm? It’s yours. It was always going to be yours. Plant what you like by the south wall.', '至于农场，它是你的，本来就该是你的。南墙根那块地，想种什么就种什么吧。', 'n18'],
    ] }],
  ] },
];
const FLAT = CHAPTERS.flatMap((c) => c.stages.map((st, i) => ({ c, i, st })));
/** The stage the player is at, or null once the tale is told. */
export const stageOf = (s: State) => FLAT.find((q) => q.st.some((x) => !s.tale[x.id])) ?? null;
export const openSteps = (s: State): Step[] => (s.tale.on ? stageOf(s)?.st.filter((x) => !s.tale[x.id]) ?? [] : []);
/** Steps written after some players had already gone past them count as done for those players. */
const LATER = ['c4sea'];
export function mendTale(s: State) {
  for (const id of LATER) { const at = FLAT.findIndex((q) => q.st.some((x) => x.id === id)); if (!s.tale[id] && FLAT.slice(at + 1).some((q) => q.st.some((x) => s.tale[x.id]))) s.tale[id] = s.day; }
}
/** What the island gives for a finished chapter besides coins: a piece for the house. */
export const KEEPSAKE: Record<number, [string, number]> = { 1: ['armchair', 1], 2: ['bookcase', 1], 3: ['desk', 1], 4: ['aquarium', 0], 5: ['piano', 0], 6: ['sofa', 3] };
export const over = (s: State) => !!s.tale.c6fair;
/** Lantern night is never rained out: the evening it can be held, the sky clears by five. */
export function fairSky(g: Game) {
  const s = g.s, x = openSteps(s).find((q) => q.id === 'c6fair');
  if (!x || s.day <= (s.tale.c5keeper || 0) || s.min < 17 * 60 || s.weather !== 'rain') return;
  s.weather = 'sun'; g.say(['The rain has stopped. They’re hanging the lamps.', '雨停了，广场上开始挂灯了。'], { icon: 'sun' });
}
/** The old man is not to be met, nor his hut entered, before the story reaches them. */
export const keeperKnown = (s: State) => !!s.tale.c5box;
/** He answers the door, but has not yet come out of it. */
export const keeperHome = (s: State) => !!s.tale.c5box && !s.tale.c5keeper;
export function finish(g: Game, x: Step) {
  const s = g.s, was = stageOf(s)?.c.n;
  if (s.tale[x.id]) return;
  s.tale[x.id] = s.day; x.then?.(g); cue('level');
  const now = stageOf(s)?.c.n;
  if (now !== was) { if (was) { s.gold += was * 100; const k = KEEPSAKE[was]; if (k) S.own(s, k[0], k[1]); } g.open({ k: 'chapter', done: was ?? 0, n: now ?? 0 }); }
  else { g.open(null); const nx = openSteps(s)[0]; if (nx && !nx.auto) g.say(nx.goal, { icon: 'scroll' }); }
  if (x.id === 'c1meet') g.on.met?.();
  settleAuto(g); g.save(); g.touch();
}
/** Steps that are done by living here: looked at whenever something changes. */
export function settleAuto(g: Game) {
  for (const x of openSteps(g.s)) if (x.auto?.(g.s) && !g.panel) { finish(g, x); return; }
}
const tell = (g: Game, x: Step, who: string) => {
  const L = x.lines!, note = x.who ? undefined : { title: x.title!, icon: x.icon! };
  g.open({ k: 'talk', i: 0, talk: { who, note, lines: L.map((l) => [l[0], l[1]]), by: L.map((l) => (l[2] === undefined ? (x.who ? who : '') : l[2])), then: [{ label: ['Continue', '继续'], run: () => finish(g, x) }] } });
};
/** Is the story waiting for a word with them? Then they come before the furniture beside them. */
export const awaited = (s: S.State, id: string) => openSteps(s).some((q) => q.who === id && !(q.need?.(s) && s.tale['said_' + q.id] === s.day));
/** Talking to someone the story is waiting for. True: it took over. */
export function storyTalk(g: Game, id: string): boolean {
  const x = openSteps(g.s).find((q) => q.who === id); if (!x) return false; S.meet(g.s, id);
  const no = x.need?.(g.s);
  if (no) { const k = 'said_' + x.id; if (g.s.tale[k] === g.s.day) return false; g.s.tale[k] = g.s.day; g.open({ k: 'talk', i: 0, talk: { who: id, lines: [no] } }); return true; }
  tell(g, x, id); return true;
}
export function storySpot(g: Game, spot: string): boolean {
  const x = openSteps(g.s).find((q) => q.spot === spot); if (!x) return false;
  const no = x.need?.(g.s);
  if (no) { g.say(no); return true; }
  if (x.id === 'c6fair' && g.on.fair && g.s.min < DARK) { g.on.fair(() => tell(g, x, '')); return true; }
  if (x.quiz) { const q = x.quiz; g.open({ k: 'choice', title: x.title!, body: [`Get ${q.need} out of ${q.count} right and it opens. Hints are free, and you can try as many times as you like.`, `${q.count} 道题答对 ${q.need} 道就会打开。可以看提示，想试几次都行。`], options: [{ label: ['Answer it', '开始回答'], run: () => g.open({ k: 'quiz', ask: { where: q.where, count: q.count, need: q.need, level: q.level, unit: q.unit, done: (n) => { if (n >= q.need) tell(g, x, ''); } } }) }, { label: ['Not yet', '再等等'], run: () => g.open(null) }] }); return true; }
  tell(g, x, ''); return true;
}
