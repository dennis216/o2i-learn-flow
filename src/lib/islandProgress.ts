import type { IslandSave } from './island';
import type { IslandCard, Selection } from './islandBank';

export const recentKey = 'infinity-shore-active';
export function combined(units: Selection) {
  const merged: Selection = {};
  if (units[0]?.length) merged[0] = units[0];
  const calc = Array.from(new Set([...(units[1] || []), ...(units[2] || [])]));
  if (calc.length) merged[1] = calc.sort((a, b) => a - b);
  return merged;
}
export function loadIsland(text: string): IslandSave {
  if (text.length > 2000000) throw Error();
  const x = JSON.parse(text);
  const numeric = (n: number) => Number.isFinite(n) && n >= 0 && n < 1e9;
  const obj = (a: unknown) => a && typeof a === 'object' && !Array.isArray(a);
  if (
    !obj(x) ||
    !obj(x.bag) ||
    !Object.values(x.bag).every(numeric) ||
    !Array.isArray(x.done) ||
    !x.done.every((id: unknown) => typeof id === 'string') ||
    ![0, 1, 2, 3].includes(x.map) ||
    ![0, 1, 2].includes(x.difficulty) ||
    !Number.isInteger(x.day) ||
    x.day < 1 ||
    ![x.seed, x.right, x.attempts, x.turn, x.planted, x.day].every(numeric) ||
    !obj(x.units)
  )
    throw Error();
  for (const [c, list] of Object.entries(x.units))
    if (
      !['0', '1', '2'].includes(c) ||
      !Array.isArray(list) ||
      list.some(
        (n) => !Number.isInteger(n) || n < 1 || n > (c === '0' ? 4 : 10),
      )
    )
      throw Error();
  if (
    x.playerPos &&
    (![x.playerPos.x, x.playerPos.y].every(Number.isFinite) ||
      Math.abs(x.playerPos.x) > 1600 ||
      Math.abs(x.playerPos.y) > 1100)
  )
    throw Error();
  // Older saves have no skip count; a damaged one restarts at zero.
  if (
    x.skip != null &&
    (!obj(x.skip) ||
      !Object.entries(x.skip).every(
        ([k, n]) =>
          /^[0-2]\.\d{1,2}\.[0-2]$/.test(k) &&
          Number.isInteger(n) &&
          numeric(n as number),
      ))
  )
    delete x.skip;
  if (
    x.minutes != null &&
    (!Number.isInteger(x.minutes) || x.minutes < 0 || x.minutes >= 1440)
  )
    throw Error();
  if (
    x.snow &&
    (!numeric(x.snow.age) ||
      !obj(x.snow.marks) ||
      !Object.values(x.snow.marks).every(
        (v) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite),
      ))
  )
    throw Error();
  if (
    x.style &&
    (!obj(x.style) ||
      Object.values(x.style).some(
        (v) => !['number', 'string', 'boolean'].includes(typeof v),
      ) ||
      [x.style.hero, x.style.name, x.fileName].some(
        (v) => v != null && typeof v !== 'string',
      ) ||
      [x.style.view, x.style.speed].some(
        (v) => v != null && ![0, 1, 2].includes(v),
      ))
  )
    throw Error();
  if (x.fileName != null && typeof x.fileName !== 'string') throw Error();
  if (
    x.forage &&
    (!obj(x.forage) ||
      !numeric(x.forage.day) ||
      !Array.isArray(x.forage.got) ||
      !x.forage.got.every(Number.isInteger))
  )
    throw Error();
  if (
    x.found &&
    (!Array.isArray(x.found) ||
      !x.found.every((v: unknown) => typeof v === 'string'))
  )
    throw Error();
  const words = (v: unknown) =>
    Array.isArray(v) && v.every((w: unknown) => typeof w === 'string');
  if (
    (x.visits &&
      (typeof x.visits !== 'object' ||
        !Number.isFinite(x.visits.day) ||
        !words(x.visits.ids))) ||
    (x.fish &&
      (typeof x.fish !== 'object' ||
        Array.isArray(x.fish) ||
        !Object.values(x.fish).every(
          (n: unknown) => Number.isInteger(n) && (n as number) >= 0,
        ))) ||
    (x.stars && !words(x.stars))
  )
    throw Error();
  if (
    x.designs &&
    (!Array.isArray(x.designs) ||
      x.designs.length > 150 ||
      x.designs.some(
        (v) => !v || ![v.x, v.y, v.map, v.id].every(Number.isFinite),
      ))
  )
    throw Error();
  if (
    x.review &&
    (!Array.isArray(x.review) ||
      x.review.some(
        (v) =>
          !v ||
          typeof v.questionId !== 'string' ||
          ![0, 1, 2].includes(v.course),
      ))
  )
    throw Error();
  if (
    x.record &&
    (!obj(x.record) ||
      Object.values(x.record).some(
        (v: { seen: number; right: number }) =>
          !v || !numeric(v.seen) || !numeric(v.right) || v.right > v.seen,
      ))
  )
    throw Error();
  if (x.page != null && (!Number.isInteger(x.page) || x.page < 0 || x.page > 5))
    throw Error();
  if (
    x.style &&
    [
      x.style.padWidth,
      x.style.padHeight,
      x.style.quizWidth,
      x.style.quizHeight,
    ].some((n) => n != null && (!Number.isFinite(n) || n <= 0))
  )
    throw Error();
  x.units = combined(x.units);
  x.subjects = Object.keys(x.units).map(Number);
  if (!x.subjects.length) throw Error();
  return x;
}
export function markAnswer(s: IslandSave, q: IslandCard, correct: boolean) {
  const old = s.record?.[q.id] ?? { seen: 0, right: 0 };
  return {
    ...s.record,
    [q.id]: { seen: old.seen + 1, right: old.right + Number(correct) },
  };
}
export function progress(s: IslandSave, bank: IslandCard[]) {
  let seen = 0,
    right = 0,
    mastered = 0;
  const gaps = new Map<string, number>();
  for (const q of bank) {
    const entry = s.record?.[q.id];
    if (!entry) continue;
    seen += entry.seen;
    right += entry.right;
    if (entry.right > 0 && entry.right / entry.seen >= 0.8) mastered++;
    const skill = q.skill || q.source;
    if (entry.right < entry.seen)
      gaps.set(skill, (gaps.get(skill) || 0) + entry.seen - entry.right);
  }
  return {
    seen,
    right,
    mastered,
    weak: Array.from(gaps).sort((a, b) => b[1] - a[1])[0]?.[0],
  };
}

