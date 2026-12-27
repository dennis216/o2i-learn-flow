// The farm field beside the garden: till, water, sow, fertilize and harvest
// on a grid of tiles. Crops grow one stage per watered night, only in their
// seasons, and wither on the first day of a season they cannot grow in.
// Everything here is pure so the rules can be tested without a canvas.

export type Season = 0 | 1 | 2 | 3;
export type Shape =
  | 'root'
  | 'leaf'
  | 'head'
  | 'bush'
  | 'stalk'
  | 'vine'
  | 'flower'
  | 'grain'
  | 'gourd'
  | 'cactus'
  | 'tea'
  | 'pineapple';

export type Crop = {
  id: string;
  name: [string, string];
  seasons: Season[];
  /** Nights each growth stage takes; the crop is ripe after the last one. */
  stages: number[];
  /** Nights until it fruits again after a harvest; undefined = one harvest. */
  regrow?: number;
  seed: number;
  sell: number;
  shape: Shape;
  /** Produce colours: body, highlight, shadow. */
  tint: [number, number, number];
  /** Needs a stake to climb, and can't be walked through while alive. */
  trellis?: boolean;
  /** How many come off one plant. */
  yield?: number;
};

const c = (
  id: string,
  en: string,
  zh: string,
  seasons: Season[],
  stages: number[],
  seed: number,
  sell: number,
  shape: Shape,
  tint: [number, number, number],
  extra: Partial<Crop> = {},
): Crop => ({
  id,
  name: [en, zh],
  seasons,
  stages,
  seed,
  sell,
  shape,
  tint,
  ...extra,
});

