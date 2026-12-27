// Working the land (round 9): what each thing in the hand does to the tile
// aimed at, the moment it strikes, and drawing all that stands in the
// field. The rules live in sim.ts; the ground itself is painted by farm.ts.
import { tree11 } from './flora';
import { TILE } from '../farmPlan';
import { Soil, type SoilTile } from '../farm';
import * as S from './sim.ts';
import type { Did, Field } from './sim.ts';
import type { Game } from './game.ts';
import { ITEMS, FRUITS, CROP_RULES, type Fruit } from './items.ts';
import { cropArt9, TALL, type Crop } from './crops9.ts';
import { snowed } from './sky.ts';
import { treeArt } from './trees9.ts';
import { iconCanvas } from './icons.ts';
import { toCanvas, type Img } from './pixel.ts';
import { TIMING, type ToolKind } from './tools.ts';
import { standArt, fenceArt, debrisArt, pathStone } from './props9.ts';
import { cue, toolSound } from '../../islandAudio';

export type Ground = { f: Field; soil: Soil; indoors: boolean };
export type Drawn = { y: number; draw: (g: CanvasRenderingContext2D) => void; box?: [number, number, number, number]; tag?: string };
export type Fx = {
  burst: (x: number, y: number, n: number, col: string[], up?: number, spread?: number) => void;
  fly: (id: string, x: number, y: number, delay?: number) => void;
  /** something thrown: from (x0, y0) at height z0 to the ground at (x1, y1) in `t` seconds */
  toss: (x0: number, y0: number, z0: number, x1: number, y1: number, t: number, col: string) => void;
  water: (x: number, y: number) => boolean;
  free: (tx: number, ty: number) => boolean;
  solid: (b: { x0: number; y0: number; x1: number; y1: number }, on: boolean) => void;
};
export type Swing = { kind: ToolKind; id: string; t: number; dur: number; hitT: number; hit?: () => void };
export type Plan = { kind: ToolKind; ok: boolean; run: () => Did | void; wide?: [number, number][] };
/** the tile aimed at first, then the eight round it */
const AROUND = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
const hash = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const cache = new Map<string, { c: HTMLCanvasElement; ox: number; oy: number }>();
const made = (k: string, f: () => Img) => { let s = cache.get(k); if (!s) { const a = f(); cache.set(k, (s = { c: toCanvas(a), ox: a.ox, oy: a.oy })); } return s; };
export const cropImg = (kind: Crop, stage: number, frame: number, v: number) => made(`c${kind}${stage}${frame}${v}`, () => cropArt9(kind, stage, frame, v));
export const treeImg = (kind: Fruit, stage: number, season: number, v: number) => made(`t${kind}${stage}${season}${v}`, () => treeArt(kind, stage, season, v));
/** Trees of the old orchard; State.trees holds them from the first day. */
export const ORCHARD: [number, number, Fruit][] = [
  [2458, 2704, 'apple'], [2514, 2702, 'apple'], [2608, 2704, 'apple'], [2456, 2764, 'orange'], [2512, 2766, 'orange'], [2566, 2764, 'peach'], [2620, 2766, 'peach'], [2484, 2828, 'cherry'], [2540, 2826, 'pear'], [2596, 2828, 'cherry'],
];

