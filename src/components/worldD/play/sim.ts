// The sandbox game's rules (round 9): a pure module, no drawing, so every
// rule can be tested on its own. The state is one plain object, kept under
// its own key in local storage. It never touches the real save, the real
// bag or coins, or the learning record.
import { CROP_RULES, FRUITS, ITEMS, STACK, type Fruit, type Recipe, type Season } from './items.ts';
import type { Crop } from './crops9.ts';

export const SAVE_KEY = 'o2i-island-sandbox-v1';
export const DAY_START = 6 * 60, DAY_END = 24 * 60, SEASON_DAYS = 14;
export const CAN_MAX = 40, ENERGY_MAX = 120, BAG = 36, BAR = 9, CHEST = 24;
export type Stack = { id: string; n: number };
export type Tile = {
  st: 'tilled' | 'wet' | 'dry' | 'harvested';
  crop?: Crop;
  /** watered nights in the present stage, and the stage 0..5 (6 picked, 7 withered) */
  d: number;
  stage: number;
  fert?: boolean;
  trellis?: boolean;
  sprinkler?: boolean;
  /** nights left bare: the lawn takes bare ground back */
  bare: number;
  seed: number;
};
export type Debris = 'weed' | 'stone' | 'twig' | 'stump';
export type Tree = { x: number; y: number; kind: Fruit; /** nights since planting */ age: number; fruit: number };
export type Placed = { k: 'scarecrow' | 'chest' | 'fence' | 'stonepath'; box?: (Stack | null)[] };
export type Weather = 'sun' | 'rain' | 'cloud' | 'snow' | 'wind';
export type QuestId = 'harvest' | 'learn' | 'mine' | 'neighbors' | 'ferry' | 'plant' | 'home' | 'museum' | 'secret' | 'works' | 'cert';
/** One piece of furniture standing in the house (or the yard). */
export type Stood = { k: string; v: number; x: number; y: number };
export type House = { level: number; paper: string; floor: string; put: Stood[] | null; yard: Stood[]; own: Record<string, number> };
export type Topic = { r: number; n: number; last: number; unit: number; run: number };
export type State = {
  v: 1;
  day: number;
  min: number;
  weather: Weather;
  tomorrow: Weather;
  gold: number;
  energy: number;
  can: number;
  bag: (Stack | null)[];
  sel: number;
  bin: Stack[];
  tiles: Record<string, Tile>;
  debris: Record<string, Debris>;
  placed: Record<string, Placed>;
  trees: Tree[];
  /** greenhouse bench and beds: tiles on the room's own grid */
  green: Record<string, Tile>;
  animals: { hay: number; fed: boolean; egg: number; duckegg: number; milk: number; wool: number };
  compost: { fiber: number; ready: number };
  learn: { asked: number; right: number; streak: number; stars: number; units: Record<string, [number, number]>; daily: { day: number; right: number; claimed: boolean }; wrong: string[]; seen: string[]; solved: string[]; topics: Record<string, Topic>; coins: number };
  quests: Partial<Record<QuestId, { n: number; done?: boolean; claimed?: boolean; early?: boolean }>>;
  friends: Record<string, { talk: number; pts: number; gift: number }>;
  mine: { deepest: number; seals: number[] };
  explored: Record<string, true>;
  pet: string;
  /** until this minute of the day the step is lighter (food) */
  pep: number;
  /** what the season's turn handed back and the bag had no room for */
  kept: Stack[];
  /** rooms entered, places found: id to the day */
  been: Record<string, number>;
  /** the collection book: first day and place each thing was found */
  codex: Record<string, { day: number; at: string }>;
  museum: Record<string, number>;
  /** hidden places found, puzzles solved, island projects finished */
  secrets: Record<string, number>;
  works: Record<string, number>;
  certs: Record<string, number>;
  tale: Record<string, number>;
  /** the name the player gave in the opening */ me?: string; /** and what they call their companion */ petName?: string;
  tips: Record<string, true>;
  /** what is followed on the map: a task, one step of it, and a place put down by hand */ track?: string; trackStep?: string; pin?: string;
  house: House;
  /** what people have asked for on the board, and how many were ever pinned up */ asks?: { id: number; who: string; item: string; n: number; w: number }[]; asked?: number;
  stats: { shipped: number; earned: number; harvested: number; mined: number; caught: number; helped?: number };
  log: string[];
};
export const tk = (x: number, y: number) => x + ',' + y;
export const un = (k: string) => k.split(',').map(Number) as [number, number];
export const seasonOf = (day: number) => (Math.floor((day - 1) / SEASON_DAYS) % 4) as Season;
export const inSeason = (id: string, day: number) => CROP_RULES[id.slice(5) as Crop]?.seasons.includes(seasonOf(day)) ?? true;
export const dayOfSeason = (day: number) => ((day - 1) % SEASON_DAYS) + 1;
export const yearOf = (day: number) => Math.floor((day - 1) / (SEASON_DAYS * 4)) + 1;

