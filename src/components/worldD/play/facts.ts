// What is worked out once and never changes: the landmarks' pictures and where
// every pier and moored boat lies. A build brings the answers along
// (assets/facts.json, made by scripts/island/bake-facts.mjs); while developing
// they are worked out afresh, so a change shows at once.
import { markArt, MARK_IDS, stockMark, type Mark } from './marks.ts';
import type { Pier } from './harbour.ts';
import type { BoatKind } from './boats.ts';
import packed from '../assets/facts.json?url';

export type Moorings = { piers: { a: Pier | null; b: Pier | null }[]; moored: { k: BoatKind; x: number; y: number; dir: number }[]; buoys: [number, number][] };
type Flat = Omit<Mark, 'img' | 'parts'> & { img: string; parts?: { m: Flat; dx: number; dy: number }[] };
type Facts = { marks: Record<string, Flat>; sea: Moorings };
export let moorings: Moorings | null = null;

const flat = (m: Mark): Flat => ({ ...m, img: m.img.toDataURL('image/png'), parts: m.parts?.map((p) => ({ ...p, m: flat(p.m) })) });
export const allFacts = (sea: Moorings): Facts => ({ marks: Object.fromEntries([...MARK_IDS].map((id) => [id, flat(markArt(id)!)])), sea });

const raise = async (m: Flat): Promise<Mark> => {
  const [img, parts] = await Promise.all([
    (async () => { const b = await createImageBitmap(await (await fetch(m.img)).blob()), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d')!.drawImage(b, 0, 0); b.close(); return c; })(),
    m.parts && Promise.all(m.parts.map(async (p) => ({ ...p, m: await raise(p.m) }))),
  ]);
  return { ...m, img, parts };
};
let taken: Promise<void> | null = null;
export const takeFacts = () => (taken ??= (async () => {
  if (import.meta.env.DEV) return;
  try {
    const f = (await (await fetch(packed)).json()) as Facts;
    await Promise.all(Object.entries(f.marks).map(async ([id, m]) => stockMark(id, await raise(m))));
    moorings = f.sea;
  } catch { /* worked out here instead */ }
})());
