import type { IslandSave } from './island.ts';

// Fish in the river by the jetty. Each kind keeps its own season, hours and
// weather, so coming back at another time is worth it.
export type Fish = {
  id: string;
  name: [string, string];
  seasons: number[];
  hours: [number, number];
  rain?: boolean;
  // How restless it is on the line, 1 calm to 5 wild.
  fight: number;
};
export const fishes: Fish[] = [
  {
    id: 'minnow',
    name: ['Silver minnow', '银鲦'],
    seasons: [0, 1, 2, 3],
    hours: [6, 20],
    fight: 1,
  },
  {
    id: 'trout',
    name: ['Creek trout', '溪鳟'],
    seasons: [0, 2],
    hours: [6, 18],
    fight: 3,
  },
  {
    id: 'carp',
    name: ['Golden carp', '金鳞鲤'],
    seasons: [1],
    hours: [9, 17],
    fight: 4,
  },
  {
    id: 'raincarp',
    name: ['Rain-spot crucian', '雨斑鲫'],
    seasons: [0, 1, 2],
    hours: [6, 24],
    rain: true,
    fight: 2,
  },
  {
    id: 'catfish',
    name: ['Moon catfish', '月光鲶'],
    seasons: [0, 1, 2, 3],
    hours: [19, 26],
    fight: 4,
  },
  {
    id: 'icecod',
    name: ['Ice cod', '冰鳕'],
    seasons: [3],
    hours: [6, 22],
    fight: 3,
  },
  {
    id: 'eel',
    name: ['Ribbon eel', '飘带鳗'],
    seasons: [2, 3],
    hours: [17, 26],
    rain: true,
    fight: 5,
  },
];
const hourOf = (minutes: number) =>
  minutes / 60 < 6 ? minutes / 60 + 24 : minutes / 60;
export function biting(season: number, minutes: number, rain: boolean) {
  const h = hourOf(minutes);
  return fishes.filter(
    (f) =>
      f.seasons.includes(season) &&
      h >= f.hours[0] &&
      h < f.hours[1] &&
      (!f.rain || rain),
  );
}
// Which fish takes the bait: rarer, wilder fish less often.
export function hooked(
  season: number,
  minutes: number,
  rain: boolean,
  roll: number,
) {
  const list = biting(season, minutes, rain);
  const weights = list.map((f) => 6 - f.fight);
  let pick = roll * weights.reduce((a, b) => a + b, 0);
  for (const [i, f] of list.entries()) {
    pick -= weights[i];
    if (pick < 0) return f;
  }
  return list[0];
}

// How many times a day each landmark can be used.
export const perDay: Record<string, number> = {
  jetty: 3,
  greenhouse: 1,
  oak: 1,
  pumpkins: 1,
  ring: 1,
  stones: 99,
  shelter: 99,
  telescope: 99,
};
export function usedToday(s: IslandSave, id: string) {
  return s.visits?.day === s.day
    ? s.visits.ids.filter((v) => v === id).length
    : 0;
}
export function left(s: IslandSave, id: string) {
  return Math.max(0, (perDay[id] ?? 0) - usedToday(s, id));
}
export function used(s: IslandSave, id: string): IslandSave {
  const ids = s.visits?.day === s.day ? s.visits.ids : [];
  return { ...s, visits: { day: s.day, ids: [...ids, id] } };
}

// Constellations drawn from curves; one rises each night in turn.
export type Constellation = {
  id: string;
  name: [string, string];
  line: [string, string];
  stars: [number, number][];
};
const along = (n: number, f: (t: number) => [number, number]) =>
  Array.from({ length: n }, (_, i) => f(i / (n - 1)));
export const constellations: Constellation[] = [
  {
    id: 'sine',
    name: ['The Wave', '正弦座'],
    line: [
      'Its stars rise and fall like y = sin x.',
      '星星像 y = sin x 一样起伏。',
    ],
    stars: along(9, (t) => [t, 0.5 - 0.35 * Math.sin(t * Math.PI * 2)]),
  },
  {
    id: 'parabola',
    name: ['The Fountain', '抛物线座'],
    line: [
      'A jet of stars that falls back like y = −x².',
      '一道星泉，像 y = −x² 那样落回。',
    ],
    stars: along(9, (t) => {
      const x = t * 2 - 1;
      return [t, 0.15 + 0.7 * x * x];
    }),
  },
  {
    id: 'spiral',
    name: ['The Shell', '螺线座'],
    line: [
      'Each star sits a little farther out as it turns: r = aθ.',
      '每转一圈都离中心更远一点：r = aθ。',
    ],
    stars: along(11, (t) => {
      const a = t * Math.PI * 3.2;
      return [0.5 + 0.045 * a * Math.cos(a), 0.5 + 0.045 * a * Math.sin(a)];
    }),
  },
  {
    id: 'cardioid',
    name: ['The Heart', '心形线座'],
    line: [
      'A heart traced by r = 1 − sin θ.',
      '由 r = 1 − sin θ 画出的一颗心。',
    ],
    stars: along(12, (t) => {
      const a = t * Math.PI * 2,
        k = 1 - Math.sin(a);
      return [0.5 + 0.2 * k * Math.cos(a), 0.3 - 0.2 * k * Math.sin(a)];
    }).slice(0, 11),
  },
  {
    id: 'circle',
    name: ['The Ring', '圆周座'],
    line: [
      'Twelve stars at equal steps round a circle, x² + y² = r².',
      '十二颗星等距排成一圈：x² + y² = r²。',
    ],
    stars: along(13, (t) => [
      0.5 + 0.32 * Math.cos(t * Math.PI * 2),
      0.5 + 0.32 * Math.sin(t * Math.PI * 2),
    ]).slice(0, 12),
  },
  {
    id: 'exp',
    name: ['The Climber', '指数座'],
    line: [
      'Slow at first, then steeper and steeper: y = eˣ.',
      '先慢后快，越爬越陡：y = eˣ。',
    ],
    stars: along(8, (t) => [
      t,
      0.9 - 0.8 * ((Math.exp(t * 2.5) - 1) / (Math.exp(2.5) - 1)),
    ]),
  },
];
export const tonight = (day: number) =>
  constellations[day % constellations.length];

// The five signs on the standing stones.
export const signs: [string, [string, string]][] = [
  [
    '∞',
    [
      'Infinity: more than any number you can name.',
      '无穷：比你能说出的任何数都大。',
    ],
  ],
  [
    'π',
    [
      'Pi: a circle’s length over its width, 3.14159…',
      '圆周率：圆的周长除以直径，3.14159…',
    ],
  ],
  ['Σ', ['Sigma: add up a whole list of terms.', '求和：把一串项全部加起来。']],
  [
    'e',
    [
      'e: the base of natural growth, 2.71828…',
      '自然常数：自然增长的底数，2.71828…',
    ],
  ],
  [
    '√',
    [
      'Root: the number that, squared, gives back the one inside.',
      '根号：自乘后等于里面那个数的数。',
    ],
  ],
];
