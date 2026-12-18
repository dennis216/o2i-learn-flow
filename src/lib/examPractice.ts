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
    : ten ? 'https://live.poshenloh.com/images/past-contests/pdf/amc10-2022A-exam.pdf'
    : 'https://live.poshenloh.com/images/past-contests/pdf/amc12-2022A-exam.pdf';
  const name = sat ? 'College Board · Digital SAT Math' : ten ? 'MAA · 2022 AMC 10A' : 'MAA · 2022 AMC 12A';
  // Each reference stores the original number, PDF page and keyed choice.
  const topic = (title: string, refs: [number, number, string][]) => ({
    title,
    questions: refs.map(([n, page, answer]) => ({
      source: name + ' · #' + n,
      url: paper + '#page=' + page,
      solution: sat ? paper + '#page=' + (page + Number([3, 7, 9].includes(n)))
        : (ten ? 'https://ivyleaguecenter.org/wp-content/uploads/2022/11/2022-amc-10a-problems-and-answers-new.pdf' : 'https://ivyleaguecenter.org/wp-content/uploads/2022/11/2022-amc-12a-problems-and-answers.pdf') + '#page=12',
      prompt: t('Question', '第') + ' ' + n + t(' · Page ', ' 题 · 原卷第 ') + page + t(' of the paper', ' 页'),
      expression: '',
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
    topic(algebra, [[3,2,'E'],[6,4,'A'],[11,7,'C'],[16,10,'D'],[20,12,'E']]),
    topic(geometry, [[5,3,'C'],[10,6,'E'],[13,9,'C'],[15,10,'D'],[18,11,'A'],[21,13,'B'],[23,14,'B'],[25,16,'E']]),
    topic(numbers, [[1,1,'D'],[2,2,'B'],[4,3,'E'],[7,4,'B'],[19,12,'C']]),
    topic(counting, [[8,5,'D'],[9,5,'D'],[12,8,'A'],[14,9,'E'],[17,11,'D'],[22,14,'D'],[24,15,'E']]),
  ] : [
    topic(algebra, [[2,2,'E'],[8,5,'A'],[11,7,'E'],[14,9,'C'],[15,9,'D'],[17,10,'A'],[21,12,'E'],[22,13,'A']]),
    topic(geometry, [[3,2,'B'],[5,3,'C'],[12,8,'B'],[13,8,'A'],[18,11,'A'],[20,12,'B'],[25,14,'E']]),
    topic(numbers, [[1,1,'D'],[4,3,'B'],[16,10,'D'],[23,13,'D']]),
    topic(counting, [[6,4,'D'],[7,4,'D'],[9,6,'A'],[10,7,'E'],[19,11,'D'],[24,14,'E']]),
  ];
}