/** In the order the crop pictures were supplied. */
export const CROPS: Crop[] = [
  c('carrot', 'Carrot', '胡萝卜', [0], [1, 1, 1], 1, 3, 'root', [3, 21, 2]),
  c(
    'coffee',
    'Coffee',
    '咖啡',
    [0, 1],
    [1, 2, 2, 3, 2],
    3,
    2,
    'bush',
    [19, 20, 1],
    {
      regrow: 2,
      yield: 4,
    },
  ),
  c('garlic', 'Garlic', '大蒜', [0], [1, 1, 1, 1], 2, 6, 'root', [15, 35, 18]),
  c(
    'bean',
    'Green bean',
    '青豆',
    [0],
    [1, 1, 1, 3, 4],
    6,
    4,
    'vine',
    [7, 8, 5],
    {
      regrow: 3,
      trellis: true,
    },
  ),
  c('kale', 'Kale', '甘蓝菜', [0], [1, 2, 2, 1], 7, 11, 'head', [15, 35, 30]),
  c(
    'parsnip',
    'Parsnip',
    '防风草',
    [0],
    [1, 1, 1, 1],
    2,
    4,
    'root',
    [10, 15, 9],
  ),
  c('potato', 'Potato', '土豆', [0], [1, 1, 1, 2, 1], 5, 8, 'root', [27, 9, 2]),
  c(
    'strawberry',
    'Strawberry',
    '草莓',
    [0],
    [1, 1, 2, 2, 2],
    10,
    12,
    'bush',
    [20, 25, 19],
    {
      regrow: 4,
    },
  ),
  c(
    'blueberry',
    'Blueberry',
    '蓝莓',
    [1],
    [1, 3, 3, 4, 2],
    8,
    5,
    'bush',
    [23, 11, 0],
    {
      regrow: 4,
      yield: 3,
    },
  ),
  c(
    'tulip',
    'Tulip',
    '郁金香',
    [0],
    [1, 1, 2, 2],
    2,
    3,
    'flower',
    [20, 25, 19],
  ),
  c(
    'corn',
    'Corn',
    '玉米',
    [1, 2],
    [2, 3, 3, 3, 3],
    15,
    5,
    'stalk',
    [12, 10, 9],
    {
      regrow: 4,
    },
  ),
  c('hops', 'Hops', '啤酒花', [1], [1, 1, 2, 3, 4], 6, 3, 'vine', [8, 30, 7], {
    regrow: 1,
    trellis: true,
  }),
  c(
    'pepper',
    'Hot pepper',
    '辣椒',
    [1],
    [1, 1, 1, 1, 1],
    4,
    4,
    'bush',
    [20, 21, 19],
    {
      regrow: 3,
    },
  ),
  c(
    'poppy',
    'Poppy',
    '虞美人',
    [1],
    [1, 2, 2, 2],
    10,
    14,
    'flower',
    [19, 20, 1],
  ),
  c(
    'sunflower',
    'Sunflower',
    '向日葵',
    [1, 2],
    [1, 2, 3, 2],
    20,
    8,
    'flower',
    [12, 10, 2],
    {
      yield: 1,
    },
  ),
  c(
    'tomato',
    'Tomato',
    '西红柿',
    [1],
    [2, 2, 2, 2, 3],
    5,
    6,
    'bush',
    [20, 21, 19],
    {
      regrow: 4,
    },
  ),
  c('wheat', 'Wheat', '小麦', [1, 2], [1, 1, 1, 1], 1, 3, 'grain', [12, 10, 9]),
  c(
    'bokchoy',
    'Bok choy',
    '小白菜',
    [2],
    [1, 1, 1, 1],
    5,
    8,
    'leaf',
    [30, 15, 29],
  ),
  c(
    'broccoli',
    'Broccoli',
    '西兰花',
    [2],
    [1, 1, 2, 2, 2],
    8,
    7,
    'head',
    [5, 6, 4],
    {
      regrow: 4,
    },
  ),
  c(
    'cranberry',
    'Cranberry',
    '蔓越莓',
    [2],
    [1, 2, 1, 1, 2],
    24,
    8,
    'bush',
    [19, 24, 1],
    {
      regrow: 5,
      yield: 2,
    },
  ),
  c(
    'eggplant',
    'Eggplant',
    '茄子',
    [2],
    [1, 1, 1, 1, 1],
    2,
    6,
    'bush',
    [22, 23, 0],
    {
      regrow: 5,
    },
  ),
  c('grape', 'Grape', '葡萄', [2], [1, 1, 2, 3, 3], 6, 8, 'vine', [22, 24, 0], {
    regrow: 3,
    trellis: true,
  }),
  c(
    'pumpkin',
    'Pumpkin',
    '南瓜',
    [2],
    [1, 2, 3, 4, 3],
    10,
    32,
    'gourd',
    [3, 21, 2],
  ),
  c(
    'cactus',
    'Cactus fruit',
    '仙人掌果',
    [0, 1, 2],
    [2, 2, 2, 3, 3],
    15,
    8,
    'cactus',
    [24, 25, 19],
    {
      regrow: 3,
    },
  ),
  c(
    'tea',
    'Tea leaves',
    '茶叶',
    [0, 1, 2],
    [4, 4, 4, 4, 4],
    50,
    5,
    'tea',
    [29, 30, 28],
    {
      regrow: 1,
    },
  ),
  c(
    'pineapple',
    'Pineapple',
    '菠萝',
    [1],
    [1, 3, 3, 4, 3],
    40,
    30,
    'pineapple',
    [12, 10, 27],
    {
      regrow: 7,
    },
  ),
  c('rice', 'Rice', '稻', [0], [1, 2, 2, 3], 4, 3, 'grain', [10, 15, 9]),
  c(
    'redcabbage',
    'Red cabbage',
    '红叶卷心菜',
    [1],
    [2, 1, 2, 2, 2],
    10,
    26,
    'head',
    [22, 24, 0],
  ),
  c(
    'artichoke',
    'Artichoke',
    '洋蓟',
    [2],
    [2, 2, 1, 2, 1],
    3,
    16,
    'head',
    [6, 7, 5],
  ),
  c(
    'amaranth',
    'Amaranth',
    '苋菜',
    [2],
    [1, 2, 2, 2],
    7,
    15,
    'grain',
    [24, 25, 19],
  ),
  c('yam', 'Yam', '山药', [2], [1, 3, 3, 3], 6, 16, 'root', [24, 3, 2]),
  c('radish', 'Radish', '萝卜', [1], [2, 1, 2, 1], 4, 9, 'root', [24, 25, 19]),
  c(
    'bluejazz',
    'Blue jazz',
    '蓝爵士',
    [0],
    [1, 2, 2, 2],
    3,
    5,
    'flower',
    [11, 14, 0],
  ),
  c(
    'spangle',
    'Summer spangle',
    '夏季亮片',
    [1],
    [1, 2, 3, 2],
    5,
    9,
    'flower',
    [12, 13, 11],
  ),
  c(
    'fairyrose',
    'Fairy rose',
    '玫瑰仙子',
    [2],
    [1, 4, 4, 3],
    20,
    29,
    'flower',
    [25, 15, 24],
  ),
];
export const crop = (id: string) => CROPS.find((k) => k.id === id);
export const ripeAt = (k: Crop) => k.stages.reduce((a, b) => a + b, 0);

