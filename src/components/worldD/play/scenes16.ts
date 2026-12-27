// The story as it is played out: each scene names what is seen, and then, in
// `end`, how the world stands afterwards, so that skipping one never costs an
// item, a task or a page of the story. {id} is a person's name (names.ts).
import { SCENES } from './play.ts';
import { furn } from './furn.ts';
import * as S from './sim.ts';
import type { Game } from './game.ts';
import type { Stage, Look } from './stage.ts';
import { ROOMS } from './rooms.ts';
import { setMe } from './names.ts';
import { quay, QUAY } from './set16.ts';
import { drawNight } from './art16.ts';
import { PET_NAME } from './petnames.ts';
type T2 = [string, string];
export type Scene = { id: string; name: T2; /** can be watched again once seen */ again: boolean; run: (s: Stage, g: Game) => Promise<void>; end: (g: Game, whole: boolean) => void };

// the room in the city
ROOMS.CITY = {
  id: 'CITY', name: ['Your room', '你的房间'], door: { x: 132, y: 108 }, dim: -0.3,
  rects: [{ x: 0, y: 0, w: 176, h: 108, floor: 'plank', paper: 'blue' }],
  put: [['citywindow', 92, 0], ['poster', 28, 0], ['studydesk', 92, 28], ['rug', 88, 74, 6], ['bed', 24, 78, 0], ['nightstand', 54, 22, 0], ['bookcase', 154, 12, 1], ['lowshelf', 154, 58, 0], ['bag', 58, 98], ['plant', 164, 104, 5]],
  spots: [], lamps: [[108, 6, 66, 'lamp'], [54, 6, 30, 'lamp']],
};
export const PARCEL: Look[] = [
  { id: 'map', name: ['A hand-drawn map', '手绘地图'], text: [['An island I can’t find on any chart. The hills, the roads, even the jetties are drawn in by hand.', '一座岛，我在哪张海图上都没见过。山、路、连小码头都是一笔一笔画出来的。'], ['There’s a red cross on a farmhouse. One small isle in the west has only a question mark.', '农舍那儿打了个红叉。西边还有座小岛，上面只画了个问号。']] },
  { id: 'badge', name: ['An old badge', '旧徽章'], text: [['Brass, worn smooth. An 8 lying on its side: ∞. So that’s what’s on the seal.', '黄铜的，边都磨圆了。中间是一个横过来的 8：∞，跟封蜡上的一样。'], ['Seven little settings run round the rim. Six are filled. The seventh is empty.', '边上有一圈小孔，一共七个。六个镶着东西，第七个是空的。']] },
  { id: 'photo', name: ['An old photograph', '老照片'], text: [['Grandpa! And next to him… that’s me. I can’t be more than five or six.', '是爷爷！他旁边这个……是我。看样子也就五六岁。'], ['Behind us there’s a little lighthouse on a cliff. I don’t remember anyone taking this.', '身后的崖边有一座小灯塔。这张照片是谁拍的？我一点印象都没有。']] },
  { id: 'notebook', name: ['A worn notebook', '旧笔记本'], text: [['Page after page of small, careful math, with drawings of leaves and stars in the margins.', '一页一页全是工整的小字，在算东西，空白处还画着叶子和星星。'], ['The last pages have been torn out. Not lost: torn, along a ruler.', '最后几页不见了。不是掉的，是比着尺子撕下来的。']] },
  { id: 'letter', must: true, name: ['A letter', '一封信'], text: [
    ['If you still remember the question you asked me when you were small, come back to the island.', '如果你还记得小时候问过我的那个问题，就回到岛上来吧。'],
    ['Some answers can’t be found in a textbook.', '有些答案，课本里找不到。'],
    ['When the lighthouse shines again, you will know why you came.', '当灯塔再次亮起，你会知道自己为什么来到这里。'],
    ['There’s no name. Only the ∞. Under it, half an old key is taped to the page, with a ferry ticket: Saturday, 5:40 a.m.', '没有署名，只画着一个 ∞。下面贴着半截旧钥匙，还有一张船票：星期六，清晨 5:40。']] },
];
const home = (g: Game) => {
  const s = g.s; s.tale.on = 1; s.tale.c1meet ??= s.day; s.tale.opened ??= s.day; s.been.post_farm ??= 1;
  // on a new farm the key lies with the story's own things, not in the bag
  if (s.tale.new17) { if (!s.tale.guide) s.tale.guide = 1; } else if (!S.count(s, 'oldkey') && !s.tale.c5box) S.grant(s, 'oldkey', 1);
};
/** Somebody small and furry, for good. */
export const adopt = (g: Game, kind: string, name?: string) => { const s = g.s; s.pet = kind; s.petName = (name ?? '').replace(/[{}<>]/g, '').trim().slice(0, 12) || undefined; s.tale.pet ??= s.day; g.on.pet?.(kind); g.save(); g.touch(); };
export const petCalled = (s: S.State): T2 => (s.petName ? [s.petName, s.petName] : PET_NAME[s.pet] ?? ['your companion', '小家伙']);

