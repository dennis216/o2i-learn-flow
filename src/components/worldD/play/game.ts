// The running sandbox game: the rules' state, what panel is open, small
// messages, and saving. The canvas loop and the React panels both hold on
// to this one object.
import * as S from './sim.ts';
import * as keep from './store.ts';
import type { State, Did, Stack } from './sim.ts';
import type { IslandCard } from '@/lib/islandBank';
import { cue } from '../../islandAudio';
import type { KeyMap } from './keys.ts';
import { fill, setMe } from './names.ts';
import { watch } from './who.ts';
import { mendTale, settleAuto } from './story.ts';
import { wholeIsle } from './works.ts';
import { mark, settleGuide } from './guide.ts';
import type { Stage } from './stage.ts';
import type { Scene } from './scenes16.ts';

export type Tab = 'guide' | 'bag' | 'map' | 'quests' | 'craft' | 'pets' | 'people' | 'learn' | 'settings';
export type Talk = { who: string; /** what the player says on walking up */ hi?: [string, string]; /** something read, not said: a picture and a title in place of the portrait */ note?: { title: [string, string]; icon: string }; lines: [string, string][]; /** who says each line, when they are not all one person's; '' = seen, not said */ by?: string[]; then?: { label: [string, string]; run: () => void }[] };
export type QuizAsk = { where: [string, string]; unit?: number; level?: number; review?: boolean; count?: number; seal?: number; need?: number; done?: (right: number) => void; pool?: IslandCard[] };
export type Panel =
  | { k: 'title' }
  | { k: 'scene' }
  | { k: 'ticket'; line: number; side: 'a' | 'b'; go: () => void }
  | { k: 'setup' }
  | { k: 'puzzle'; id: string; done: () => void }
  | { k: 'chapter'; /** the chapter just finished (0: none) */ done: number; /** the one that begins (0: the end) */ n: number }
  | { k: 'book'; tab: Tab }
  | { k: 'chest'; at: string }
  | { k: 'bin' }
  | { k: 'shop'; name: [string, string]; who: string; stock: string[]; kind?: 'smith' | 'star' }
  | { k: 'talk'; talk: Talk; i: number }
  | { k: 'quiz'; ask: QuizAsk }
  | { k: 'decor' }
  | { k: 'board' }
  | { k: 'furni' }
  | { k: 'night'; report: S.NightReport }
  | { k: 'choice'; title: [string, string]; body: [string, string]; options: { label: [string, string]; run: () => void }[] };
export type Toast = { id: number; icon?: string; text: [string, string]; n?: number; at: number; warn?: boolean };

