import { courses, question, type Translate } from './islandQuestions.ts';
import { lesson } from './islandLessons.ts';
import type { IslandSave, Job } from './island';
export function subjects(t: Translate) {
  return [
    ...courses(t),
    t('Algebra', '代数'),
    t('Geometry', '几何'),
    t('Statistics', '统计'),
  ];
}
export function levels(t: Translate) {
  return [
    t('Guided', '基础引导'),
    t('Standard', '标准'),
    t('Two steps', '两步挑战'),
  ];
}
export function assignment(s: IslandSave, course: number) {
  const pool = s.subjects?.length ? s.subjects : [course];
  return pool[(s.right || 0) % pool.length];
}
export function exercise(
  t: Translate,
  course: number,
  topic: number,
  seed: number,
  level: number,
) {
  const index = level === 0 ? seed % 3 : seed;
  const n = 2 + (index % 8),
    A = n + 2,
    B = 2 * n;
  const extra: [string, number, string, string][] = [
    [
      '3x+2=' + (3 * n + 2) + ',\\quad x',
      n,
      '(' + (3 * n + 2) + '-2)/3',
      t('Undo addition, then divide.', '先移项，再除以系数。'),
    ],
    [
      'x^2=' + n * n + ',\\ x>0,\\quad x',
      n,
      '\\sqrt{' + n * n + '}',
      t('Take the positive square root.', '取正平方根。'),
    ],
    [
      '2^{x}=' + 2 ** n + ',\\quad x',
      n,
      '\\log_2 ' + 2 ** n,
      t('Count factors of two.', '数一数有几个因子 2。'),
    ],
    [
      '|x-' + n + '|=3,\\quad x_{max}',
      n + 3,
      n + '+3',
      t('Move right three units.', '从中心向右移三个单位。'),
    ],
    [
      'x+y=' + B + ',\\ x-y=2,\\quad x',
      n + 1,
      '(' + B + '+2)/2',
      t('Add both equations to eliminate y.', '两式相加消去 y。'),
    ],
    [
      'a_k=3k-1,\\quad a_{' + n + '}',
      3 * n - 1,
      '3(' + n + ')-1',
      t('Substitute the index.', '代入项数。'),
    ],
    [
      'x^2-' + B + 'x+' + n * n + '=0,\\quad x',
      n,
      '(x-' + n + ')^2=0',
      t('Factor the perfect square.', '用完全平方公式分解。'),
    ],
    [
      'b=' + B + ',\\ h=3,\\quad A_{\\triangle}',
      3 * n,
      B + '\\cdot3/2',
      t(
        'Triangle area is half the base times the height.',
        '三角形面积是底乘高的一半。',
      ),
    ],
    [
      'a=' + 3 * n + ',b=' + 4 * n + ',\\quad \\sqrt{a^2+b^2}',
      5 * n,
      n + '\\sqrt{9+16}',
      t('Look for a scaled 3-4-5 triangle.', '找出 3、4、5 的相同比例。'),
    ],
    [
      'A_{\\square}=' + n * n + ',\\quad P',
      4 * n,
      '4\\sqrt{' + n * n + '}',
      t('Find the side, then multiply by four.', '先求边长，再乘四。'),
    ],
    [
      'r=' + n + ',\\quad A_{\\bigcirc}/\\pi',
      n * n,
      n + '^2',
      t('Divide the circle area by pi.', '圆面积除以圆周率。'),
    ],
    [
      '\\angle A=90^\\circ,B=' + n * 5 + '^\\circ,\\ C/1^\\circ',
      90 - n * 5,
      '90-' + n * 5,
      t('Triangle angles add to 180 degrees.', '三角形内角和为 180 度。'),
    ],
    [
      'd((0,0),(' + 3 * n + ',' + 4 * n + '))',
      5 * n,
      n + '\\sqrt{3^2+4^2}',
      t('Use the distance formula.', '使用两点间距离公式。'),
    ],
    [
      'a=' + n + ',\\ b=3,\\ c=4,\\quad V_{\\rm box}',
      12 * n,
      '12(' + n + ')',
      t('Multiply the three dimensions.', '长宽高相乘。'),
    ],
    [
      '\\bar x\\{' + [n - 2, n, n + 2] + '\\}',
      n,
      3 * n + '/3',
      t('Mean equals total divided by count.', '总和除以个数求平均数。'),
    ],
    [
      '\\mathrm{median}(' + [B, n, n - 1] + ')',
      n,
      [n - 1, n, B].join('<'),
      t('Sort and select the middle.', '排序后取中间数。'),
    ],
    [
      '\\mathrm{range}(' + [n, B, A] + ')',
      n,
      B + '-' + n,
      t('Subtract minimum from maximum.', '极差等于最大值减最小值。'),
    ],
    [
      '\\mathrm{mode}(' + [n, B, n, n - 1] + ')',
      n,
      '\\underbrace{' + n + ',' + n + '}_{2},\\ ' + B + ',\\ ' + (n - 1),
      t('Find the most frequent value.', '找出现次数最多的数。'),
    ],
    [
      '\\Pr(E)=' + n + '/20,\\quad 100\\Pr(E)',
      5 * n,
      '5(' + n + ')',
      t('Convert the fraction to a percentage.', '分数乘 100。'),
    ],
    [
      '\\sigma^2_{pop}\\{0,' + B + '\\}',
      n * n,
      '((' + n + ')^2+(' + n + ')^2)/2',
      t('Average squared distances from the mean.', '求离均差平方的平均值。'),
    ],
    [
      '\\binom{' + A + '}{2}',
      (A * (A - 1)) / 2,
      A + '\\cdot' + (A - 1) + '/2',
      t(
        'Each pair is counted twice if order matters.',
        '有序对除以二得到无序对。',
      ),
    ],
  ];
  const [formula, value, work, clue] =
    extra[(course - 3) * 7 + topic] ?? extra[0];
  const base =
    course < 3
      ? {
          ...lesson(t, course, topic, index),
          answer: question(course, topic, index).answer,
        }
      : { problem: formula, step: work, hint: clue, answer: value };
  const hard = level === 2;
  const factor = 2 + (seed % 3),
    offset = 1 + (seed % 5);
  const answer = hard ? factor * base.answer + offset : base.answer;
  const options = [
    answer,
    answer + (seed % 2 ? 1 : -1),
    answer + 2,
    answer + (hard ? -offset - 3 : n + 3),
  ];
  let state = (seed + 37) * 139 + topic * 47 + course;
  for (let i = 3; i > 0; i--) {
    state = (state * 16807) % 2147483647;
    const j = state % (i + 1);
    [options[i], options[j]] = [options[j], options[i]];
  }
  return {
    ...base,
    answer,
    options,
    transform: hard ? factor + 'u+' + offset : '',
    step:
      base.step +
      (hard
        ? '\\Rightarrow u=' +
          base.answer +
          ',\\ ' +
          factor +
          '(' +
          base.answer +
          ')+' +
          offset
        : ''),
  };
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
