// Lantern night on the clock plaza: the last evening of the story, and the
// strings of paper lamps that stay up over the square ever after.
import type { State } from './sim.ts';
type T2 = [string, string];
/** The middle of the square (the fountain); people who came to watch look this way. */
export const SQUARE = { x: 3290, y: 3598 };
/** The evening itself: from five on the day it can be held, and till the end of that night. */
let held = false; /** the scene of that night keeps it going for as long as it lasts */
export const holdFair = (v: boolean) => { held = v; };
export const fairNight = (s: State) => held || s.min >= 17 * 60 && (s.tale.c6fair ? s.tale.c6fair === s.day : !!s.tale.c6works && !!s.tale.c6lark && !!s.tale.c6wen && !!s.tale.c6last && s.day > (s.tale.c5keeper || 0));
/** The lamps, once hung, are never taken down. */
export const strung = (s: State) => !!s.tale.c6fair || fairNight(s);
/** Dark, and everyone here. */
export const DARK = 20 * 60;
const E = (dx: number, dy: number) => `=${SQUARE.x + dx},${SQUARE.y + dy},w`;
// who stands where, in a loose ring; the old man steps down from the coach beside you
const STAND: Record<string, string> = {
  chen: E(38, -33), ada: E(56, -20), n02: E(74, -4), hale: E(66, 14), lys: E(88, 24), fen: E(48, 27), n03: E(62, 50), mei: E(-38, -33),
  wen: E(-34, -14), mira: E(-34, 10), lark: E(-46, 32), rosa: E(-8, 52), kit: E(-3, 27), n07: E(16, 30), toby: E(-24, 27), bao: E(-74, 46), n04: E(-96, 42),
  gard: E(-78, 20), cora: E(82, -14), iris: E(15, 58), pip: E(108, -6), sol: E(-14, -60), quill: E(-40, -72), dov: E(12, -76), june: E(112, 22), suli: E(86, 52), n08: E(34, -58),
};
const OLD = E(22, -31);
export const fairPost = (s: State, id: string): string | null => {
  if (!fairNight(s) || s.min > 25 * 60) return null;
  if (id === 'n18') return s.min >= DARK && !held ? OLD : null;
  return s.min >= 17.5 * 60 ? STAND[id] ?? null : null;
};
export const fairFolk = [...Object.keys(STAND), 'n18'];
/** What they say that night, whatever else is on their minds. */
const SAY: Record<string, T2> = {
  chen: ['Forty years I’ve had an argument ready. I got through one sentence.', '四十年了，我一直备着要跟她吵的话。结果只说了一句就说不下去了。'],
  ada: ['She asked if there was any breakfast left. At eight in the evening!', '她问我早饭还有没有剩的。这可是晚上八点！'],
  n02: ['I told her. I actually told her. My knees are still shaking.', '我跟她说了，我真的说出口了。腿到现在还是软的。'],
  hale: ['Don’t touch the hat. The hat has been approved.', '别碰我的帽子，这帽子是批准过的。'],
  lys: ['Seven. I’ve checked. I’m going to check again.', '七颗，我核对过了。再核对一遍。'],
  fen: ['The tide’s waiting tonight. First time I’ve seen it do that.', '今晚的潮水在等人，我还是头一回见。'],
  n03: ['I counted the lamps. I counted them again. Then I stopped counting.', '我把灯数了一遍，又数了一遍，后来就不数了。'],
  mei: ['I had a speech. It’s in my pocket. It can stay there.', '我准备了讲话稿，就在口袋里。让它待着吧。'],
  wen: ['Four times round, and it still drags. I may have misjudged her neck.', '绕了四圈还拖着地。我大概把她的脖子估长了。'],
  mira: ['You came off that ferry all by yourself, remember? Look at the place now.', '还记得吗？那天下船的只有你一个人。你看现在这儿。'],
  lark: ['No letters tonight. Everybody they could be from is standing here.', '今晚没有信要送。能写信的人都站在这儿了。'],
  rosa: ['Soup by the café, till it’s gone. That’s an order.', '咖啡馆那边有热汤，喝完为止。这是命令。'],
  kit: ['I’m allowed up until the lamps go out. They’re not going to go out.', '我可以玩到灯灭了再睡。灯今晚不会灭的。'],
  n07: ['We made eleven of those. The crooked ones are the good ones.', '那里头有十一盏是我们做的。歪的那几盏最好看。'],
  toby: ['Kit’s been eating since five. I’m just keeping count.', '小家伙从五点吃到现在。我就是负责记数的。'],
  bao: ['Free bread. Don’t tell my sister.', '面包随便拿。别告诉我妹妹。'],
  n04: ['My brother’s giving bread away. So I’m giving away fish.', '我哥在白送面包，那我就白送鱼。'],
  gard: ['Hear that? Sixty teeth. On the dot.', '听见没有？六十个齿，分秒不差。'],
  cora: ['I’ve run out of cups twice. It’s wonderful.', '杯子都不够用两回了，太好了。'],
  iris: ['Eight petals on every lamp. You noticed, didn’t you?', '每盏灯上都画了八片花瓣。你看出来了吧？'],
  pip: ['I baked for the whole island and burnt only one. Personal best.', '给全岛的人烤了面包，只烤焦一个，破了我的纪录。'],
  sol: ['I’m filing tonight under “Good”. It’s a new drawer.', '今晚要归进“好事”那一格。那个抽屉是新开的。'],
  quill: ['Someone should write this down. Oh. That’s me.', '该有人把今晚记下来。哦，那个人是我。'],
  dov: ['Not a cloud up there. Us miners notice.', '天上一片云都没有。我们下矿的人，格外留心这个。'],
  june: ['Hardly any wind. The sails stopped by themselves, as if to listen.', '几乎没有风。风车自己停了，好像也想听一听。'],
  suli: ['Those strings? Net cord and reef knots. They’ll hold for years.', '挂灯的绳子？渔网线，打的平结，能撑好多年。'],
  n08: ['I should be up at the telescope. The stars can wait one night.', '我本来该守着望远镜的。星星等一晚上不要紧。'],
  n18: ['I thought it would be louder. No… it’s just right.', '我还以为会更吵一些。不……这样正好。'],
};
export const fairSay = (s: State, id: string): T2 | null => (s.tale.c6fair && fairNight(s) ? SAY[id] ?? null : null);