export class FarmWork {
  swing: Swing | null = null;
  out: Ground;
  /** the ground under the player now: the farm, a greenhouse bed, or none */
  here: Ground | null = null;
  private walls: { x0: number; y0: number; x1: number; y1: number }[] = [];
  /** Where the hand is as it works, in the ground's own pixels: [x, y, height]. */
  hand: [number, number, number] = [0, 0, 12];
  /** The state of a tile changes at once; what is seen of it follows, tile
   * by tile outward from where the tool struck. */
  private lag = 0; private struck: [number, number] | null = null;
  private due: { t: number; f: () => void }[] = [];
  private after(t: number, f: () => void) { if (t <= 0) f(); else this.due.push({ t, f }); }
  /** plants just taken: the picture stays a moment, shaken, while the hand takes the crop */
  private taken = new Map<string, { t: number; at: number; crop: Crop; stage: number; v: number; jx: number }>();
  private showAt = new Map<string, number>();
  private now = 0;
  shaken = new Map<string, number>();
  brushed = new Map<string, number>();
  constructor(public g: Game, soil: Soil, public fx: Fx) {
    this.out = { f: g.s.tiles, soil, indoors: false };
    this.here = this.out;
    this.start();
    this.sync();
  }
  /** First day: the orchard stands, the lawn has weeds and stones on it. */
  start() {
    const s = this.g.s;
    // nobody has tended the orchard for years: leaves, some blossom, nothing to pick yet
    if (!s.trees.length) s.trees = ORCHARD.map(([x, y, kind], i) => ({ x, y, kind, age: 30, fruit: s.tale.new17 ? [0, 1, 0, 0, 1, 0, 1, 0, 0, 1][i] : [3, 1, 3, 2, 0, 3, 1, 2, 3, 0][i] }));
    if (s.day === 1 && !Object.keys(s.debris).length && !Object.keys(s.tiles).length) { if (s.tale.new17) { this.wild(); this.litter(12, 7); } else { S.starter(s, 184, 167); this.litter(16, 7); } }
  }
  /** The ground a new islander finds: open lawn by the well, and round it, thinly, what forty years leave behind. */
  private wild() {
    const s = this.g.s, R = S.rng(17), kinds: S.Debris[] = ['weed', 'weed', 'twig', 'weed', 'stone', 'weed', 'twig', 'stone', 'weed', 'stump'];
    let n = 0;
    for (let tries = 0; n < 26 && tries < 900; tries++) {
      const cx = 169 + R() * 34, cy = 165 + R() * 18, k = 1 + Math.floor(R() * 3), kind = kinds[Math.floor(R() * kinds.length)];
      for (let j = 0; j < k && n < 26; j++) {
        const tx = Math.floor(cx + (R() - 0.5) * 3), ty = Math.floor(cy + (R() - 0.5) * 2.4), key = S.tk(tx, ty);
        // room for a first bed is left clear
        if (tx >= 183 && tx <= 191 && ty >= 166 && ty <= 172) continue;
        if (s.debris[key] || !this.lawn(tx, ty)) continue;
        s.debris[key] = j ? (kind === 'stump' ? 'twig' : kind) : kind; n++;
      }
    }
  }
  litter(n: number, seed: number) {
    const s = this.g.s, R = S.rng(seed), so = this.out.soil;
    const x0 = Math.floor(so.x0 / TILE), y0 = Math.floor(so.y0 / TILE), w = Math.floor(so.W / TILE), h = Math.floor(so.H / TILE);
    for (let i = 0, tries = 0; i < n && tries < n * 60; tries++) {
      // in drifts, thickest in the south field where no one has worked yet
      const cx = x0 + R() * w, cy = y0 + R() * h, k = 1 + Math.floor(R() * 4);
      if (cy < 2640 / TILE && R() < 0.75) continue;
      for (let j = 0; j < k && i < n; j++) {
        const tx = Math.floor(cx + (R() - 0.5) * 4), ty = Math.floor(cy + (R() - 0.5) * 3), key = S.tk(tx, ty);
        if (s.debris[key] || s.tiles[key] || s.placed[key] || !this.lawn(tx, ty)) continue;
        // the great field, the yards and the orchard are clear from the start
        if (tx * TILE > 2690 || (ty * TILE < 2840 && tx * TILE > 2440)) continue;
        const r = R();
        s.debris[key] = r < 0.58 ? 'weed' : r < 0.78 ? 'stone' : r < 0.94 ? 'twig' : 'stump';
        i++;
      }
    }
  }
  /** open lawn that could be broken: nothing built, planted or standing */
  lawn(tx: number, ty: number) {
    if (!this.out.soil.tillable(tx, ty) || !this.fx.free(tx, ty)) return false;
    const x = tx * TILE + 8, y = ty * TILE + 8;
    return !this.g.s.trees.some((t) => Math.abs(t.x - x) < 14 && y - t.y > -14 && y - t.y < 10);
  }
  /** Bring the painted soil and the solid things in line with the state. */
  sync(gr: Ground = this.out) {
    const s = this.g.s;
    gr.f = gr.indoors ? s.green : s.tiles;
    gr.soil.clear();
    for (const k of Object.keys(gr.f)) { const [x, y] = S.un(k); gr.soil.tiles.set(y * 4096 + x, this.look(gr.f[k])); }
    gr.soil.paintAll();
    if (!gr.indoors) this.fence();
  }
  fence() {
    for (const b of this.walls) this.fx.solid(b, false);
    this.walls = [];
    const add = (x0: number, y0: number, x1: number, y1: number) => { const b = { x0, y0, x1, y1 }; this.fx.solid(b, true); this.walls.push(b); };
    for (const [k, p] of Object.entries(this.g.s.placed)) {
      if (p.k === 'stonepath' || k === 'home') continue;
      const [x, y] = S.un(k), X = x * TILE, Y = y * TILE;
      if (p.k === 'fence') { const e = this.g.s.placed[S.tk(x + 1, y)]?.k === 'fence', d = this.g.s.placed[S.tk(x, y + 1)]?.k === 'fence'; add(X + 5, Y + 8, X + (e ? 21 : 11), Y + 13); if (d) add(X + 6, Y + 8, X + 10, Y + 28); }
      else add(X + 2, Y + 7, X + 14, Y + 14);
    }
    for (const [k, d] of Object.entries(this.g.s.debris)) if (d === 'stone' || d === 'stump') { const [x, y] = S.un(k); add(x * TILE + 4, y * TILE + 7, x * TILE + 12, y * TILE + 13); }
    for (const t of this.g.s.trees) add(t.x - 4, t.y - 4, t.x + 4, t.y + 1);
  }
  private look(t: S.Tile, wetT = 1): SoilTile {
    const st = t.st === 'wet' ? 'wet' : t.st === 'harvested' ? 'harvested' : t.crop && t.stage === 0 ? 'sown' : t.st === 'dry' || (t.crop && t.st === 'tilled') ? 'dry' : 'tilled';
    return { st, stage: 0, g: 0, dry: 1e9, seed: t.seed, still: true, sprinkler: false, wetT: st === 'wet' ? wetT : undefined };
  }
  redo(gr: Ground, k: string, dur = 0) {
    const [x, y] = S.un(k), t = gr.f[k];
    if (!t || !dur) { gr.soil.set(x, y, t ? this.look(t) : null); return; }
    // from the point struck, or from the side of the tile that lies nearest to it
    const X = x * TILE, Y = y * TILE, [ax, ay] = this.struck ?? [X + 8, Y + 8], cl = (v: number, a: number) => Math.min(a + 15, Math.max(a, v));
    gr.soil.spread(x, y, this.look(t), this.lag, dur, cl(ax, X), cl(ay, Y));
  }