const opening: Scene = {
  id: 'opening', name: ['The parcel, the ferry, the first night', '包裹、渡船与第一个夜晚'], again: true,
  run: async (s, g) => {
    const w = s.w, sv = g.s, seen = !!sv.tale.opened; // watched again: nothing is asked twice
    // ---- 1. a room in the city, late
    await s.black(() => { w.hour(22.6, 'rain'); w.put('CITY', 92, 38, 'up'); s.meUp = -4; const [ox, oy] = w.roomAt(); s.cut(ox + 92, oy + 40); });
    const [ox, oy] = w.roomAt();
    await s.caption('A Thursday, 10:36 p.m.', '某个星期四，晚上十点三十六分', 2.6);
    s.meAct = 'write'; await s.wait(1.3);
    await s.say('me', 'Problem 23. Same as Problem 22, with a different number in it.', '第 23 题。跟第 22 题一样，换了个数而已。');
    await s.say('me', 'Fill in one box, then the next. A quiz tomorrow, a mock exam right after the break, and then it starts over.', '填完一格，再填下一格。明天小测，放完假模考，考完再从头来一遍。');
    s.meAct = ''; await s.emote('me', '…', 1.6);
    await s.look(ox + 92, oy + 6, 1.8);
    await s.say('me', 'I used to like this stuff. I used to ask about everything. When did I stop?', '我以前明明很喜欢这些的，见什么都要问个为什么。是从什么时候开始不问了呢？');
    await s.wait(0.8); w.cue('knock'); await s.wait(0.7);
    s.meUp = 0; w.put('CITY', 92, 46, 'down'); await s.emote('me', '!', 1);
    await s.look(ox + 100, oy + 60, 0.6);
    await s.say('me', 'At this hour? Who could that be?', '都这么晚了，会是谁？');
    // ---- 2. the parcel
    await s.roamTo(['Go and see who’s at the door', '去门口看看是谁'], [{ id: 'door', x: ox + 132, y: oy + 100, r: 24, label: ['Open the door', '开门'] }], async () => {
      s.face('me', 'down'); w.cue('open'); await s.wait(0.5); s.props.set('box', { y: oy + 107, draw: (q) => boxAt(q, ox + 132, oy + 107) }); w.cue('close');
      await s.say('', 'The hallway is empty. There’s only a parcel on the mat.', '走廊里一个人也没有，只有门垫上放着一个包裹。');
    });
    await s.show('parcel', 'No sender. But it’s my name on it. And that sign in the wax… I’ve seen it before.', '没写寄件人，可收件人是我。封蜡上这个记号……我好像在哪儿见过。', 'me');
    s.props.clear(); w.cue('loot'); await s.walk('me', [[ox + 96, oy + 62]], 70); s.face('me', 'up'); w.cue('page');
    await s.looks(['What was in the parcel', '包裹里的东西'], PARCEL.map((q) => ({ ...q, seen: false })), ['Put it all back', '收好']);
    // what the photograph brings back
    await s.black(() => { s.wash = 'memory'; w.hour(17.2, 'sun'); w.put(null, 236, 3640, 'down'); s.hideMe = true; s.add('gramp', 214, 3612, 'down'); s.add('kidme', 228, 3614, 'down'); s.cut(214, 3604); });
    await s.wait(1); s.act('gramp', 'wave'); await s.caption('That day the wind was strong. Grandpa held on to his hat.', '那天风很大，爷爷一直按着帽子。', 2.8); s.act('gramp', '');
    await s.walk('kidme', [[232, 3634]], 34); s.face('kidme', 'down'); await s.emote('kidme', '?', 2.2);
    await s.say('me', 'I asked a question. Not to Grandpa. To whoever was holding the camera.', '我问了一个问题。不是问爷爷，是问拍照的那个人。');
    await s.say('me', 'They laughed. Then they stopped laughing. And I can’t remember what I’d asked.', '那个人先是笑了，后来就不笑了。可我怎么也想不起来，自己当时问的是什么。');
    await s.black(() => { s.wash = null; s.cast.clear(); s.hideMe = false; w.hour(22.9, 'rain'); w.put('CITY', 96, 62, 'up'); s.cut(ox + 92, oy + 34); });
    await s.wait(0.5); await s.say('me', 'School lets out tomorrow. The other problems can wait.', '明天就放假了。剩下的题，先放一放吧。');
    // ---- 3. first light on the mainland quay
    const q = quay();
    await s.black(() => { s.set = q; w.hour(6.4, 'sun'); w.put(null, QUAY.in[0] - 60, QUAY.in[1], 'side', 1); s.add('hale', 556, 344, 'side', -1); s.cut(560, 190); });
    s.look(474, 344, 4.6); await s.caption('Saturday, 5:31 a.m. The mainland quay.', '星期六，清晨五点三十一分，大陆码头', 3.4);
    await s.walk('me', [[430, 392], [528, 352]], 74); s.toward('me', 'hale'); s.toward('hale', 'me'); await s.wave('hale', 0.9);
    await s.say('hale', 'Infinity Island? That’s us. This morning the whole passenger list is you.', '去无穷岛？就是这班。今天早上，乘客就你一位。');
    await s.say('hale', 'You won’t find it on most charts. Everyone who measures the coastline gets a different length, so they gave up.', '大多数海图上都找不到它。谁去量那条海岸线，量出来的长短都不一样，后来干脆就不画了。');
    if (!seen) { const n = await s.name(['A name for the passenger list?', '名单上怎么写你的名字？'], ['You can leave it blank.', '不填也行。'], sv.me ?? ''); sv.me = n.replace(/[{}<>]/g, '').trim().slice(0, 12) || undefined; sv.tale.named = 1; setMe(sv.me); }
    await s.say('hale', 'Welcome aboard, {me}. Mind the step. The sea doesn’t.', '欢迎上船，{me}。留神脚下，海可不会替你留神。', 1);
    await s.walk('hale', [[520, 340], [520, 300], [586, 292]], 60); await s.walk('me', [[520, 336], [520, 298], [548, 290]], 60); s.face('me', 'side', 1); w.cue('bell');
    const hale = s.cast.get('hale')!; s.face('hale', 'side', 1);
    q.boat.people = (c) => { hale.x = q.boat.x + 26; hale.y = q.boat.y + 3; s.person(c, hale); w.me.x = q.boat.x - 14; w.me.y = q.boat.y + 4; w.drawMe(c); }; hale.hide = true; s.hideMe = true;
    await s.wait(0.7); w.cue('horn'); await s.wait(0.6);
    s.look(680, 256, 5.5); s.caption('I’d left a note on the kitchen table: “Gone to Grandpa’s island for the break. I’ll write.”', '出门前，我在餐桌上留了字条：“去爷爷的岛上住一阵。到了就写信。”', 3.6);
    const go = (to: number) => s.until((dt) => { q.boat.v = Math.min(1, q.boat.v + dt * 0.22); q.boat.x += q.boat.v * 38 * dt; return q.boat.x > to; });
    await go(650); void go(1200);
    await s.caption('Mom had written under it: “Take a sweater. He’d be so glad.”', '妈妈在下面添了一句：“带件厚衣服。他要是知道，一定很高兴。”', 3.4);
    // the island comes up out of the sea
    await s.black(() => { s.set = null; s.hideMe = false; s.cast.clear(); w.hour(8.2, 'sun'); w.sail([4180, 4560], 24); const a = s.add('hale', 0, 0, 'side', -1); a.aboard = [-34, 2]; s.eye = null; });
    await s.wait(2.4); await s.caption('Two hours later', '两个小时以后', 2.2);
    s.emote('hale', '!', 1.2); await s.say('hale', 'There. Do you see her?', '喏，看见了吗？', 1);
    await s.black(() => s.cut(6060, 1210)); await s.look(5760, 1560, 5.2);
    await s.black(() => s.cut(3240, 1560)); s.look(3240, 1140, 6.4); await s.wait(1); await s.title(4.4);
    // ---- 4. ashore
    await s.black(() => { s.eye = null; }); await s.until(() => !w.sailing()); s.cast.clear();
    const p = w.pier(), at = { x: w.me.x, y: w.me.y }; const mm = p.near(at.x + 40, at.y - 26); s.add('mira', mm[0], mm[1], 'side', -1); s.eye = null;
    s.toward('mira', 'me'); await s.wave('mira', 0.8); await s.go('mira', at.x + 20, at.y - 2, 60); s.toward('mira', 'me'); s.toward('me', 'mira');
    await s.say('mira', 'You came! I was starting to think the parcel had gone overboard.', '你真的来了！我还担心包裹半路掉进海里了呢。', 1);
    await s.say('mira', 'I’m {mira}. I teach at the academy. We sent it on for somebody, but we don’t know who. It was left in a mailbox, with the postage inside.', '我是{mira}，在学院教书。包裹是我们代寄的，可托我们的人是谁，谁也不知道。它就放在信箱里，连邮费都备好了。');
    await s.say('mira', 'Come on. I’ll show you the way through town.', '走吧，我带你从镇上穿过去。');
    await tour(s, g);
    // ---- 5. the farmhouse
    const d = w.doorOf('F01');
    await s.black(() => { w.hour(16.2, 'sun'); s.cast.clear(); const a = p.near(d.x - 6, d.y + 46), b = p.near(d.x + 18, d.y + 44); w.put(null, a[0], a[1], 'up'); s.add('mira', b[0], b[1], 'up'); s.cut(d.x, d.y - 130); });
    await s.look(d.x, d.y - 24, 3);
    s.toward('mira', 'me'); await s.say('mira', 'Here it is. Your grandfather’s house, and before the storm it was full of people arguing about math.', '到了。这是你爷爷的房子。大风暴以前，这里天天坐满了人，为一道数学题争个没完。');
    await s.say('mira', 'It’s been shut for forty years. But somebody keeps paying to have the roof mended. We don’t know who that is, either.', '锁了四十年了。可一直有人出钱修屋顶。是谁，我们也不知道。');
    await s.say('mira', 'If you’d like it, it’s yours. The neighbors have kept the animals fed. Look around. I’ll leave a lamp by the gate.', '你要是喜欢，它就是你的了。牲口一直有邻居帮着喂。进去看看吧，我在门口给你留一盏灯。', 1);
    s.go('mira', d.x + 120, d.y + 60, 50); await s.wait(0.8); await s.walk('me', [[d.x, d.y + 6]], 60); w.cue('open');
    let rx = 0, ry = 0; await s.black(() => { s.cast.clear(); w.put('F01', 110, 134, 'up'); [rx, ry] = w.roomAt(); s.eye = null; });
    await s.say('me', 'It smells of dust and apples. And somebody has already lit the fire.', '一股灰尘和苹果的味道。炉火倒是已经有人替我生好了。');
    await s.roamTo(['Look around the farmhouse', '在屋里四处看看'], [
      { id: 'shelf', x: rx + 150, y: ry + 132, r: 26, label: ['Look at the shelf', '看看书架'] }, { id: 'box', x: rx + 14, y: ry + 66, r: 26, label: ['Look at the wooden box', '看看木箱'] }, { id: 'drawer', x: rx + 28, y: ry + 132, r: 26, label: ['Open the drawer', '拉开抽屉'] },
    ], async (id) => {
      if (id === 'shelf') { await s.show('notebook', 'There’s a clean square in the dust on the shelf. The notebook fits it exactly. It was taken from right here.', '书架的灰尘里留着一块干净的方印。把笔记本放上去，严丝合缝。它就是从这儿被拿走的。'); sv.tale.c1notes ??= sv.day; }
      else if (id === 'box') { await s.show('halfkey', 'An oak box with an ∞ cut into the lid. My key slides in, and stops. The other half was filed off, on purpose.', '一只橡木箱，盖子上刻着 ∞。钥匙插得进去，却转不动。另外半截，是有人故意锉掉的。'); sv.tale.c1box ??= sv.day; }
      else { w.cue('page'); await s.show('drawernote', 'A scrap at the back of the drawer: seven dots joined by a line. Six have crosses. The seventh is only a circle, and beside it: “Gone since the storm. {lys} says I counted wrong. I did not.”', '抽屉最里面夹着一张纸片：七个点连成一条线，六个打了叉，第七个只画了个空圈。旁边写着：「风暴以后就没了。{lys}说我数错了。我没有。」'); sv.tale.c1drawer ??= sv.day; }
    });
    w.cue('knock'); await s.emote('me', '!', 1); await s.say('me', 'Was that the door? No… lower down. Something’s scratching at it.', '有人敲门？不对……声音很低，是有什么在挠门。');
    await s.walk('me', [[rx + 110, ry + 132]], 80); s.face('me', 'down'); w.cue('open');
    if (seen) { await s.say('', `${petCalled(sv)[0]} was already waiting on the step.`, `${petCalled(sv)[1]}早就蹲在台阶上等着了。`); }
    else {
      const yes = await s.ask(['Somebody small is sitting on the step', '台阶上蹲着一个小家伙'], [['Come in, then', '进来吧'], ['Not today', '今天先不了']], ['It looks at you. It looks past you, at the warm room. It seems to have made up its mind.', '它看看你，又看看你身后暖和的屋子，好像已经拿定了主意。']);
      if (yes === 0) { const r = JSON.parse(await s.pets(sv.pet)) as [string, string]; adopt(g, r[0], r[1]); w.petAt(rx + 126, ry + 128); w.spark(rx + 126, ry + 118, 14, ['#fff2a4', '#ffffff', '#ffd0dc'], 1.2); s.toward('me', 'pet'); await s.wait(0.7); s.emote('pet', '♥', 1.8); await s.say('me', `Hello, ${petCalled(sv)[0]}. I just got here, too.`, `你好呀，${petCalled(sv)[1]}。我也是今天刚到。`, 1); }
      else { sv.tale.petlater ??= sv.day; await s.say('', 'It sits a little longer, then trots off along the fence. It doesn’t look worried. It knows where you live now.', '它又坐了一会儿，顺着栅栏慢悠悠走了。一点也不着急，反正知道你住哪儿了。'); }
    }
    // ---- 6. the first night
    await s.black(() => { w.hour(21.2, 'sun'); const a = p.near(d.x - 2, d.y + 34); w.put(null, a[0], a[1], 'up'); if (sv.tale.pet) w.petAt(a[0] + 18, a[1] + 2); s.eye = null; });
    await s.caption('By the time the floor was swept, it was dark.', '等把地扫干净，天已经黑了。', 2.6); s.face('me', 'side', -1); await s.wait(0.6);
    const sky = { blink: 0, seven: 0, seventh: 0 }; s.plate = (c, a, b, t) => drawNight(c, a, b, t, { ...sky, calm: w.calm() });
    await s.wait(1.6); await s.say('me', 'I’d forgotten there were this many.', '我都忘了，星星原来有这么多。');
    const t0 = s.clock; const pulse = s.until(() => { const u = (s.clock - t0) / 2.2; sky.blink = u < 1 ? Math.sin(u * 3.1416) ** 2 : 0; return u >= 1; }); w.cue('star'); await pulse;
    await s.say('me', 'There, on the cape. A light. Just once.', '那边，海岬上……有光。只亮了一下。');
    await s.wait(0.5); s.plate = null; s.glow = 1; await s.wait(0.9); s.face('me', 'down'); w.cue('star');
    await s.show('badge', 'In my pocket the badge is glowing, very faintly. Six of the settings. The seventh stays dark.', '口袋里的徽章在发光，很淡很淡。亮的是那六个小孔，第七个还是暗的。');
    await s.show('notebook', '“There are seven stars over this island. I have counted them all my life. Since the storm there are six.”', '「这座岛的夜空有七颗星，我数了一辈子。风暴过后，只剩六颗。」');
    s.glow = 0; await s.say('me', 'A question I’ve forgotten, and a star that’s gone missing. …All right. I’ll stay.', '一个我忘掉的问题，一颗不见了的星星。……好吧，我留下来。');
    await s.chapter(1);
  },
  end: (g, whole) => {
    const s = g.s, first = !s.tale.opened; home(g);
    if (!first) return;
    if (whole) { s.tale.c1box ??= s.day; s.tale.c1notes ??= s.day; s.tale.c1drawer ??= s.day; }
    s.tale.scene_opening = s.day; s.min = 8 * 60; s.weather = 'sun';
  },
};
/** Through town with the teacher: past the shops, over the square, up to the school. People go about their day. */
async function tour(s: Stage, g: Game) {
  const w = s.w, p = w.pier(), stops: [number, number, T2 | null][] = [[3560, 3745, ['Shops along here. The bread’s best before nine, and the fish is best before {rosa} gets to it.', '这一排都是铺子。面包要赶在九点前买，鱼要赶在{rosa}前头买。']], [3352, 3640, null], [3290, 3480, null]];
  const lead = async (x: number, y: number) => { const a = p.near(x, y), b = p.near(x + 16, y + 10); const m = s.go('mira', a[0], a[1], 82); await s.wait(0.25); await Promise.all([m, s.go('me', b[0], b[1], 82)]); };
  await s.black(() => { const a = p.near(3500, 3770), b = p.near(3516, 3780); w.put(null, b[0], b[1], 'side', -1); const m = s.cast.get('mira')!; m.x = a[0]; m.y = a[1]; m.lv = w.level(a[0], a[1]); w.hour(10.1, 'sun'); s.eye = null; });
  s.caption(...fillT(stops[0][2]!), 4.4); await lead(3352, 3650);
  s.toward('mira', 'me'); await s.say('mira', 'This is the square. The clock stopped on the night of the storm. You get used to it being twenty past four.', '这儿是广场。钟楼在大风暴那天夜里停了，一直停在四点二十。看久了也就习惯了。');
  await lead(3282, 3462); s.toward('mira', 'me'); s.face('me', 'up'); await s.look(3278, 3352, 1.6);
  await s.say('mira', 'And that’s the academy. No bells, no rankings. Come in with a question and you can stay as long as it does.', '那就是学院了。不打铃，也不排名次。带着问题来，问题没想通，想待多久都行。', 1);
  await s.say('me', 'What if I don’t have a question?', '要是我没有问题想问呢？'); await s.emote('mira', '…', 1.1);
  await s.say('mira', 'Then you walk around until you do. The coach is this way.', '那就先到处走走，走着走着就有了。马车在这边，来。'); void g;
}
const fillT = (t: T2): T2 => t;
const boxAt = (g: CanvasRenderingContext2D, x: number, y: number) => { const f = parcelArt(); g.drawImage(f.c, x - f.ox, y - f.oy); };
const parcelArt = () => furn('parcelbox', 0);
SCENES.opening = opening;
/** Play a scene: the first time it changes the world; again, only what is seen. */
export { playScene, SCENES } from './play.ts';
