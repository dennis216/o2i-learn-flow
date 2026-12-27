// Round 17: the way, on the ground. An arrow at the player's feet, a mark
// over the place itself, small prints along the road, walking there by
// itself for those who ask, and somebody going ahead who waits.
import { data, M } from '../world';
import type { Game } from './game.ts';
import type { Folk, People } from './folk.ts';
import { dayOf } from './town.ts';

import { aimNow, guideLead, settleGuide, mark, soilAt } from './guide.ts';
import { G, METRE, Search, eased, isleOf, pierFor } from './nav.ts';
import { LINES } from './seatable.ts';
const PIERS = LINES.map((q) => [q.a.name, q.b.name] as [string, string][]);
type Pt = [number, number];
type Me = { x: number; y: number; level: number };
type Inside = { id: string; exit?: { x: number; y: number }; spots: { id: string; x: number; y: number; r?: number }[] } | null;
export type WayDeps = {
  game: Game; me: Me & { face: string; dir: number; moving: boolean }; folk: () => People | null; room: () => Inside | null;
  stand: (x: number, y: number, lv: number, r?: number) => number; near: (x: number, y: number, r: number) => Me | null; level: (x: number, y: number) => number;
  door: (id: string) => { x: number; y: number } | null; slot: (id: string) => { x: number; y: number } | null; mat: (x: number, y: number) => number;
};
type Goal = { x: number; y: number; r: number; via?: 'ferry' | 'door'; pier?: [string, string]; /** how high over it the mark hangs */ up: number; who?: string; indoors?: boolean; /** they are not up and about before this hour */ rest?: number };
const INK = '#3a1a10', PALE = '#fff4d6', RED = '#d8402c';
/** Which cells of the walking grid are road: kept to where there is a choice. */
let roads: Uint8Array | null = null;
function roadMap() {
  if (roads) return roads; const r = (roads = new Uint8Array(800 * 600));
  for (const q of data.roads) { const w = Math.max(8, ((data.widths as Record<string, number>)[q.kind] ?? 16) / 2 - 2); for (let i = 1; i < q.pts.length; i++) { const [ax, ay] = q.pts[i - 1], [bx, by] = q.pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 6)); for (let k = 0; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n; for (let u = -w; u <= w; u += 6) for (let v = -w; v <= w; v += 6) { const c = Math.floor((y + v) / G) * 800 + Math.floor((x + u) / G); if (c >= 0 && c < r.length) r[c] = 1; } } } }
  return r;
}
export class Way {
  path: Pt[] | null = null; private raw: Pt[] | null = null; private at = 0; private left: number[] = []; private find: Search | null = null; private goal: Goal | null = null; private key = ''; private gx = 0; private gy = 0; private wait = 0; private off = 0; private stuck = 0; private sx = 0; private sy = 0; private tries = 0;
  // whoever goes ahead
  private ld: { p: Folk; path: Pt[] | null; find: Search | null; i: number; home: boolean; t: number } | null = null;
  constructor(private d: WayDeps) {}
  private road = (x: number, y: number) => !!roadMap()[Math.floor(y / G) * 800 + Math.floor(x / G)] || this.d.mat(x, y) === M.town;
  private deps() { return { stand: (x: number, y: number, lv: number, r?: number) => this.d.stand(x, y, lv, r), road: this.road }; }
  private outdoors(id: string): Goal | null { const q = this.d.door(id) ?? (() => { const b = data.buildings.find((z) => z.id === id); return b ? { x: b.x, y: b.y + 12 } : null; })(); if (!q) return null; const n = this.d.near(q.x, q.y, 80) ?? q; return { x: n.x, y: n.y, r: 15, up: this.d.game.cfg.names === 'off' ? 46 : 74 }; }
  /** Where the thing is, seen from where the player is. */
  private where(aim: string): Goal | null {
    const { game, me } = this.d, [k, a, b] = aim.split(':'), room = this.d.room(); let out: Goal | null = null, inside: string | null = null;
    if (k === 'b') { inside = a; if (room?.id === a) return { x: me.x, y: me.y, r: 999, up: 0 }; out = this.outdoors(a); }
    else if (k === 'i') { inside = a; if (room?.id === a) { const s = room.spots.find((q) => q.id === b); return s ? { x: s.x, y: s.y, r: (s.r ?? 24) - 5, up: 34 } : null; } out = this.outdoors(a); }
    else if (k === 'p') {
      const p = this.d.folk()?.all.find((q) => q.id === a); if (!p) return null;
      if (p.room === (room?.id ?? null)) return { x: p.x, y: p.y, r: 36, up: 44, who: a };
      if (p.room === null) out = { x: p.x, y: p.y, r: 36, up: 44, who: a }; else if (p.room === 'home') {
        // still at home: go to where the day will take them, and say from when
        const s = game.s, up = (d: number, from: number) => dayOf(a, d, d === s.day && s.weather === 'rain').find((q) => q[0] * 60 > from && q[1][0] !== '~'), q = up(s.day, s.min) ?? up(s.day + 1, -1); if (!q) return null;
        if (q[1][0] === '@' || q[1][0] === '=') { const m = this.d.folk()!.ground(q[1]), n = m && this.d.near(m.x, m.y, 80); out = n ? { x: n.x, y: n.y, r: 34, up: 44 } : null; } else { inside = q[1].split('#')[0]; out = this.outdoors(inside); }
        if (out) out.rest = q[0];
      } else { inside = p.room; out = this.outdoors(p.room); }
    } else if (k === 's') { const s = this.d.slot(a); if (s) out = { x: s.x, y: s.y, r: 26, up: 34 }; }
    else if (k === 'xy') { const [x, y] = a.split(',').map(Number), n = this.d.near(x, y, 200); if (n) out = { x: n.x, y: n.y, r: 26, up: 30 }; }
    else if (k === 'f') { const [x, y] = soilAt(game.s, a, me.x, me.y), at = Math.hypot(x - me.x, y - me.y) < 2, n = at ? { x, y } : this.d.near(x, y, 60); if (n) out = { x: n.x, y: n.y, r: at ? 950 : 30, up: 22 }; }
    if (!out) return null; if (inside && !room) out = { ...out, indoors: true };
    if (room) { const e = room.exit; return e ? { x: e.x, y: e.y + 6, r: 20, up: 20, via: 'door' } : null; }
    const pier = pierFor(me, out); if (pier) { const n = this.d.near(pier.x, pier.y, 60) ?? pier; return { x: n.x, y: n.y, r: 26, up: 34, via: 'ferry', pier: PIERS[pier.line][pier.side === 'a' ? 0 : 1] }; }
    return out;
  }
  get target() { return this.goal; }
  private ask() { const { me } = this.d, q = this.goal!; this.find = new Search(this.deps(), me, q); this.gx = q.x; this.gy = q.y; this.off = 0; }
  private take(p: Pt[] | null) {
    this.raw = p; this.path = p ? eased(p) : null; this.at = 0; this.left = [];
    if (p) { let n = 0; for (let i = p.length - 1; i >= 0; i--) { if (i < p.length - 1) n += Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); this.left[i] = n; } }
  }
  step(dt: number, live: boolean) {
    const { game, me } = this.d, room = this.d.room(), aim = live || game.panel ? aimNow(game) : null;
    if (!aim) { if (live) { this.goal = null; this.key = ''; this.take(null); this.find = null; game.way = null; game.auto = false; } return; }
    const goal = this.where(aim.aim), key = aim.aim + '|' + (room?.id ?? isleOf(me.x, me.y)) + (goal?.via ?? '');
    this.goal = goal;
    if (!goal) { game.way = { m: 0, none: true }; this.take(null); this.find = null; this.key = ''; return; }
    const d = Math.hypot(goal.x - me.x, (goal.y - me.y) * 1.1), here = d < goal.r && !goal.via;
    if (key !== this.key) { this.key = key; this.take(null); this.tries = 0; this.ask(); }
    // someone who walks about is followed: the way is worked out again once they are a little farther on
    this.wait -= dt;
    if (!this.find && this.wait <= 0 && (Math.hypot(goal.x - this.gx, goal.y - this.gy) > 40 || this.off > 0.7)) { this.wait = 1; this.ask(); }
    if (this.find) { this.find.step(this.path ? 1.4 : 3); if (this.find.done) { if (this.find.path) this.take(this.find.path); else if (++this.tries > 1) this.take(null); this.find = null; this.wait = 1; } }
    if (this.path) {
      let bi = this.at, bd = 1e9; for (let i = Math.max(0, this.at - 6); i < Math.min(this.path.length, this.at + 40); i++) { const q = Math.hypot(this.path[i][0] - me.x, this.path[i][1] - me.y); if (q < bd - 0.01) { bd = q; bi = i; } }
      this.at = bi; this.off = bd > 44 ? this.off + dt : 0;
    }
    const m = this.path && this.path.length ? this.left[this.at] + Math.hypot(this.path[this.at][0] - me.x, this.path[this.at][1] - me.y) * 0.5 : d * 1.2;
    const was = !!game.way?.here; game.way = { m: Math.max(1, Math.round(m / METRE)), via: goal.via, pier: goal.pier, here: here && !goal.via, indoors: goal.indoors, rest: goal.rest, none: !room && !this.path && !this.find && this.tries > 0 && d > 60 };
    if (was !== !!game.way.here) game.touch();
    // a place put down by hand has done its work once it is reached
    if (aim.pin && here && (aim.aim.startsWith('xy:') || (room && aim.aim === 'b:' + room.id))) { delete game.s.pin; game.auto = false; if (!room) game.say(['You’ve arrived', '到了'], { icon: 'mapicon' }); game.touch(); }
  }
  /** Which way the feet go when walking by themselves; null when they do not. */
  auto(dt: number): Pt | null {
    const { game, me } = this.d; if (!game.auto) { this.stuck = 0; return null; }
    const q = this.goal; if (!q) { game.auto = false; return null; }
    const d = Math.hypot(q.x - me.x, q.y - me.y); if (d < Math.min(12, q.r)) { game.auto = false; if (q.who === undefined) me.face = 'up'; game.touch(); return null; }
    if (!this.path) return null;
    if (Math.hypot(me.x - this.sx, me.y - this.sy) > 6) { this.sx = me.x; this.sy = me.y; this.stuck = 0; } else if ((this.stuck += dt) > 1.2) { this.stuck = 0; if (++this.tries > 4) { game.auto = false; game.touch(); return null; } this.ask(); }
    // the plain path, not the eased one: it was tried square by square
    const p = this.raw!, n = Math.min(p.length - 1, this.at + (this.stuck > 0.4 ? 1 : 3)), t = this.at >= p.length - 3 ? [q.x, q.y] : p[n], dx = t[0] - me.x, dy = t[1] - me.y, l = Math.hypot(dx, dy); return l < 1 ? null : [dx / l, dy / l];
  }
  /** Prints on the ground, under everything that stands on it. */
  ground(g: CanvasRenderingContext2D, clock: number, calm: boolean) {
    const p = this.path; if (!p || this.d.game.cfg.trail === false || this.d.room()) return;
    const t = calm ? 0 : (clock * 14) % 26; let run = -t, last = p[this.at];
    for (let i = this.at + 1; i < p.length && run < 250; i++) {
      const q = p[i], l = Math.hypot(q[0] - last[0], q[1] - last[1]); const was = run; run += l;
      if (was > 16 && Math.floor(run / 26) !== Math.floor(was / 26)) { const e = p[Math.min(p.length - 1, i + 2)], a = Math.atan2(e[1] - last[1], e[0] - last[0]); chevron(g, q[0], q[1], a, Math.min(1, (run - 12) / 30) * Math.max(0, 1 - run / 250) * 0.85); }
      last = q;
    }
  }
  /** The arrow at the feet, and the mark over the place. */
  over(g: CanvasRenderingContext2D, clock: number, calm: boolean) {
    const { me, game } = this.d, q = this.goal; if (!q || !game.way || game.way.none) return;
    const d = Math.hypot(q.x - me.x, q.y - me.y), bob = calm ? 0 : Math.round(Math.sin(clock * 4.4) * 2);
    if (q.r < 900) { const x = Math.round(q.x), y = Math.round(q.y - q.up + bob); if (!q.who || d > 40) mark3(g, x, y); }
    if (d < 34 || game.way.here || q.r > 900) return;
    const p = this.path, n = p && p[Math.min(p.length - 1, this.at + 6)], near = p && this.at >= p.length - 4, tx = !n || near ? q.x : n[0], ty = !n || near ? q.y : n[1], a = Math.atan2(ty - me.y, tx - me.x), k = 19 + (calm ? 0 : Math.sin(clock * 5) * 1.5);
    dart(g, Math.round(me.x + Math.cos(a) * k), Math.round(me.y - 2 + Math.sin(a) * k * 0.68), a);
  }
  // ---------------------------------------------------- the one who goes ahead
  lead(dt: number, seen: (x: number, y: number) => boolean) {
    const { game, me } = this.d, folk = this.d.folk(); if (!folk) return;
    const want = guideLead(game.s), room = this.d.room();
    if (!want) {
      const l = this.ld; if (!l) return;
      if (room || !seen(l.p.x, l.p.y)) { l.p.lead = false; l.p.at = null; l.p.stay = 0; this.ld = null; return; }
      if (!l.home) { l.home = true; l.path = null; l.i = 0; const to = this.d.door('B02')!; l.find = new Search(this.deps(), { x: l.p.x, y: l.p.y, level: l.p.lv }, this.d.near(to.x, to.y, 60) ?? to); }
      this.stroll(l, dt, 62); return;
    }
    const p = folk.all.find((q) => q.id === want.who); if (!p) return;
    const door = this.d.door(want.to.slice(2)); if (!door) return;
    if (!this.ld) {
      if (room) return;
      if (p.room !== null || Math.hypot(p.x - me.x, p.y - me.y) > 330) { const a = [[34, 4], [-34, 4], [0, 34], [30, 26], [-30, 26], [0, -30]].map(([x, y]) => this.d.near(me.x + x, me.y + y, 12)).find((q) => q); if (!a) return; p.room = null; p.x = a.x; p.y = a.y; p.lv = a.level; }
      p.trip = null; p.on = null; p.seat = false; p.alpha = 1; p.at = null; p.lead = true;
      const to = this.d.near(door.x + 36, door.y + 16, 40) ?? { ...door, level: 0 };
      this.ld = { p, path: null, find: new Search(this.deps(), { x: p.x, y: p.y, level: p.lv }, to), i: 0, home: false, t: 0 };
    }
    const l = this.ld, dist = Math.hypot(me.x - p.x, me.y - p.y);
    if (p.stay > 0) { p.stay -= dt; p.step = -1; folk.look(p, me); return; }
    // out of sight and far off: she has gone on ahead, along the same road
    if (l.path && !room && dist > 420 && !seen(p.x, p.y)) { let b = 0, bd = 1e9; l.path.forEach((q, i) => { const d = Math.hypot(q[0] - me.x, q[1] - me.y); if (d < bd) { bd = d; b = i; } }); while (b < l.path.length - 1 && (seen(l.path[b][0], l.path[b][1]) || Math.hypot(l.path[b][0] - me.x, l.path[b][1] - me.y) < 300)) b++; if (Math.abs(b - l.i) > 8) { l.i = b; [p.x, p.y] = l.path[b]; p.lv = this.d.level(p.x, p.y); } }
    const ended = l.path && l.i >= l.path.length - 1, late = dist > (l.t > 0 ? 78 : 128) || !!room;
    l.t = late && !ended ? 1 : 0;
    if (ended || late || !l.path) { if (l.find) { l.find.step(2.4); if (l.find.done) { l.path = l.find.path; l.find = null; } } p.step = -1; if (!room) folk.look(p, me); return; }
    // the player's own pace, a little ahead: never dragged after, never left
    this.stroll(l, dt, dist < 46 ? 132 : dist < 84 ? 112 : 84);
  }
  private stroll(l: NonNullable<Way['ld']>, dt: number, pace: number) {
    const p = l.p; if (l.find) { l.find.step(2); if (l.find.done) { l.path = l.find.path; l.find = null; } } if (!l.path) { p.step = -1; return; }
    let go = pace * dt;
    while (go > 0 && l.i < l.path.length - 1) { const [x, y] = l.path[l.i + 1], dx = x - p.x, dy = y - p.y, n = Math.hypot(dx, dy); if (Math.abs(dy) > Math.abs(dx) * (p.face === 'side' ? 1.5 : 0.7)) p.face = dy < 0 ? 'up' : 'down'; else { p.face = 'side'; if (Math.abs(dx) > 0.5) p.dir = dx > 0 ? 1 : -1; } const lv = this.d.stand(x, y, p.lv, 3); if (lv >= 0) p.lv = lv; if (n <= go) { p.x = x; p.y = y; l.i++; go -= n; p.dist += n; } else { p.x += (dx / n) * go; p.y += (dy / n) * go; p.dist += go; go = 0; } }
    p.step = Math.floor(p.dist / 4.4) % 8;
  }
  /** What the walking itself tells the guide. */
  note() {
    const { game, me } = this.d, s = game.s; if (!s.tale.new17) return; let n = false; const room = this.d.room();
    if (room) { const id = 'in_' + room.id; if (!s.tips['g_' + id]) n = mark(s, room.id.startsWith('mine') ? 'mine' : id.slice(0)) || n; }
    else { if (s.tale.guide) n = mark(s, 'out') || n; if (Math.hypot(me.x - 2992, me.y - 2704) < 150 && s.tale.bar17) n = mark(s, 'field') || n; if (me.x > 4950 && me.y < 2000 && me.y > 1250) n = mark(s, 'harbor') || n; if (isleOf(me.x, me.y) !== 'main') n = mark(s, 'isle') || n; }
    if (!s.tale.bar17 && ['hoe', 'can'].every((id) => s.bag.slice(0, 9).some((b) => b?.id === id))) { s.tale.bar17 = s.day; n = true; }
    if (n) { settleGuide(game); game.touch(); }
  }
}
// ------------------------------------------------------------- small pictures
const sprites = new Map<string, HTMLCanvasElement>();
function turned(kind: 'dart' | 'chev', a: number) {
  const n = ((Math.round(a / (Math.PI / 8)) % 16) + 16) % 16, key = kind + n, had = sprites.get(key); if (had) return had;
  const c = document.createElement('canvas'); c.width = c.height = 17; const g = c.getContext('2d')!, r = (n * Math.PI) / 8, co = Math.cos(r), si = Math.sin(r);
  const inside = kind === 'dart' ? (u: number, v: number, e: number) => u < 6.4 + e && u > -4.4 - e && Math.abs(v) < (6.4 + e - u) * 0.62 && !(u < -1.6 + e * -0.6 && Math.abs(v) < (-1.6 - u) * 1.1 - e) : (u: number, v: number, e: number) => u < 3.4 + e - Math.abs(v) && u > -0.8 - e - Math.abs(v) && Math.abs(v) < 3.8 + e * 0.6;
  for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) { const X = x - 8, Y = (y - 8) * 1.25, u = X * co + Y * si, v = -X * si + Y * co; if (inside(u, v, 0)) { g.fillStyle = kind === 'dart' ? (v * co < -0.6 ? '#f47a4c' : RED) : PALE; g.fillRect(x, y, 1, 1); } else if (inside(u, v, 1.3)) { g.fillStyle = kind === 'dart' ? PALE : 'rgba(74,44,20,.55)'; g.fillRect(x, y, 1, 1); } else if (kind === 'dart' && inside(u, v, 2.4)) { g.fillStyle = INK; g.fillRect(x, y, 1, 1); } }
  sprites.set(key, c); return c;
}
const chevron = (g: CanvasRenderingContext2D, x: number, y: number, a: number, o: number) => { if (o <= 0.03) return; g.save(); g.globalAlpha *= o; g.drawImage(turned('chev', a), Math.round(x) - 8, Math.round(y) - 8); g.restore(); };
const dart = (g: CanvasRenderingContext2D, x: number, y: number, a: number) => g.drawImage(turned('dart', a), x - 8, y - 8);
let pin: HTMLCanvasElement | null = null;
const mark3 = (g: CanvasRenderingContext2D, x: number, y: number) => {
  if (!pin) { pin = document.createElement('canvas'); pin.width = 13; pin.height = 14; const q = pin.getContext('2d')!; const rows = ['...kkkkkkk...', '...kwwwwwk...', '...kworrwk...', '...kworrwk...', '.kkkwrrrwkkk.', '.kwwwrrrwwwk.', '.kwrrrrrrrwk.', '..kwrrrrrwk..', '...kwrrrwk...', '....kwrwk....', '.....kwk.....', '......k......']; rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === '.') return; q.fillStyle = c === 'k' ? INK : c === 'w' ? PALE : c === 'o' ? '#ffb48c' : RED; q.fillRect(i, j, 1, 1); })); }
  g.drawImage(pin, x - 6, y - 12);
};