/** Small repeatable random: the same day gives the same night. */
export function rng(seed: number) {
  let s = (Math.imul(seed ^ 0x9e3779b9, 2654435761) >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function weatherFor(day: number): Weather {
  const r = rng(day * 77 + 5)(), s = seasonOf(day);
  if (day === 1) return 'sun';
  if (day === 3) return 'rain';
  if (s === 3) return r < 0.35 ? 'snow' : r < 0.55 ? 'cloud' : 'sun';
  if (s === 2) return r < 0.22 ? 'rain' : r < 0.42 ? 'wind' : r < 0.55 ? 'cloud' : 'sun';
  return r < 0.24 ? 'rain' : r < 0.36 ? 'cloud' : r < 0.46 ? 'wind' : 'sun';
}
/** A new islander arrives with nothing in the bag: no tools, no seeds, no coins.
 * `new17` marks a farm begun under these rules; older farms never carry it,
 * and nothing of theirs is taken away or given again. */
export function fresh(): State {
  const bag: (Stack | null)[] = Array(BAG).fill(null);
  return {
    v: 1, day: 1, min: DAY_START, weather: 'sun', tomorrow: weatherFor(2), gold: 0, energy: ENERGY_MAX, can: CAN_MAX, bag, sel: 0, bin: [],
    tiles: {}, debris: {}, placed: {}, trees: [], green: {},
    animals: { hay: 6, fed: true, egg: 0, duckegg: 0, milk: 0, wool: 0 },
    compost: { fiber: 0, ready: 0 },
    learn: { asked: 0, right: 0, streak: 0, stars: 0, units: {}, daily: { day: 1, right: 0, claimed: false }, wrong: [], seen: [], solved: [], topics: {}, coins: 0 },
    quests: { harvest: { n: 0 } }, friends: {}, mine: { deepest: 0, seals: [] }, explored: {}, pet: 'golden', pep: 0, kept: [], been: {}, codex: {}, museum: {}, secrets: {}, works: {}, certs: {}, tale: { new17: 1 }, tips: {},
    house: { level: 1, paper: 'rose', floor: 'plank', put: null, yard: [], own: {} },
    stats: { shipped: 0, earned: 0, harvested: 0, mined: 0, caught: 0 }, log: [],
  };
}

/** Coins for settling in, handed over by the teacher on the first morning. */
export const GRANT = 300;
/** What the first bed takes. */
export const NEEDS = ['hoe', 'can'] as const;
const inAny = (s: State, id: string) => count(s, id) > 0 || Object.values(s.placed).some((p) => p.box?.some((b) => b?.id === id));
export const owns = (s: State, id: string) => inAny(s, id);
/** Nobody can be left without a way on. Whatever of the hoe, the can and some
 * seed is missing, and cannot be paid for, the store lends or gives. */
export function helpFor(s: State): Stack[] {
  const out: Stack[] = []; let left = s.gold;
  for (const id of NEEDS) if (!inAny(s, id)) { if (left >= ITEMS[id].buy!) left -= ITEMS[id].buy!; else out.push({ id, n: 1 }); }
  const growing = [...Object.values(s.tiles), ...Object.values(s.green)].some((t) => t.crop), seeds = s.bag.some((b) => b && b.id.startsWith('seed_') && inSeason(b.id, s.day)), worth = [...s.bag, ...s.bin].reduce((a, b) => a + (b && ITEMS[b.id].cat !== 'tool' && ITEMS[b.id].cat !== 'seed' ? (ITEMS[b.id].sell ?? 0) * b.n : 0), 0);
  if (!growing && !seeds && left + worth < 6 * ITEMS.seed_carrot.buy!) out.push({ id: 'seed_carrot', n: 6 });
  return out;
}

/** The beds older trial farms began with; kept for the ready-made farms in
 * development. A new farm is open ground (farmwork.ts, start).
 * C ripe carrot, c one still growing, S/s strawberry, P/p potato sprouting,
 * T turned earth, H a bed already lifted; '.' grass. */
const BEDS: [number, number, string[]][] = [
  [0, 0, ['.CCC.', 'CCCCC', 'cCCC.']], // the kitchen bed
  [8, 1, ['.SSs', 'SSSs', 'sSS.']], // strawberries
  [0, 7, ['pPpP...', 'PpPpTT.', '..pTTTT']], // potatoes, half planted
  [10, 7, ['.TT', 'HTT', 'HH.']], // lifted already, partly turned again
];
const LEFT: Record<string, Tile> = {
  C: { st: 'wet', crop: 'carrot', stage: 5, d: 0, bare: 0, seed: 0 }, c: { st: 'dry', crop: 'carrot', stage: 3, d: 0, bare: 0, seed: 0 },
  S: { st: 'wet', crop: 'strawberry', stage: 3, d: 0, bare: 0, seed: 0 }, s: { st: 'dry', crop: 'strawberry', stage: 2, d: 0, bare: 0, seed: 0 },
  P: { st: 'dry', crop: 'potato', stage: 2, d: 0, bare: 0, seed: 0 }, p: { st: 'dry', crop: 'potato', stage: 1, d: 0, bare: 0, seed: 0 },
  T: { st: 'tilled', stage: 0, d: 0, bare: 0, seed: 0 }, H: { st: 'harvested', stage: 0, d: 0, bare: 0, seed: 0 },
};
export function starter(s: State, tx: number, ty: number) {
  for (const [bx, by, map] of BEDS) map.forEach((row, j) => [...row].forEach((ch, i) => {
    const q = LEFT[ch]; if (!q) return; const k = tk(tx + bx + i, ty + by + j);
    s.tiles[k] = { ...q, seed: (((bx + i) * 7 + (by + j) * 3) % 10) / 10 }; delete s.debris[k];
  }));
}

// ------------------------------------------------------------------ bag
export const count = (s: State, id: string) => s.bag.reduce((a, b) => a + (b?.id === id ? b.n : 0), 0);
export function room(bag: (Stack | null)[], id: string, n = 1) {
  let left = n;
  for (const b of bag) left -= b ? (b.id === id ? Math.max(0, STACK(id) - b.n) : 0) : STACK(id);
  return left <= 0;
}
/** Put things in; what does not fit comes back. */
export function give(bag: (Stack | null)[], id: string, n = 1, from = 0): number {
  for (const b of bag) if (b && b.id === id && n > 0) { const k = Math.min(n, STACK(id) - b.n); b.n += k; n -= k; }
  for (let i = from; i < bag.length && n > 0; i++) if (!bag[i]) { const k = Math.min(n, STACK(id)); bag[i] = { id, n: k }; n -= k; }
  if (from && n > 0) return give(bag, id, n);
  return n;
}
export function take(bag: (Stack | null)[], id: string, n = 1): boolean {
  if (bag.reduce((a, b) => a + (b?.id === id ? b.n : 0), 0) < n) return false;
  for (let i = bag.length - 1; i >= 0 && n > 0; i--) {
    const b = bag[i];
    if (!b || b.id !== id) continue;
    const k = Math.min(n, b.n);
    b.n -= k; n -= k;
    if (!b.n) bag[i] = null;
  }
  return true;
}
/** Move, stack or swap between two slots (of the bag or a chest). */
export function move(from: (Stack | null)[], i: number, to: (Stack | null)[], j: number) {
  const a = from[i], b = to[j];
  if (!a || (from === to && i === j)) return;
  if (b && b.id === a.id && STACK(a.id) > 1) {
    const k = Math.min(a.n, STACK(a.id) - b.n);
    b.n += k; a.n -= k;
    if (!a.n) from[i] = null;
    return;
  }
  to[j] = a; from[i] = b;
}
const ORDER = ['tool', 'seed', 'crop', 'fruit', 'goods', 'food', 'fish', 'place', 'material', 'ore'];
/** Tidy everything but the hotbar row. */
export function sortBag(bag: (Stack | null)[], keep = BAR) {
  const rest: Record<string, number> = {};
  for (let i = keep; i < bag.length; i++) { const b = bag[i]; if (b) rest[b.id] = (rest[b.id] ?? 0) + b.n; bag[i] = null; }
  const ids = Object.keys(rest).sort((a, b) => ORDER.indexOf(ITEMS[a].cat) - ORDER.indexOf(ITEMS[b].cat) || a.localeCompare(b));
  let i = keep;
  for (const id of ids) while (rest[id] > 0) { const k = Math.min(rest[id], STACK(id)); bag[i++] = { id, n: k }; rest[id] -= k; }
}
export const held = (s: State) => s.bag[s.sel];

// ------------------------------------------------------------- the field
export type Field = Record<string, Tile>;
export type Did = { ok: boolean; why?: [string, string]; got?: Stack[]; spent?: number };
const no = (en: string, zh: string): Did => ({ ok: false, why: [en, zh] });
// Round 11: work is never paid for in energy and the can never runs dry.
// The two old fields stay in the save so that older saves still load.
export function till(s: State, f: Field, k: string, seed = Math.random()): Did {
  const t = f[k];
  if (t && t.st !== 'harvested') return no('Already tilled', '这块地已经翻好了');
  f[k] = { st: s.weather === 'rain' && f === s.tiles ? 'wet' : 'tilled', d: 0, stage: 0, bare: 0, seed, ...(t?.trellis ? { trellis: true } : {}) };
  return { ok: true };
}
export function sow(s: State, f: Field, k: string, id: string): Did {
  const t = f[k], crop = id.slice(5) as Crop, rule = CROP_RULES[crop];
  if (!rule) return no('That isn’t a seed', '这不是种子');
  if (!t || t.sprinkler) return no('Till the ground first', '先用锄头翻地');
  if (t.crop) return no('Something grows here already', '这里已经种了东西');
  if (t.st === 'harvested') return no('Hoe out the old crop first', '先把茬子翻进土里');
  if (f === s.tiles && !rule.seasons.includes(seasonOf(s.day))) return no(rule.en + ' will not grow outdoors this season. Try the greenhouse.', rule.zh + '这个季节不能露天种，可以种在温室里。');
  if (!take(s.bag, id)) return no('No seeds left', '种子用完了');
  t.crop = crop; t.stage = 0; t.d = 0; t.bare = 0;
  bump(s, 'plant');
  return { ok: true };
}
export function fertilize(s: State, f: Field, k: string): Did {
  const t = f[k];
  if (!t || t.sprinkler) return no('Till the ground first', '先用锄头翻地');
  if (t.fert) return no('Already has compost', '这块地已经施过肥了');
  if (!take(s.bag, 'fert')) return no('No compost left', '堆肥用完了');
  t.fert = true;
  return { ok: true };
}
export function water(s: State, f: Field, k: string): Did {
  const t = f[k];
  if (!t || t.sprinkler) return no('Nothing to water here', '这里没有要浇的');
  if (t.st === 'wet') return no('The soil is wet already', '土已经是湿的');
  if (t.st !== 'harvested') t.st = 'wet';
  if (t.crop) s.tips.g_water = true;
  return { ok: true };
}
export const ripe = (t?: Tile) => !!t?.crop && t.stage === 5;
export function harvest(s: State, f: Field, k: string, r = Math.random): Did {
  const t = f[k];
  if (!t || !ripe(t)) return no('Not ripe yet', '还没有成熟');
  const crop = t.crop!, rule = CROP_RULES[crop];
  let n = rule.yield[0] + Math.floor(r() * (rule.yield[1] - rule.yield[0] + 1));
  if (t.trellis && rule.support) n++;
  const got: Stack[] = [{ id: crop, n }];
  if (crop === 'wheat') got.push({ id: 'hay', n: 1 });
  if (!room(s.bag, crop, n)) return no('The bag is full', '背包满了');
  for (const g of got) give(s.bag, g.id, g.n);
  if (rule.regrow) { t.stage = 6; t.d = 0; }
  else { t.crop = undefined; t.stage = 0; t.d = 0; t.st = 'harvested'; t.fert = false; t.bare = 0; }
  s.stats.harvested += n; if (s.tale.new17) s.tale.first17 ??= s.day;
  bump(s, 'harvest', n);
  return { ok: true, got };
}
/** Clear a plant (scythe) or level the soil (pick). */
export function clearTile(s: State, f: Field, k: string, tool: 'scythe' | 'pick'): Did {
  const t = f[k];
  if (!t) return no('Nothing here', '这里什么也没有');
  if (tool === 'scythe') {
    if (!t.crop || t.stage !== 7) return no('Nothing to cut', '没有要割的');
    t.crop = undefined; t.stage = 0; t.st = 'harvested';
    give(s.bag, 'fiber', 1);
    return { ok: true, got: [{ id: 'fiber', n: 1 }] };
  }
  const got: Stack[] = [];
  if (t.sprinkler) { give(s.bag, 'sprinkler'); got.push({ id: 'sprinkler', n: 1 }); }
  if (t.trellis) { give(s.bag, 'trellis'); got.push({ id: 'trellis', n: 1 }); }
  delete f[k];
  return { ok: true, got };
}
export function place(s: State, f: Field, k: string, id: string): Did {
  const t = f[k];
  if (id === 'sprinkler') {
    if (t?.crop) return no('A crop is in the way', '这里种着作物');
    if (!take(s.bag, id)) return no('None left', '没有了');
    f[k] = { st: 'tilled', d: 0, stage: 0, bare: 0, seed: 0.5, sprinkler: true };
    return { ok: true };
  }
  if (id === 'trellis') {
    if (!t || t.sprinkler || t.trellis) return no('Place it on tilled ground', '要立在翻好的土上');
    if (!take(s.bag, id)) return no('None left', '没有了');
    t.trellis = true;
    return { ok: true };
  }
  if (f !== s.tiles) return no('Not in here', '不能放在屋里');
  if (t || s.placed[k] || s.debris[k]) return no('Something is in the way', '这里放不下');
  if (!take(s.bag, id)) return no('None left', '没有了');
  s.placed[k] = { k: id as Placed['k'], ...(id === 'chest' ? { box: Array(CHEST).fill(null) } : {}) };
  return { ok: true };
}
export const DEBRIS_TOOL: Record<Debris, 'scythe' | 'pick' | 'axe'> = { weed: 'scythe', stone: 'pick', twig: 'axe', stump: 'axe' };
export function clearDebris(s: State, k: string, tool: string): Did {
  const d = s.debris[k];
  if (!d) return no('Nothing here', '这里什么也没有');
  const need = DEBRIS_TOOL[d];
  if (tool !== need) return no(`Use the ${ITEMS[need].en.toLowerCase()}`, `要用${ITEMS[need].zh}`);
  delete s.debris[k];
  const got: Stack[] = [d === 'weed' ? { id: 'fiber', n: 1 } : d === 'stone' ? { id: 'stone', n: 2 } : { id: 'wood', n: d === 'stump' ? 5 : 2 }];
  for (const g of got) give(s.bag, g.id, g.n);
  return { ok: true, got };
}

// ------------------------------------------------------------ the orchard
export const TREE_NIGHTS = 10;
/** 0 sapling, 1 young, 2 grown (leaf), 3 blossom, 4 green fruit, 5 ripe. */
export function treeStage(t: Tree, day: number): number {
  if (t.age < 3) return 0;
  if (t.age < TREE_NIGHTS) return 1;
  if (seasonOf(day) === 3) return 2;
  return t.fruit >= 3 ? 5 : t.fruit === 2 ? 4 : t.fruit === 1 && seasonOf(day) !== 2 ? 3 : 2; // no blossom in autumn
}
export function pickTree(s: State, t: Tree): Did {
  if (treeStage(t, s.day) !== 5) return no(FRUITS[t.kind].en + ' tree: the fruit is not ripe', FRUITS[t.kind].zh + '树：果子还没熟');
  if (!room(s.bag, t.kind, 3)) return no('The bag is full', '背包满了');
  give(s.bag, t.kind, 3);
  t.fruit = 0;
  return { ok: true, got: [{ id: t.kind, n: 3 }] };
}

// --------------------------------------------------------------- a night
function growField(s: State, f: Field, indoors: boolean, R: () => number, news: string[]) {
  const season = seasonOf(s.day);
  for (const k of Object.keys(f)) {
    const t = f[k];
    if (t.sprinkler) continue;
    if (t.crop && t.stage < 5 || t.stage === 6) {
      const rule = CROP_RULES[t.crop!];
      if (!indoors && !rule.seasons.includes(season)) { home(s, t, news); continue; }
      if (t.st === 'wet') {
        // ground that has rested for forty years: the first crop comes up in half the time
        t.d += s.tale.new17 && !s.tale.first17 && t.stage < 5 ? 2 : 1;
        if (t.stage === 6) { if (t.d >= rule.regrow!) { t.stage = 5; t.d = 0; } }
        else {
          // compost: one night less, taken from the longest wait
          const skip = t.fert && t.stage === 2 ? 1 : 0;
          let g = 0;
          while (t.stage < 5 && t.d >= Math.max(t.stage === 2 ? 1 : 0, rule.days[t.stage] - skip) && g++ < 5) { t.d -= rule.days[t.stage] - skip; t.stage++; if (t.d <= 0) { t.d = 0; if (rule.days[t.stage] !== 0) break; } }
        }
      }
    } else if (t.crop && t.stage === 5 && !indoors && !CROP_RULES[t.crop].seasons.includes(season)) home(s, t, news);
    if (!t.crop) { t.bare++; if (!indoors && t.bare > 4 && !t.trellis && R() < 0.35) { delete f[k]; continue; } }
    // the night dries the ground
    if (t.st === 'wet') t.st = t.crop ? 'dry' : 'tilled';
  }
}
/** The season turned: what is ripe goes to the shipping box, what was still
 * growing comes back as a seed. Nothing withers. */
function home(s: State, t: Tile, news: string[]) {
  const c = t.crop!, id = t.stage === 5 ? c : 'seed_' + c, n = t.stage === 5 ? CROP_RULES[c].yield[0] : 1;
  const e = s.kept.find((x) => x.id === id);
  if (e) e.n += n; else s.kept.push({ id, n });
  t.crop = undefined; t.stage = 0; t.d = 0; t.st = 'tilled'; t.bare = 0;
  if (!news.includes('season')) news.push('season');
}
export type NightReport = { sold: Stack[]; earned: number; ripe: number; news: string[] };
export type NightOpts = { grow?: (s: State) => void };
export function sleep(s: State, o: NightOpts = {}): NightReport {
  const news: string[] = [];
  // the shipping box is emptied and paid
  let earned = 0;
  for (const b of s.bin) earned += (ITEMS[b.id].sell ?? 0) * b.n;
  const sold = s.bin;
  s.stats.shipped += sold.reduce((a, b) => a + b.n, 0);
  s.stats.earned += earned;
  s.gold += earned;
  s.bin = [];
  s.day++;
  s.min = DAY_START;
  s.kept = [];
  s.weather = weatherFor(s.day);
  s.tomorrow = weatherFor(s.day + 1);
  const R = rng(s.day * 131);
  growField(s, s.tiles, false, R, news);
  growField(s, s.green, true, R, news);
  for (const k of s.kept) k.n = give(s.bag, k.id, k.n);
  for (const k of s.kept) if (k.n) s.bin.push({ id: k.id, n: k.n });
  s.kept = s.kept.filter((k) => k.n);
  for (const t of s.trees) { t.age++; if (t.age >= TREE_NIGHTS && t.fruit < 3 && seasonOf(s.day) !== 3 && (t.fruit > 0 || (s.day + t.x) % 2 === 0)) t.fruit++; }
  // morning water: rain and sprinklers
  if (s.weather === 'rain') for (const t of Object.values(s.tiles)) if (!t.sprinkler && t.st !== 'harvested') t.st = 'wet';
  for (const f of [s.tiles, s.green]) sprinkle(f);
  // the animals: fed ones give their goods
  const a = s.animals;
  a.fed = true; // the neighbours see to the troughs: hay is only an extra
  { a.egg = Math.min(6, a.egg + 2 + Math.floor(R() * 2)); a.duckegg = Math.min(3, a.duckegg + (R() < 0.6 ? 1 : 0)); a.milk = Math.min(4, a.milk + 1); if (s.day % 3 === 0) a.wool = Math.min(3, a.wool + 1); }
  if (s.compost.fiber >= 5) { s.compost.fiber -= 5; s.compost.ready += 2; }
  // new weeds now and then
  o.grow?.(s);
  s.pep = 0;
  s.learn.daily = { day: s.day, right: 0, claimed: false };
  for (const fr of Object.values(s.friends)) fr.talk = 0;
  return { sold, earned, ripe: Object.values(s.tiles).filter(ripe).length, news };
}
export function sprinkle(f: Field) {
  for (const k of Object.keys(f)) {
    if (!f[k].sprinkler) continue;
    const [x, y] = un(k);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const t = f[tk(x + i, y + j)]; if (t && !t.sprinkler && t.st !== 'harvested') t.st = 'wet'; }
  }
}

// ------------------------------------------------------- shop and craft
export function buy(s: State, id: string, n = 1): Did {
  const p = ITEMS[id].buy;
  if (!p) return no('Not for sale', '不出售');
  if (s.gold < p * n) return no('Not enough coins', '金币不够');
  if (!room(s.bag, id, n)) return no('The bag is full', '背包满了');
  s.gold -= p * n;
  // until the player has learned what the toolbar is, bought things lie in the bag proper
  give(s.bag, id, n, s.tale.new17 && !s.tale.bar17 ? BAR : 0);
  return { ok: true, got: [{ id, n }] };
}
export function sell(s: State, i: number, n: number): Did {
  const b = s.bag[i];
  if (!b || !ITEMS[b.id].sell) return no('They don’t buy that here', '这个不收');
  n = Math.min(n, b.n);
  s.gold += ITEMS[b.id].sell! * n;
  s.stats.earned += ITEMS[b.id].sell! * n;
  b.n -= n;
  if (!b.n) s.bag[i] = null;
  return { ok: true };
}
export function ship(s: State, i: number, n: number): Did {
  const b = s.bag[i];
  if (!b || !ITEMS[b.id].sell || ITEMS[b.id].cat === 'tool') return no('You can’t ship that', '这个不能出售');
  n = Math.min(n, b.n);
  const e = s.bin.find((x) => x.id === b.id);
  if (e) e.n += n; else s.bin.push({ id: b.id, n });
  b.n -= n;
  if (!b.n) s.bag[i] = null;
  return { ok: true };
}
export function craft(s: State, r: Recipe): Did {
  for (const [id, n] of r.need) if (count(s, id) < n) return no('You’re missing materials', '材料不够');
  if (!room(s.bag, r.id, r.n)) return no('The bag is full', '背包满了');
  for (const [id, n] of r.need) take(s.bag, id, n);
  give(s.bag, r.id, r.n);
  return { ok: true, got: [{ id: r.id, n: r.n }] };
}
/** Food is a treat, never a need: a lighter step for a while. */
export function eat(s: State, i: number): Did {
  const b = s.bag[i], e = b && ITEMS[b.id].energy;
  if (!b || !e) return no('That isn’t food', '这个不能吃');
  if (s.pep > s.min + 240) return no('You already have a speed boost', '现在脚步已经够轻快了，留着待会儿吃吧');
  s.pep = Math.max(s.pep, s.min) + 60 + e * 2;
  if (!--b.n) s.bag[i] = null;
  return { ok: true };
}

// ------------------------------------------------------------- learning
export const COINS = [10, 15, 20]; // for a problem answered right, by its level
/** A sandbox answer: stars, coins and the topic's record; nothing in the
 * real one. redo: the same problem again straight after reading its
 * solution pays nothing and stays in the notebook for a later day. */
export function answered(s: State, card: { id: string; unit: number; level?: number; skill?: string }, right: boolean, redo = false): number {
  const l = s.learn, u = (l.units['u' + card.unit] ??= [0, 0]);
  if (redo) return 0;
  const first = !l.solved.includes(card.id);
  if (card.skill) { const k = (l.topics[card.skill] ??= { r: 0, n: 0, last: 0, unit: card.unit, run: 0 }); k.n++; k.last = s.day; if (right) { k.r++; k.run++; } else k.run = 0; }
  l.asked++; u[1]++;
  if (!l.seen.includes(card.id)) l.seen.push(card.id);
  if (right) {
    l.right++; u[0]++; l.streak++; l.daily.right++;
    l.stars += l.wrong.includes(card.id) ? 2 : 1;
    l.wrong = l.wrong.filter((x) => x !== card.id);
    bump(s, 'learn');
    // coins only the first time each problem is solved: it cannot be farmed
    if (first) { l.solved.push(card.id); const c = COINS[card.level ?? 0] ?? 10; s.gold += c; l.coins += c; return c; }
  } else {
    l.streak = 0;
    if (!l.wrong.includes(card.id)) l.wrong.push(card.id);
  }
  return 0;
}

export const PRIZES: { id: string; n: number; stars: number }[] = [
  { id: 'fert', n: 5, stars: 2 }, { id: 'trellis', n: 4, stars: 3 }, { id: 'seed_grape', n: 3, stars: 4 },
  { id: 'sprinkler', n: 1, stars: 6 }, { id: 'sapling_peach', n: 1, stars: 8 }, { id: 'sapling_cherry', n: 1, stars: 8 },
];
export function redeem(s: State, i: number): Did {
  const p = PRIZES[i];
  if (s.learn.stars < p.stars) return no('Not enough stars', '学习星不够');
  if (!room(s.bag, p.id, p.n)) return no('The bag is full', '背包满了');
  s.learn.stars -= p.stars;
  give(s.bag, p.id, p.n);
  return { ok: true, got: [{ id: p.id, n: p.n }] };
}

// --------------------------------------------------------------- quests
// The first few teach by doing and follow one another; from "neighbors" on
// several stand open side by side and none of them ever runs out of time.
export type Quest = { id: QuestId; zh: string; en: string; dz: string; de: string; goal: number; gold: number; items?: Stack[]; furni?: [string, number]; after?: QuestId; /** its part of the game is not built yet: kept off the list until it is */ later?: true };
export const QUESTS: Quest[] = [
  { id: 'harvest', zh: '第一茬收成', en: 'First harvest', dz: '在屋前翻一小块地，种下种子，每天浇水。熟了走过去就能收下来。', de: 'Till a little ground by the house, plant seeds and water them each day. When they’re ripe, walk up and pick them.', goal: 3, gold: 60, items: [{ id: 'seed_carrot', n: 8 }] },
  { id: 'plant', zh: '种下自己的种子', en: 'Seeds of your own', dz: '锄地、播种、浇水各一下。工具一次管九格，按 R 可以换成一格。', de: 'Hoe, sow, water. A tool works nine tiles at once; press R for one.', goal: 9, gold: 60, items: [{ id: 'sprinkler', n: 1 }], after: 'harvest' },
  { id: 'learn', zh: '学习庭院的第一课', en: 'First lesson', dz: '屋子旁边的学习庭院有张桌子，答对 2 道题。做错不扣东西，还有提示。', de: 'Answer 2 problems at the table in the study courtyard. Mistakes cost nothing.', goal: 2, gold: 80, furni: ['desk', 0], after: 'harvest' },
  { id: 'neighbors', zh: '认识镇上的人', en: 'Meet the town', dz: '沿路往东南走到小镇，和 3 位镇民说说话。', de: 'Follow the road southeast to town and talk to 3 people.', goal: 3, gold: 80, items: [{ id: 'bread', n: 2 }], after: 'harvest' },
  { id: 'home', zh: '布置自己的屋子', en: 'Make it yours', dz: '在农舍里按 H，或翻开门边的册子，摆上一件收着的家具。', de: 'Press H inside the farmhouse, or open the book by the door, and place a piece of furniture.', goal: 1, gold: 60, furni: ['plant', 3], after: 'learn' },
  { id: 'museum', zh: '博物馆的第一件展品', en: 'First exhibit', dz: '小镇西口的博物馆刚开门，展柜还空着。带一样找到的东西给馆长。', de: 'The museum at the west gate has empty cases. Bring the curator something you found.', goal: 1, gold: 100, furni: ['globe', 0], after: 'neighbors' },
  { id: 'cert', zh: '学院的结业证书', en: 'An academy certificate', dz: '去数学学院的教室，在一张课桌前参加单元挑战：8 题里一次答对 6 题。', de: 'Sit down at a desk in the academy classroom and pass a unit challenge: six of eight right on the first try.', goal: 1, gold: 200, furni: ['trophy', 0], after: 'learn' },
  { id: 'works', zh: '修好第一样东西', en: 'Fix something up', dz: '岛上有几处荒废的地方。去镇政厅的公告板看看，挑一处修好。', de: 'Some places on the island have fallen idle. Read the board in the town hall and restore one.', goal: 1, gold: 150, furni: ['fireplace', 0], after: 'neighbors' },
  { id: 'secret', zh: '地图上没有的地方', en: 'Not on the map', dz: '听说有座小岛上开着山洞，雨林深处立着很老的石柱。找到一处隐藏的地方。', de: 'People talk about a cave on one of the islands, and old pillars deep in the rainforest. Find one hidden place.', goal: 1, gold: 120, furni: ['telescope', 0], after: 'neighbors' },
  { id: 'mine', zh: '北岭矿洞', en: 'The north mine', dz: '下到矿洞第 3 层，解开石门上的题。', de: 'Reach level 3 of the mine and open the sealed door.', goal: 3, gold: 150, items: [{ id: 'coal', n: 3 }], after: 'learn' },
  { id: 'ferry', zh: '出海', en: 'Out to sea', dz: '从码头坐一次渡船，去别的岛看看。', de: 'Take a ferry from any pier to another island.', goal: 1, gold: 60, items: [{ id: 'soup', n: 1 }], after: 'neighbors' },
];
/** Things that just happened, for the screen to announce. */
export const news: { k: 'quest' | 'find' | 'secret'; id: string }[] = [];
/** Into the bag; what does not fit waits in the cupboard at home. */
export function grant(s: State, id: string, n = 1) {
  const left = give(s.bag, id, n);
  if (!left) return;
  const box = (s.placed.home ??= { k: 'chest', box: Array(CHEST).fill(null) }).box!;
  const over = give(box, id, left);
  if (over && ITEMS[id].sell) s.bin.push({ id, n: over });
}
export const own = (s: State, k: string, v = 0, n = 1) => { const key = k + ':' + v; s.house.own[key] = (s.house.own[key] ?? 0) + n; };
export function bump(s: State, id: QuestId, n = 1) {
  const def = QUESTS.find((x) => x.id === id);
  if (!def) return;
  // counted from the first day, whether or not the task is on the list yet
  const q = (s.quests[id] ??= { n: 0, ...(def.after && !s.quests[def.after]?.claimed ? { early: true } : {}) });
  if (q.done) return;
  q.n = Math.min(def.goal, id === 'mine' ? Math.max(q.n, n) : q.n + n);
  if (q.n >= def.goal) { q.done = true; if (!q.early) claim(s, id); }
}
/** The first words with someone, small talk or story: from then on you know each other. */
export function meet(s: State, id: string) { const f = (s.friends[id] ??= { talk: 0, pts: 0, gift: 0 }); if (!f.pts) { f.pts = 2; bump(s, 'neighbors'); } }
/** The reward comes by itself the moment the task is done. */
export function claim(s: State, id: QuestId): Did {
  const q = s.quests[id], def = QUESTS.find((x) => x.id === id)!;
  if (!q?.done || q.claimed) return no('Not finished yet', '还没完成');
  q.claimed = true;
  s.gold += def.gold;
  for (const g of def.items ?? []) grant(s, g.id, g.n);
  if (def.furni) own(s, ...def.furni);
  news.push({ k: 'quest', id });
  for (const d of QUESTS) if (d.after === id) { const e = (s.quests[d.id] ??= { n: 0 }); delete e.early; if (e.done) claim(s, d.id); }
  return { ok: true, got: def.items };
}
/** Tasks on the list now: done ones last. */
export const openQuests = (s: State) => QUESTS.filter((q) => { const e = s.quests[q.id]; return e && !e.early && !e.claimed && !q.later; });

// ----------------------------------------------------------------- save
export function read(raw: string | null): State | null {
  try {
    const s = JSON.parse(raw ?? 'null') as State | null;
    if (!s || s.v !== 1 || !Array.isArray(s.bag) || typeof s.day !== 'number' || !(s.day > 0)) return null;
    const base = fresh(); base.tale = {}; if (s.gold === undefined) base.gold = 200;
    const out = { ...base, ...s, learn: { ...base.learn, ...s.learn }, animals: { ...base.animals, ...s.animals }, compost: { ...base.compost, ...s.compost }, stats: { ...base.stats, ...s.stats }, mine: { ...base.mine, ...s.mine }, house: { ...base.house, ...s.house } };
    out.quests = Object.fromEntries(Object.entries(out.quests).filter(([k]) => QUESTS.some((q) => q.id === k))) as State['quests'];
    for (const k of ['track', 'trackStep', 'pin'] as const) if (typeof s[k] !== 'string') delete out[k];
    out.me = typeof s.me === 'string' ? s.me.slice(0, 12) : undefined; out.petName = typeof s.petName === 'string' ? s.petName.slice(0, 12) : undefined;
    if (!out.tale.on && !out.tale.begun) out.tale.on = 1; // a farm from before the story: it begins with the next visit to town
    if (!out.tale.begun) out.tale.opened ??= out.day; // or from before the opening was played out: its companion is already home
    if (!out.tale.begun && !out.tale.petlater) out.tale.pet ??= 1;
    if (!Object.keys(out.quests).length) out.quests = { harvest: { n: 0 } };
    for (const q of QUESTS) if (q.after && out.quests[q.after]?.claimed && !out.quests[q.id]) out.quests[q.id] = { n: 0 };
    if (!s.learn?.solved) out.learn.solved = out.learn.seen.filter((x) => !out.learn.wrong.includes(x));
    out.bag = Array.from({ length: BAG }, (_, i) => { const b = s.bag[i]; return b && ITEMS[b.id] && b.n > 0 ? { id: b.id, n: Math.min(b.n, STACK(b.id)) } : null; });
    out.bin = (s.bin ?? []).filter((b) => ITEMS[b.id] && b.n > 0);
    for (const f of [out.tiles, out.green]) for (const k of Object.keys(f)) if (f[k].crop && !CROP_RULES[f[k].crop!]) delete f[k];
    return out;
  } catch {
    return null;
  }
}