export type Fertilizer = {
  id: string;
  name: [string, string];
  price: number;
  /** Extra chance of a silver or gold harvest. */
  quality?: number;
  /** Fraction taken off every growth stage. */
  speed?: number;
  /** Keeps the soil wet overnight with this chance. */
  wet?: number;
  /** Must go in before the seed. */
  early?: boolean;
};
export const FERTILIZERS: Fertilizer[] = [
  {
    id: 'basic',
    name: ['Basic fertilizer', '基础肥料'],
    price: 1,
    quality: 0.15,
  },
  {
    id: 'quality',
    name: ['Quality fertilizer', '高级肥料'],
    price: 3,
    quality: 0.3,
  },
  {
    id: 'grow',
    name: ['Speed-Gro', '生长激素'],
    price: 2,
    speed: 0.1,
    early: true,
  },
  {
    id: 'growplus',
    name: ['Deluxe Speed-Gro', '高级生长激素'],
    price: 4,
    speed: 0.25,
    early: true,
  },
  {
    id: 'soil',
    name: ['Basic retaining soil', '基础保湿土壤'],
    price: 1,
    wet: 0.33,
  },
  {
    id: 'soilplus',
    name: ['Quality retaining soil', '高级保湿土壤'],
    price: 3,
    wet: 0.66,
  },
];
export const fertilizer = (id: string) => FERTILIZERS.find((f) => f.id === id);

/** The field sits in the open meadow just below the garden fence. */
export const FIELD = { x: 664, y: 120, cols: 12, rows: 6, tile: 16 };
export const inField = (x: number, y: number, pad = 0) =>
  x >= FIELD.x - pad &&
  x < FIELD.x + FIELD.cols * FIELD.tile + pad &&
  y >= FIELD.y - pad &&
  y < FIELD.y + FIELD.rows * FIELD.tile + pad;
export function tileAt(x: number, y: number) {
  if (!inField(x, y)) return null;
  return {
    c: Math.floor((x - FIELD.x) / FIELD.tile),
    r: Math.floor((y - FIELD.y) / FIELD.tile),
  };
}
export const tileKey = (c: number, r: number) => c + ',' + r;
export const tileCentre = (c: number, r: number) => ({
  x: FIELD.x + c * FIELD.tile + FIELD.tile / 2,
  y: FIELD.y + r * FIELD.tile + FIELD.tile / 2,
});
/** Scarecrows guard every tile within this many tiles (a circle, as in the rules). */
export const SCARE = 8;

export type Plot = {
  /** The day the crop went in. */
  sown?: number;
  crop?: string;
  /** Nights of growth so far. */
  age?: number;
  /** Nights since the last harvest, for crops that fruit again. */
  again?: number;
  harvested?: boolean;
  /** The last day this tile was watered. */
  water?: number;
  fert?: string;
  dead?: boolean;
  /** A scarecrow stands here instead of soil. */
  scarecrow?: boolean;
};
export type Farm = {
  plots: Record<string, Plot>;
  /** Seeds, produce, fertilizer and scarecrows the player is carrying. */
  items: Record<string, number>;
  /** Produce left in the shipping bin, paid for overnight. */
  bin: Record<string, number>;
  /** The season the field last saw, to wither crops when it changes. */
  season?: number;
  /** Crows that came last night and what they ate, for the morning note. */
  crows?: number;
  paid?: number;
};
export const emptyFarm = (): Farm => ({ plots: {}, items: {}, bin: {} });

export type Quality = 0 | 1 | 2;
export const qualityKey = (id: string, q: Quality) =>
  q ? id + (q === 2 ? '*gold' : '*silver') : id;
