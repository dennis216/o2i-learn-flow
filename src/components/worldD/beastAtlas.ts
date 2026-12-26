// Round I: the farm animals and pets come from baked sprite atlases (one PNG
// per kind and coat, rows = action × direction, columns = frames). They are
// painted offline pixel by pixel (round I8: one cel painter, a skeleton per
// breed and view) so a sprite never has to be painted at runtime. Each atlas
// loads the first time its animal comes into view.

import meta from './assets/beasts/meta.json';

const urls = import.meta.glob('./assets/beasts/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
type Sheet = { w: number; h: number; ox: number; oy: number; acts: Record<string, number> };
const FARM = meta.farm as Record<string, Sheet>;
const PET = meta.pet as Record<string, Sheet>;
const DIRS = ['right', 'left', 'down', 'up'];

const imgs = new Map<string, HTMLImageElement>();
function img(name: string) {
  let im = imgs.get(name);
  if (!im) {
    im = new Image();
    im.src = urls[`./assets/beasts/${name}.png`];
    imgs.set(name, im);
  }
  return im.complete && im.naturalWidth ? im : null;
}

/** World px the body travels in one walk / run cycle, so feet do not slide. */
export const CYCLE: Record<string, { walk: number; run?: number }> = {
  horse: { walk: 11.9, run: 32 },
  cow: { walk: 8.75 },
  sheep: { walk: 6.1 },
  goat: { walk: 8 },
  pig: { walk: 5.7 },
  chicken: { walk: 6 },
  duck: { walk: 5.6 },
};

export const hasFarm = (sheet: string) => sheet in FARM;
export const farmActs = (sheet: string) => FARM[sheet]?.acts ?? {};
export const petActs = (breed: string) => PET[breed]?.acts ?? {};

function blit(c: CanvasRenderingContext2D, name: string, s: Sheet, act: string, dir: string, f: number, x: number, y: number) {
  const im = img(name);
  if (!im) return false;
  const names = Object.keys(s.acts);
  let ai = names.indexOf(act);
  if (ai < 0) ai = 0;
  const n = s.acts[names[ai]];
  const r = ai * 4 + Math.max(0, DIRS.indexOf(dir));
  c.drawImage(im, (((f % n) + n) % n) * s.w, r * s.h, s.w, s.h, Math.round(x) - s.ox, Math.round(y) - s.oy, s.w, s.h);
  return true;
}
/** Draw a farm animal (sheet = kind_coat). False until its atlas loads. */
export const drawFarm = (c: CanvasRenderingContext2D, sheet: string, act: string, dir: string, f: number, x: number, y: number) => blit(c, sheet, FARM[sheet], act, dir, f, x, y);
/** Draw a pet. False until its atlas loads. */
export const drawPetSheet = (c: CanvasRenderingContext2D, breed: string, act: string, dir: string, f: number, x: number, y: number) => blit(c, `pet_${breed}`, PET[breed], act, dir, f, x, y);