export const caches = [
  { key: 'lens-north', requires: 'study0', x: 400, y: -380, prize: 'glass' },
  { key: 'lens-east', requires: 'study2', x: 690, y: 60, prize: 'pearl' },
  { key: 'lens-west', requires: 'study5', x: -176, y: 167, prize: 'feather' },
];
export function cacheJobs(
  s: IslandSave,
  t: (en: string, zh: string) => string,
): import('./island').Job[] {
  return caches
    .filter((c) => s.done.includes(c.requires) && !s.done.includes(c.key))
    .map((c) => ({
      id: c.key,
      spot: c.key,
      needs: [c.requires],
      cost: {},
      gain: { [c.prize]: 1 },
      motion: 'lift',
      topic: 0,
      name: t('Open the keeper’s chest', '打开守塔人的宝箱'),
    }));
}

export const reef = [
  { x: 275, y: 253, id: 'cradle', prize: 'shell' },
  { x: 471, y: 209, id: 'tangle', prize: 'cord' },
  { x: 284, y: 73, id: 'windchime', prize: 'feather' },
  { x: 385, y: 21, id: 'spire', prize: 'glass' },
  { x: 137, y: 248, id: 'release', prize: 'pearl' },
];
export function reefQuest(t: (en: string, zh: string) => string) {
  const names = [
    t('Free the stranded crab', '救出搁浅的寄居蟹'),
    t('Untangle the torn net', '解开礁石上的旧网'),
    t('Hang a shell wind chime', '挂起贝壳风铃'),
    t('Raise a pennant on the ridge', '在山脊升起三角旗'),
    t('Guide the hatchlings to sea', '为幼龟引路回海'),
  ];
  return reef.map(({ id, prize }, i): import('./island').Job => ({
    id,
    spot: id,
    name: names[i],
    needs: [i ? reef[i - 1].id : 'bottle'],
    cost: {},
    gain: { [prize]: 1 },
    motion: 'lift',
    topic: i % 2 ? 0 : -1,
  }));
}
