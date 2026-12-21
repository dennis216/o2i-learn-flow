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

export function fieldMeasurement(
  t: Translate,
  zone: number,
  course: number,
  n: number,
) {
  const unit = [
    t('Seedling spacing (cm)', '幼苗间距（厘米）'),
    t('Egg mass (g)', '单枚鸟蛋质量（克）'),
    t('Water depth (cm)', '浅滩水深（厘米）'),
    t('Flight range (m)', '授粉飞行距离（米）'),
    t('Time to high tide (h)', '距涨潮的时间（小时）'),
    t('Shade area (m²)', '遮阳布面积（平方米）'),
    t('Firebreak width (m)', '防火带宽度（米）'),
    t('Oxygen reading (mg/L)', '溶氧读数（毫克/升）'),
    t('Irrigation interval (h)', '灌溉间隔（小时）'),
    t('Buoy spacing (m)', '浮标间距（米）'),
    t('Mulch depth (cm)', '堆肥覆盖厚度（厘米）'),
    t('Food stores (kg)', '过冬储粮（千克）'),
    t('Flow rate (L/s)', '水流量（升/秒）'),
    t('Harvest (kg)', '秋收产量（千克）'),
    t('Migration route (km)', '迁徙航程（千米）'),
    t('Snow depth (cm)', '积雪厚度（厘米）'),
    t('Branch load (kg)', '树枝负重（千克）'),
    t('Ice thickness (cm)', '冰层厚度（厘米）'),
    t('Grade (%)', '雪坡坡度（百分比）'),
    t('Time to thaw (h)', '距解冻的时间（小时）'),
  ][zone];
  const prompt = [
    t(
      'The gauge uses a logarithmic scale. Convert the signal to a field reading.',
      '仪表用对数刻度。把信号换算成实际读数。',
    ),
    t(
      'The change rate is recorded over two hours. Integrate it and add the initial reading.',
      '已知两小时内读数的变化率。求出累积变化，再加上起始读数。',
    ),
    t(
      'Each correction is half the last. What does the corrected reading approach?',
      '每轮校正量都是上一次的一半。校正后的读数会趋近多少？',
    ),
    t(
      'The sensor doubles the reading and adds three. Recover the original value.',
      '传感器会把读数翻倍再加三。求原始读数。',
    ),
    t(
      'The gauge has a triangular pointer. The length of its hypotenuse gives the reading.',
      '仪表的指针是直角三角形。它的斜边长度就是所需的读数。',
    ),
    t(
      'Three measurements came in. Use their arithmetic mean as the final reading.',
      '记录了三次测量结果。用算术平均数作为最终读数。',
    ),
  ][course];
  const hint = [
    t('Use powers of two to read the logarithm.', '把真数写成 2 的幂。'),
    t('Use the antiderivative of x².', '先求 x² 的原函数。'),
    t('Divide the first term by one minus the ratio.', '用首项除以一减公比。'),
    t('Subtract three before dividing by two.', '先减三，再除以二。'),
    t(
      'Square both legs, add and take the square root.',
      '两条直角边分别平方，相加后开方。',
    ),
    t('Add the readings and divide by three.', '三次读数相加再除以三。'),
  ][course];
  const a = 2 + (zone % 3),
    b = n + a;
  const [problem, answer, step]: [string, number, string] = (
    [
      [a + '+\\log_2 ' + 2 ** n, b, a + '+\\log_2(2^{' + n + '})=' + b],
      [
        a + '+\\int_0^2 3\\cdot ' + n + 'x^2\\,dx',
        a + 8 * n,
        a + '+[' + n + 'x^3]_0^2=' + (a + 8 * n),
      ],
      [
        '\\sum_{k=0}^{\\infty}' + b + '\\left(\\tfrac{1}{2}\\right)^k',
        2 * b,
        '\\frac{' + b + '}{1-1/2}=' + 2 * b,
      ],
      [
        '2x+3=' + (2 * b + 3) + ',\\quad x',
        b,
        '\\frac{' + (2 * b + 3) + '-3}{2}=' + b,
      ],
      [
        'c^2=' + 3 * n + '^2+' + 4 * n + '^2,\\quad c>0,\\quad c',
        5 * n,
        '\\sqrt{' + 25 * n * n + '}=' + 5 * n,
      ],
      [
        '\\overline{x}\\quad\\{' +
          (b - 2) +
          ',' +
          (b - 1) +
          ',' +
          (b + 3) +
          '\\}',
        b,
        '\\frac{' + (b - 2) + '+' + (b - 1) + '+' + (b + 3) + '}{3}=' + b,
      ],
    ] as [string, number, string][]
  )[course];
  return { unit, prompt, hint, problem, answer, step };
}

export function exercise(
  t: Translate,
  course: number,
  topic: number,
  seed: number,
  level: number,
  field?: number,
) {
  // Basic keeps small numbers (2–7) but still cycles through six versions.
  const index = level === 0 ? seed % 6 : seed;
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
  const data =
    field !== undefined ? fieldMeasurement(t, field, course, n) : undefined;
  const base =
    data ??
    (course < 3
      ? {
          ...lesson(t, course, topic, index),
          answer: question(course, topic, index).answer,
        }
      : { problem: formula, step: work, hint: clue, answer: value });
  const hard = level === 2;
  const factor = 2 + (seed % 3),
    offset = 1 + (seed % 5);
  const answer = hard ? factor * base.answer + offset : base.answer;
  const options = choices(
    answer,
    // Two-step questions offer the slips students make: stopping after the
    // first step, or applying only half of the second formula.
    hard ? [base.answer, factor * base.answer, base.answer + offset] : [],
    (seed + 37) * 139 + topic * 47 + course * 7 + level,
  );
  return {
    ...base,
    data,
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
// Four distinct choices with no layout that gives the answer away.
export function choices(answer: number, slips: number[], seed: number) {
  let state = Math.floor(seed) | 0;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let x = Math.imul(state ^ (state >>> 15), 1 | state);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const ok = (x: number) =>
    Number.isFinite(x) && x !== answer && (answer <= 0 || x > 0);
  // Pick how many wrong values sit below the answer first, so the answer is
  // equally often the smallest, second, third or largest choice.
  let below = Math.floor(next() * 4),
    above = 3 - below;
  const picked: number[] = [];
  const slip = slips.filter(ok);
  if (slip.length) {
    const x = slip[Math.floor(next() * slip.length)];
    if (x < answer && below) {
      picked.push(x);
      below--;
    } else if (x > answer && above) {
      picked.push(x);
      above--;
    }
  }
  const side = (sign: number) =>
    Array.from({ length: 6 }, (_, i) => answer + sign * (i + 1)).filter(
      (x) => ok(x) && !picked.includes(x),
    );
  const low = side(-1),
    high = side(1);
  if (low.length < below) {
    above += below - low.length;
    below = low.length;
  }
  for (const [pool, count] of [
    [low, below],
    [high, above],
  ] as const)
    for (let i = 0; i < count; i++)
      picked.push(pool.splice(Math.floor(next() * pool.length), 1)[0]);
  const options = [answer, ...picked];
  for (let i = 3; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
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
