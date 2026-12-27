// The main story (round 14): six chapters, told by the people of the island
// and by what is found. A chapter is a row of stages; the steps of a stage
// may be done in any order. Nothing here is timed and nothing blocks farming,
// lessons or walks. Problems always come from the site's own bank.
// Progress lives in the save as `tale[step] = day`. {id} is a person's name.
import { playScene } from './play.ts';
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
  /** something to work out by hand first (Puzzles.tsx) */ puzzle?: string; /** played out once it is done (scenes16.ts, scenes16b.ts) */ scene?: string;
  /** what is said before the questions */ ask?: Line[]; /** where people wait while this is the thing to do */ post?: Record<string, string>;
  then?: (g: Game) => void;
};
export type Chapter = { n: number; title: T2; sub: T2; stages: Step[][] };
const give = (id: string, n = 1) => (g: Game) => { S.grant(g.s, id, n); g.got([{ id, n }]); };
const fixed = (s: State) => Object.keys(s.works).length;
export const CHAPTERS: Chapter[] = [
  { n: 1, title: ['A Strange, Familiar Island', '陌生而熟悉的岛'], sub: ['A key that won’t turn, and a house that has been waiting.', '一把转不动的钥匙，一间等了很久的农舍。'], stages: [
    [
      { id: 'c1meet', who: 'mira', at: 'A04', goal: ['Find {mira}, who promised to meet you', '找到来接你的{mira}'], lines: [
      ['You came! I was starting to think the parcel had gone overboard.', '你真的来了！我还担心包裹半路掉进海里了呢。'],
      ['I’m {mira}. I teach at the academy. We sent your parcel on for somebody. We don’t know who.', '我是{mira}，在学院教书。包裹是我们代寄的，可托我们的人是谁，谁也不知道。'],
      ['The old farmhouse is yours, if you want it. Nobody has lived there for forty years, but somebody kept paying to fix the roof.', '你要是愿意，那间老农舍就归你了。四十年没人住，可一直有人出钱修屋顶。'],
    ] },
    ],
    [
      { id: 'c1box', spot: 'oldbox', at: 'F01', title: ['A locked wooden box', '上锁的木箱'], icon: 'oldkey', goal: ['Look at the locked box in the farmhouse', '看看农舍里上锁的木箱'], lines: [
        ['An oak box, under forty years of dust. A sideways eight is cut into the lid: ∞.', '一只橡木箱，积了四十年的灰。盖子上刻着一个横过来的 8：∞。', ''],
        ['Your key slides in, and stops. It’s only half a key: the end was filed flat, on purpose.', '你的钥匙插得进去，却转不动。它只有半截：另一头是有人特意锉平的。', ''],
      ] },
      { id: 'c1notes', spot: 'oldnotes', at: 'F01', title: ['An unfinished notebook', '没写完的研究笔记'], icon: 'page3', goal: ['Read the notebook on the shelf', '翻一翻书架上的旧笔记'], lines: [
        ['“Walk half the way home. Then half of what is left. Then half again. You will take infinitely many steps.”', '「先走完回家路的一半，再走剩下的一半，再走一半。这样要走无穷多步。」', ''],
        ['“And yet, every evening, I get home.”', '「可是每天傍晚，我都到家了。」', ''],
        ['The last pages are torn out along a ruler. The line before them stops in the middle.', '最后几页是比着尺子撕掉的。撕口前面那一行，写到一半就停了。', ''],
      ] },
      { id: 'c1drawer', spot: 'desk', at: 'F01', title: ['At the back of the drawer', '抽屉最里面'], icon: 'star', goal: ['Open the drawer of the old desk', '拉开旧书桌的抽屉'], lines: [
        ['A scrap of paper: seven dots joined by a line. Six have crosses. The seventh is only a circle.', '一张小纸片：七个点连成一条线，六个打了叉，第七个只画了个空圈。', ''],
        ['Beside it: “Gone since the storm. {lys} says I counted wrong. I did not.”', '旁边写着：「风暴以后就没了。{lys}说我数错了。我没有。」', ''],
      ] },
    ],
    [
      { id: 'c1crop', at: 'F01', goal: ['Grow and harvest a first crop by the house', '在屋前种下并收获第一茬作物'], auto: (s) => !!s.quests.harvest?.done },
      { id: 'c1learn', at: [2948, 2548], goal: ['Solve two problems at the table in the study courtyard', '在学习庭院答对两道题'], auto: (s) => !!s.quests.learn?.done || s.learn.right >= 2 },
    ],
    [
      { id: 'c1chen', who: 'chen', at: 'B02', goal: ['Show the hand-drawn map to {chen} at the academy', '把手绘地图拿给学院的{chen}看'], lines: [
      ['A map? Let me find my glasses. …Where did you get this?', '地图？等我找找眼镜。……这是哪儿来的？'],
      ['The bar through the sevens, the way the hills are drawn. My teacher drew like this. She taught in this very room.', '这种带横杠的 7，这种画山的画法……我老师就是这么画的。她当年就在这间教室里上课。'],
      ['She went out in a small boat on the night of the great storm. That was forty years ago. We never found it.', '大风暴那天夜里，她一个人划着小船出了海。那是四十年前的事了，我们一直没找到她。'],
      ['The ink on your map isn’t forty years old.', '可你这张地图上的墨，绝对没有四十年。'],
    ], then: give('fert', 5) },
    ],
    [
      { id: 'c2wen', who: 'wen', at: 'H02', goal: ['Ask {wen}, who knew the farm’s first owner', '问问认识农场第一任主人的{wen}'], lines: [
        ['So you’re the one in the farmhouse. Turn around. Yes. You walk like your grandfather.', '住进农舍的就是你呀。转个身我看看。嗯，走路的样子跟你爷爷一模一样。'],
        ['He planted the first carrots by the south wall, and he did math on the fence in chalk. The rain graded it, he said.', '南墙根第一茬胡萝卜就是他种的。他还拿粉笔在栅栏上算题，说反正雨水会来批改。'],
        ['Is that a photograph? Let me see. …Oh. That’s him, and that’s you, with your shoes on the wrong feet.', '那是照片吗？给我瞧瞧。……哎呀，这是他，这个是你，鞋子还穿反了。'],
        ['Who held the camera? Ask me another time, dear. I need to look for the right words first.', '拍照的是谁？这个……你下回再来问我吧，让我先想想该怎么说。'],
      ], then: give('jam') },
    ],
  ] },
  { n: 2, title: ['The Wheel That Stopped', '停转的水车'], sub: ['One thing stops, and everybody finds out what it was for.', '水车一停，大家才想起它有多要紧。'], stages: [
    [
      { id: 'c2mei', who: 'mei', at: 'B01', goal: ['Visit the mayor, {mei}, at the town hall', '去镇政厅拜访{mei}'], lines: [
        ['Welcome! I would give you a speech, but I would rather give you a list.', '欢迎！本来该致个辞，不过我还是直接给你一张清单吧。'],
        ['The storm shut half the island. The observatory, the garden, the lamps on the west trail. I promised to open them again, one by one.', '那场风暴关掉了半座岛。观测站、植物园、西边步道的路灯……我答应过大家，要一处一处重新开起来。'],
        ['It’s all on the board, over there. No hurry; it has waited forty years. What can’t wait is the mill. Do you hear it? Neither do I.', '都写在那边的板子上了，不急，都等了四十年。急的是磨坊。你听见水车声了吗？我也没听见。'],
      ] },
      { id: 'c2lark', who: 'lark', at: 'B10', goal: ['Ask the mail carrier, {lark}, where the parcel came from', '向邮递员{lark}打听那个包裹的来历'], lines: [
        ['Your parcel? It was in the mailbox at Misty Cape. Nobody lives at Misty Cape.', '你那个包裹？是从雾岬的信箱里收来的。可雾岬根本没人住。'],
        ['There was a letter with it, no address at all, just that sideways eight. I’ve kept it dry ever since.', '跟它一起的还有封信，没写地址，只画了个横过来的 8。我一直好好收着呢。'],
        ['If you ever find a door with that mark on it, tell me, and I’ll deliver it.', '你要是找到画着这个记号的门，就告诉我一声，我去送。'],
      ] },
    ],
    [
      { id: 'c2mill', who: 'milo', at: 'F15', post: { milo: '@F15,30,30' }, goal: ['The mill has gone quiet. Ask {milo} what happened', '磨坊没声音了，去问问{milo}怎么回事'], lines: [
      ['Hear that? Exactly. Nothing. The wheel stopped in the night.', '听见了吗？对，什么都没有。水车昨天夜里停了。'],
      ['No wheel, no flour. No flour, no bread. And that ditch waters the wheat over there, which is starting to go yellow.', '水车不转就没面粉，没面粉就没面包。那条水渠还浇着旁边的麦田呢，麦子都开始发黄了。'],
      ['The river’s low, but it has rained as much as ever. So where’s the water going?', '河水浅了，可雨一点没少下。那水都到哪儿去了？'],
      ['Follow the bank upstream and have a look, would you? I’d go, but somebody has to stay here and worry.', '你能不能沿着河岸往上游走走看？本来该我去的，可这儿总得有个人守着干着急。'],
    ] },
    ],
    [
      { id: 'c2river', spot: 'jam', at: [3330, 2800], post: { milo: '@F15,30,30' }, title: ['A pine across the stream', '横在河里的松树'], icon: 'wood', goal: ['Follow the river upstream from the mill', '从磨坊沿着河往上游走'], lines: [
      ['A fallen pine lies across the stream with a whole winter’s branches packed behind it. The water is slipping away sideways, into the reeds.', '一棵倒下的松树横在河里，后面堵了一冬天的枯枝。河水都从旁边漏进芦苇丛里去了。', ''],
      ['You pull out one branch, then another. Then the trunk rolls over by itself, and the whole stream lets out its breath.', '你抽掉一根枯枝，又抽掉一根。树干忽然自己翻了个身，整条河像是长长地舒了口气。', ''],
      ['Downstream there’s a splash, a groan, and a loud crack. That didn’t sound like a wheel turning.', '下游传来一阵水声，接着是吱呀一响，然后“咔”的一声。这可不像是水车转起来的声音。', ''],
    ], then: give('wood', 6) },
    ],
    [
      { id: 'c2gear', who: 'milo', at: 'F15', post: { milo: '@F15,30,30' }, puzzle: 'gear', scene: 'wheel', goal: ['Go back to {milo} and see what broke', '回磨坊找{milo}，看看什么东西断了'], lines: [
      ['The water came back all at once and stripped the little gear. That’s all right. I’ve a box of them. I just never remember which one.', '水一下子冲回来，把小齿轮的齿打掉了。没事，我有一箱备用的，就是老记不住该用哪个。'],
      ['The big wheel turns once, the stone turns five times. Any faster and the flour burns. Any slower and we’ll have bread by Christmas.', '大轮转一圈，石磨要转五圈。再快，面粉就磨焦了；再慢，圣诞节才吃得上面包。'],
    ] },
    ],
    [
      { id: 'c2work', at: 'B01', goal: ['Restore one place on the mayor’s board', '从镇政厅的复兴计划里挑一处修好'], auto: (s) => fixed(s) >= 1 },
      { id: 'c2lin', who: 'lin', at: 'B03', goal: ['Take the notebook to {lin} at the library', '把旧笔记带给图书馆的{lin}看'], lines: [
      ['The binding is ours. She borrowed the blank book and never returned it. I’ll waive the fine.', '这是我们馆的装订。她借走一本空白簿子，一直没还。罚款就免了吧。'],
      ['Look at the stubs. Each torn page left a word behind: “star”, “leaf”, “stone”.', '你看撕剩的边。每一页都留下了一个字：「星」「叶」「石」。'],
      ['She didn’t lose those pages. She put them where they belonged.', '这几页不是弄丢的，是她自己放到该放的地方去了。'],
      ['Star, leaf, stone… The observatory, the garden, the mine. If you can get them open.', '星、叶、石……观测站、植物园、矿洞。只要你能让它们重新开门。'],
    ] },
    ],
  ] },
  { n: 3, title: ['The Lighthouse in the Fog', '海雾中的灯塔'], sub: ['One light tells you which way. Two tell you where you are.', '一盏灯只知道方向，两盏灯才知道自己在哪儿。'], stages: [
    [
      { id: 'c3fog', who: 'hale', at: 'B19', goal: ['Fog has shut the harbor. Ask {hale} about it', '大雾封港了，去问问{hale}'], lines: [
      ['The ferries are crawling with the bell going. Nobody else sails. In fog like this, one light tells you which way it is. It doesn’t tell you how far.', '渡船一边敲钟一边慢慢挪，别的船都不敢出海。这么大的雾，一盏灯只能告诉你它在哪个方向，告诉不了你离它多远。'],
      ['We used to have two. The great light, and the little one on Misty Cape. Two lights, two lines on the chart. Where they cross, that’s you.', '以前有两盏。一盏是大灯塔，一盏是雾岬上的小灯塔。两盏灯，在海图上画两条线，线交叉的地方，就是你。'],
      ['The little one has been dark for forty years. The lens is gone. I know what people say about it, and I know I never said a word against it.', '小的那盏黑了四十年，镜片没了。大家怎么说这件事，我都听见了，可我从来没站出来说过一句。'],
      ['Start with {ada}, and ask about room four. Then {n06}, at the café. {n06} was on the last boat.', '你先去找{ada}，问问四号房。再去咖啡馆找{n06}，最后那班船，{n06}就在船上。'],
    ] },
    ],
    [
      { id: 'c4ada', who: 'ada', at: 'B12', goal: ['Ask {ada} at the seaside inn about room four', '去海景旅馆，向{ada}打听四号房'], lines: [
        ['Room four. My mother made me promise: never rent it, never clear it out. She left a bag and said she’d be back by breakfast.', '四号房。我母亲让我答应过，不租出去，也不收拾。那位客人放下行李，说早饭前就回来。'],
        ['I looked inside once. I shouldn’t have. Chalk, a spare shirt, and a lens as big as a dinner plate, wrapped in the shirt.', '我偷偷打开看过一次，本来不该看的。里头有粉笔、一件换洗的衬衫，还有一块盘子那么大的镜片，用衬衫包着。'],
        ['It belongs in the cape light. I’ve known it for years, and I was too ashamed to say why I’d been in her bag.', '那是雾岬灯塔上的镜片。我早就知道了，可翻人家行李这种事，我一直没脸说。'],
        ['Take it. Mother made me promise to keep the room. She never said a word about keeping the lens.', '你拿去吧。母亲让我守着那间房，可没说镜片也得守着。'],
      ] },
      { id: 'c4last', who: 'n06', at: 'S05', goal: ['Hear about the last crossing from {n06} at the seaside café', '在海边咖啡馆听{n06}讲最后一班船'], lines: [
        ['The last crossing, yes. I was at the piano. Slow waltz, big waves, three against four.', '最后一班船，对，我当时在弹琴。慢华尔兹，大浪头，三拍对四拍。'],
        ['The cape light should have been on our left. It was dark. We hit the rocks a little before midnight.', '左边本来该看见雾岬的灯。可那天是黑的。快到半夜的时候，我们触礁了。'],
        ['Everyone lived. Small boats came out of the harbor, one after another. One of them didn’t go back in with the rest.', '人都救上来了。港口的小船一条接一条开出来接我们。其中有一条，后来没跟大家一起回去。'],
        ['She was rowing the other way. Toward the dark lighthouse. She was shouting that she was sorry.', '她往反方向划，朝着那盏没亮的灯。她一边划一边喊，说对不起。'],
      ] },
    ],
    [
      { id: 'c3log', who: 'lin', at: 'B03', goal: ['Ask {lin} for the old lighthouse log', '向{lin}借灯塔的旧航海日志'], lines: [
        ['The cape log. Shelf nine, behind the cookbooks. Someone didn’t want it read, and hid it where nobody hungry would miss it.', '雾岬的航海日志啊，第九排，菜谱后面。有人不想让人看见，就藏在那儿了。'],
        ['The last entry: “Lens lent for one night. Back before dark.” And the next page is the storm.', '最后一条写着：「镜片借出一晚，天黑前归还。」再翻一页，就是风暴那天了。'],
        ['But here, this is what you need. “Beam to the harbor buoy: for every four squares east, three squares up the chart.”', '不过你要的是这个：「光束对准港口浮标：每往东四格，往上三格。」'],
      ] },
      { id: 'c3ring', who: 'gard', at: 'B14', goal: ['Ask {gard} at the smithy for a new lamp ring', '请铁匠铺的{gard}修好灯环'], lines: [
        ['The ring from the cape light? It’s holding my door open. It has held my door open for thirty years.', '雾岬灯上的转环？在那儿顶门呢，都顶了三十年了。'],
        ['Bearings are fine. The teeth are fine. It only wanted oil, and somebody to ask for it.', '轴承没坏，齿也没坏。就是缺点油，还缺个人来问一声。'],
        ['It turns by degrees, see? Every click is one. Don’t force it. Light goes exactly where you point it, so point it right.', '它是按度数转的，看见没？响一下就是一度。别使蛮劲。光这东西，你指哪儿它就去哪儿，所以一定要指准。'],
      ] },
    ],
    [
      { id: 'c4lys', who: 'lys', at: 'F09', goal: ['Climb up to {lys} at the lighthouse', '去灯塔找{lys}'], lines: [
        ['Every night I flash once for each day of the week. And every night something out in the mist flashes the next number.', '每天夜里，星期几我就闪几下。每天夜里，雾里头都会有一盏灯，闪出下一个数。'],
        ['On Sundays I flash seven. It answers eight. It has never once made a mistake.', '星期天我闪七下，它回八下，从来没错过一次。'],
        ['Fishermen say it’s a reflection. Reflections don’t add one.', '渔民都说那是倒影。可倒影是不会加一的。'],
        ['You have the lens? Then go to the little tower on Misty Cape after dark and set it in the ring. I’ll keep my light still for you, so you have something to measure from.', '镜片在你手上？那天黑以后去雾岬那座小灯塔，把它装进灯环里。我让这边的灯停着不动，好给你当个准头。'],
      ] },
    ],
    [
      { id: 'c3light', spot: 'capelamp', at: 'W13', puzzle: 'bearing', scene: 'relight', title: ['The lamp on Misty Cape', '雾岬的灯'], icon: 'sun', goal: ['After dark, set the lens in the little lighthouse on Misty Cape', '天黑以后，去雾岬把镜片装回小灯塔'], need: (s) => (s.min >= 19 * 60 || s.min < 4 * 60 ? null : ['The ring is oiled and the lens fits. But you can’t aim a beam you can’t see. Come back after seven in the evening.', '灯环上好了油，镜片也正合适。可大白天看不见光，没法对准。晚上七点以后再来吧。']), then: (g) => { g.s.been.post_misty = g.s.day; g.say(['New coach stop: Misty Cape', '马车开通新站：雾岬'], { icon: 'sun' }); }, lines: [
      ['The lens drops into its ring as if it had never left. The lamp catches. The whole headland takes a step back from the dark.', '镜片落进灯环里，像是从来没离开过。灯着了，整个海岬都从黑暗里显了出来。', ''],
      ['Far out in the mist a small light answers: seven flashes. Then, after a while, one more.', '远处的雾里，有一点小小的光在回应：闪了七下。过了一会儿，又闪了一下。', ''],
    ] },
    ],
  ] },
  { n: 4, title: ['What the Mine Remembers', '矿洞下的记忆'], sub: ['A door with your badge on it.', '一扇刻着你徽章的门。'], stages: [
    [
      { id: 'c4dov', who: 'dov', at: 'F16', goal: ['{dov} has found something in the mine. Go and hear about it', '{dov}在矿洞里发现了东西，去听听怎么回事'], lines: [
        ['We were shoring up level three, and my pick went “ting”. Rock doesn’t go “ting”. Rock goes “tock”.', '我们在第三层加固巷道，镐头一敲，“叮”的一声。石头不会“叮”，石头是“咚”。'],
        ['Behind the rubble there’s a door. And cut into the door… that. The thing on your badge. Exactly that.', '碎石后面有扇门。门上刻着……就是那个。你徽章上那个记号，一模一样。'],
        ['Thirty years I’ve dug here, and nobody told me there was anything to find.', '我在这儿挖了三十年，从来没人告诉我底下还有东西。'],
        ['It won’t budge for me. There are questions on it. I don’t do questions. I do holes.', '它不给我开。上面全是题，我不会做题，我只会挖洞。'],
      ] },
      { id: 'c4sea', who: 'n03', at: 'S01', goal: ['Ask {n03} at the ocean museum why she came to this island at all', '去海洋博物馆问{n03}，当年她为什么会来这座岛'], lines: [
        ['She came for this. A slate. It came up in a net sixty years ago, and nobody could read it.', '她是冲这块石板来的。六十年前有人撒网，把它捞了上来，谁也看不懂。'],
        ['Look closely. One long line. Half of it is marked. Then half of what’s left. Then half again.', '你凑近看。这是一条长线，先标出一半，再标剩下的一半，再标一半。', ''],
        ['The people who cut it came by boat, long before any of us. They held school in the forest and taught four things: stars, leaves, stones, and the sea.', '刻它的人很久以前坐船来到这里。他们在林子里办学，只教四样东西：星星、草木、石头和海。'],
        ['The marks run right off the edge. She said, “Either they never finished, or they knew something we don’t.” She built the academy here to find out which.', '刻痕一直排到石板边上，断了。她说：“要么他们没算完，要么他们知道一些我们不知道的事。”她把学院建在这座岛上，就是想弄明白究竟是哪一种。'],
      ], then: give('seaglass', 3) },
    ],
    [
      { id: 'c4seal', at: 'F16', scene: 'passage', goal: ['Open the stone door on level 3 of the mine', '打开矿洞第三层的石门'], auto: (s) => s.mine.seals.length > 0 },
    ],
    [
      { id: 'c3stone', who: 'n14', at: 'W07', goal: ['Stone: tell {n14} what was behind the door', '「石」：把石门后面的事告诉{n14}'], need: (s) => (s.mine.seals.length ? null : ['The door on the third level. Nobody has opened it since she shut it. Bring me proof, not stories.', '第三层那扇石门，自从她关上以后就没人打开过。别跟我讲故事，拿证据来。']), lines: [
        ['You opened it? Then the rubbing on my wall is finally worth something.', '你打开了？那我墙上这张拓片总算有用了。'],
        ['Same hand, same mark. I peeled this off the back of that door’s twin, years ago, and couldn’t read it alone.', '同样的笔迹，同样的记号。这是好些年前从另一扇一模一样的门背后拓下来的，光看这一张，我读不懂。'],
        ['“Stone: the arch is the door. It opens for whoever can answer three.”', '「石：拱门就是门。答得上三个问题的人，它就为谁开。」', ''],
        ['And no, there’s no singing on the ninth level. I have eleven tapes of {dov} humming.', '还有，第九层没有人唱歌。我录了十一盘带子，全是{dov}在哼。'],
      ], then: give('page1') },
      { id: 'c3leaf', who: 'n09', at: 'W02', goal: ['Leaf: open the garden again, then ask {n09}', '「叶」：重开植物园，再去问{n09}'], need: (s) => (s.works.garden ? null : ['Her page? The old plant press is under those empty beds. I can’t lift them alone, and I won’t lift them for nothing.', '她那一页？老标本夹就压在这些空苗床下面。我一个人搬不动，也不想白搬一场。']), lines: [
        ['There, under the first bed: her flower press. And in it, between two ferns…', '你看，第一张苗床下面，是她的标本夹。两片蕨叶中间夹着……'],
        ['“Leaf: 1, 1, 2, 3, 5, 8. The floor of the school counts the same way. Step on it in order.”', '「叶：1，1，2，3，5，8。老学校的地板也是这么数的，要按顺序踩。」', ''],
        ['She taught plants to count. Or the other way round. We argued about it every spring.', '她教会了植物数数，或者反过来。为这个，我们每年春天都要吵一架。'],
      ], then: give('page3') },
    ],
    [
      { id: 'c3quill', who: 'quill', at: 'MUS', goal: ['Show the pages to {quill} at the museum', '把找到的手稿拿给博物馆的{quill}'], lines: [
      ['An old school, in the forest! I’ve been saying so for thirty years. They laughed. {hale} laughed the longest.', '林子里的老学校！我说了三十年！他们都笑我，{hale}笑得最久。'],
      ['It’s the ring of pillars in the rainforest. Not a temple. A classroom, open to the sky.', '就是雨林里那圈石柱。那不是神庙，是一间没有屋顶的教室。'],
      ['Take the boardwalk from the east road. And don’t touch anything. No, do. Touch everything. Then tell me.', '从东边大路走木栈道进去。千万别乱碰……不，你尽管碰，全都碰一遍，回来告诉我。'],
    ] },
    ],
    [
      { id: 'c3ruin', spot: 'ruingate', at: 'F12', title: ['The arch among the pillars', '石柱间的拱门'], icon: 'stone', goal: ['Go to the old ruins in the rainforest', '去雨林深处的古代遗迹'], lines: [
      ['The arch is filled with one smooth slab. In the middle of it, the mark: ∞.', '拱门中间嵌着一整块光滑的石板，正中刻着那个记号：∞。', ''],
      ['Below it, in chalk that should have washed off long ago: “Not yet. First ask who was holding the camera.”', '下面有一行粉笔字，照理早该被雨水冲掉了：「先别急。先去问问，拍照的人是谁。」', ''],
      ['The chalk comes off on your finger. It’s fresh.', '你伸手一摸，沾了一指头粉笔灰。字是新写的。', ''],
    ], then: give('amethyst') },
    ],
  ] },
  { n: 5, title: ['The Observatory’s Secret', '天文台的秘密'], sub: ['Six curves, and one straight line.', '六条曲线，和一条直线。'], stages: [
    [
      { id: 'c3star', who: 'n08', at: 'W01', puzzle: 'star', goal: ['Star: repair the telescope, then look at the sky records with {n08}', '「星」：修好望远镜，再和{n08}一起看星空记录'], need: (s) => (s.works.telescope ? null : ['A page? It’s inside the mounting, if I remember. And the mounting has been jammed for forty years.', '那一页？我记得塞在镜架里头。可这镜架卡了四十年，谁也打不开。']), lines: [
        ['It moved. You heard it too. Forty years, and it moved.', '它动了。你也听见了吧。四十年了，它动了。'],
        ['Now look at the log. Every night of my life I’ve counted six. The night you lit the cape, I counted seven.', '你再看看记录本。我这辈子每天晚上数，都是六颗。你点亮雾岬的那天夜里，我数到了七。'],
        ['Six of them climb, and turn, and sink. The seventh hasn’t moved an inch all night. Stars don’t do that.', '有六颗升起来，过了最高点，又落下去。第七颗呢，一整夜一动不动。星星可不会这样。'],
        ['It was never in the sky at all, was it? It was a lamp, low on the headland. She used to teach from it.', '它从来就不在天上，对不对？是海岬上的一盏灯，低低地挂在那儿。她以前就是指着它上课的。'],
        ['And this was folded into the gearbox. I think she used it to stop a rattle. Or she wanted it found by someone who’d fix the thing.', '齿轮箱里夹着这张纸。也许她是拿来垫响动的，也许她就想让修好它的人找到。'],
        ['“Star: one bright one over the old school in the forest, at midnight, on the longest day.”', '「星：夏至午夜，最亮的那颗正好在林中老学校的上空。」', ''],
      ], then: give('page4') },
    ],
    [
      { id: 'c5photo', who: 'wen', at: 'H02', title: ['Three shadows', '三个影子'], icon: 'page4', goal: ['Ask {wen} who was holding the camera', '去问{wen}，拍照的人到底是谁'], lines: [
      ['You’ve come to ask me again. Good. I’ve found the words. They’re quite short.', '你又来问我了。好，我想好该怎么说了，其实就一句话。'],
      ['Count the people in the picture. Two. Now count the shadows.', '数数照片上有几个人。两个。再数数地上有几个影子。'],
      ['Three. The third one is holding the camera, and wearing a hat. I know that hat. I sewed the brim back on myself, the week before the storm.', '三个。第三个影子举着相机，头上戴着帽子。那顶帽子我认得，风暴前一个星期，帽檐还是我缝上去的。'],
      ['So thirty years after we lost her, she was standing on Misty Cape in the sunshine, taking your picture.', '也就是说，我们以为她没了，可过了三十年，她好端端地站在雾岬的太阳底下，给你们照相。'],
      ['Your grandfather came every summer and told me he was going fishing. In all those years he never once brought back a fish.', '你爷爷每年夏天都来，跟我说是去钓鱼。那么多年，一条鱼都没带回来过。'],
    ] },
    ],
    [
      { id: 'c4boat', at: 'S02', goal: ['Help {n02} finish the boat for the far isles', '帮{n02}修好去外岛的小船'], auto: (s) => !!s.works.boat },
      { id: 'c4stall', who: 'n17', at: 'I01', goal: ['Sail to Star Sand and ask {n17} about Mist Isle', '坐船去星沙洲，向{n17}打听雾岛'], lines: [
        ['Mist Isle! Ha. Empty. Nothing there. Have a coconut.', '雾岛！哈，空的，什么也没有。来个椰子吧。'],
        ['…All right. I bring her flour, lamp oil, and chalk. A lot of chalk. She pays in fish and riddles.', '……好吧好吧。我给她送面粉、灯油和粉笔，好多粉笔。她拿鱼付账，外加谜语。'],
        ['She made me swear not to tell. But she did ask me to drop a parcel and a letter at the cape. Someone who mails things wants to be found.', '她让我发誓不说出去。可她又托我把一个包裹、一封信捎到雾岬的信箱里。会寄东西的人，心里还是想被人找到的。'],
      ] },
      { id: 'c4fen', who: 'fen', at: 'S12', goal: ['Ask {fen} when a boat can land on Mist Isle', '问问{fen}，什么时候能在雾岛靠岸'], lines: [
        ['Mist Isle? Rocks all around. You land at high tide or you don’t land.', '雾岛？四面都是礁石。要么赶在潮水最高的时候靠岸，要么别想靠。'],
        ['High tide comes fifty minutes later each day. Read it off my wall; forty years of notches don’t lie.', '满潮每天晚五十分钟。看我墙上刻的就行，四十年的刻痕骗不了人。'],
        ['Funny thing. Once a month somebody leaves a fish on my step. Cleaned. And there’s chalk on the string.', '说来也怪，每个月总有人在我门口放条鱼，收拾得干干净净，绳子上还沾着粉笔灰。'],
      ] },
    ],
    [
      { id: 'c4hale', who: 'hale', at: 'B19', goal: ['Tell {hale} at the harbor office what you know', '把打听到的事告诉港务处的{hale}'], lines: [
      ['Alive. On my own chart. The one island I left blank, because the mist wouldn’t hold still.', '还活着，就在我的海图上。整张图只有那一座岛是空白的，因为雾一直不散。'],
      ['I rowed in one of those boats, you know. I heard her shouting. I told everyone it was the wind.', '那天夜里我也在划船。我听见她在喊。后来我跟所有人说，那是风声。'],
      ['Go and bring her home. But someone who hides for forty years wants a question answered first. See what she left at that school of hers.', '去把她接回来吧。不过，一个躲了四十年的人，心里一定有个问题。先去看看她在那间老学校里留了什么。'],
    ], then: give('oldcoin', 2) },
    ],
    [
      { id: 'c5gate', spot: 'ruingate', at: 'F12', title: ['The arch that opens for three answers', '答对三题就会打开的拱门'], icon: 'stone', goal: ['Return to the ruins and answer the arch', '回到遗迹，回答拱门的问题'], quiz: { where: ['The arch in the ruins', '遗迹的拱门'], count: 5, need: 3, level: 1 }, lines: [
      ['The slab slides down into the ground without a sound. Behind it’s a niche the size of a loaf.', '石板无声无息地沉进地里。后面是一个面包大小的壁龛。', ''],
      ['Inside is the other half of your key, and a slate: “Good. Now you may read my letters.”', '里面放着钥匙的另外半截，还有一块石板：「很好。现在，你可以看我的信了。」', ''],
    ] },
    ],
    [
      { id: 'c5box', spot: 'oldbox', at: 'F01', title: ['The box opens', '木箱打开了'], icon: 'oldkey', goal: ['Open the box in the farmhouse with the whole key', '用拼好的钥匙打开农舍的木箱'], lines: [
      ['The two halves click together. The lock turns as if it had been oiled yesterday.', '两截钥匙咔哒一声合上了。锁一拧就开，好像昨天刚上过油。', ''],
      ['Letters. Forty of them, one for each year, all beginning “To whoever comes next.” None was ever sent.', '是信，四十封，一年一封，开头都写着「给下一个来的人」。一封也没寄出去。', ''],
      ['“I took the lens out of the cape light for one evening, to test an idea about infinity. That was the evening of the storm.”', '「为了验证一个关于无穷的想法，我把雾岬灯上的镜片借走了一个晚上。偏偏就是起风暴的那个晚上。」', ''],
      ['“I cannot give them back that night. But I can keep a light. So I will, until someone comes who can finish the problem.”', '「那一夜我赔不了。但我可以守一盏灯。我会一直守下去，直到有人来把这道题算完。」', ''],
      ['The fortieth has a name on it, in fresh ink. It’s yours. “You asked me something once. I still owe you the answer. Bring the question.”', '第四十封写着名字，墨迹还很新。是你的名字。「你问过我一个问题，我还欠你一个答案。带着问题来吧。」', ''],
      ['On the back is a chart to a hut on Mist Isle.', '信的背面，是去雾岛小屋的海图。', ''],
    ] },
    ],
  ] },
  { n: 6, title: ['The Seventh Star', '第七颗星'], sub: ['The question you came for.', '你为它而来的那个问题。'], stages: [
    [
      { id: 'c5keeper', who: 'n18', at: 'M01', scene: 'keeper', goal: ['Sail to Mist Isle and knock on the door of the hut', '去雾岛，敲开小屋的门'], lines: [
      ['The tide is right, so it must be you. Mind the third step. I’ve been meaning to mend it since before you were born.', '潮水正好，那来的一定是你。小心第三级台阶，你还没出生我就打算修它了。'],
      ['You stood on the cape, about so high, and you asked me: “If I only ever walk half of what’s left, how do I still get home?”', '那天在海岬上，你才这么点儿高，你问我：“如果每次只走剩下路的一半，怎么还能到家？”'],
      ['A half, and a quarter, and an eighth, on and on. All of it together is exactly one.', '二分之一，加四分之一，加八分之一，一直加下去……全部加起来，正好是一。', ''],
      ['…Exactly one. Forty years, and I never thought to add it up.', '……正好是一。四十年了，我竟然从来没想过要把它加起来。'],
      ['And we’ve never been introduced. I’m {n18.name}. I haven’t said that aloud in forty years.', '对了，咱们还没正式认识过呢。我叫{n18.name}。这个名字，我有四十年没说出口了。'],
      ['Six things I can teach. The seventh is whatever you don’t know yet. Nobody can hand you that. You have to come and get it.', '我能教的有六样。第七样，是你还不知道的那个东西。谁也没法直接给你，得你自己来找。'],
      ['Give this to {chen}, would you? Tell him his teacher finished his homework. I’ll need a day or two to pack. There’s a lot of chalk.', '把这个带给{chen}好吗？就说他老师的作业写完了。我得收拾一两天，粉笔实在太多了。'],
    ], then: give('page2') },
    ],
    [
      { id: 'c5chen', who: 'chen', at: 'B02', goal: ['Bring the finished proof to {chen}', '把写完的证明带给{chen}'], lines: [
      ['This is the last line. It’s only the last line. I’ve been trying to write this since I was nineteen.', '这是最后一行。就差这最后一行。从十九岁起，我就一直想把它写出来。'],
      ['She’s well? She’s eating? She’s fussing about her chalk? …Good. Good.', '她还好吗？有好好吃饭吗？还在心疼她的粉笔？……好，那就好。'],
      ['Excuse me. It’s just dust. There’s a lot of dust in this room.', '抱歉，只是灰尘迷了眼。这屋里灰尘太多了。'],
      ['I’ve copied it out. You keep the original. Put it in the museum one day, where people can see how it ends.', '我抄下来了，原稿你收着。哪天放进博物馆吧，让大家都看看它的结尾。'],
    ], then: give('topaz') },
    ],
    [
      { id: 'c6mei', who: 'mei', at: 'B01', goal: ['Tell {mei} that she’s coming home', '告诉{mei}，她要回来了'], lines: [
      ['She taught me my times tables over the garden wall. I thought I’d made her up.', '小时候，她隔着院墙教我背乘法表。我一度以为那是我自己编出来的。'],
      ['Then we do it properly. A lantern night, at the clock. The whole island. I’ve already started a list.', '那就好好办一场。钟楼广场，灯会，全岛的人都来。我已经开始列清单了。'],
      ['But she won’t come home to a broken island. Three places mended, at the very least, and then we light the lamps.', '不过，不能让她回到一座破破烂烂的岛上。至少得有三处地方修好了，我们才点灯。'],
    ] },
    ],
    [
      { id: 'c6works', at: 'B01', goal: ['Restore three places on the island', '岛上一共修好三处地方'], auto: (s) => fixed(s) >= 3 },
      { id: 'c6lark', who: 'lark', at: 'B10', goal: ['Tell {lark} whose door the last letter belongs to', '告诉{lark}，最后那封信该送到哪扇门'], lines: [
        ['Mist Isle? There’s an actual door? With an actual step?', '雾岛？真的有门？真的有台阶？'],
        ['Do you know what’s in it? I held it up to the lamp once. I’m not proud of that. It says “Is it still all right to come back?”', '你知道里头写了什么吗？有一次我对着灯照过，挺不好意思的。上面写着：「现在回来，还来得及吗？」'],
        ['I’m going to run all the way to the boat. I’m going to knock on that door and say yes.', '我要一路跑到码头，坐船过去，敲开那扇门告诉她：来得及。'],
      ] },
      { id: 'c6wen', who: 'wen', at: 'H02', goal: ['Sit with {wen} for a while', '去{wen}家坐一会儿'], lines: [
        ['I knew she took that lens. I held the ladder. I have wanted to tell somebody for forty years.', '镜片的事我一直知道，那天的梯子就是我扶的。这话我憋了四十年，总想跟谁说说。'],
        ['We were all so ashamed that nobody asked anybody anything. That’s how a person gets lost on a small island.', '大家都觉得对不起谁，所以谁也不问谁。一座这么小的岛，人就是这么弄丢的。'],
        ['I knitted her a scarf. It’s pretty long. I started it early.', '我给她织了条围巾，有点长，因为我很早就开始织了。'],
      ], then: give('wool', 2) },
      { id: 'c6last', who: 'chen', at: 'B02', goal: ['Take the last lesson with {chen}', '去{chen}那里上最后一课'], quiz: { where: ['The last lesson', '最后一课'], count: 6, need: 4, level: 1 }, ask: [
      ['She kept a graduation certificate in her desk for forty years. The name is blank. She never found out who it was for.', '老师的抽屉里一直放着一张毕业证书，名字那一栏空了四十年。她自己也不知道是留给谁的。'],
      ['I think I know. But she’d never forgive me if I gave it away for nothing. Six questions. Four right will do.', '我想我知道了。不过要是白送出去，她可饶不了我。六道题，答对四道就行。'],
    ], lines: [
      ['Good. Not because they were right. Because you stopped at the third one and went back.', '很好。不是因为你答对了，是因为你答完又回头检查了一遍。'],
      ['I’ll write your name in tonight. In ink.', '今晚我就把你的名字填上去，用墨水写。'],
    ] },
    ],
    [
      { id: 'c6fair', spot: 'clockfair', scene: 'fair', at: 'B04', title: ['Lantern night', '灯会'], icon: 'star', goal: ['Give her a night to pack, then come to the clock plaza after six in the evening', '等她收拾好行李，晚上六点以后去钟楼广场'], need: (s) => (s.day <= (s.tale.c5keeper || 0) ? ['She needs tonight to pack her chalk. The lamps go up tomorrow, after six in the evening.', '她今晚还要收拾粉笔。灯会定在明天，晚上六点以后开始。'] : s.min >= 18 * 60 ? null : ['They’re still hanging the lamps. Come back after six this evening.', '大家还在挂灯，晚上六点以后再来吧。']), lines: [
      ['The plaza is full. There are lamps on the clock, on the fountain, on the hat of {hale}.', '广场上站满了人。钟楼上挂着灯，喷泉边挂着灯，{hale}的帽子上也挂着一盏。', ''],
      ['An old woman steps down from the coach. She’s wearing a scarf. It goes around her four times.', '一位老奶奶从马车上下来，脖子上的围巾足足绕了四圈。', ''],
      ['I’m late for breakfast, {ada}. I’m sorry.', '{ada}，早饭我回来晚了，对不起。', 'n18'],
      ['Room four is made up. It has always been made up.', '四号房收拾好了。一直都是收拾好的。', 'ada'],
      ['My father built that boat. He used to say the sea took it, not anybody on the island. I should have come out to tell you.', '那条船是我父亲造的。他总说，带走它的是海，不是岛上哪个人。我早该去告诉您的。', 'n02'],
      ['Professor. Question seven. I still say your method is too long.', '老师，第七题，我还是觉得您的解法太长了。', 'chen'],
      ['It is. Yours is better. I’ve had time to think about it.', '是太长了，你的更好。我有的是时间想明白。', 'n18'],
      ['Out over the water the lamp on Misty Cape burns, low and steady. {lys} counts the stars, and gets to seven, and laughs.', '海面那头，雾岬的灯低低地亮着，一动不动。{lys}从头数了一遍星星，数到七，笑了起来。', ''],
      ['And the farm? It’s yours. It was always going to be yours. Plant what you like by the south wall.', '至于农场，它是你的，本来就该是你的。南墙根那块地，想种什么就种什么吧。', 'n18'],
    ] },
    ],
  ] },
];
const FLAT = CHAPTERS.flatMap((c) => c.stages.map((st, i) => ({ c, i, st })));
/** The stage the player is at, or null once the tale is told. */
export const stageOf = (s: State) => FLAT.find((q) => q.st.some((x) => !s.tale[x.id])) ?? null;
export const openSteps = (s: State): Step[] => (s.tale.on ? stageOf(s)?.st.filter((x) => !s.tale[x.id]) ?? [] : []);
/** Steps written after some players had already gone past them count as done for those players. */
const LATER = ['c4sea', 'c1drawer', 'c2wen', 'c2mill', 'c2river', 'c2gear', 'c3fog', 'c3log', 'c3ring', 'c3light', 'c4dov', 'c4seal', 'c5photo', 'c6last'];
/** The chapters as they were cut before round 16, by their last step: what a save from then has been given already. */
const OLD_END = ['c1chen', 'c2lin', 'c3ruin', 'c4hale', 'c5chen', 'c6fair'];
export function mendTale(s: State) {
  for (const id of LATER) { const at = FLAT.findIndex((q) => q.st.some((x) => x.id === id)); if (!s.tale[id] && FLAT.slice(at + 1).some((q) => q.st.some((x) => s.tale[x.id]))) s.tale[id] = s.day; }
  if (!s.tale.recut) { s.tale.recut = 1; if (!s.tale.begun) OLD_END.forEach((id, i) => { if (s.tale[id]) s.tale['ch' + (i + 1)] ??= s.day; }); }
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
/** She is not to be met, nor her hut entered, before the story reaches them. */
export const keeperKnown = (s: State) => !!s.tale.c5box;
/** He answers the door, but has not yet come out of it. */
export const keeperHome = (s: State) => !!s.tale.c5box && !s.tale.c5keeper;
/** Done: what it leads to is played out, if there is such a scene, and then it is written down. */
export function finish(g: Game, x: Step) {
  if (g.s.tale[x.id] || g.staging) return;
  // closing the scene looks round for finished steps: this one is not to begin again
  if (x.scene) { g.staging = x.id; playScene(g, x.scene, () => { g.staging = null; note(g, x); }); return; }
  note(g, x);
}
function note(g: Game, x: Step) {
  const s = g.s, was = stageOf(s)?.c.n;
  if (s.tale[x.id]) return;
  s.tale[x.id] = s.day; x.then?.(g); cue('level');
  const now = stageOf(s)?.c.n;
  if (now !== was) { const due = was && !s.tale['ch' + was]; if (due) { s.tale['ch' + was] = s.day; s.gold += was * 100; const k = KEEPSAKE[was]; if (k) S.own(s, k[0], k[1]); } g.open({ k: 'chapter', done: due ? was : 0, n: now ?? 0 }); }
  else { g.open(null); const nx = openSteps(s)[0]; if (nx && !nx.auto) g.say(nx.goal, { icon: 'scroll' }); }
  settleAuto(g); g.save(); g.touch();
}
/** Steps that are done by living here: looked at whenever something changes. */
export function settleAuto(g: Game) {
  if (g.staging || g.stage?.on) return;
  for (const x of openSteps(g.s)) if (x.auto?.(g.s) && !g.panel) { finish(g, x); return; }
}
const tell = (g: Game, x: Step, who: string) => {
  const L = x.lines!, note = x.who ? undefined : { title: x.title!, icon: x.icon! };
  g.open({ k: 'talk', i: 0, talk: { who, note, lines: L.map((l) => [l[0], l[1]]), by: L.map((l) => (l[2] === undefined ? (x.who ? who : '') : l[2])), then: [{ label: ['Continue', '继续'], run: () => (x.puzzle && !g.s.tale['did_' + x.id] ? g.open({ k: 'puzzle', id: x.puzzle, done: () => { g.s.tale['did_' + x.id] = 1; finish(g, x); } }) : finish(g, x)) }] } });
};
/** Questions from the site's bank, and what is said when enough are right. */
const exam = (g: Game, x: Step, who: string) => { const q = x.quiz!; g.open({ k: 'quiz', ask: { where: q.where, count: q.count, need: q.need, level: q.level, unit: q.unit, done: (n) => { if (n >= q.need) tell(g, x, who); } } }); };
/** Is the story waiting for a word with them? Then they come before the furniture beside them. */
export const awaited = (s: S.State, id: string) => openSteps(s).some((q) => q.who === id && !(q.need?.(s) && s.tale['said_' + q.id] === s.day));
/** Talking to someone the story is waiting for. True: it took over. */
export function storyTalk(g: Game, id: string): boolean {
  const x = openSteps(g.s).find((q) => q.who === id); if (!x) return false; S.meet(g.s, id);
  const no = x.need?.(g.s);
  if (no) { const k = 'said_' + x.id; if (g.s.tale[k] === g.s.day) return false; g.s.tale[k] = g.s.day; g.open({ k: 'talk', i: 0, talk: { who: id, lines: [no] } }); return true; }
  if (x.quiz) { g.open({ k: 'talk', i: 0, talk: { who: id, lines: x.ask!.map((l) => [l[0], l[1]]), then: [{ label: ['Begin', '开始答题'], run: () => exam(g, x, id) }, { label: ['Not yet', '再等等'], run: () => g.open(null) }] } }); return true; }
  tell(g, x, id); return true;
}
export function storySpot(g: Game, spot: string): boolean {
  const x = openSteps(g.s).find((q) => q.spot === spot); if (!x) return false;
  const no = x.need?.(g.s);
  if (no) { g.say(no); return true; }
  if (x.id === 'c6fair') { finish(g, x); return true; }
  if (x.quiz) { const q = x.quiz; g.open({ k: 'choice', title: x.title!, body: [`Get ${q.need} out of ${q.count} right and it opens. Hints are free, and you can try as many times as you like.`, `${q.count} 道题答对 ${q.need} 道就会打开。可以看提示，想试几次都行。`], options: [{ label: ['Answer it', '开始回答'], run: () => exam(g, x, '') }, { label: ['Not yet', '再等等'], run: () => g.open(null) }] }); return true; }
  tell(g, x, ''); return true;
}

/** While the fog lies on the harbor: from the captain's first word about it until the little light burns. */
export const foggy = (s: State) => !!s.tale.on && !s.tale.c3light && (!!s.tale.c3fog || openSteps(s).some((x) => x.id === 'c3fog'));
/** The mill stands still for as long as nobody has seen to it. */
export const millStill = (s: State) => !s.tale.c2gear && openSteps(s).some((x) => x.id === 'c2mill' || x.id === 'c2river' || x.id === 'c2gear');
/** Where the story wants somebody to wait just now. */
export const postOf = (s: State, id: string): string | null => { for (const x of openSteps(s)) if (x.post?.[id]) return x.post[id]; return null; };
