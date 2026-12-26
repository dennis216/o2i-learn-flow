// The kiln: every house is drawn from its volumes, which takes a tenth of a
// second to over a second each. A few workers do it side by side while the
// title shows, and paint the snowed-on versions before winter needs them.
// A build does not wait for that: it brings the houses already painted
// (assets/houses.bin, made by scripts/island/bake-houses.mjs) and only paints
// what the file lacks. While developing, everything is painted afresh.
import { stockArt, stockCast } from '../../islandHouseArt';
import type { HouseArt } from '@/viewlab/art/house';
import { unpack } from './bake.ts';
import packed from '../assets/houses.bin?url';

const SUN: [number, number] = [0.6, -0.35], LEANS = [0.5, 0.7, 0.8, 0.9, 1];
type Cast = ReturnType<HouseArt['shadow']>;
let taken: Promise<void> | null = null;
const take = () => (taken ??= (async () => {
  if (import.meta.env.DEV) return;
  try {
    const r = await fetch(packed); if (!r.ok || !r.body) return;
    const raw = new Uint8Array(await r.arrayBuffer());
    // some servers unpack .gz-like files themselves on the way
    const flat = raw[0] === 31 && raw[1] === 139 ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : raw;
    for (const h of unpack(flat) as { name: string; art: Omit<HouseArt, 'shadow'>; cast: Cast; more: Cast[] }[]) {
      if (asked.has(h.name + false)) continue;
      stockArt(h.name, false, 0, h.art, { sun: SUN, cast: h.cast }); h.more.forEach((c, i) => stockCast(h.name, [LEANS[i], SUN[1]], c));
      asked.add(h.name + false); done.add(h.name + false);
    }
  } catch { /* painted here instead */ }
})());
const done = new Set<string>(), asked = new Set<string>();
let pool: Worker[] = [], idle: Worker[] = [], queue: { name: string; winter: boolean }[] = [], left = 0, tell: (() => void)[] = [];
const next = (w: Worker) => { const q = queue.shift(); if (q) w.postMessage({ ...q, sun: SUN }); else idle.push(w); };
const finish = () => { if (left <= 0) { tell.forEach((f) => f()); tell = []; } };
function open() {
  if (pool.length || typeof Worker === 'undefined') return;
  for (let i = 0; i < Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)); i++) {
    const w = new Worker(new URL('./kiln.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<{ name: string; winter: boolean; art: Omit<HouseArt, 'shadow'>; cast: ReturnType<HouseArt['shadow']> | null }>) => {
      const m = e.data as unknown as { name: string; sun: [number, number]; more?: ReturnType<HouseArt['shadow']> }; if (m.more) { stockCast(m.name, m.sun, m.more); return; }
      const { name, winter, art, cast } = e.data;
      stockArt(name, winter, 0, art, cast ? { sun: SUN, cast } : null);
      done.add(name + winter); left--; next(w); finish();
    };
    // a worker that will not start: the houses are painted in place instead
    w.onerror = () => { queue = []; left = 0; finish(); };
    pool.push(w); idle.push(w);
  }
}
/** Paint these; resolves when nothing is left to do. */
export async function fire(names: string[], winter = false): Promise<void> {
  await take();
  if (names.every((n) => done.has(n + winter))) return;
  open(); if (!pool.length) return;
  for (const name of names) if (!asked.has(name + winter)) { asked.add(name + winter); left++; queue.push({ name, winter }); }
  while (idle.length && queue.length) next(idle.pop()!);
  return new Promise((r) => { tell.push(r); finish(); });
}
/** Share of the asked-for houses already painted, for the loading bar. */
export const progress = () => (asked.size ? done.size / asked.size : 0);
export const baked = (name: string, winter: boolean) => done.has(name + winter);
/** Let the workers go when the island is left. */
export function cool() { pool.forEach((w) => w.terminate()); pool = []; idle = []; queue = []; left = 0; asked.clear(); done.forEach((k) => asked.add(k)); tell = []; }
