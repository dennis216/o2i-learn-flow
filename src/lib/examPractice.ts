import { satPractice } from './satPapers.ts';
import { amcPapers, type AmcProblem } from './amcPapers.ts';

export type Track = 'precalculus' | 'sat' | 'amc10' | 'amc12';
export type Question = {
  problem?: AmcProblem;
  choices?: string[];
  promptChinese?: string;
  method?: string[];
  number?: number;
  source: string;
  url: string;
  solution: string;
  prompt: string;
  expression: string;
  answer: string;
};

export function examTopics(track: Exclude<Track, 'precalculus'>, t: (en: string, zh: string) => string, year = 2022) {
  if (track !== 'sat') {
    const years = year ? [year] : [2025, 2024, 2023, 2022];
    const algebra = t('Algebra and functions', '代数与函数');
    const geometry = t('Geometry', '几何');
    const numbers = t('Number theory and arithmetic', '数论与算术');
    const counting = t('Counting, logic and statistics', '计数、逻辑与统计');
    return [algebra, geometry, numbers, counting].map((title, group) => ({
      title,
      questions: years.flatMap(year => (amcPapers[track + '-' + year + 'A'] ?? []).flatMap((problem, i) => problem.topic !== group ? [] : [{
        number: i + 1,
        source: 'MAA · ' + year + ' AMC ' + track.slice(3) + 'A · #' + (i+1),
        url: 'https://live.poshenloh.com/past-contests/' + track + '/' + year + 'A#problem-' + (i+1),
        prompt: '', expression: '', solution: '', answer: problem.answer, problem,
      }])),
    }));
  }
  const paper = 'https://satsuite.collegeboard.org/media/pdf/digital-sat-sample-questions.pdf';
  const name = 'College Board · Digital SAT Math';
  // Each reference stores the original number, PDF page and keyed choice.
  const guides = [
    '按所给函数求 4f(2) − g(2)。','根据一次方程求指定变量。','从图中判断一次函数的性质。','判断哪个点满足 y < −4x + 4。',
    '解释正多边形周长方程中系数 6 的含义。','根据两家商店单价和总价，求购买了多少品脱黑莓。','求 g(x) = x² + 55 的最小值。','根据图像经过的两点求指数函数中的未知数。',
    '判断 (x − 1)² = −4 有几个不同实根。','选择与原式等价的表达式。','函数初值为 86，每步减少 80%，求第二步的值。','直线与抛物线只有一个交点，求正系数 b。',
    '从拟合直线读取 x = 32 时的预测值。','根据红色物品和条纹物品的占比求百分比。','根据木块质量和密度求立方体棱长，精确到百分之一米。','利用图中角度关系求未知量。','利用直角三角形的边角关系求值。','根据圆的条件求指定量。',
  ];
  const topic = (title: string, refs: [number, number, string][]) => ({
    title,
    questions: refs.map(([n, page, answer]) => ({
      source: name + ' · #' + n,
      url: paper + '#page=' + page,
      solution: paper + '#page=' + (page + Number([3, 7, 9].includes(n))),
      prompt: 'Question ' + n + ' · Page ' + page, promptChinese: guides[n-1],
      expression: '',
      answer,
    })),
  });
  const topics = [
    topic(t('Linear functions and inequalities', '一次函数与不等式'), [[1,11,'C'],[2,11,'-32'],[3,11,'A'],[4,12,'D'],[5,12,'A'],[6,13,'C']]),
    topic(t('Nonlinear functions and expressions', '非线性函数与代数式'), [[7,13,'C'],[8,14,'C'],[9,14,'D'],[10,15,'A'],[11,15,'3.44'],[12,16,'6']]),
    topic(t('Data, percentages and ratios', '数据、百分数与比例'), [[13,16,'C'],[14,17,'B'],[15,17,'B']]),
    topic(t('Geometry and trigonometry', '几何与三角'), [[16,18,'B'],[17,18,'B'],[18,19,'D']]),
  ];
  return topics.map((group, i) => ({ ...group, questions: [...group.questions, ...satPractice(i)] }));
}
