// The turns of the story that are played out: the wheel, the light on the
// cape, what lay behind the stone door, the hut in the mist, and the night
// of the lanterns. (The opening is in scenes16.ts.)
import type { Stage } from './stage.ts';
import type { Game } from './game.ts';
import type { Scene } from './scenes16.ts';
import { ROOMS } from './rooms.ts';
import { drawNight } from './art16.ts';
import { holdFair, SQUARE } from './fair.ts';
import { SCENES } from './play.ts';
type T2 = [string, string];
const seen = (id: string) => (g: Game) => { g.s.tale['scene_' + id] ??= g.s.day; };
const add = (id: string, name: T2, run: (s: Stage, g: Game) => Promise<void>, end?: (g: Game) => void) => { SCENES[id] = { id, name, again: true, run, end: (g) => { seen(id)(g); end?.(g); } } satisfies Scene; };

// ---- chapter 2: the mill
const MILL: [number, number] = [3395, 3084];
add('wheel', ['The wheel turns again', '水车又转了'], async (s) => {
  const w = s.w, [x, y] = MILL, p = w.pier(), at = (a: number, b: number) => p.near(x + a, y + b);
  await s.black(() => { w.hour(10.4, 'sun'); const a = at(18, 44), b = at(38, 40), c = at(72, 58), d = at(90, 50); w.put(null, a[0], a[1], 'up'); s.add('milo', b[0], b[1], 'side', -1); s.add('pip', c[0], c[1], 'side', -1); s.add('june', d[0], d[1], 'side', -1); s.cut(x - 10, y + 4); });
  await s.say('milo', 'Twelve teeth. In it goes. Stand back from the wheel… no, further than that.', '十二个齿，装上去了。离水车远一点……再远一点。');
  await s.look(x - 40, y - 26, 1.3); w.cue('clink'); await s.wait(0.7);
  s.lit = true; w.cue('door'); w.spark(x - 38, y + 6, 26, ['#ffffff', '#c8ecff', '#8cc8f0'], 1.6); await s.wait(1); w.spark(x - 38, y + 6, 18, ['#ffffff', '#c8ecff'], 1.4); await s.wait(1.6);
  s.emote('milo', '!', 1.6); await s.look(x + 10, y + 20, 1.2);
  s.act('milo', 'wave'); await s.say('milo', 'Ha! Hear it? One, and five. One, and five!', '哈！听见没有？一圈，五圈。一圈，五圈！', 1); s.act('milo', '');
  await s.look(x + 100, y + 96, 2); w.spark(x + 100, y + 104, 14, ['#c8ecff', '#8cc8f0'], 0.8);
  await s.caption('The ditch fills. Down the rows, the wheat drinks.', '水渠满了，水一垄一垄地流进麦田。', 3);
  await s.look(x + 40, y + 34, 1.1); s.emote('pip', '♪', 1.6);
  await s.say('pip', 'I’ll have flour by noon. The first loaf goes to whoever moved that tree.', '中午就有面粉了。第一条面包，归搬开那棵树的人。', 1);
  await s.say('june', 'I could hear it start from the windmill. I ran. I never run.', '我在风车那边就听见它响了，一路跑过来的。我可从来不跑。', 1); s.toward('milo', 'me');
  await s.say('milo', 'Forty years ago half this island ran off that wheel. People forget what was joined to what. You just joined a bit of it up again.', '四十年前，这条河养着半座岛。时间一长，大家都忘了什么连着什么。你刚刚又把一截接上了。');
}, () => {});

