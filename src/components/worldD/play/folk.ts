// The islanders (rounds 9 and 11): town.ts says where each one is at each
// hour; here they walk there along the real roads, in and out of the doors,
// and say what they have to say. They belong to the local trial.
import { newsFrom } from './news.ts';
import { SQUARE, fairSay } from './fair.ts';
import { personArt, PERSON_O, type Face } from './people.ts';
import { ROOMS, roomOf } from './rooms.ts';
import { mind } from './favours.ts';
import { NEAR, hello, invite } from './chat16.ts';
import type { Room } from './room.ts';
import { LIFE, SEATS, dayOf, groundOf, stopAt } from './town.ts';
import { LIKES14, WORDS14 } from './cast14.ts';
import routes from '../assets/routes.json';
import { WHO } from './who.ts';
import * as S from './sim.ts';
import { ITEMS, CROP_RULES } from './items.ts';
import type { Game, Talk } from './game.ts';
type T2 = [string, string];
/** Someone's place on a seat: where they are, how high they are drawn, and the floor beside it. */
type Seat = { key: string; x: number; y: number; lift: number; face: Face; dir: 1 | -1; fx: number; fy: number };
/** Homes and the like, where the one who lives there sits down too; elsewhere only visitors and pupils do. */
const AT_HOME = /^(H0[1246-9]|H10|N0|V0|F07|M0|I06|S1[1-6]|W04)/, PUPILS = new Set(['toby', 'ivy', 'kit', 'wen']);
type Pt = [number, number, number];
const ROUTES = routes as unknown as Record<string, number[]>;
const pointsOf = (a: string, b: string): Pt[] => {
  const x = groundOf(a), y = groundOf(b), f = ROUTES[x + '>' + y], r = f ?? ROUTES[y + '>' + x], out: Pt[] = [];
  for (let i = 0; r && i < r.length; i += 3) out.push([r[i], r[i + 1], r[i + 2]]);
  return f ? out : out.reverse();
};
/** One stretch of a walk: in a room, or (null) out of doors. */
type Stretch = { room: string | null; pts: Pt[] };
export type Folk = { id: string; /** led by the guide, not by the clock */ lead?: boolean; /** in a room not looked into yet */ far?: boolean; room: string | null; x: number; y: number; lv: number; hx: number; hy: number; face: Face; dir: 1 | -1; step: number; dist: number; t: number; tx: number; ty: number; at: string | null; seat: boolean; alpha: number; on?: Seat | null; want?: string; busy?: number; stay: number; wait: number; trip: Stretch[] | null; leg: number };
const rnd = Math.random, PACE = 34;
/** A walk across a room's floor, 4 px at a time (breadth first). */
function across(r: Room, x0: number, y0: number, x1: number, y1: number): Pt[] {
  const G = 4, w = Math.ceil(r.w / G), h = Math.ceil(r.h / G), from = new Int32Array(w * h).fill(-1), cell = (x: number, y: number) => Math.floor(y / G) * w + Math.floor(x / G);
  const a = cell(x0, y0), b = cell(x1, y1), q = [a]; from[a] = a;
  let best = a, bd = 1e9;
  for (let i = 0; i < q.length; i++) {
    const c = q[i], cx = c % w, cy = (c / w) | 0, d = Math.hypot(cx - (b % w), cy - ((b / w) | 0));
    if (d < bd) { bd = d; best = c; }
    if (c === b) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const X = cx + dx, Y = cy + dy, n = Y * w + X; if (X < 0 || Y < 0 || X >= w || Y >= h || from[n] >= 0 || !r.feet(X * G + 2, Y * G + 2, 3)) continue; from[n] = c; q.push(n); }
  }
  const out: Pt[] = []; for (let c = best; c !== a; c = from[c]) out.unshift([(c % w) * G + 2, ((c / w) | 0) * G + 2, 0]);
  return [[x0, y0, 0], ...out, [x1, y1, 0]];
}
export class People {
  all: Folk[];
  private day = -1; private inside: string | null = null;
  constructor(readonly ground: (at: string) => { x: number; y: number; level: number } | null) {
    this.all = Object.keys(LIFE).map((id) => ({ id, room: 'home', x: 0, y: 0, lv: 0, hx: 0, hy: 0, face: 'down', dir: 1, step: -1, dist: 0, t: 1 + rnd() * 4, tx: 0, ty: 0, at: null, seat: false, alpha: 1, stay: 0, wait: 0, trip: null, leg: 0 }));
  }
  /** Where in a room this person belongs: their own post, or a visitor's place. */
  private post(id: string, at: string): { x: number; y: number; face: Face; dir: 1 | -1 } {
    const [r, n] = at.split('#'), q = n === undefined ? ROOMS[r]?.people?.find((z) => z.who === id) : null, v = SEATS[r]?.[+(n ?? 0)] ?? null;
    return q ? { x: q.x, y: q.y, face: q.face ?? 'down', dir: q.dir ?? 1 } : v ? { x: v[0], y: v[1], face: v[2], dir: v[3] ?? 1 } : { x: ROOMS[r].door.x, y: ROOMS[r].door.y - 20, face: 'up', dir: 1 };
  }
  /** A free seat near their place in the room. */
  private seat(p: Folk, at: string, q: { x: number; y: number; face: Face; dir: 1 | -1 }, r: Room): Seat | null {
    const [id, n] = at.split('#');
    if (n === undefined && !AT_HOME.test(id) && !PUPILS.has(p.id)) return null;
    let best: Seat | null = null, bd = 48;
    for (const it of r.items) {
      const v = it.v % 4, k = it.kind;
      const [dx, dy, lift, face, dir]: [number[], number, number, Face, 1 | -1] | [null, 0, 0, 'down', 1] = k === 'chair' ? [[0], v === 1 ? -0.3 : 0.3, v === 1 ? 8 : 2, v === 0 ? 'down' : v === 1 ? 'up' : 'side', v === 3 ? -1 : 1]
        : k === 'armchair' ? [[0], 0.3, 3, 'down', 1] : k === 'sofa' ? [[-10, 10], 0.3, 3, 'down', 1] : k === 'stool' ? [[0], 0.3, 1, q.face, q.dir] : k === 'pewrow' ? [[-24, 0, 24], -0.3, 6, 'up', 1] : [null, 0, 0, 'down', 1];
      if (!dx) continue;
      for (const a of dx) {
        const x = it.x + a, y = it.y + dy, d = Math.hypot(x - q.x, y - q.y), key = id + ':' + Math.round(x) + ',' + Math.round(y);
        if (d >= bd || this.all.some((o) => o !== p && (o.on?.key ?? o.want) === key)) continue;
        let f: [number, number] | null = null, fd = 1e9;
        for (let j = -28; j <= 28; j += 4) for (let i = -28; i <= 28; i += 4) { const e = Math.hypot(i, j); if (e < fd && r.feet(x + i, y + j, 3)) { fd = e; f = [x + i, y + j]; } }
        if (f) { bd = d; best = { key, x, y, lift, face, dir, fx: f[0], fy: f[1] }; }
      }
    }
    return best;
  }
  /** Be there already. */
  private settle(p: Folk, at: string, offset: (id: string) => [number, number]) {
    p.at = at; p.trip = null; p.step = -1; p.wait = 0; p.on = null; p.want = undefined; p.busy = 0; p.far = false;
    if (at[0] === '~') { p.room = 'home'; return; }
    if (at[0] === '@' || at[0] === '=') { const q = this.ground(at); if (!q) { p.room = 'home'; return; } p.room = null; p.x = p.hx = p.tx = q.x; p.y = p.hy = p.ty = q.y; p.lv = q.level; p.seat = false; return; }
    const r = at.split('#')[0];
    // in a room nobody is looking into: which chair they have is worked out when somebody does
    if (r !== this.inside) { const q = this.post(p.id, at); p.room = r; p.x = p.hx = p.tx = q.x; p.y = p.hy = p.ty = q.y; p.seat = true; p.far = true; return; }
    const o = offset(r), q = this.post(p.id, at); p.room = r; p.x = p.hx = p.tx = q.x + o[0]; p.y = p.hy = p.ty = q.y + o[1]; p.face = q.face; p.dir = q.dir; p.seat = true;
    const room = roomOf(r), on = room ? this.seat(p, at, { ...q, x: p.x, y: p.y }, room) : null;
    if (on) { p.on = on; p.x = p.hx = p.tx = on.x; p.y = p.hy = p.ty = on.y; p.face = on.face; p.dir = on.dir; }
  }
  /** Set out for the next place: to the door, along the road, in at the other door. */
  private leave(p: Folk, at: string, inside: string | null) {
    const from = p.at!, trip: Stretch[] = [], r0 = from[0] === '~' ? null : from.split('#')[0], r1 = at[0] === '~' ? null : at.split('#')[0];
    if (p.room && p.room !== 'home' && p.room === inside) { const r = roomOf(p.room)!, f = p.on; trip.push({ room: p.room, pts: [...(f ? [[p.x, p.y, 0] as Pt] : []), ...across(r, f ? f.fx : p.x, f ? f.fy : p.y, r.exit.x, r.exit.y - 6)] }); }
    p.on = null; p.want = undefined; p.busy = 0;
    const out = pointsOf(from, at);
    if (p.room === null) out.unshift([p.x, p.y, p.lv]);
    if (out.length && !(r0 && r0 === r1)) trip.push({ room: null, pts: out });
    if (r1 && r1 === inside && at[0] !== '@' && at[0] !== '=') { const r = roomOf(r1)!, q = this.post(p.id, at), x = q.x + r.ox, y = q.y + r.oy, f = this.seat(p, at, { ...q, x, y }, r); p.want = f?.key; trip.push({ room: r1, pts: f ? [...across(r, r.spawn.x, r.spawn.y, f.fx, f.fy), [f.x, f.y, 0]] : across(r, r.spawn.x, r.spawn.y, x, y) }); }
    p.at = at; p.trip = trip; p.leg = 0; p.seat = false; p.wait = 0;
    if (trip[0]) { p.room = trip[0].room; [p.x, p.y, p.lv] = trip[0].pts[0]; }
  }
  /** Move along the walk by so many pixels. True: arrived. */
  private go(p: Folk, d: number): boolean {
    const t = p.trip!;
    while (t.length) {
      const s = t[0], n = s.pts[p.leg + 1];
      if (!n) { t.shift(); p.leg = 0; if (t[0]) { p.room = t[0].room; [p.x, p.y, p.lv] = t[0].pts[0]; } continue; }
      const dx = n[0] - p.x, dy = n[1] - p.y, l = Math.hypot(dx, dy);
      if (l > 0.5) { p.face = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'up' : 'down') : 'side'; if (Math.abs(dx) > 1) p.dir = dx > 0 ? 1 : -1; }
      if (l > d) { p.x += (dx / l) * d; p.y += (dy / l) * d; p.dist += d; return false; }
      p.x = n[0]; p.y = n[1]; p.lv = n[2]; p.dist += l; d -= l; p.leg++;
    }
    return true;
  }
  /** A slow turn about the place while there is nothing to do. */
  private idle(p: Folk, dt: number, ok: (x: number, y: number) => number, rx: number, ry: number) {
    const dx = p.tx - p.x, dy = p.ty - p.y, l = Math.hypot(dx, dy);
    if (l > 1.5) {
      const v = Math.min(l, 26 * dt), nx = p.x + (dx / l) * v, ny = p.y + (dy / l) * v, lv = ok(nx, ny);
      if (lv < 0) { p.tx = p.x; p.ty = p.y; p.step = -1; return; }
      p.x = nx; p.y = ny; p.lv = lv; p.dist += v; p.step = Math.floor(p.dist / 2.6) % 8;
      p.face = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'up' : 'down') : 'side'; if (Math.abs(dx) > 1) p.dir = dx > 0 ? 1 : -1; return;
    }
    p.step = -1;
    // at their own post they get on with the work, and look up now and then
    if (p.busy) { p.busy = Math.max(0, p.busy - dt); if (p.busy) return; p.t = 2 + rnd() * 4; }
    // two people never rest on one spot: the later one steps aside
    const o = this.all.find((q) => q !== p && q.room === p.room && !q.seat && !q.trip && q.id < p.id && Math.hypot(q.x - p.x, (q.y - p.y) * 1.4) < 13);
    if (o) { const s = p.x === o.x ? (p.id.length % 2 ? 1 : -1) : Math.sign(p.x - o.x); for (const [u, w] of [[18 * s, 2], [-18 * s, 2], [6 * s, 15], [6 * s, -15]]) if (ok(o.x + u, o.y + w) >= 0) { p.tx = o.x + u; p.ty = o.y + w; break; } }
    if ((p.t -= dt) < 0) { p.t = 3 + rnd() * 7; if (p.seat && p.room && !p.at?.includes('#') && rnd() < 0.55) { const q = this.post(p.id, p.at!); if (Math.hypot(p.x - p.hx, p.y - p.hy) < 6) { p.face = q.face; p.dir = q.dir; p.busy = 4 + rnd() * 5; } else { p.tx = p.hx; p.ty = p.hy; p.t = 0.5; } } else if (rnd() < 0.4) { p.face = (['down', 'side', 'down'] as Face[])[Math.floor(rnd() * 3)]; p.dir = rnd() < 0.5 ? 1 : -1; } else { p.tx = p.hx + (rnd() - 0.5) * rx; p.ty = p.hy + (rnd() - 0.5) * ry; } }
  }
  step(dt: number, now: { day: number; min: number; rain: boolean }, room: string | null, me: { x: number; y: number }, offset: (id: string) => [number, number], walk: (x: number, y: number, lv: number) => number, bout?: (id: string, min: number) => string | null) {
    const fresh = now.day !== this.day; this.day = now.day; this.inside = room;
    if (room) for (const p of this.all) if (p.far && p.room === room && !p.trip) this.settle(p, p.at!, offset);
    for (const p of this.all) {
      if (p.lead) continue;
      const list = dayOf(p.id, now.day, now.rain), s = list[stopAt(list, now.min)], at = bout?.(p.id, now.min) ?? s[1];
      if (fresh || p.at === null) {
        // a new morning, or a game just loaded: still under way if the walk is long enough
        const i = stopAt(list, now.min), was = i ? list[i - 1][1] : null;
        this.settle(p, at, offset);
        if (was && at === s[1] && was !== at) { const far = (now.min - s[0] * 60) * PACE * 0.7; p.at = was; if (was[0] === '~') p.room = 'home'; this.leave(p, at, null); if (!p.trip!.length || this.go(p, far)) this.settle(p, at, offset); }
      } else if (at !== p.at) {
        const seen = p.room === room && Math.abs(p.x - me.x) < 340 && Math.abs(p.y - me.y) < 210;
        if (p.trip && seen) { if (this.go(p, PACE * dt)) this.settle(p, p.at, offset); p.step = Math.floor(p.dist / 2.6) % 8; continue; }
        if (p.trip || (!seen && now.min - s[0] * 60 > 120)) this.settle(p, at, offset); else this.leave(p, at, room);
      }
      if (p.trip) {
        if (p.stay > 0) { p.stay -= dt; p.step = -1; this.look(p, me); continue; }
        // two people going the same way walk one behind the other
        if (this.all.some((q) => q.id < p.id && q.trip && !q.stay && !q.wait && q.room === p.room && Math.hypot(q.x - p.x, (q.y - p.y) * 1.3) < 15)) { p.step = -1; continue; }
        // someone in the way: stop, look, and after a moment walk round them
        const s0 = p.trip[0], n = s0?.pts[p.leg + 1];
        if (n && p.room === room && p.wait < 1.4) { const dx = me.x - p.x, dy = me.y - p.y, d = Math.hypot(dx, dy); if (d < 15 && dx * (n[0] - p.x) + dy * (n[1] - p.y) > 0) { p.wait += dt; p.step = -1; continue; } }
        if (this.go(p, PACE * dt)) { const x = p.x, y = p.y, on = p.room, lv = p.lv; this.settle(p, p.at!, offset); if (p.room === null && on === null) { p.x = x; p.y = y; p.lv = lv; } p.wait = 0; } else p.step = Math.floor(p.dist / 2.6) % 8;
        continue;
      }
      if (p.room !== room) continue;
      if (p.stay > 0) { p.stay -= dt; p.step = -1; continue; }
      if (p.on) { p.step = -1; continue; }
      if (Math.hypot(me.x - p.x, me.y - p.y) < 26) { p.step = -1; this.look(p, me); continue; }
      if (p.at?.endsWith(',w')) { p.step = -1; const dx = SQUARE.x - p.x, dy = SQUARE.y - p.y; p.face = Math.abs(dx) > Math.abs(dy) * 0.9 ? 'side' : dy < 0 ? 'up' : 'down'; if (p.face === 'side') p.dir = dx > 0 ? 1 : -1; continue; } // come to watch
      if (p.room === null) this.idle(p, dt, (x, y) => walk(x, y, p.lv), 64, 30);
      else { const r = roomOf(p.room); if (r) this.idle(p, dt, (x, y) => (r.feet(x, y, 4) ? 0 : -1), 44, 10); }
    }
  }
  look(p: Folk, me: { x: number; y: number }) { if (p.on) return; p.busy = 0; const dx = me.x - p.x, dy = me.y - p.y; p.face = Math.abs(dy) > Math.abs(dx) * 0.9 ? (dy < 0 ? 'up' : 'down') : 'side'; p.dir = dx > 0 ? 1 : -1; }
  near(room: string | null, x: number, y: number, r = 26) { let b: Folk | null = null, bd = r; for (const p of this.all) if (p.room === room && p.alpha > 0.6) { const d = Math.hypot(p.x - x, (p.y - y) * 0.9); if (d < bd) { bd = d; b = p; } } return b; }
  draw(g: CanvasRenderingContext2D, p: Folk, clock: number) {
    const bl = (clock + p.hx) % 4.1 < 0.13, a = personArt(p.id, p.face, p.step, bl, p.on ? 'sit' : p.busy && p.step < 0 ? 'w' + (Math.floor(clock * 5) % 4) : '');
    g.save(); if (p.on) { g.translate(0, -p.on.lift); } else { g.globalAlpha = 0.3 * p.alpha; g.fillStyle = '#10241a'; g.fillRect(Math.round(p.x) - 6, Math.round(p.y) - 1, 13, 3); g.fillRect(Math.round(p.x) - 4, Math.round(p.y) - 2, 9, 5); }
    g.globalAlpha = p.alpha; g.translate(Math.round(p.x), Math.round(p.y)); if (p.face === 'side' && p.dir < 0) g.scale(-1, 1);
    g.drawImage(a, -PERSON_O[0], -PERSON_O[1]); g.restore();
  }
}
// ---------------------------------------------------------------- words
const W: Record<string, T2[]> = {
  chen: [['The solid in the hall turns once every eight seconds. Twenty faces, twelve corners, thirty edges. Count them if you doubt me.', '大厅里那个多面体八秒转一圈。二十个面、十二个顶点、三十条棱，不信你数数。'], ['A wrong answer is worth more than a lucky one. It tells you where to dig.', '答错一道题，比蒙对一道值钱。它告诉你该往哪儿挖。'], ['Your fields are laid out in square tiles? Good. Think in tiles and areas come for free.', '你的地是一格一格开的吧？那面积就不用算，数格子就行。']],
  mira: [['Three problems a day is plenty. The morning after, you’ll still have them.', '一天三道题就够了。第二天早上还记得，才算是你的。'], ['Draw it first. Half my students get unstuck before they write an equation.', '先画图。我一半的学生还没列式子就想通了。'], ['Logarithms are just exponents asked backward.', '对数嘛，就是把指数倒过来问。']],
  lin: [['The notebook on the long table keeps every problem you missed. Go back and redo them; they pay double.', '长桌上那本错题本会记下你做错的每道题。回来重做，学习星翻倍。'], ['Quiet please. The atlas is asleep. …I mean, being repaired.', '小声点，那本地图册在睡觉……我是说，在修。'], ['Someone keeps returning the star charts with tea stains on them. I suspect the captain.', '总有人还星图的时候带着茶渍。我怀疑是船长。']],
  bao: [['Seeds change with the season. Read the label before you spend.', '种子按季节来，买之前先看看标签。'], ['If you grow too much of one thing, sell half and eat half. My father’s economics.', '一样东西种多了，卖一半吃一半。我爹的经济学。'], ['The shipping box pays the same as I do, but I give you conversation.', '出售箱给的价和我一样，不过我还陪你聊天。']],
  rosa: [['Pumpkin soup wants an ugly pumpkin. The pretty ones are all water.', '南瓜汤要用丑南瓜，好看的全是水。'], ['Bring me a cabbage someday and I’ll show you a trick with lemon.', '哪天带颗卷心菜来，我教你用柠檬提味。'], ['Eat before you go down the mine. I mean it.', '下矿洞之前先吃饭。我认真的。']],
  gard: [['Five ore and a lump of coal make one bar. The ratio never changes, only the line does.', '五块矿石加一块煤，出一块锭。比例从来不变，变的只有排队的人。'], ['Below the fourth level the rock turns blue. That’s iron.', '第四层往下，石头发蓝，那就是铁。'], ['A sprinkler is only a bar with holes in the right places.', '洒水器嘛，就是在对的地方打了孔的铜锭。']],
  ada: [['Rooms upstairs look at the sea. Rooms downstairs look at {hale}’s boots.', '楼上的房间看海，楼下的房间看{hale}的靴子。'], ['Rain tomorrow? My knee says so. The knee’s been right eleven times out of fourteen.', '明天下雨？我膝盖说的。十四回里准了十一回。']],
  hale: [['The ferries are free until the paint dries. It hasn’t dried in nine years.', '油漆干之前渡船都免费。九年了，还没干。'], ['Turtle Isle first. Everyone cries there, it’s the turtles’ eyes.', '先去龟岛。每个人都在那儿掉眼泪，都怪海龟的眼神。'], ['The tide comes and goes like a cosine. I keep the table on the wall.', '潮水一起一落，就是条余弦曲线。表贴在墙上。']],
  nan: [['Watch the float, not the fish.', '盯浮漂，别盯鱼。'], ['Trout like the quick water by the mill. Snapper only from the pier.', '鳟鱼喜欢水磨坊边的急流，红鲷只在码头外头。']],
  wen: [['You walk like your grandfather. He also forgot to water on Tuesdays.', '你走路像你爷爷。他也总在周二忘了浇水。'], ['Leave one corner of the field to the flowers. The bees do the math.', '地里留一角种花，账让蜜蜂去算。'], ['I knitted this from your sheep. Don’t tell them.', '这是用你家羊的毛织的。别告诉它们。']],
  toby: [['I got four out of five! The fifth one was a trap.', '我五道对了四道！第五道是陷阱。'], ['If you hop on every third flagstone you reach the clock in exactly eleven hops.', '每隔三块石板跳一下，正好十一跳到钟楼。']],
  ivy: [['The icosahedron is my favourite. Don’t tell the cube.', '我最喜欢二十面体。别告诉立方体。'], ['{mira} draws a perfect circle without looking. I counted.', '{mira}不看黑板也能画出正圆。我数过。']],
  dov: [['Lamp, pick, lunch. In that order.', '灯、镐子、午饭。按这个顺序。'], ['There are doors down there with problems carved in them. I go around. You could go through.', '下面有些石门刻着题。我绕着走，你可以直接过。'], ['Carts run downhill by themselves. It’s the uphill that costs lunch.', '矿车下坡自己跑，上坡费的是午饭。']],
  fern: [['The old tree lost a branch in the storm. It has nine hundred more.', '老树在暴风雨里断了根枝。它还有九百根。'], ['Mushrooms after rain, berries after sun.', '雨后看蘑菇，晴天找浆果。'], ['Walk slowly in the jungle. Everything there’s watching politely.', '在雨林里走慢点，里头的家伙都在很有礼貌地看着你。']],
  pip: [['First loaves are out at six. I’ve been awake since something with a two in it.', '第一炉六点出。我从两点多就醒着了。'], ['Double the flour, double the water, not double the salt. Learned that one the hard way.', '面粉翻倍、水翻倍，盐不能翻倍。这是交过学费的。']],
  iris: [['Tulips in spring, sunflowers in summer. In winter I sell patience.', '春天郁金香，夏天向日葵。冬天我卖耐心。'], ['Sunflower seeds sit in two spirals, 34 one way and 55 the other. Look closely next time.', '向日葵籽排成两组螺线，一边 34 条，一边 55 条。下次凑近看。']],
  mei: [['The island used to be busier. I’d like to see the lamps lit on every street again.', '岛上以前热闹得多。我想看到每条街的灯都重新亮起来。'], ['Three families moved out past the west wall this year. They wanted gardens; I wanted them to have room.', '今年有三户搬到了西墙外头。他们想要院子，我也想让大家住得宽敞些。'], ['No hurry. The island has waited forty years, it can wait for lunch.', '不急。这座岛等了四十年，再等一顿午饭也没关系。']],
  sol: [['I file things by date, then by color, then by how much trouble they caused.', '我归档先按日期，再按颜色，最后按惹过多大麻烦。'], ['The town map on the wall is right to within one pace. I walked it.', '墙上那张镇图误差不超过一步，是我亲自走出来的。']],
  cora: [['There’s always a problem on the coaster. Nobody has to solve it. Everyone does.', '杯垫上总印着一道题。没人非得做，可大家都做了。'], ['The piano is out of tune on exactly one key. Find it and I’ll be impressed.', '那架钢琴只有一个键走音。你要是找出来，我服你。']],
  quill: [['An empty case is an invitation, not a failure.', '空着的展柜是邀请，不是失败。'], ['This shell grew by the same ratio every turn. It never studied, and it never got it wrong.', '这枚贝壳每转一圈都按同样的比例长大。它没学过，也从没算错。']],
  xu: [['Sleep, water, a walk. I could close the clinic if people listened.', '睡觉、喝水、散步。大家要是听劝，我这诊所都能关门了。'], ['Being stuck on a problem isn’t an illness. Come back to it after tea.', '卡在一道题上不是病。喝杯茶再回去看。']],
  kit: [['I’m counting all the cats. I keep getting a different number.', '我在数岛上的猫，每次数出来都不一样。'], ['The big old tree by the library has a hole in it. I fit. Barely.', '图书馆旁边那棵大树有个树洞，我刚刚好能钻进去。']],
  lark: [['I moved west of the wall. My route is longer, but the mornings are better.', '我搬到墙西边去了。送信的路远了点，早晨却好看多了。'], ['Every street once, no street twice. It took me a year to find that route.', '每条街走一遍，一条都不重复。这条路线我找了一年。']],
  bram: [['Measure twice, cut once. Then measure the piece you cut wrong.', '量两次，锯一次。然后再量量锯错的那块。'], ['A roof is two triangles having an argument.', '屋顶嘛，就是两个三角形在较劲。']],
  tang: [['They choose you, you know. You only think you did the choosing.', '其实是它们挑的你。你只是以为自己在挑。'], ['No bed is too good for a dog who waited all day.', '等了你一整天的狗，睡多好的窝都不过分。']],
  mok: [['Fresh this morning. Ask the gulls, they tried to buy it first.', '今早刚到的。不信问海鸥，它们想抢先下手。'], ['I weigh everything twice, once for me and once for you.', '我什么都称两遍，一遍给我自己，一遍给你。']],
  fen: [['The sea isn’t cruel. It simply doesn’t take notes.', '海不残忍，它只是从来不记事。'], ['Two boats, one tide. We shared, and nobody was late.', '两条船，一趟潮。大家匀着用，谁也没耽误。']],
  suli: [['Count the holes, not the knots. It’s quicker, and sadder.', '数洞，别数结。更快，也更叫人难过。'], ['This one is called a reef knot. Undo it with one pull.', '这个叫平结，一拉就开。']],
  otto: [['The west slope gets the sun an hour later. My chickens have adjusted.', '西坡的太阳晚一个钟头。我家的鸡已经习惯了。'], ['Plant what you like. The ground doesn’t keep score.', '想种什么就种什么，地又不给你打分。']],
  june: [['Twelve turns a minute in a good wind. I count them to fall asleep.', '风好的时候一分钟转十二圈。我睡不着就数它。'], ['Stand under the sails and you can feel the whole hill humming.', '站到风车叶子下面，能感觉整座山坡都在嗡嗡响。']],
  milo: [['Big wheel turns once, small wheel turns five times. That’s the whole secret.', '大轮转一圈，小轮转五圈。秘诀就这么多。'], ['I’ve flour in my ears. It’s quite peaceful.', '我耳朵里都是面粉，倒也清静。']],
  lys: [['The light goes around every nine seconds. Ships know us by that number.', '灯每九秒转一圈。船就靠这个数认出我们。'], ['From up here the whole island fits behind my thumb.', '从这上头看，伸出拇指就能挡住整座岛。']],
};
// small talk about the hour and the weather: a pool each, dealt out so that neighbours never say the same thing on the same day
const RAIN: T2[] = [
  ['I like the sound of it on the roof.', '我喜欢雨打在屋顶上的声音。'],
  ['Wet boots by nine. I’m calling that a record.', '还不到九点鞋就湿透了，算是破纪录了。'],
  ['Look at the paving when it’s wet. The whole street turns into a mirror.', '你看石板路，一湿就跟镜子似的，整条街都照在里头。'],
  ['No watering today. That’s the sky doing your chores.', '今天不用浇水，老天替你干了。'],
  ['I left a window open. I’m not going to think about it.', '我有扇窗忘了关。算了，不想它。'],
  ['Snails everywhere this morning. Mind where you put your feet.', '早上满地都是蜗牛，走路看着点脚下。'],
  ['It always sounds heavier indoors than it is.', '在屋里听，总觉得比外头下得大。'],
  ['Good day for soup, bad day for laundry.', '适合煮汤，不适合晒衣服。'],
  ['The frogs have opinions about this weather. Listen.', '青蛙对这天气很有意见，你听。'],
  ['Forgot my umbrella. Again. I own three.', '伞又忘带了。我有三把伞。'],
  ['It’ll blow over by evening. Or it won’t. That’s island weather for you.', '傍晚前会停，也可能不停。岛上的天就这样。'],
  ['Everything smells of leaves. I wish I could keep it in a jar.', '到处都是树叶的味道，真想装一罐留着。'],
  ['If you run, you get just as wet. I’ve tested it.', '跑着走也是一样湿，我试过。'],
  ['Children in every puddle. I’d join them, but people know me.', '每个水坑里都有孩子在踩。我也想去，可是大家都认识我。'],
];
const COLD: T2[] = [
  ['Nothing grows out there now. The greenhouse doesn’t know it’s winter, though.', '外头现在什么也长不了。不过温室可不知道现在是冬天。'],
  ['My nose went numb between the door and the gate.', '从屋门走到院门，鼻子就冻木了。'],
  ['Fresh snow. You can read who went where before breakfast.', '新下的雪，谁一大早去了哪儿，看脚印就知道。'],
  ['Two pairs of socks. No shame in it.', '我穿了两双袜子，这没什么丢人的。'],
  ['The whole island goes quiet when it snows, doesn’t it?', '一下雪，整座岛都静下来了，是吧？'],
  ['Somebody put a scarf on the well. I won’t ask.', '有人给水井围了条围巾，我就不问是谁了。'],
  ['Come in and warm your hands if you’re passing.', '路过就进来暖暖手。'],
  ['Short days, long suppers. Winter’s a fair trade.', '白天短了，晚饭吃得久了，冬天也不亏。'],
];
const LATE: T2[] = [
  ['Late already. The stars are out, at least.', '不早了，不过星星倒是都出来了。'],
  ['Still up? So am I, evidently.', '还没睡？看来我也没睡。'],
  ['Watch the steps by the wall. The lamp there flickers.', '墙边那几级台阶小心点，那盏灯老是一闪一闪的。'],
  ['The town sounds different at night. Smaller.', '夜里的镇子听起来不一样，好像变小了。'],
  ['One more page, I said. That was an hour ago.', '我说再看一页就睡，那是一个钟头以前的事了。'],
  ['Go home and sleep. The island will still be here.', '回去睡吧，岛又不会跑。'],
  ['There’s an owl by the big tree. If you stand still, it lets you look.', '大树那儿有只猫头鹰，你站着别动，它就肯让你看。'],
  ['If you’re hungry, there’s bread. There’s always bread.', '饿了就拿块面包，面包总归是有的。'],
];
const nth = (id: string) => Object.keys(LIFE).indexOf(id), deal = (l: T2[], id: string, day: number) => l[(nth(id) * 3 + day * 5 + l.length) % l.length];
export const LIKES: Record<string, string[]> = { chen: ['amethyst', 'pear'], mira: ['tulip', 'peach'], lin: ['tulip', 'grape'], bao: ['corn', 'potato'], rosa: ['pumpkin', 'cabbage', 'tomato'], gard: ['coal', 'iron'], ada: ['bread', 'apple'], hale: ['snapper', 'orange'], nan: ['trout', 'sardine'], wen: ['wool', 'cherry'], toby: ['strawberry', 'blueberry'], ivy: ['blueberry', 'quartz'], dov: ['soup', 'potato'], fern: ['blueberry', 'apple'], pip: ['wheat', 'egg'], iris: ['sunflower', 'tulip'], mei: ['tulip', 'pearl'], sol: ['bread', 'apple'], cora: ['milk', 'egg'], quill: ['ammonite', 'trilobite', 'oldcoin'], xu: ['apple', 'orange'], kit: ['strawberry', 'ladybug'], lark: ['peach', 'seaglass'], bram: ['wood', 'bread'], tang: ['wool', 'sunflower'], mok: ['snapper', 'potato'], fen: ['tuna', 'soup'], suli: ['seaglass', 'orange'], otto: ['corn', 'wheat'], june: ['sunflower', 'wheat'], milo: ['wheat', 'egg'], lys: ['lantern', 'starsand'] };
Object.assign(W, WORDS14); for (const [id, l] of Object.entries(NEAR)) W[id] = [...W[id], ...l]; Object.assign(LIKES, LIKES14);
export function talkTo(g: Game, id: string, extra: { label: T2; run: () => void }[] = []): Talk {
  const s = g.s, f = (s.friends[id] ??= { talk: 0, pts: 0, gift: 0 }), first = !f.pts, l = W[id] ?? [deal(RAIN, id, s.day)], lines: T2[] = [];
  const hi = f.talk ? undefined : hello(s, id, first), eve = fairSay(s, id) ?? newsFrom(s, id) ?? (first ? null : invite(s, id)); lines.push(eve ?? l[WHO[id]?.egg ? (first ? 0 : s.day + f.talk) % l.length : (s.day + f.talk + id.length) % l.length]);
  if (!f.talk) { f.pts += 2; if (first) S.bump(s, 'neighbors'); }
  if (f.talk === 1 && !eve) lines.push(s.min > 20.5 * 60 ? deal(LATE, id, s.day) : s.weather === 'rain' ? deal(RAIN, id, s.day) : S.seasonOf(s.day) === 3 ? deal(COLD, id, s.day) : l[(s.day + f.talk + 2) % l.length]);
  f.talk++;
  const then = [...mind(g, id), ...extra], h = S.held(s), it = h && ITEMS[h.id];
  if (h && it && !['tool', 'place'].includes(it.cat) && f.gift !== s.day) then.push({ label: [`Give: ${it.en}`, `送出：${it.zh}`], run: () => {
    S.take(s.bag, h.id); f.gift = s.day; const love = LIKES[id]?.includes(h.id); f.pts += love ? 12 : 5;
    g.open({ k: 'talk', i: 0, talk: { who: id, lines: [love ? ['For me? You remembered! Thank you!', '给我的？你居然记得！最好的那份我留着。'] : ['Oh, thank you. That won’t go to waste.', '啊，谢谢。不会浪费的。']] } });
    if (f.pts >= 30 && f.pts - (love ? 12 : 5) < 30) { S.give(s.bag, 'fert', 5); g.say(['A thank-you: compost ×5', '回礼：堆肥 ×5'], { icon: 'fert' }); }
  } });
  if (then.length) then.push({ label: ['Goodbye', '再见'], run: () => g.open(null) });
  return { who: id, hi, lines, then: then.length ? then : undefined };
}
void CROP_RULES;