// ---- the lamps -------------------------------------------------------
type P = [number, number];
/** From post to post, and up to the bell loft; `sag` is how far the cord hangs. */
const CORDS: [P, P, number][] = [
  [[3240, 3466], [3312, 3466], 11], [[3219, 3521], [3338, 3566], 17], [[3143, 3582], [3214, 3536], 13],
  [[3240, 3617], [3344, 3617], 15], [[3338, 3567], [3360, 3557], 3], [[3360, 3557], [3436, 3557], 5], [[3240, 3567], [3219, 3530], 4],
];
const PAPER = [['#e8683c', '#ffb070', '#a83c24'], ['#f0b038', '#ffe08c', '#b87820'], ['#f4e4b8', '#fff6dc', '#c8a870'], ['#48a090', '#9ce0cc', '#2c6860'], ['#d85870', '#ffa8b0', '#983048']];
type Bulb = { x: number; y: number; c: number };
const bulbs: Bulb[] = [], cords: P[][] = [];
for (const [a, b, sag] of CORDS) {
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]))), line: P[] = [];
  for (let i = 0; i <= n; i++) { const k = i / n; line.push([Math.round(a[0] + (b[0] - a[0]) * k), Math.round(a[1] + (b[1] - a[1]) * k + sag * 4 * k * (1 - k))]); }
  cords.push(line);
  const m = Math.max(1, Math.round(n / 13)); for (let i = 0; i < m; i++) { const p = line[Math.round(((i + 0.5) / m) * n)]; bulbs.push({ x: p[0], y: p[1], c: bulbs.length % PAPER.length }); }
}
/** Pools on the paving below the cords, for the light map: a few wide ones, so that the square is lit and not spotted. */
export const FAIR_POOLS: [number, number, number, 'lamp'][] = [[3276, 3506, 58, 'lamp'], [3262, 3574, 70, 'lamp'], [3318, 3590, 74, 'lamp'], [3180, 3608, 52, 'lamp'], [3292, 3640, 78, 'lamp'], [3398, 3594, 54, 'lamp'], [3219, 3534, 30, 'lamp']];
let halo: HTMLCanvasElement | null = null;
const haloOf = () => {
  if (halo) return halo;
  const R = 15; halo = document.createElement('canvas'); halo.width = halo.height = R * 2; const g = halo.getContext('2d')!;
  for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) { const d = Math.hypot(x - R + 0.5, y - R + 0.5) / R; if (d >= 1) continue; const a = Math.floor((1 - d) * (1 - d) * 7 + ((x + y * 2) % 4) / 4) / 7; if (a > 0) { g.fillStyle = `rgba(255,170,84,${(a * 0.62).toFixed(3)})`; g.fillRect(x, y, 1, 1); } }
  return halo;
};
const glow = (c: CanvasRenderingContext2D, x: number, y: number, a: number) => { c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.drawImage(haloOf(), x - 15, y - 15); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; };
const lantern = (c: CanvasRenderingContext2D, x: number, y: number, k: number, up: number) => {
  const [body, hi, lo] = PAPER[k];
  c.fillStyle = '#3a2418'; c.fillRect(x, y, 1, 2); c.fillRect(x - 1, y + 2, 3, 1); c.fillRect(x - 1, y + 9, 3, 1); c.fillRect(x, y + 10, 1, 2);
  c.fillStyle = lo; c.fillRect(x - 3, y + 4, 7, 4); c.fillRect(x - 2, y + 3, 5, 6);
  c.fillStyle = body; c.fillRect(x - 2, y + 4, 5, 4); c.fillRect(x - 1, y + 3, 3, 6);
  c.fillStyle = up > 0.3 ? '#fff2c0' : hi; c.fillRect(x - 1, y + 4, up > 0.3 ? 3 : 2, 3);
};
/** Over the graded picture, so that the paper keeps its colour at night. `up`: how far lamps are lit. */
export function drawFair(c: CanvasRenderingContext2D, s: State, up: number, clock: number, calm: boolean, x0: number, y0: number, w: number, h: number, folk: { id: string; room: string | null; x: number; y: number }[]) {
  if (!strung(s) || x0 > 3520 || x0 + w < 3060 || y0 > 3760 || y0 + h < 3160) return;
  const lit = Math.max(0, Math.min(1, up * 1.3)), shade = 1 - up * 0.45, sway = (x: number) => (calm ? 0 : Math.round(Math.sin(clock * 0.9 + x * 0.05) * 0.8));
  c.fillStyle = `rgb(${Math.round(70 * shade)},${Math.round(46 * shade)},${Math.round(34 * shade)})`;
  for (const l of cords) for (const p of l) c.fillRect(p[0], p[1], 1, 1);
  const own = fairNight(s);
  if (lit > 0.05) {
    for (const b of bulbs) glow(c, b.x + sway(b.x), b.y + 6, lit * (0.8 + (calm ? 0 : 0.1 * Math.sin(clock * 5 + b.x))));
    glow(c, 3219, 3530, lit);
  }
  for (const b of bulbs) lantern(c, b.x + sway(b.x), b.y, b.c, lit);
  if (own) {
    // little lights set on the water of the fountain
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + (calm ? 0 : clock * 0.05), x = Math.round(SQUARE.x + Math.cos(a) * 15), y = Math.round(SQUARE.y + 1 + Math.sin(a) * 6); if (y < SQUARE.y - 2 && Math.abs(x - SQUARE.x) < 7) continue; if (lit > 0.05) { c.save(); c.globalAlpha = 1; glow(c, x, y, lit * 0.5); c.restore(); } c.fillStyle = PAPER[i % 5][0]; c.fillRect(x - 1, y, 3, 1); c.fillStyle = '#fff2c0'; c.fillRect(x, y - 1, 1, 1); }
    // and one on the captain's hat
    const cap = folk.find((p) => p.id === 'hale' && p.room === null); if (cap && lit > 0.05) { const x = Math.round(cap.x), y = Math.round(cap.y) - 47; lantern(c, x, y, 1, lit); glow(c, x, y + 6, lit * 0.9); }
    // once it is dark they are let go, one after another
    if (s.min >= DARK && s.tale.c6fair) for (let i = 0; i < 13; i++) {
      const u = ((calm ? 0.35 : clock * 0.022) + i / 13 + (i * 0.37 % 1) * 0.05) % 1, x = Math.round(SQUARE.x + ((i * 53) % 150) - 75 + Math.sin(u * 7 + i) * 10 + u * 34), y = Math.round(SQUARE.y - 20 + ((i * 29) % 50) - u * 330), a = Math.min(1, u * 9, (1 - u) * 5);
      glow(c, x, y + 2, a * 0.95); c.globalAlpha = a; c.fillStyle = '#c8602c'; c.fillRect(x - 3, y - 3, 7, 7); c.fillStyle = '#f49a48'; c.fillRect(x - 2, y - 4, 5, 8); c.fillStyle = '#ffe9a8'; c.fillRect(x - 1, y + 1, 3, 2); c.fillStyle = '#7a3018'; c.fillRect(x - 2, y + 4, 5, 1); c.globalAlpha = 1;
    }
  }
}