export function parseItem(key: string) {
  const [base, mark] = key.split('*');
  const q: Quality = mark === 'gold' ? 2 : mark === 'silver' ? 1 : 0;
  return { base, q };
}
export function price(key: string) {
  const { base, q } = parseItem(key);
  const k = crop(base);
  if (!k) return 0;
  return Math.round(k.sell * [1, 1.25, 1.5][q]);
}

/** Effective nights in each stage, after any growth fertilizer. */
export function stagesOf(k: Crop, fert?: string) {
  const speed = fertilizer(fert ?? '')?.speed ?? 0;
  if (!speed) return k.stages;
  let cut = Math.ceil(ripeAt(k) * speed);
  const s = [...k.stages];
  for (let pass = 0; cut > 0 && pass < 3; pass++)
    for (let i = 0; i < s.length && cut > 0; i++)
      if (s[i] > 1) {
        s[i]--;
        cut--;
      }
  return s;
}
export function stageOf(p: Plot) {
  const k = crop(p.crop ?? '');
  if (!k) return -1;
  const s = stagesOf(k, p.fert);
  let n = p.age ?? 0;
  for (let i = 0; i < s.length; i++) {
    if (n < s[i]) return i;
    n -= s[i];
  }
  return s.length;
}
export function ripe(p: Plot) {
  const k = crop(p.crop ?? '');
  if (!k || p.dead) return false;
  const s = stagesOf(k, p.fert);
  if (p.harvested) return (p.again ?? 0) >= (k.regrow ?? Infinity);
  return stageOf(p) >= s.length;
}
/** Nights until the crop can be picked, for the little label over it. */
export function daysLeft(p: Plot) {
  const k = crop(p.crop ?? '');
  if (!k || p.dead) return 0;
  if (p.harvested) return Math.max(0, (k.regrow ?? 0) - (p.again ?? 0));
  return Math.max(
    0,
    ripeAt({ ...k, stages: stagesOf(k, p.fert) }) - (p.age ?? 0),
  );
}

export const tilled = (f: Farm, key: string) =>
  !!f.plots[key] && !f.plots[key].scarecrow;
export const wet = (p: Plot | undefined, day: number) => !!p && p.water === day;

function put(f: Farm, key: string, p: Plot | undefined): Farm {
  const plots = { ...f.plots };
  if (p) plots[key] = p;
  else delete plots[key];
  return { ...f, plots };
}
function take(f: Farm, id: string, n = 1): Farm | null {
  if ((f.items[id] ?? 0) < n) return null;
  const items = { ...f.items, [id]: f.items[id] - n };
  if (!items[id]) delete items[id];
  return { ...f, items };
}
export function give(f: Farm, id: string, n = 1): Farm {
  return { ...f, items: { ...f.items, [id]: (f.items[id] ?? 0) + n } };
}

export type Outcome = {
  farm: Farm;
  note?: string;
  got?: string;
  sound?: string;
};
type T = (en: string, zh: string) => string;