  treeAt(x: number, y: number, r = 20) { let b: S.Tree | null = null, d = r; for (const t of this.g.s.trees) { const l = Math.hypot(t.x - x, (t.y - 4 - y) * 1.1); if (l < d) { d = l; b = t; } } return b; }
  shakeTree(t: S.Tree) { this.shaken.set(t.x + ',' + t.y, 0.55); this.fx.burst(t.x, t.y - 34, 7, ['#74bd48', '#46943a', '#b2e070'], 0.4, 2.4); }
  pick(t: S.Tree): Did {
    const d = S.pickTree(this.g.s, t);
    this.shakeTree(t);
    if (d.ok) for (let i = 0; i < 3; i++) this.fx.fly(t.kind, t.x - 12 + i * 11, t.y + 2, 0.5 + i * 0.12);
    return d;
  }
  /** Take what is ripe here into the bag. */
  reap(gr: Ground, k: string): Did {
    const t = gr.f[k], crop = t?.crop, stage = t?.stage ?? 5, sd = t?.seed ?? 0.5, [x, y] = S.un(k), d = S.harvest(this.g.s, gr.f, k), at = this.lag;
    if (d.ok) {
      this.taken.set(k, { t: at + 0.2, at, crop: crop!, stage, v: Math.floor(sd * 7.99) % 4, jx: Math.round((sd - 0.5) * 2) });
      this.after(at + 0.2, () => { this.fx.fly(crop!, x * TILE + 8, y * TILE + 8, 0.16); this.fx.burst(x * TILE + 8, y * TILE + 10, 6, ['#74bd48', '#805430', '#a67c48'], 0.8, 0.8); });
      this.lag += 0.12; this.redo(gr, k, 0.16); this.lag = at;
    }
    return d;
  }
  /** Everything ripe within a step of this tile. */
  reapAll(gr: Ground, tx: number, ty: number): Did {
    let any = false, last: Did = { ok: false, why: ['Nothing ripe here', '这里没有成熟的作物'] };
    let n = 0;
    for (const [i, j] of AROUND) { const q = S.tk(tx + i, ty + j); if (!S.ripe(gr.f[q])) continue; this.lag = n++ ? Math.hypot(i, j) * 0.085 + hash(tx + i, ty + j) * 0.05 : 0; const d = this.reap(gr, q); this.lag = 0; if (!d.ok) { last = d; break; } any = true; this.g.got(d.got); }
    return any ? { ok: true } : last;
  }
  /** What the thing in hand would do round tile (tx, ty): nine tiles at a
   * time for the plain field work, unless the player asked for one. */
  plan(id: string | undefined, tx: number, ty: number): Plan | null {
    const p = this.one(id, tx, ty);
    if (!id || !this.g.wide || !(['hoe', 'can', 'scythe', 'basket', 'fert'].includes(id) || (ITEMS[id].cat === 'seed' && !id.startsWith('sapling_')))) return p;
    const list = AROUND.map(([i, j]) => [tx + i, ty + j, this.one(id, tx + i, ty + j)] as const).filter((q) => q[2]?.ok && q[2].kind === (p?.kind ?? q[2].kind));
    if (!list.length) return p;
    return { kind: list[0][2]!.kind, ok: true, wide: list.map((q) => [q[0], q[1]]), run: () => {
      let end: Did | void;
      // the middle first, then its neighbours, then the corners, each a little after the last
      this.struck = [tx * TILE + 8, ty * TILE + 9];
      list.forEach((q, n) => { if (end) return; const d2 = Math.hypot(q[0] - tx, q[1] - ty); this.lag = n ? d2 * 0.085 + hash(q[0], q[1]) * 0.05 : 0; const d = q[2]!.run(); if (d && !d.ok) end = d; else if (d) this.g.got(d.got); });
      this.lag = 0; this.struck = null;
      return end;
    } };
  }
  /** The same on a single tile; null: nothing. */
  one(id: string | undefined, tx: number, ty: number): Plan | null {
    const s = this.g.s, gr = this.here, k = S.tk(tx, ty), x = tx * TILE + 8, y = ty * TILE + 8, fx = this.fx;
    if (!id) return null;
    const it = ITEMS[id];
    if (it.energy && it.cat !== 'seed') return { kind: 'eat', ok: true, run: () => { const d = S.eat(s, s.sel); if (d.ok) cue('loot'); return d; } };
    if (!gr) return null;
    const t = gr.f[k], deb = gr.indoors ? undefined : s.debris[k], open = gr.indoors ? gr.soil.tillable(tx, ty) : this.lawn(tx, ty);
    const tree = gr.indoors ? null : this.treeAt(x, y, 14);
    const done = (d: Did, dur = 0) => { if (d.ok) this.redo(gr, k, dur); return d; };
    const dirt = ['#76502c', '#4e311c', '#a67c48', '#5f9c44'], first = () => this.lag <= 0;
    if (deb && (id === 'hoe' || id === 'scythe' || id === 'axe' || id === 'pick')) {
      const need = S.DEBRIS_TOOL[deb], right = need === id || (id === 'hoe' && deb === 'weed');
      return { kind: id, ok: right, run: () => {
        const d = S.clearDebris(s, k, right ? need : id);
        if (d.ok) { fx.burst(x, y + 3, 10, deb === 'stone' ? ['#b0b0b2', '#86868e', '#5c5c68'] : deb === 'weed' ? ['#74bd48', '#46943a', '#b2e070'] : ['#b47a3c', '#8c5528', '#dcae68']); for (const g of d.got ?? []) fx.fly(g.id, x, y); this.fence(); }
        toolSound(need === 'pick' ? 'clink' : need === 'axe' ? 'chop' : 'swish');
        return d;
      } };
    }
    if (id === 'hoe') {
      if (s.placed[k]?.k === 'stonepath') return { kind: 'hoe', ok: true, run: () => { delete s.placed[k]; S.give(s.bag, 'stonepath'); toolSound('clink'); } };
      const ok = t ? t.st === 'harvested' && !t.crop : open && !s.placed[k];
      if (!ok && !t && !open) return { kind: 'hoe', ok: false, run: () => { toolSound('dig'); fx.burst(x, y + 3, 4, ['#9c7344', '#744f2c'], 0.6); } };
      return { kind: 'hoe', ok, run: () => {
        const d = done(S.till(s, gr.f, k), 0.17);
        // clods and torn grass jump where the blade goes in
        if (d.ok) { if (first()) toolSound('dig'); this.after(this.lag + (first() ? 0 : 0.03), () => { fx.burst(x, y + 3, first() ? 9 : 5, dirt, 0.9, 0.9); }); if (first()) fx.burst(x, y + 5, 7, ['#8c6437', '#76502c', '#5f9c44'], 1.5, 1.5); }
        return d;
      } };
    }
    if (id === 'can') return { kind: 'can', ok: !!t && t.st !== 'wet', run: () => {
      const d = S.water(s, gr.f, k);
      if (d.ok) {
        // drops leave the rose, fall in an arc, strike the ground; it darkens from there
        const [hx, hy, hz] = this.hand, lag = this.lag, n = this.lag ? 7 : 12;
        for (let i = 0; i < n; i++) this.after(lag + i * 0.02, () => fx.toss(hx + (Math.random() - 0.5) * 3, hy, hz, x - 7 + Math.random() * 14, y - 6 + Math.random() * 12, 0.15 + Math.random() * 0.06, i % 3 ? '#8ac8e8' : '#e4f6ff'));
        this.lag += 0.15; done(d, 0.3); this.lag = lag;
      }
      if (d.ok && first()) toolSound('splash');
      return d;
    } };
    if (id === 'scythe') return { kind: 'scythe', ok: !!t?.crop && (t.stage === 7 || (t.crop === 'wheat' && t.stage === 5)), run: () => {
      toolSound('swish');
      // a sweep takes a row of three
      let any = false;
      const dx = this.face[0] ? 0 : 1, dy = this.face[0] ? 1 : 0;
      for (const q of [-1, 0, 1]) {
        const kk = S.tk(tx + dx * q, ty + dy * q), tt = gr.f[kk], dd = gr.indoors ? undefined : s.debris[kk];
        if (tt?.crop === 'wheat' && tt.stage === 5) { const d = this.reap(gr, kk); if (d.ok) { any = true; this.g.got(d.got); } else return d; }
        else if (tt?.stage === 7) { const d = S.clearTile(s, gr.f, kk, 'scythe'); if (d.ok) { any = true; this.redo(gr, kk); this.g.got(d.got); fx.burst((tx + dx * q) * TILE + 8, (ty + dy * q) * TILE + 8, 6, ['#a08858', '#745c34']); } }
        else if (dd === 'weed') { const d = S.clearDebris(s, kk, 'scythe'); if (d.ok) { any = true; this.g.got(d.got); fx.burst((tx + dx * q) * TILE + 8, (ty + dy * q) * TILE + 8, 8, ['#74bd48', '#46943a', '#b2e070']); } }
        if (tt?.crop) this.brushed.set(kk, 0.5);
      }
      if (any) this.fence();
    } };
    if (id === 'axe') return { kind: 'axe', ok: false, run: () => { if (tree) { this.shakeTree(tree); return { ok: false, why: ['You can’t cut down fruit trees', '果树留着结果吧'] }; } toolSound('swish'); } };
    if (id === 'pick') {
      const pl = s.placed[k];
      if (pl) return { kind: 'pick', ok: true, run: () => { if (pl.box?.some(Boolean)) return { ok: false, why: ['Empty the chest first', '先把箱子里的东西拿出来'] }; if (!S.room(s.bag, pl.k)) return { ok: false, why: ['The bag is full', '背包满了'] }; delete s.placed[k]; S.give(s.bag, pl.k); toolSound('clink'); fx.fly(pl.k, x, y); this.fence(); return { ok: true, got: [{ id: pl.k, n: 1 }] }; } };
      return { kind: 'pick', ok: !!t && !t.crop, run: () => { if (t?.crop && t.stage !== 7) return { ok: false, why: ['A crop is growing here', '这里的作物还在长'] }; if (!t) { toolSound('clink'); return; } const d = done(S.clearTile(s, gr.f, k, 'pick')); if (d.ok) { toolSound('dig'); fx.burst(x, y + 3, 10, dirt); } return d; } };
    }
    if (id === 'basket') {
      const row = this.g.wide ? [[0, 0]] /* plan() goes over all nine */ : this.face[0] ? [[0, -1], [0, 0], [0, 1]] : [[-1, 0], [0, 0], [1, 0]], hit = row.map(([a, b]) => S.tk(tx + a, ty + b)).filter((q) => S.ripe(gr.f[q]));
      if (tree) return { kind: 'hand', ok: S.treeStage(tree, s.day) === 5, run: () => this.pick(tree) };
      return { kind: 'hand', ok: hit.length > 0, run: () => { if (!hit.length) return { ok: false, why: ['Nothing ripe here', '这里没有成熟的作物'] }; const at = this.lag; for (const [n, q] of hit.entries()) { this.lag = at + n * 0.08; const d = this.reap(gr, q); this.lag = at; if (!d.ok) return d; this.g.got(d.got); } if (at <= 0) cue('pick'); } };
    }
    if (id === 'rod') return null;
    if (id.startsWith('sapling_')) return { kind: 'hand', ok: this.roomForTree(tx, ty), run: () => {
      if (gr.indoors) return { ok: false, why: ['Trees need open grass', '果树要种在室外'] };
      if (!this.roomForTree(tx, ty)) return { ok: false, why: ['A tree needs one empty tile on every side', '树苗四周要留一格空地'] };
      if (!S.take(s.bag, id)) return { ok: false };
      s.trees.push({ x: tx * TILE + 8, y: ty * TILE + 13, kind: id.slice(8) as Fruit, age: 0, fruit: 0 });
      toolSound('dig'); fx.burst(x, y + 3, 10, dirt); this.fence();
      this.g.say([FRUITS[id.slice(8) as Fruit].en + ' sapling planted', FRUITS[id.slice(8) as Fruit].zh + '树苗种下了'], { icon: id });
      return { ok: true };
    } };
    if (it.cat === 'seed') return { kind: 'seed', ok: !!t && !t.crop && !t.sprinkler && t.st !== 'harvested', run: () => {
      const d = S.sow(s, gr.f, k, id);
      if (d.ok) {
        // seeds out of the hand, three or four to a tile; the earth closes over them
        const [hx, hy, hz] = this.hand, lag = this.lag;
        for (let i = 0; i < 4; i++) this.after(lag + i * 0.016, () => fx.toss(hx, hy, hz, x - 5 + i * 3.4, y - 3 + (i & 1) * 5, 0.17 + i * 0.012, i & 1 ? '#f0dca0' : '#c89a58'));
        this.showAt.set(k, this.now + lag + 0.19); this.lag += 0.17; done(d, 0.16); this.lag = lag;
        this.after(lag + 0.2, () => fx.burst(x, y + 2, 4, ['#8c6437', '#76502c', '#a67c48'], 0.4, 0.5));
        if (first()) cue('sow');
      }
      return d;
    } };
    if (id === 'fert') return { kind: 'seed', ok: !!t && !t.fert && !t.sprinkler, run: () => { const d = done(S.fertilize(s, gr.f, k)); if (d.ok) { if (first()) cue('sow'); this.after(this.lag, () => fx.burst(x, y, 8, ['#5c3a20', '#3a2416', '#805430'], 0.5)); } return d; } };
    if (it.cat === 'place') {
      const ok = id === 'trellis' ? !!t && !t.trellis && !t.sprinkler : id === 'sprinkler' ? (t ? !t.crop : open) : !gr.indoors && open && !t && !s.placed[k] && !deb;
      return { kind: 'hand', ok, run: () => { if (!ok && !t && !open) return { ok: false, why: ['It can’t go here', '这里放不下'] }; const d = done(S.place(s, gr.f, k, id)); if (d.ok) { toolSound(id === 'stonepath' ? 'clink' : 'chop'); if (!gr.indoors) this.fence(); } return d; } };
    }
    return null;
  }
  roomForTree(tx: number, ty: number) {
    const s = this.g.s;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = S.tk(tx + i, ty + j); if (s.tiles[k] || s.placed[k] || s.debris[k] || !this.lawn(tx + i, ty + j)) return false; }
    return !s.trees.some((t) => Math.hypot(t.x - tx * TILE - 8, t.y - ty * TILE - 8) < 36);
  }
  face: [number, number] = [0, 1];
  begin(kind: ToolKind, id: string, hit: () => void) { const [dur, at] = TIMING[kind]; this.swing = { kind, id, t: 0, dur, hitT: at, hit }; }
  step(dt: number) {
    const w = this.swing; this.now += dt;
    if (this.due.length) { const go = this.due.filter((q) => (q.t -= dt) <= 0); if (go.length) { this.due = this.due.filter((q) => q.t > 0); for (const q of go) q.f(); } }
    for (const [k, q] of this.taken) { q.t -= dt; q.at -= dt; if (q.t <= 0) this.taken.delete(k); }
    for (const [k, t] of this.showAt) if (t <= this.now) this.showAt.delete(k);
    if (w) { w.t += dt; if (w.hit && w.t >= w.hitT) { const h = w.hit; w.hit = undefined; h(); } if (w.t >= w.dur) this.swing = null; }
    for (const m of [this.shaken, this.brushed]) for (const [k, v] of m) { if (v - dt <= 0) m.delete(k); else m.set(k, v - dt); }
  }

  // ------------------------------------------------------------ drawing
  flat(g: CanvasRenderingContext2D, ox: number, oy: number, W: number, H: number) {
    for (const [k, p] of Object.entries(this.g.s.placed)) if (p.k === 'stonepath') { const [x, y] = S.un(k); if (x * TILE < ox + W && x * TILE + 16 > ox && y * TILE < oy + H && y * TILE + 16 > oy) g.drawImage(pathStone(Math.floor(hash(x, y) * 4)), x * TILE - 1, y * TILE - 1); }
  }
  items(gr: Ground, clock: number, ox: number, oy: number, W: number, H: number, wind: number, feet: [number, number][]): Drawn[] {
    const out: Drawn[] = [], s = this.g.s, season = S.seasonOf(s.day), see = (x: number, y: number, up: number, sd = 40) => x > ox - sd && x < ox + W + sd && y > oy - 20 && y < oy + H + up;
    for (const k of Object.keys(gr.f)) {
      const t = gr.f[k], [tx, ty] = S.un(k), x = tx * TILE + 8, y = ty * TILE + 12 + (t.crop ? Math.round((hash(tx * 3, ty * 5) - 0.5) * 2.4) : 0);
      if (!see(x, y, 50, 24)) continue;
      if (t.sprinkler) { out.push({ y, draw: (g) => sprinkler(g, x, y, clock, s.min < 6 * 60 + 90) }); continue; }
      if (t.trellis) { const a = standArt('trellis'); out.push({ y: y - 4, draw: (g) => g.drawImage(a.c, x - a.ox, y - a.oy + 1) }); }
      if (t.fert && !t.crop) out.push({ y: y - 9, draw: (g) => { g.fillStyle = '#2c1c12'; for (const [a, b] of [[-5, -6], [2, -3], [5, -8], [-1, -9], [-6, 0], [3, 1]]) g.fillRect(x + a, y + b, 2, 1); } });
      const tk = this.taken.get(k);
      if (tk) { // held by the hand: it shakes, gives, and is gone
        const a = cropImg(tk.crop, tk.stage, tk.at > 0 ? 1 : Math.sin(clock * 60) > 0 ? 2 : 0, tk.v), up = tk.at > 0 ? 0 : Math.round((1 - tk.t / 0.2) * 3);
        out.push({ y, draw: (g) => { foot(g, x + tk.jx, y); g.drawImage(a.c, x + tk.jx - a.ox, y - a.oy - up); } }); continue;
      }
      if (!t.crop || this.showAt.has(k)) continue;
      const jx = Math.round((t.seed - 0.5) * 2), v = Math.floor(t.seed * 7.99) % 4;
      // plants sway in the wind, and part when someone walks through
      const near = feet.some(([a, b]) => Math.abs(a - x) < 9 && Math.abs(b - y) < 8), ph = Math.sin(clock * (1.3 + wind) + x * 0.045 + y * 0.03) + Math.sin(clock * 0.7 + x * 0.02) * 0.5;
      const fr = this.brushed.has(k) || near ? (Math.sin(clock * 22) > 0 ? 2 : 0) : ph > 1.05 - wind * 0.5 ? 2 : ph < -1.25 + wind * 0.4 ? 0 : 1;
      const a = cropImg(t.crop, t.stage, fr, v), tall = (TALL[t.crop] ?? 9) <= t.stage && t.stage !== 7, ripe = t.stage === 5 && (clock * 0.21 + t.seed * 5) % 1 < 0.035;
      out.push({ y: y + (t.seed - 0.5), draw: (g) => { if (t.stage > 0) foot(g, x + jx, y, t.stage === 1 ? 2 : t.stage === 2 ? 3 : 5); g.drawImage(a.c, x + jx - a.ox, y - a.oy); if (ripe) { g.fillStyle = '#fff6d0'; g.fillRect(x + jx - 2 + (v & 1) * 3, y - 6 - v, 1, 1); g.fillRect(x + jx - 1 + (v & 1) * 3, y - 7 - v, 1, 1); } }, box: tall ? [x - 8, y - 36, 16, 34] : undefined });
    }
    if (gr.indoors) return out;
    const cold = (c: HTMLCanvasElement) => (season === 3 ? snowed(c) : c);
    for (const [k, d] of Object.entries(s.debris)) { const [tx, ty] = S.un(k), x = tx * TILE + 8, y = ty * TILE + 13; if (!see(x, y, 20, 14)) continue; const a = debrisArt(d, Math.floor(hash(tx, ty) * 3), season); out.push({ y: y - 2, draw: (g) => g.drawImage(cold(a.c), x - a.ox, y - a.oy) }); }
    for (const [k, p] of Object.entries(s.placed)) {
      if (p.k === 'stonepath' || k === 'home') continue;
      const [tx, ty] = S.un(k), x = tx * TILE + 8, y = ty * TILE + 13;
      if (!see(x, y, 50, 24)) continue;
      if (p.k === 'fence') { const n = (a: number, b: number) => s.placed[S.tk(tx + a, ty + b)]?.k === 'fence', a = fenceArt(n(1, 0), n(-1, 0), n(0, 1), n(0, -1)); out.push({ y, draw: (g) => g.drawImage(cold(a.c), x - a.ox, y - a.oy) }); }
      else { const a = standArt(p.k), sway = p.k === 'scarecrow' && Math.sin(clock * 1.7 + x) > 0.9 ? 1 : 0; out.push({ y, draw: (g) => { g.fillStyle = 'rgba(20,34,20,.3)'; g.fillRect(x - 7, y - 1, 15, 3); g.drawImage(cold(a.c), x - a.ox + sway, y - a.oy); }, box: p.k === 'scarecrow' ? [x - 10, y - 34, 20, 32] : undefined }); }
    }
    s.trees.forEach((t, i) => {
      if (!see(t.x, t.y, 96, 44)) return;
      const st = S.treeStage(t, s.day), v = Object.keys(FRUITS).indexOf(t.kind), a = st < 2 ? tree11('sapling', st * 2 + (i % 2), season) : tree11('fruit', v + i, season, 0, t.kind + ':' + st), q = this.shaken.get(t.x + ',' + t.y), dx = q ? Math.round(Math.sin(clock * 46) * 1.7 * (q / 0.55)) : 0;
      out.push({ y: t.y, draw: (g) => g.drawImage(a.img, t.x - a.ox + dx, t.y - a.oy), box: st > 1 ? [t.x - a.ox, t.y - a.oy, a.img.width, a.img.height - 14] : undefined, tag: 'tree' });
    });
    return out;
  }
}
/** A plant's own shade on the earth at its foot, falling a little to the right. */
function foot(g: CanvasRenderingContext2D, x: number, y: number, r = 5) { g.fillStyle = 'rgba(24,12,6,.34)'; g.fillRect(x - r + 1, y - 1, r * 2, 1); g.fillRect(x - r, y, r * 2 + 3, 1); g.fillRect(x - r + 2, y + 1, r * 2, 1); }
function sprinkler(g: CanvasRenderingContext2D, x: number, y: number, clock: number, on: boolean) {
  const a = standArt('sprinkler');
  g.drawImage(a.c, x - a.ox, y - a.oy);
  if (!on) return;
  for (let i = 0; i < 4; i++) {
    const b = clock * 2.6 + (i * Math.PI) / 2;
    for (let r = 4; r <= 22; r += 2) {
      if ((r + Math.floor(clock * 14)) % 4 === 0) continue;
      const u = r / 22, px = Math.round(x + Math.cos(b - r * 0.035) * r), py = Math.round(y - 9 + Math.sin(b - r * 0.035) * r * 0.6 - Math.sin(u * 2.6) * 5 + u * u * 9);
      g.fillStyle = r > 17 ? 'rgba(190,228,248,.6)' : 'rgba(224,244,255,.92)';
      g.fillRect(px, py, 1, 1);
    }
  }
}
export const dayName = (id: string) => CROP_RULES[id as Crop]?.zh ?? id;
export { iconCanvas };
