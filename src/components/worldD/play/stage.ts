// Scenes played out in the real world: people walk, turn, wave and speak, the
// camera moves, weather and light are the world's own. A scene is a plain
// async function that awaits one thing after another; skipping one throws SKIP
// into whatever it is waiting for, and its `end` then sets the world as if it
// had been seen. Nothing here knows about any one story (scenes.ts does).
import { personArt, PERSON_O, type Face } from './people.ts';
import { fill } from './names.ts';
import type { SetScene } from './set16.ts';
type T2 = [string, string];
export const SKIP = Symbol('skip');
export type Emo = '!' | '?' | '…' | '♪' | '♥' | 'drop';
export type Actor = { id: string; x: number; y: number; lv: number; face: Face; dir: 1 | -1; dist: number; step: number; act: string; hop: number; emo: null | { k: Emo; t: number }; hide?: boolean; up?: number; /** riding on the ferry, this far from its middle */ aboard?: [number, number] };
export type Look = { id: string; name: T2; text: T2[]; /** already seen this time */ seen?: boolean; /** has to be looked at before going on */ must?: boolean };
export type RoamSpot = { id: string; x: number; y: number; r: number; label: T2; done?: boolean };
export type Ui = {
  bars: boolean; line: null | { who: string; text: T2; mood: number; /** something held up to look at */ item?: string }; /** what the player is asked to do, when walking about is left to them */ goal: null | T2; caption: null | T2; title: boolean; chapter: null | number;
  looks: null | { head: T2; list: Look[]; at: number; done: T2 }; letter: null | T2[]; ask: null | { head: T2; body?: T2; options: T2[] }; name: null | { head: T2; body: T2; value: string }; pets: null | { value: string };
  puzzle: null | { k: string };
};
const blank = (): Ui => ({ bars: true, line: null, goal: null, caption: null, title: false, chapter: null, looks: null, letter: null, ask: null, name: null, pets: null, puzzle: null });
/** What the scenes ask of the world; WorldD provides it. */
export type World = {
  touch: () => void; cue: (id: string) => void; calm: () => boolean;
  me: { x: number; y: number; level: number; face: Face; dir: 1 | -1; moving: boolean; dist: number };
  /** through black: set the scene while nothing can be seen */ fade: (mid: () => void) => void; dark: () => boolean; /** where a room's own (0, 0) lies in its picture */ roomAt: () => [number, number];
  put: (room: string | null, x: number, y: number, face: Face, dir?: 1 | -1) => void;
  path: (x0: number, y0: number, x1: number, y1: number) => [number, number][]; level: (x: number, y: number) => number;
  /** the player, wherever they are being drawn */ drawMe: (g: CanvasRenderingContext2D) => void;
  hour: (h: number, weather?: string) => void; doorOf: (b: string) => { x: number; y: number };
  sail: (from: [number, number], dur: number) => void; sailing: () => boolean; boat: () => { x: number; y: number; at: (u: number, v: number) => [number, number] } | null;
  pet: () => { x: number; y: number; face: Face; dir: 1 | -1; dist: number }; petAt: (x: number, y: number) => void; pier: () => { near: (x: number, y: number) => [number, number] };
  /** those asked to the square go there */ rally: () => void;
  spark: (x: number, y: number, n: number, cols: string[], v?: number) => void;
};
type Task = { f: (dt: number) => boolean; ok: () => void; no: (e: unknown) => void };
export type Prop = { y: number; draw: (g: CanvasRenderingContext2D, t: number) => void };
export class Stage {
  on = false; id = ''; ui = blank(); cast = new Map<string, Actor>(); props = new Map<string, Prop>();
  /** what the camera looks at: a point, somebody, or nobody (the player) */ private eyeAt: { x: number; y: number } | null = null; get eye() { return this.eyeAt; } /** letting go also ends whatever glide was still under way */ set eye(v) { this.eyeAt = v; if (!v) { this.pan = null; this.follow = null; } } private follow: string | null = null;
  /** a full-screen picture painted afresh each frame, in the world's own pixels */ plate: null | ((g: CanvasRenderingContext2D, w: number, h: number, t: number) => void) = null; plateIn = 0;
  /** a wash over all of it: memory */ wash: null | 'memory' = null;
  /** the mainland, when that is where we are */ set: SetScene | null = null; roam: null | { spots: RoamSpot[]; pick: (id: string) => void } = null;
  hideMe = false; meAct = ''; meEmo: Actor['emo'] = null; petEmo: Actor['emo'] = null; meUp = 0; clock = 0; glow = 0; /** what this scene changes in the world, shown before the save knows of it (a wheel, a lamp) */ lit = false; shine = 0; lines = 0; /** a light answering from the mist */ far = 0;
  /** drawn above the night, in screen pixels */ sky: null | ((g: CanvasRenderingContext2D, w: number, h: number) => void) = null;
  private tasks: Task[] = []; private pan: null | { a: [number, number]; b: [number, number]; t: number; d: number } = null; private answer: ((v: unknown) => void) | null = null;
  w: World;
  constructor(w: World) { this.w = w; }
  private wait1(f: Task['f']): Promise<void> {
    const p = new Promise<void>((ok, no) => { if (!this.on) no(SKIP); else this.tasks.push({ f, ok, no }); });
    p.catch(() => {}); return p; // a walk nobody waits for may be cut short in silence
  }
  /** Play it to its end, or until it is skipped. True: seen through. */
  async play(id: string, run: (s: Stage) => Promise<void>): Promise<boolean> {
    this.on = true; this.id = id; this.lit = false; this.shine = 0; this.lines = 0; this.far = 0; this.sky = null; this.ui = blank(); this.cast.clear(); this.props.clear(); this.eye = null; this.follow = null; this.plate = null; this.wash = null; this.set = null; this.roam = null; this.hideMe = false; this.meAct = ''; this.meEmo = null; this.meUp = 0; this.clock = 0; this.glow = 0;
    this.w.touch(); let whole = true;
    try { await run(this); } catch (e) { if (e !== SKIP) { console.error(e); } whole = false; }
    return whole;
  }
  /** The scene is over and the world is as it leaves it. */
  close() { this.on = false; this.lit = false; this.shine = 0; this.lines = 0; this.far = 0; this.sky = null; this.tasks = []; this.ui = blank(); this.cast.clear(); this.props.clear(); this.eye = null; this.follow = null; this.pan = null; this.plate = null; this.wash = null; this.set = null; this.roam = null; this.hideMe = false; this.meAct = ''; this.meEmo = null; this.meUp = 0; this.glow = 0; this.answer = null; this.w.touch(); }
  skip() { if (!this.on) return; const t = this.tasks; this.tasks = []; this.on = false; this.roam = null; this.w.me.moving = false; this.ui = { ...blank() }; this.answer = null; for (const q of t) q.no(SKIP); }
  /** only the test pages change this */ rate = 1;
  step(dt: number) { for (let i = 0; i < this.rate && this.on; i++) this.one(dt); }
  private one(dt: number) {
    this.clock += dt;
    if (this.meEmo && (this.meEmo.t -= dt) <= 0) this.meEmo = null; if (this.petEmo && (this.petEmo.t -= dt) <= 0) this.petEmo = null;
    for (const a of this.cast.values()) { if (a.emo && (a.emo.t -= dt) <= 0) a.emo = null; if (a.hop > 0) a.hop = Math.max(0, a.hop - dt); }
    this.plateIn = Math.max(0, Math.min(1, this.plateIn + (this.plate ? dt : -dt) * 1.4));
    { const b = this.w.boat(); if (b) for (const a of this.cast.values()) if (a.aboard) { [a.x, a.y] = b.at(a.aboard[0], a.aboard[1]); } }
    if (this.pan) { const p = this.pan; p.t = Math.min(p.d, p.t + dt); const k = p.t / p.d, e = k * k * (3 - 2 * k); this.eye = { x: p.a[0] + (p.b[0] - p.a[0]) * e, y: p.a[1] + (p.b[1] - p.a[1]) * e }; if (p.t >= p.d) this.pan = null; }
    else if (this.follow) { const a = this.at(this.follow); this.eye = { x: a.x, y: a.y - 12 }; }
    for (const t of [...this.tasks]) { if (t.f(dt)) { this.tasks = this.tasks.filter((q) => q !== t); t.ok(); } }
  }
  // ---- people
  private at(id: string) { return id === 'me' ? this.w.me : id === 'pet' ? this.w.pet() : this.cast.get(id)!; }
  /** Bring somebody on. */
  add(id: string, x: number, y: number, face: Face = 'down', dir: 1 | -1 = 1): Actor { const a: Actor = { id, x, y, lv: this.w.level(x, y), face, dir, dist: 0, step: -1, act: '', hop: 0, emo: null }; this.cast.set(id, a); return a; }
  off(id: string) { this.cast.delete(id); }
  face(id: string, f: Face, dir?: 1 | -1) { const a = this.at(id); a.face = f; if (dir) a.dir = dir; }
  /** Turn to somebody. */
  toward(id: string, to: string) { const a = this.at(id), b = this.at(to), dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > Math.abs(dy) * 0.8) { a.face = 'side'; a.dir = dx > 0 ? 1 : -1; } else a.face = dy > 0 ? 'down' : 'up'; }
  emote(id: string, k: Emo, t = 1.3) { const e = { k, t }; if (id === 'me') this.meEmo = e; else if (id === 'pet') this.petEmo = e; else this.cast.get(id)!.emo = e; this.w.cue('tick'); return this.wait(Math.min(t, 0.8)); }
  act(id: string, act: string) { if (id === 'me') this.meAct = act; else this.cast.get(id)!.act = act; }
  wave(id: string, t = 1.1) { return this.bg((async () => { this.act(id, 'wave'); await this.wait(t); this.act(id, ''); })()); }
  /** May be left to run by itself: cut short, it says nothing. */
  private bg<T>(p: Promise<T>) { p.catch(() => {}); return p; }
  /** Walk along these points in straight lines. */
  walk(id: string, pts: [number, number][], v = 58): Promise<void> {
    const a = this.at(id), L = [...pts], me = id === 'me';
    return this.wait1((dt) => {
      let d = v * dt;
      while (L.length) {
        const [x, y] = L[0], dx = x - a.x, dy = y - a.y, l = Math.hypot(dx, dy);
        if (l > 0.5) { a.face = Math.abs(dy) > Math.abs(dx) * 1.1 ? (dy < 0 ? 'up' : 'down') : 'side'; if (Math.abs(dx) > 1) a.dir = dx > 0 ? 1 : -1; }
        if (l > d) { a.x += (dx / l) * d; a.y += (dy / l) * d; a.dist += d; this.stride(id, a, true); return false; }
        a.x = x; a.y = y; a.dist += l; d -= l; L.shift();
      }
      if (me) this.w.me.level = this.w.level(a.x, a.y); else (a as Actor).lv = this.w.level(a.x, a.y);
      this.stride(id, a, false); return true;
    });
  }
  private stride(id: string, a: { dist: number }, on: boolean) { if (id === 'me') this.w.me.moving = on; else { const q = a as Actor; q.step = on ? Math.floor(q.dist / 2.6) % 8 : -1; } }
  /** Walk there round whatever is in the way. */
  go(id: string, x: number, y: number, v = 58) { const a = this.at(id); return this.walk(id, this.w.path(a.x, a.y, x, y), v); }
  // ---- time and camera
  wait(t: number) { let n = t; return this.wait1((dt) => (n -= dt) <= 0); }
  until(f: (dt: number) => boolean) { return this.wait1(f); }
  /** Slide the view to a point. */
  look(x: number, y: number, d = 1.6) { const e = this.eye ?? { x: this.w.me.x, y: this.w.me.y - 12 }; this.follow = null; this.pan = { a: [e.x, e.y], b: [x, y], t: 0, d }; return this.wait(d); }
  cut(x: number, y: number) { this.follow = null; this.pan = null; this.eye = { x, y }; }
  with(id: string) { this.pan = null; this.follow = id; const a = this.at(id); this.eye = { x: a.x, y: a.y - 12 }; }
  /** Through black. */
  async black(mid: () => void) { let done = false; this.w.fade(() => { mid(); done = true; }); await this.until(() => done && !this.w.dark()); }
  // ---- words
  private hold<T>(set: () => void, clear: () => void): Promise<T> {
    set(); let got = false, v: unknown; this.answer = (x) => { v = x; got = true; }; this.w.touch();
    return this.wait1(() => got).then(() => { clear(); this.answer = null; this.w.touch(); return v as T; });
  }
  /** Somebody says something. '' = nobody: what is seen. 'me' = the player, to themselves. */
  say(who: string, en: string, zh: string, mood = 0) { return this.hold<void>(() => { this.ui.line = { who, text: fill([en, zh], who || undefined), mood }; }, () => { this.ui.line = null; }); }
  /** Something held up to be looked at, and what is thought of it. */
  show(item: string, en: string, zh: string, who = '') { return this.hold<void>(() => { this.ui.line = { who, text: fill([en, zh], who || undefined), mood: 0, item }; }, () => { this.ui.line = null; }); }
  /** The player walks about by themselves until every spot has been seen to. */
  async roamTo(goal: T2, spots: RoamSpot[], on: (id: string) => Promise<void>) {
    while (spots.some((q) => !q.done)) {
      let got = ''; this.ui.goal = fill(goal); this.roam = { spots: spots.filter((q) => !q.done), pick: (id) => { got = id; } }; this.eye = null; this.w.touch();
      await this.until(() => !!got); this.roam = null; this.w.me.moving = false; this.ui.goal = null; this.w.touch();
      spots.find((q) => q.id === got)!.done = true; await on(got);
    }
  }
  /** A line across the foot of the picture that goes by itself. */
  caption(en: string, zh: string, t = 3) { const c = fill([en, zh]); return this.bg((async () => { this.ui.caption = c; this.w.touch(); await this.wait(t); if (this.ui.caption === c) this.ui.caption = null; this.w.touch(); })()); }
  looks(head: T2, list: Look[], done: T2) { return this.hold<void>(() => { this.ui.looks = { head, list, at: 0, done }; }, () => { this.ui.looks = null; }); }
  letter(text: T2[]) { return this.hold<void>(() => { this.ui.letter = text; }, () => { this.ui.letter = null; }); }
  ask(head: T2, options: T2[], body?: T2) { return this.hold<number>(() => { this.ui.ask = { head: fill(head), body: body && fill(body), options: options.map((o) => fill(o)) }; }, () => { this.ui.ask = null; }); }
  name(head: T2, body: T2, value = '') { return this.hold<string>(() => { this.ui.name = { head: fill(head), body: fill(body), value }; }, () => { this.ui.name = null; }); }
  pets(value: string) { return this.hold<string>(() => { this.ui.pets = { value }; }, () => { this.ui.pets = null; }); }
  puzzle(k: string) { return this.hold<void>(() => { this.ui.puzzle = { k }; }, () => { this.ui.puzzle = null; }); }
  chapter(n: number) { return this.hold<void>(() => { this.ui.chapter = n; }, () => { this.ui.chapter = null; }); }
  async title(t = 4.2) { this.ui.title = true; this.w.touch(); await this.wait(t); this.ui.title = false; this.w.touch(); }
  /** The panel has been answered. */
  reply(v?: unknown) { this.answer?.(v); }
  // ---- drawn into the world
  /** Whoever is on stage, and what stands about, to be sorted with everything else. */
  items(): { y: number; draw: (g: CanvasRenderingContext2D) => void }[] {
    const t = this.clock, out: { y: number; draw: (g: CanvasRenderingContext2D) => void }[] = [];
    for (const p of this.props.values()) out.push({ y: p.y, draw: (g) => p.draw(g, t) });
    for (const a of this.cast.values()) if (!a.hide && !a.aboard) out.push({ y: a.y, draw: (g) => this.person(g, a) });
    return out;
  }
  /** Those on the ferry's deck, drawn between its far side and its near one. */
  deck(g: CanvasRenderingContext2D) { for (const a of this.cast.values()) if (a.aboard && !a.hide) this.person(g, a); }
  person(g: CanvasRenderingContext2D, a: Actor) {
    const bl = (this.clock + a.id.length) % 4.1 < 0.13, w = a.act === 'wave' ? 'v' + (Math.floor(this.clock * 6) % 2) : a.act === 'busy' ? 'w' + (Math.floor(this.clock * 5) % 4) : a.act;
    const c = personArt(a.id, a.face, a.step, bl, w), up = (a.up ?? 0) + (a.hop > 0 ? Math.abs(Math.sin(a.hop * 12)) * 3 : 0);
    g.save(); if (!a.up) { g.globalAlpha = 0.3; g.fillStyle = '#10241a'; g.fillRect(Math.round(a.x) - 6, Math.round(a.y) - 1, 13, 3); g.fillRect(Math.round(a.x) - 4, Math.round(a.y) - 2, 9, 5); }
    g.globalAlpha = 1; g.translate(Math.round(a.x), Math.round(a.y - up)); if (a.face === 'side' && a.dir < 0) g.scale(-1, 1); g.drawImage(c, -PERSON_O[0], -PERSON_O[1]); g.restore();
  }
  /** Over everything in the world: what people feel, the wash of memory, and full pictures. */
  over(g: CanvasRenderingContext2D, ox: number, oy: number, W: number, H: number) {
    const m = this.w.me, q = this.w.pet(); if (this.petEmo) bubble(g, q.x, q.y - 22, this.petEmo, this.clock); if (this.meEmo && !this.hideMe) bubble(g, m.x, m.y - 34 - this.meUp, this.meEmo, this.clock);
    for (const a of this.cast.values()) if (a.emo && !a.hide) bubble(g, a.x, a.y - 33 - (a.up ?? 0), a.emo, this.clock);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    if (this.wash === 'memory') {
      g.globalCompositeOperation = 'multiply'; g.fillStyle = '#f2d8a8'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(96,66,30,.55)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
      const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.62); v.addColorStop(0, 'rgba(255,240,210,0)'); v.addColorStop(1, 'rgba(255,240,212,.96)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    }
    if (this.sky) this.sky(g, W, H);
    if (this.plate) { g.globalAlpha = this.plateIn; this.plate(g, W, H, this.clock); g.globalAlpha = 1; }
    g.restore(); void ox; void oy;
  }
}
const GLYPH: Record<Emo, string[]> = {
  '!': ['..#..', '..#..', '..#..', '..#..', '.....', '..#..'], '?': ['.##..', '#..#.', '..#..', '..#..', '.....', '..#..'], '…': ['.....', '.....', '.....', '#.#.#', '.....', '.....'],
  '♪': ['..##.', '..#.#', '..#..', '.##..', '###..', '.#...'], '♥': ['.#.#.', '#####', '#####', '.###.', '..#..', '.....'], drop: ['..#..', '.##..', '.###.', '#####', '#####', '.###.'],
};
const INK: Record<Emo, string> = { '!': '#c0382c', '?': '#2f5fa8', '…': '#4a3830', '♪': '#3f8a4a', '♥': '#d8466a', drop: '#4a90c8' };
function bubble(g: CanvasRenderingContext2D, x: number, y: number, e: { k: Emo; t: number }, clock: number) {
  const X = Math.round(x) - 6, Y = Math.round(y) - 13 - (Math.sin(clock * 5) > 0 ? 1 : 0);
  g.fillStyle = '#3a2418'; g.fillRect(X, Y + 1, 13, 10); g.fillRect(X + 1, Y, 11, 12); g.fillRect(X + 5, Y + 12, 3, 2);
  g.fillStyle = '#fffaf0'; g.fillRect(X + 1, Y + 1, 11, 10); g.fillRect(X + 6, Y + 11, 1, 2);
  g.fillStyle = INK[e.k]; GLYPH[e.k].forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') g.fillRect(X + 4 + i, Y + 3 + j, 1, 1); }));
}
