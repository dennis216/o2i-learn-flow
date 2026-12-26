// The painters: two or three workers that keep the ground ahead of the player
// painted, so walking never waits for it. Without workers (or without
// OffscreenCanvas in them) the game paints a few rows per frame by itself.
import { CXN, groundScene, type GroundScene, type Site } from './groundScene';
import { FARM_AREA } from './farmPlan';
import type { FarmGround } from './farmGround';
import type { Grid } from './world';
import type { Season } from './play/items.ts';
import { CHUNK, type ChunkJob } from './paint';

export type Tile = HTMLCanvasElement | ImageBitmap;
type Back = { farm?: Omit<FarmGround, 'bare'> & { bareMap: Uint8Array }; k: number; season: Season; run: number; ms: number; pic: ImageBitmap };
const FARM_CHUNKS = new Set<number>();
for (let y = Math.floor((FARM_AREA.y0 - 40) / CHUNK); y <= Math.floor((FARM_AREA.y1 + 40) / CHUNK); y++) for (let x = Math.floor((FARM_AREA.x0 - 40) / CHUNK); x <= Math.floor((FARM_AREA.x1 + 40) / CHUNK); x++) FARM_CHUNKS.add(y * CXN + x);
const able = () => typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof OffscreenCanvas.prototype.transferToImageBitmap === 'function' && (() => { try { return !!new OffscreenCanvas(2, 2).getContext('2d'); } catch { return false; } })();

export class Painters {
  private crew: Worker[] = []; private idle: Worker[] = []; private busy = new Map<number, number>(); private want: number[] = [];
  private own: GroundScene | null = null; private job: { k: number; season: Season; j: ChunkJob } | null = null;
  private run = 0; private season: Season = 0; private laid: Grid | null = null; private farmer: ((f: FarmGround) => void) | null = null;
  ms = 0;
  private site!: Site; private farmKnown = false;
  constructor(private done: (k: number, season: Season, pic: Tile, ms: number) => void) {
    if (!able()) return;
    try {
      const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
      for (let i = 0; i < n; i++) {
        const w = new Worker(new URL('./painter.worker.ts', import.meta.url), { type: 'module' });
        w.onmessage = (e: MessageEvent<Back>) => this.back(w, e.data);
        w.onerror = (e) => { if (import.meta.env.DEV) console.warn('painter', e.message); this.alone(); };
        this.crew.push(w);
      }
    } catch { this.alone(); }
  }
  /** What the ground depends on; the workers are already up and waiting for it. */
  begin(site: Site) { this.site = site; this.crew.forEach((w, i) => w.postMessage({ site, farmer: i === 0 })); }
  /** The home farm's own ground: the first painter makes it, the others and the game are given it. */
  farm(): Promise<FarmGround> {
    if (!this.crew.length) { const f = this.scene().farm(); this.own!.setFarm(f); return Promise.resolve(f); }
    return new Promise((r) => { this.farmer = r; });
  }
  /** The land as it is once the piers are laid: painting may begin. */
  start(g: Grid) { this.laid = g; this.own?.laid(g); for (const w of this.crew) { w.postMessage({ grid: g }); this.idle.push(w); } this.next(); }
  private scene() { if (!this.own) { this.own = groundScene(this.site); if (this.laid) this.own.laid(this.laid); } return this.own; }
  /** A worker failed: everything is painted here from now on. */
  private alone() {
    if (!this.crew.length) return; this.crew.forEach((w) => w.terminate()); this.crew = []; this.idle = []; this.busy.clear();
    if (!this.site) return; const f = this.scene().farm(); this.own!.setFarm(f); this.farmKnown = true; this.farmer?.(f); this.farmer = null;
  }
  private back(w: Worker, m: Back) {
    if (m.farm) {
      const { bareMap, ...f } = m.farm, bare = (x: number, y: number) => { const i = Math.round(x) - f.x0, j = Math.round(y) - f.y0; return i >= 0 && j >= 0 && i < f.W && j < f.H && !!bareMap[j * f.W + i]; };
      for (const o of this.crew) if (o !== w) o.postMessage({ farm: f });
      this.farmKnown = true; this.farmer?.({ ...f, bare } as FarmGround); this.farmer = null; this.next(); return;
    }
    if (this.busy.get(m.k) === m.run) this.busy.delete(m.k);
    this.idle.push(w);
    if (m.season === this.season) this.done(m.k, m.season, m.pic, m.ms); else m.pic.close();
    this.next();
  }
  private next() {
    // the farm's own chunks wait until its ground is worked out
    const ok = (k: number) => this.farmKnown || !FARM_CHUNKS.has(k);
    while (this.idle.length) { const i = this.want.findIndex(ok); if (i < 0) break; const k = this.want.splice(i, 1)[0]; if (this.busy.has(k)) continue; this.busy.set(k, ++this.run); this.idle.pop()!.postMessage({ k, season: this.season, run: this.run }); }
  }
  /** The chunks still wanted, dearest first. */
  ask(ks: number[], season: Season) { if (season !== this.season) { this.season = season; this.busy.clear(); this.job = null; } this.want = ks.filter((k) => !this.busy.has(k)); this.next(); }
  /** Without workers: paint for at most `ms` this frame; `all`: until nothing is wanted. */
  step(ms: number, all = false) {
    if (this.crew.length || !this.laid) return;
    const t0 = performance.now(), sc = this.scene();
    while ((this.job || this.want.length) && (all || performance.now() - t0 < ms)) {
      this.job ??= { k: this.want.shift()!, season: this.season, j: null as unknown as ChunkJob }; this.job.j ??= sc.job(this.job.k, this.job.season);
      if (this.job.j.step(all ? 1e9 : ms - (performance.now() - t0))) { const q = this.job; this.job = null; this.done(q.k, q.season, q.j.canvas, q.j.ms); }
    }
  }
  get quiet() { return !this.want.length && !this.busy.size && !this.job; }
  get many() { return this.crew.length; }
  stop() { this.crew.forEach((w) => w.terminate()); this.crew = []; this.idle = []; this.want = []; this.busy.clear(); }
}