// ---- chapter 3: the little lighthouse
const CAPE: [number, number] = [212, 3580];
add('relight', ['The light on Misty Cape', '雾岬的灯亮了'], async (s) => {
  const w = s.w, [x, y] = CAPE, p = w.pier();
  await s.black(() => { w.hour(21, 'sun'); const a = p.near(x + 26, y + 34); w.put(null, a[0], a[1], 'up'); s.cut(x + 10, y - 40); });
  await s.wait(0.9); w.cue('clink'); await s.wait(0.8); s.lit = true; w.cue('star'); s.shine = 0; await s.until((dt) => (s.shine = Math.min(1, s.shine + dt * 0.7)) >= 1);
  s.face('me', 'side', -1); await s.wait(1.4); await s.say('me', 'It’s lit. After forty years, it just… lit.', '亮了。黑了四十年，说亮就亮了。');
  await s.black(() => { s.hideMe = true; const a = p.near(3650, 3800), b = p.near(3690, 3806); s.add('hale', a[0], a[1], 'down'); s.add('fen', b[0], b[1], 'down'); s.cut(3640, 3900); });
  s.look(3610, 3812, 4.2); await s.caption('In the harbor, the fog comes apart like wool.', '港口里，雾像棉絮一样一缕一缕散开了。', 3.6);
  s.emote('fen', '!', 1.4); await s.say('fen', 'Two lights. I’ve got two lights! I know where I am!', '两盏灯，我看见两盏灯了！我知道自己在哪儿了！', 1);
  await s.say('hale', 'Ring the bell. Tell them all to come in. No. Tell them they can go out.', '敲钟，叫大家都进港。不……告诉他们，可以出海了。');
  s.emote('hale', '…', 1.8); await s.say('hale', 'I should have put that lens back myself. Forty years ago. In the morning.', '那块镜片，本来该由我装回去的。就在四十年前，那天早上。');
  await s.black(() => { s.cast.clear(); s.hideMe = false; const a = p.near(x + 26, y + 34); w.put(null, a[0], a[1], 'side', -1); s.cut(x - 20, y - 20); });
  s.plate = (c, a, b, t) => drawNight(c, a, b, t, { seven: s.lines, seventh: s.shine, lit: true, calm: w.calm() }); s.lines = 0;
  await s.wait(1.4); await s.until((dt) => (s.lines = Math.min(1, s.lines + dt * 0.35)) >= 1); w.cue('level');
  await s.say('me', 'One, two, three, four, five, six… and the lamp. Seven.', '一、二、三、四、五、六……还有这盏灯。七。');
  await s.say('me', 'It was never a star that went out. It was this.', '消失的从来就不是星星，是它。');
  s.plate = null; await s.wait(0.8); await s.look(x - 130, y - 60, 2); w.cue('tick'); s.far = 1; await s.wait(2.6); s.emote('me', '?', 1.6);
  await s.say('', 'Far out in the mist, something small flashes. Seven times. Then once more.', '远处的雾里，有一点光闪了闪。一共七下。停了停，又闪了一下。');
  await s.say('me', 'Somebody’s out there. Somebody’s counting too.', '那边有人。那个人也在数。'); s.far = 0;
});

// ---- chapter 4: behind the stone door
ROOMS.PASS = {
  id: 'PASS', name: ['The passage behind the door', '石门后的旧通道'], door: { x: 150, y: 176 }, dim: 0.5, frame: ROOMS.X02?.frame, rects: [{ x: 0, y: 0, w: 300, h: 190, floor: 'rock', paper: 'cave' }],
  cave: { look: 1, seed: 77, hubs: [[150, 76, 112, 52], [150, 140, 40, 44], [48, 96, 34, 28], [256, 100, 32, 28]], ways: [[0, 1, 26], [0, 2, 22], [0, 3, 22]] },
  put: [['sevenwall', 150, 46], ['stalac', 58, 50, 3], ['stalac', 244, 52, 1], ['stalag', 30, 100, 4], ['stalag', 274, 104, 2], ['boulder', 66, 116, 1], ['boulder', 232, 122, 3], ['pebbles', 116, 102, 1], ['pebbles', 186, 136, 0], ['glowcap', 40, 88, 0], ['glowcap', 262, 88, 1], ['jar', 214, 84], ['lantern', 92, 78]],
  spots: [], lamps: [[150, 44, 104, 'me'], [48, 90, 40, 'me'], [256, 92, 40, 'me']],
};
add('passage', ['Behind the stone door', '石门后面'], async (s) => {
  const w = s.w; let ox = 0, oy = 0;
  await s.black(() => { w.hour(11); w.put('PASS', 150, 160, 'up'); [ox, oy] = w.roomAt(); s.add('dov', ox + 132, oy + 168, 'up'); s.cut(ox + 150, oy + 120); });
  await s.say('dov', 'After you. I’m not scared. I’m holding the lamp.', '你先请。我才不是害怕，我负责提灯。');
  s.walk('dov', [[ox + 120, oy + 112]], 48); await s.walk('me', [[ox + 150, oy + 96]], 52); await s.look(ox + 150, oy + 62, 1.6);
  s.emote('dov', '!', 1.4); await s.show('sevenwall', 'Seven hollows in a row, each with a mark cut under it. Six hold a piece of colored glass. The seventh is empty, and somebody has swept it clean.', '石壁上一排七个小坑，每个下面都刻着记号。六个嵌着彩色的玻璃，第七个空着，擦得干干净净。');
  s.glow = 1; w.cue('star'); await s.wait(1); await s.show('badge', 'The badge is glowing again. Six points on the rim. Six pieces of glass. The same order, the same gap at the end.', '徽章又亮了。边上六个小孔，墙上六块玻璃，次序一样，连最后空着的那个都一样。', 'me');
  s.glow = 0; s.toward('dov', 'me'); await s.say('dov', 'There’s chalk down here. By the floor. My knees don’t do “by the floor”.', '这儿有粉笔字，贴着地的。我这膝盖蹲不下去。');
  await s.say('', '“Six I can see from anywhere. The seventh I put out myself.”', '「六颗，我在哪儿都看得见。第七颗，是我自己弄灭的。」');
  await s.say('me', 'The lamp. She’s the one who took the lens. …And it isn’t forty years’ dust on this chalk.', '是那盏灯。镜片是她拿走的。……可这粉笔字上，没有四十年的灰。');
  s.emote('dov', 'drop', 1.6); await s.say('dov', 'So somebody’s been walking around down here. Humming, I bet. I KNEW there was somebody humming.', '也就是说，有人在这底下走动。八成还哼着歌。我就说嘛，真的有人在哼歌！');
});

