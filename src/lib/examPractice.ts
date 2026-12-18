export type Track = 'precalculus' | 'sat' | 'amc10' | 'amc12';
export type Question = {
  source: string;
  url: string;
  solution: string;
  prompt: string;
  expression: string;
  answer: string;
};

export function examTopics(track: Exclude<Track, 'precalculus'>, t: (en: string, zh: string) => string) {
  const sat = track === 'sat';
  const ten = track === 'amc10';
  const paper = sat ? 'https://satsuite.collegeboard.org/media/pdf/digital-sat-sample-questions.pdf'
    : ten ? 'https://ivyleaguecenter.org/wp-content/uploads/2022/11/2022-amc-10a-problems-and-answers-new.pdf'
    : 'https://ivyleaguecenter.org/wp-content/uploads/2022/11/2022-amc-12a-problems-and-answers.pdf';
  const name = sat ? 'College Board · Digital SAT Math' : ten ? 'MAA · 2022 AMC 10A' : 'MAA · 2022 AMC 12A';
  // Each reference stores the original number, PDF page and keyed choice.
  const topic = (title: string, refs: [number, number, string][]) => ({
    title,
    questions: refs.map(([n, page, answer]) => ({
      source: name + ' · #' + n,
      url: paper + '#page=' + page,
      solution: sat ? paper + '#page=' + (page + Number([3, 7, 9].includes(n)))
        : paper + '#page=12',
      prompt: /^[-0-9]/.test(answer) ? t('Open the paper and enter a number or fraction.', '打开原卷后，输入数字或分数。') : t('Open the paper and select your answer here.', '打开原卷，按题号找到题目，再回到这里选择答案。'),
      expression: 'PDF · p. ' + page + ' · #' + n,
      answer,
    })),
  });
  if (sat) return [
    topic(t('Linear functions and inequalities', '一次函数与不等式'), [[1,11,'C'],[2,11,'-32'],[3,11,'A'],[4,12,'D'],[5,12,'A'],[6,13,'C']]),
    topic(t('Nonlinear functions and expressions', '非线性函数与代数式'), [[7,13,'C'],[8,14,'C'],[9,14,'D'],[10,15,'A'],[11,15,'3.44'],[12,16,'6']]),
    topic(t('Data, percentages and ratios', '数据、百分数与比例'), [[13,16,'C'],[14,17,'B'],[15,17,'B']]),
    topic(t('Geometry and trigonometry', '几何与三角'), [[16,18,'B'],[17,18,'B'],[18,19,'D']]),
  ];
  const algebra = t('Algebra and functions', '代数与函数');
  const geometry = t('Geometry', '几何');
  const numbers = t('Number theory and arithmetic', '数论与算术');
  const counting = t('Counting, logic and statistics', '计数、逻辑与统计');
  return ten ? [
    topic(algebra, [[3,1,'E'],[6,2,'A'],[11,4,'C'],[16,7,'D'],[20,8,'E']]),
    topic(geometry, [[5,2,'C'],[10,4,'E'],[13,6,'C'],[15,6,'D'],[18,7,'A'],[21,8,'B'],[23,10,'B'],[25,11,'E']]),
    topic(numbers, [[1,1,'D'],[2,1,'B'],[4,2,'E'],[7,3,'B'],[19,8,'C']]),
    topic(counting, [[8,3,'D'],[9,3,'D'],[12,5,'A'],[14,6,'E'],[17,7,'D'],[22,9,'D'],[24,10,'E']]),
  ] : [
    topic(algebra, [[2,1,'E'],[8,4,'A'],[11,5,'E'],[14,6,'C'],[15,6,'D'],[17,7,'A'],[21,9,'E'],[22,9,'A']]),
    topic(geometry, [[3,1,'B'],[5,2,'C'],[12,5,'B'],[13,6,'A'],[18,8,'A'],[20,9,'B'],[25,11,'E']]),
    topic(numbers, [[1,1,'D'],[4,2,'B'],[16,7,'D'],[23,10,'D']]),
    topic(counting, [[6,3,'D'],[7,3,'D'],[9,4,'A'],[10,5,'E'],[19,8,'D'],[24,10,'E']]),
  ];
}