/** Break new ground with the hoe, or dig up a scarecrow. */
export function hoe(f: Farm, key: string, t: T): Outcome {
  const p = f.plots[key];
  if (p?.scarecrow)
    return {
      farm: give(put(f, key, undefined), 'scarecrow'),
      note: t('Scarecrow picked up', '收起了稻草人'),
      sound: 'pick',
    };
  if (p) return { farm: f, note: t('Already tilled', '这块地已经开垦了') };
  return { farm: put(f, key, {}), sound: 'hoe' };
}
export function water(f: Farm, key: string, day: number, t: T): Outcome {
  const p = f.plots[key];
  if (!p || p.scarecrow)
    return { farm: f, note: t('Till the soil first', '先用锄头开垦') };
  if (p.water === day)
    return { farm: f, note: t('Already watered today', '今天已经浇过了') };
  return { farm: put(f, key, { ...p, water: day }), sound: 'water' };
}
export function sow(
  f: Farm,
  key: string,
  id: string,
  day: number,
  season: number,
  t: T,
): Outcome {
  const p = f.plots[key];
  const k = crop(id);
  if (!k) return { farm: f };
  if (!p || p.scarecrow)
    return { farm: f, note: t('Till the soil first', '先用锄头开垦') };
  if (p.crop)
    return {
      farm: f,
      note: t('Something is already growing here', '这里已经种了东西'),
    };
  if (!k.seasons.includes(season as Season))
    return {
      farm: f,
      note: t(
        k.name[0] + " can't grow this season",
        k.name[1] + '这个季节种不了',
      ),
    };
  const left = take(f, 'seed:' + id);
  if (!left) return { farm: f, note: t('No seeds left', '种子用完了') };
  return {
    farm: put(left, key, { ...p, crop: id, sown: day, age: 0 }),
    sound: 'sow',
  };
}
export function fertilize(f: Farm, key: string, id: string, t: T): Outcome {
  const p = f.plots[key];
  const k = fertilizer(id);
  if (!k) return { farm: f };
  if (!p || p.scarecrow)
    return { farm: f, note: t('Till the soil first', '先用锄头开垦') };
  if (p.fert)
    return {
      farm: f,
      note: t('This tile already has fertilizer', '一格只能施一种肥料'),
    };
  if (k.early && p.crop && (p.age ?? 0) > 0)
    return {
      farm: f,
      note: t(
        'This must go in before the seed sprouts',
        '这种肥料要在发芽前施',
      ),
    };
  const left = take(f, 'fert:' + id);
  if (!left) return { farm: f, note: t('None left', '肥料用完了') };
  return { farm: put(left, key, { ...p, fert: id }), sound: 'sow' };
}
/** Roll a harvest's quality: fertilizer makes silver and gold likelier. */
export function quality(fert: string | undefined, roll: number): Quality {
  const bonus = fertilizer(fert ?? '')?.quality ?? 0;
  if (roll < 0.04 + bonus * 0.5) return 2;
  if (roll < 0.16 + bonus) return 1;
  return 0;
}
export function harvest(f: Farm, key: string, roll: number, t: T): Outcome {
  const p = f.plots[key];
  const k = crop(p?.crop ?? '');
  if (!p || !k) return { farm: f };
  if (p.dead)
    return {
      farm: put(f, key, { water: p.water, fert: p.fert }),
      note: t('Cleared the withered plant', '清掉了枯萎的植株'),
      sound: 'pick',
    };
  if (!ripe(p))
    return {
      farm: f,
      note: t(
        k.name[0] + ': ' + daysLeft(p) + ' more days',
        k.name[1] + '：还要 ' + daysLeft(p) + ' 天',
      ),
    };
  const q = quality(p.fert, roll);
  const got = qualityKey(k.id, q);
  let next = give(f, got, k.yield ?? 1);
  // Crops that fruit again stay; the rest leave tilled soil behind.
  next = put(
    next,
    key,
    k.regrow
      ? { ...p, harvested: true, again: 0 }
      : { water: p.water, fert: k.regrow ? p.fert : undefined },
  );
  return { farm: next, got, sound: 'pick' };
}
/** Scythe: clears withered plants and dead stalks, or harvests grain. */
export function scythe(f: Farm, key: string, roll: number, t: T): Outcome {
  const p = f.plots[key];
  if (!p?.crop) return { farm: f };
  const k = crop(p.crop);
  if (p.dead || (k && k.shape === 'grain' && ripe(p)))
    return harvest(f, key, roll, t);
  return { farm: f };
}
export function placeScarecrow(f: Farm, key: string, t: T): Outcome {
  const p = f.plots[key];
  if (p?.crop)
    return { farm: f, note: t('Something is growing here', '这里有作物') };
  const left = take(f, 'scarecrow');
  if (!left) return { farm: f };
  return { farm: put(left, key, { scarecrow: true }), sound: 'sow' };
}
export function guarded(f: Farm, key: string) {
  const [c, r] = key.split(',').map(Number);
  return Object.entries(f.plots).some(([k, p]) => {
    if (!p.scarecrow) return false;
    const [u, v] = k.split(',').map(Number);
    return Math.hypot(u - c, v - r) <= SCARE;
  });
}
export function ship(f: Farm, id: string, n: number): Farm {
  const left = take(f, id, n);
  if (!left) return f;
  return { ...left, bin: { ...left.bin, [id]: (left.bin[id] ?? 0) + n } };
}
export const binValue = (f: Farm) =>
  Object.entries(f.bin).reduce((a, [id, n]) => a + price(id) * n, 0);