// ---- chapter 6: the hut in the mist
add('keeper', ['The hut in the mist', '雾岛小屋'], async (s, g) => {
  const w = s.w; let ox = 0, oy = 0; const x = CAPE[0], y = CAPE[1];
  await s.black(() => { w.hour(16.5, 'sun'); w.put('M01', 60, 100, 'up'); [ox, oy] = w.roomAt(); const a = s.add('n18', ox + 74, oy + 62, 'down'); void a; s.cut(ox + 62, oy + 70); });
  await s.say('n18', 'The tide is right, so it must be you. Mind the third step. I’ve been meaning to mend it since before you were born.', '潮水正好，那来的一定是你。小心第三级台阶，你还没出生我就打算修它了。');
  s.toward('me', 'n18'); await s.show('photo', 'I put the photograph on the table between us. She looks at it for a long time.', '我把照片放在桌上。她看了很久很久。');
  await s.say('n18', 'There I am. Best shadow I ever took. Your grandfather came every summer and told them he was fishing. That year he brought you.', '这个影子就是我，照得真不错。你爷爷每年夏天都来，跟大家说是钓鱼。那一年，他把你也带来了。', 1);
  await s.say('n18', 'You stood there, about so high, and you asked me something. Do you remember it yet?', '你就站在那儿，才这么点儿高，问了我一句话。想起来了吗？');
  await s.black(() => { s.wash = 'memory'; w.hour(17.2, 'sun'); w.put(null, x + 24, y + 60, 'down'); s.hideMe = true; s.cast.clear(); s.add('gramp', x + 2, y + 32, 'side', 1); s.add('kidme', x + 20, y + 54, 'down'); s.cut(x + 2, y + 26); });
  await s.wait(0.8); await s.emote('kidme', '?', 1.6);
  await s.say('kidme', 'If I only ever walk half of what’s left… how do I still get home?', '要是每次只走剩下路的一半……那怎么还能到家呢？');
  await s.wait(0.6); s.act('gramp', 'wave'); await s.wait(1); await s.black(() => { s.wash = null; s.hideMe = false; s.cast.clear(); w.hour(16.7, 'sun'); w.put('M01', 60, 78, 'side', 1); s.add('n18', ox + 84, oy + 74, 'side', -1); s.cut(ox + 66, oy + 66); });
  await s.emote('me', '!', 1); await s.say('me', 'That was it. That was my question.', '就是这句。我问的就是这个。');
  await s.say('n18', 'I laughed. And then I didn’t. Because that’s how I’d been going home for thirty years. Half the way, and half of what’s left. Never there.', '我先是笑了，笑着笑着就笑不出来了。因为那三十年，我就是这样回家的：走一半，再走剩下的一半，老是到不了。');
  await s.say('n18', 'It’s the oldest problem on this island. It’s what I borrowed the lens for. Nobody had ever asked it as if they needed to get home.', '这是岛上最老的一道题，当初我借走镜片，也是为了它。可从来没有谁像你那样问，像是真的要回家似的。');
  for (;;) {
    const a = await s.ask(['½ + ¼ + ⅛ + 1⁄16 + …', '½ ＋ ¼ ＋ ⅛ ＋ 1⁄16 ＋ ……'], [['It never ends', '永远加不完'], ['Exactly one', '正好是一']], ['Every step, added up. What does it all come to?', '把每一段路都加起来，一共是多少？']);
    if (a === 1) break;
    await s.say('n18', 'That’s what I wrote on the wall, too. But look at the gap, not at the steps. Is there any bit of road you’d never reach?', '我在墙上也是这么写的。不过别数步子，看看还剩下的那一截。有没有哪一小段路，是你永远走不到的？');
  }
  w.cue('level'); await s.say('me', 'The steps never end. But they all fit inside one road. It adds up to exactly one. You get home.', '步子是数不完的，可它们全都装在同一条路里，加起来正好是一。所以能到家。');
  s.emote('n18', 'drop', 2); await s.say('n18', '…Exactly one. Forty years I kept that lamp, and I never thought to add it up.', '……正好是一。我守了四十年的灯，竟然从来没想过要把它加起来。');
  await s.say('n18', 'The night you moved in, I rowed to the cape to see if there’d be a light in that farmhouse. There was. So I held my lantern up, once. I hope I didn’t frighten you.', '你住进来的那天夜里，我划船到雾岬，想看看那间农舍会不会亮灯。真的亮了。我就把手里的灯举了一下。没吓着你吧？');
  g.s.tale.told = g.s.day; await s.say('n18', 'And we’ve never been introduced. I’m {n18.name}. I haven’t said that aloud in forty years.', '对了，咱们还没正式认识过呢。我叫{n18.name}。这个名字，我有四十年没说出口了。', 1);
  await s.say('n18', 'Stars, leaves, stones, the sea, numbers, patience. Six things I can teach. The seventh is whatever you don’t know yet, and nobody can hand you that. You have to come and get it.', '星星、草木、石头、大海、数，还有耐心，我能教的就这六样。第七样，是你还不知道的那个东西。谁也没法直接给你，得你自己来找。', 1);
  await s.say('me', 'So that’s why I came.', '原来我是为这个来的。');
  await s.say('n18', 'Give this to {chen}, would you? Tell him his teacher finished his homework. I’ll need a day or two to pack. There’s a lot of chalk.', '把这个带给{chen}好吗？就说他老师的作业写完了。我得收拾一两天，粉笔实在太多了。', 1);
});