export type Settings = { hand: 'auto' | 'tool'; ui: 1 | 1.15 | 1.3; clock: 1 | 0.5; /** still leaves and lamps, plain panels */ calm: boolean; /** tools work nine tiles at a time */ wide: boolean; keys?: KeyMap; /** words in scenes appear at once */ quick?: boolean; /** names over the houses */ names?: 'auto' | 'always' | 'near' | 'off'; /** the way lies on the ground as well */ trail?: boolean; /** the task card, open or folded */ card?: boolean };
export class Game {
  s: State;
  panel: Panel | null = null;
  toasts: Toast[] = [];
  ver = 0;
  cfg: Settings = { hand: 'auto', ui: 1, clock: 1, calm: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion:reduce)').matches, wide: true };
  hadSave = false;
  private subs = new Set<() => void>();
  private n = 0;
  /** hooks the canvas loop fills in */
  on: { /** open a shop's list */ shop?: (k: string) => void; /** dusk falls on the square, and then */ fair?: (then: () => void) => void; /** where someone is just now, for the star on the map */ find?: (id: string) => { x: number; y: number; place: [string, string] | null } | null; /** the farmhouse has been arranged anew */ home?: () => void; night?: (at?: { x: number; y: number }) => void; /** play a scene, and then */ scene?: (s: Scene, then?: () => void) => void; /** the player's own face, for the words they say */ mug?: () => string; fade?: (mid: () => void) => void; field?: () => void; field2?: () => void; pet?: (k: string) => void; layout?: (id: 'A' | 'B' | 'C' | null) => void; where?: () => string; map?: () => { /** which way the player looks */ dir?: number; /** the way there, as the feet will go */ path?: [number, number][] | null; x: number; y: number; place: string; canvas: HTMLCanvasElement | null; posts: { id: string; name: [string, string]; x: number; y: number; been: boolean }[]; ride: ((id: string) => void) | null } } = {};
  constructor() {
    let raw: string | null = null;
    try { raw = localStorage.getItem(keep.at().save); this.cfg = { ...this.cfg, ...JSON.parse(localStorage.getItem(keep.at().cfg) ?? '{}') }; } catch { /* storage blocked */ }
    // left in the middle of the opening: it is told from the start again
    let s = S.read(raw); if (s?.tale.begun && !s.tale.opened) s = null;
    this.hadSave = !!s;
    this.s = s ?? S.fresh(); mendTale(this.s); setMe(this.s.me); watch(() => this.s);
  }
  sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  snap = () => this.ver;
  /** Nine tiles at a stroke comes with the first harvest; until then a tool turns one. */
  get wide() { return this.cfg.wide && (!this.s.tale.new17 || !!this.s.tale.first17); }
  touch() { this.note(); settleGuide(this); if (!this.panel) { settleAuto(this); wholeIsle(this); } this.ver++; for (const f of this.subs) f(); }
  /** What has just been finished or found for the first time. */
  private note() {
    const s = this.s, at = this.on.where?.() ?? '';
    for (const b of s.bag) if (b && !s.codex[b.id]) s.codex[b.id] = { day: s.day, at };
    if (s.tale.first17 && s.tale.new17 && !s.tale.wide17) { s.tale.wide17 = 1; if (this.cfg.wide) this.say(['You have the knack of it: tools now cover 3×3 tiles. R goes back to one.', '用顺手了：工具现在一次能管九格，按 R 换回一格'], { icon: 'hoe' }); }
    for (const e of S.news.splice(0)) { this.feats.push(e); cue(e.k === 'quest' ? 'morning' : 'level'); }
  }
  /** big moments, shown one after another at the top */
  feats: { k: 'quest' | 'find' | 'secret' | 'guide'; id: string; shown?: number }[] = [];
  /** the step just ticked off, for a moment's light on the card */ ticked: { id: string; at: number } | null = null;
  /** walking there by itself, until any key is touched */ auto = false;
  /** the card stands aside: the player is where it usually lies */ aside = false;
  /** what the canvas knows of the way: how far, over water or not */ way: { /** metres along the path, straight when it is not worked out yet */ m: number; via?: 'ferry' | 'door'; pier?: [string, string]; here?: boolean; /** the thing itself is on the other side of the door */ indoors?: boolean; /** nobody there before this hour */ rest?: number; none?: boolean } | null = null;
  /** the house whose card is open while walking */ card: string | null = null;
  save() { try { localStorage.setItem(keep.at().save, JSON.stringify(this.s)); keep.theSite()?.saved(); } catch { /* full or blocked: play on */ } }
  setCfg(c: Partial<Settings>) { Object.assign(this.cfg, c); try { localStorage.setItem(keep.at().cfg, JSON.stringify(this.cfg)); } catch { /* */ } this.touch(); }
  open(p: Panel | null) { if (p) { this.auto = false; this.card = null; const k = p.k === 'book' ? p.tab : p.k === 'shop' ? (p.kind === 'star' ? 'stars' : 'shop') : p.k === 'chest' ? (p.at === 'home' ? 'chest' : '') : ''; if (k === 'map' || k === 'stars' || k === 'shop' || k === 'chest') mark(this.s, k); } if (p?.k === 'talk' && !p.talk.note) this.sayer = p.talk.who; if (this.panel?.k === 'decor' && p?.k !== 'decor') this.on.home?.(); if (p?.k === 'talk') p.talk.lines = p.talk.lines.map((l, i) => fill(l, p.talk.by ? p.talk.by[i] || undefined : p.talk.note ? undefined : p.talk.who)); else if (p?.k === 'choice') { p.title = fill(p.title); p.body = fill(p.body); for (const o of p.options) o.label = fill(o.label); } if (p && !this.panel) cue('open'); if (!p && this.panel) cue('close'); this.panel = p; this.touch(); }
  toggle(tab: Tab) { if (this.panel?.k === 'book' && this.panel.tab === tab) this.open(null); else if (!this.panel || this.panel.k === 'book') { if (this.panel) cue('page'); this.open({ k: 'book', tab }); } }
  say(line: [string, string], o: { icon?: string; n?: number; warn?: boolean } = {}) {
    const text = fill(line);
    const last = this.toasts[this.toasts.length - 1], now = performance.now();
    if (last && last.text[0] === text[0] && last.icon === o.icon && now - last.at < 1600) { last.n = (last.n ?? 1) + (o.n ?? 1); if (o.n === undefined) last.n = undefined; last.at = now; }
    else this.toasts.push({ id: ++this.n, text, at: now, ...o });
    if (this.toasts.length > 5) this.toasts.shift();
    this.touch();
  }
  tick(now: number) { const k = this.toasts.length; this.toasts = this.toasts.filter((t) => now - t.at < 3400); if (k !== this.toasts.length) this.touch(); }
  got(list?: Stack[]) { for (const g of list ?? []) this.say(NAME(g.id), { icon: g.id, n: g.n }); }
  /** Report what an action did; the reason when it did nothing. */
  tell(d: Did) { if (d.ok) this.got(d.got); else if (d.why) { this.say(d.why, { warn: true }); cue('tick'); } this.touch(); return d.ok; }
  /** whoever was last spoken with, for the people page */ sayer: string | null = null;
  /** the step whose scene is on now */ staging: string | null = null;
  /** where scenes are played (stage.ts) */ stage: Stage | null = null;
  restart() { this.s = S.fresh(); setMe(); this.save(); this.on.field?.(); this.touch(); }
}
import { ITEMS } from './items.ts';
export const NAME = (id: string): [string, string] => [ITEMS[id]?.en ?? id, ITEMS[id]?.zh ?? id];