const hash = (n: number) =>
  Math.abs(Math.sin(n * 91.17 + 3.3) * 43758.5453) % 1;

/**
 * Overnight: pay for shipped goods, grow watered crops, let crows at
 * unguarded ones, wither out-of-season crops on a new season, and wet
 * everything if the new day is rainy.
 */
export function overnight(
  f: Farm,
  day: number,
  next: { day: number; season: number; rain: boolean },
): Farm & { paid: number } {
  const paid = binValue(f);
  const plots: Record<string, Plot> = {};
  for (const [key, old] of Object.entries(f.plots)) {
    const p = { ...old };
    const k = crop(p.crop ?? '');
    const keep = fertilizer(p.fert ?? '')?.wet ?? 0;
    const wasWet = p.water === day;
    if (k && !p.dead && wasWet) {
      if (p.harvested) p.again = (p.again ?? 0) + 1;
      else p.age = (p.age ?? 0) + 1;
    }
    // Retaining soil sometimes keeps the tile wet into the next day.
    if (
      wasWet &&
      keep &&
      hash(day * 31 + key.length * 7 + key.charCodeAt(0)) < keep
    )
      p.water = next.day;
    if (next.rain && !p.scarecrow) p.water = next.day;
    plots[key] = p;
  }
  // A new season withers what can't grow in it, and ripe crops left unpicked.
  if (f.season !== undefined && f.season !== next.season)
    for (const p of Object.values(plots)) {
      const k = crop(p.crop ?? '');
      if (k && !k.seasons.includes(next.season as Season)) p.dead = true;
    }
  // Crows: one per 16 crops (at most 4), each with a 30% chance to eat an
  // unguarded crop that wasn't sown today.
  const growing = Object.entries(plots).filter(
    ([, p]) => p.crop && !p.dead && p.sown !== next.day,
  );
  let crows = 0;
  const birds = Math.min(4, Math.floor(growing.length / 16));
  const seen = { ...f, plots };
  for (let b = 0; b < birds; b++) {
    if (hash(day * 13 + b) >= 0.3) continue;
    for (let tries = 0; tries < 10; tries++) {
      const [key, p] =
        growing[Math.floor(hash(day * 7 + b * 11 + tries) * growing.length)];
      if (!p.crop || p.dead) continue;
      if (!guarded(seen, key)) {
        plots[key] = { water: p.water, fert: p.fert };
        crows++;
      }
      break;
    }
  }
  return {
    ...f,
    plots,
    bin: {},
    season: next.season,
    crows,
    paid,
  };
}

/** What the seed shop sells this season. */
export const catalogue = (season: number) =>
  CROPS.filter((k) => k.seasons.includes(season as Season));

/** Where the seed stand stands, just off the field's right edge. */
export const STAND = {
  x: FIELD.x + FIELD.cols * FIELD.tile + 16,
  y: FIELD.y + 22,
};
/** The shipping bin sits in the yard to the front right of the porch,
 * clear of the house's side wall: `right` is the house's own right edge
 * (the drawn house's, so a wider house moves it out). */
export const binSpot = (home: { x: number; y: number }, right = 64) => ({
  x: home.x + Math.max(80, right + 18),
  y: home.y + 10,
});

/** The display name of a seed packet, fertilizer bag, scarecrow or crop. */
export function farmName(id: string, t: T) {
  if (id === 'hoe') return t('Hoe', '锄头');
  if (id === 'can') return t('Watering can', '喷壶');
  if (id === 'scythe') return t('Scythe', '镰刀');
  if (id === 'scarecrow') return t('Scarecrow', '稻草人');
  if (id.startsWith('seed:')) {
    const k = crop(id.slice(5));
    return k ? t(k.name[0] + ' seeds', k.name[1] + '种子') : id;
  }
  if (id.startsWith('fert:')) {
    const f = fertilizer(id.slice(5));
    return f ? t(...f.name) : id;
  }
  const { base, q } = parseItem(id);
  const k = crop(base);
  if (!k) return id;
  const mark = [
    t('', ''),
    t(' (silver)', '（银星）'),
    t(' (gold)', '（金星）'),
  ][q];
  return t(...k.name) + mark;
}