// ---- chapter 6: the lanterns, and what comes after
const BURST = ['#ffd860', '#ff8c6c', '#9ce0ff', '#c8f090', '#f0a8e0', '#fff4d0'];
/** Shells over the square, drawn above the night. */
export function fireworks(g: CanvasRenderingContext2D, W: number, H: number, t: number, calm: boolean) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const P = 3.2, u0 = t / P + i / 6, n = Math.floor(u0), u = u0 - n; if (t < (i / 6) * P * 0.4) continue; const h = (k: number) => { const v = Math.sin((n * 7 + i) * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };
    const X = W * (0.12 + h(1) * 0.76), Y = H * (0.1 + h(2) * 0.3), c = BURST[Math.floor(h(3) * 6)];
    if (u < 0.3) { const k = u / 0.3; g.fillStyle = '#ffe8b0'; for (let j = 0; j < 5; j++) { g.globalAlpha = (1 - j / 5) * 0.8; g.fillRect(Math.round(X), Math.round(H * 0.72 + (Y - H * 0.72) * k + j * 4), 1, 3); } continue; }
    const k = (u - 0.3) / 0.7, S = Math.max(46, H * 0.24), R = S * (1 - (1 - k) ** 3), a = Math.min(1, (1 - k) * 1.6), N = calm ? 16 : 40;
    if (k < 0.12 && !calm) { g.globalAlpha = 0.03; g.fillStyle = c; g.fillRect(0, 0, W, H); }
    for (let j = 0; j < N; j++) { const q = (j / N) * 6.283 + n, r = R * (j % 2 ? 1 : 0.62); g.globalAlpha = a * (j % 3 ? 1 : 0.6); g.fillStyle = j % 4 ? c : '#ffffff'; const x = X + Math.cos(q) * r, y = Y + Math.sin(q) * r * 0.9 + k * k * 16; g.fillRect(Math.round(x), Math.round(y), 2, 2); for (let z = 1; z < 5; z++) { g.globalAlpha *= 0.62; g.fillRect(Math.round(x - Math.cos(q) * z * 3.4), Math.round(y - Math.sin(q) * z * 3.4 - z * k), 2, 1); } }
  }
  g.restore();
}
add('fair', ['Lantern night', '灯会之夜'], async (s, g) => {
  const w = s.w, X = SQUARE.x, Y = SQUARE.y, p = w.pier();
  await s.black(() => { holdFair(true); w.hour(20.2, 'sun'); const a = p.near(X + 2, Y - 28); w.put(null, a[0], a[1], 'down'); w.rally(); s.cut(X - 90, Y + 40); });
  s.look(X + 46, Y + 4, 6); await s.wait(0.8); await s.caption('The plaza is full. There are lamps on the clock, on the fountain, on the hat of {hale}.', '广场上站满了人。钟楼上挂着灯，喷泉边挂着灯，{hale}的帽子上也挂着一盏。', 4.2);
  const old = p.near(X + 150, Y - 14); s.add('n18', old[0], old[1], 'side', -1); await s.look(X + 90, Y - 4, 1.4);
  s.go('n18', X + 24, Y - 28, 34); await s.caption('An old woman steps down from the coach. She’s wearing a scarf. It goes around her four times.', '一位老奶奶从马车上下来，脖子上的围巾足足绕了四圈。', 4); await s.look(X + 26, Y - 22, 1.6); await s.wait(0.6); s.face('n18', 'side', 1);
  await s.say('n18', 'I’m late for breakfast, {ada}. I’m sorry.', '{ada}，早饭我回来晚了，对不起。');
  await s.say('ada', 'Room four is made up. It has always been made up.', '四号房收拾好了。一直都是收拾好的。', 1);
  await s.say('n02', 'My father built that boat. He used to say the sea took it, not anybody on the island. I should have come out to tell you.', '那条船是我父亲造的。他总说，带走它的是海，不是岛上哪个人。我早该去告诉您的。');
  await s.say('hale', 'I heard you shouting that night. I told everyone it was the wind. It wasn’t the wind.', '那天夜里我听见你喊了。我跟所有人说那是风声。那不是风声。');
  await s.say('n18', 'It was a loud night, {hale}. …Is that a lamp on your hat?', '那天夜里本来就吵，{hale}。……你帽子上是不是挂了盏灯？', 1);
  await s.say('chen', 'Professor. Question seven. I still say your method is too long.', '老师，第七题，我还是觉得您的解法太长了。');
  await s.say('n18', 'It is. Yours is better. I’ve had time to think about it.', '是太长了，你的更好。我有的是时间想明白。', 1);
  await s.wait(0.4); s.toward('n18', 'me'); s.face('me', 'side', 1);
  await s.say('chen', 'One more piece of business. The old school never held its last graduation. There was a storm.', '还有一件正事。老学校最后那届毕业典礼一直没办成，因为那天起了风暴。');
  await s.show('cert', '“Graduate of the Infinity School: {me}.” The paper is forty years old. The ink on the name is still wet.', '「无穷学堂毕业生：{me}」。纸是四十年前的，名字上的墨还没干。');
  await s.say('n18', 'And this is for the badge. It’s a chip off the old lens. It’s been in my pocket the whole time.', '这个装到徽章上去吧。是当年那块镜片上崩下来的一小角，一直揣在我口袋里。');
  s.glow = 1; w.cue('star'); await s.show('badge7', 'Click. Seven settings, seven lights.', '咔哒一声。七个小孔，七点光。'); s.glow = 0;
  s.act('n18', 'wave'); w.cue('level'); await s.say('mei', 'I had a speech. It’s in my pocket. It can stay there. Light them!', '我准备了讲话稿，就在口袋里，让它待着吧。放烟花！', 1); s.act('n18', '');
  s.eye = { x: X + 26, y: Y - 22 }; s.look(X + 10, Y - 70, 3); const t0 = s.clock; s.sky = (c, a, b) => fireworks(c, a, b, s.clock - t0, w.calm());
  let n = 0; const boom = s.until(() => { const q = Math.floor((s.clock - t0) / 1.1); if (q > n) { n = q; w.cue('pop'); } return s.clock - t0 > 11; });
  await s.wait(5); s.emote('me', '♪', 2); await boom;
  s.sky = null; s.lines = 0; s.shine = 1; s.plate = (c, a, b, t) => drawNight(c, a, b, t, { seven: s.lines, seventh: 1, lit: true, calm: w.calm() });
  await s.wait(1.6); await s.until((dt) => (s.lines = Math.min(1, s.lines + dt * 0.3)) >= 1); w.cue('star');
  await s.say('lys', 'Six up there. And one down here, that we have to light ourselves. Seven. I counted wrong for forty years.', '天上六颗，还有一颗在地上，得我们自己点亮。一共七颗。我数错了四十年。');
  await s.say('n18', 'So. What’s the next question?', '好了。下一个问题是什么？', 1);
  await s.say('me', 'I don’t know yet.', '我还不知道呢。');
  await s.say('n18', 'Good. That’s the one.', '很好，就是它了。', 1);
  await s.caption('And the farm? It’s yours. It was always going to be yours. Plant what you like by the south wall.', '至于农场，它是你的，本来就该是你的。南墙根那块地，想种什么就种什么吧。', 4.6); void g;
}, () => holdFair(false));
