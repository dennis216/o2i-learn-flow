import type { IslandSave, Job } from './island';
import { type Translate } from './islandQuestions.ts';
export const subjects = (t: Translate) => [
  t('Precalculus', '预备微积分'),
  t('Cal AB&BC', 'Cal AB&BC'),
  t('Cal AB&BC', 'Cal AB&BC'),
];
export function levels(t: Translate) {
  return [t('Easy', '简单'), t('Medium', '中等'), t('Hard', '难')];
}
export function assignment(s: IslandSave, course: number) {
  const pool = s.subjects?.length ? s.subjects : [course];
  return pool[s.right % pool.length];
}
// Resolve prerequisites before pointing to the next destination.
export function pathTo(
  id: string,
  all: Job[],
  open: Job[],
  s: IslandSave,
  seen = new Set<string>(),
): Job | undefined {
  if (seen.has(id)) return;
  seen.add(id);
  const job = all.find((j) => j.id === id);
  if (!job) return;
  for (const dep of job.needs)
    if (!s.done.includes(dep)) return pathTo(dep, all, open, s, seen);
  if (!open.includes(job)) {
    if (
      id !== 'carrot' &&
      (!s.done.includes(id) || Object.keys(job.gain).length)
    )
      return open.find((j) => j.id === 'camp-rest');
    if (id === 'carrot')
      return open.find(
        (j) => j.id === (!s.planted ? 'sow' : !s.watered ? 'irrigate' : 'rest'),
      );
    return;
  }
  for (const [key, num] of Object.entries(job.cost)) {
    if ((s.bag[key] || 0) >= num) continue;
    const src =
      open.find((j) => j.gain[key] && !seen.has(j.id)) ||
      all.find((j) => j.gain[key] && !seen.has(j.id));
    if (src) return pathTo(src.id, all, open, s, seen);
  }
  return job;
}
