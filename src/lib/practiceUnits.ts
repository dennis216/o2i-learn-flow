import archive10 from './amc10Archive.json' with { type: 'json' };
import archive12 from './amc12Archive.json' with { type: 'json' };
import exercises from './openStaxUnits.json' with { type: 'json' };
import { textbook } from './precalculus.ts';
import { examTopics, type Question, type Track } from './examPractice.ts';

type Translate = (en: string, zh: string) => string;
type Topic = { title: string; questions: Question[] };
type Unit = { title: string; topics: Topic[] };

// OpenStax exercise and answer adaptations, CC BY-NC-SA 4.0.
// Each reference retains the original book, section, number and exercise fragment.
export function practiceUnits(track: Track, t: Translate, year = 0): Unit[] {
  if (track === 'amc10' || track === 'amc12') {
    const archive = track === 'amc10' ? archive10 : archive12;
    const labels = [
      [t('Algebraic reasoning','代数推理'),t('Functions and sequences','函数与数列')],
      [t('Plane geometry','平面几何'),t('Circles and solids','圆与立体几何')],
      [t('Arithmetic and digits','算术与数位'),t('Factors and divisibility','因数与整除')],
      [t('Counting and logic','计数与逻辑'),t('Probability and statistics','概率与统计')],
    ];
    const patterns = [/function|sequence|series|polynomial|logarithm/i,/circle|sphere|cube|volume|prism|pyramid/i,/prime|divisi|factor|multiple|remainder/i,/probability|median|mean|average|expected/i];
    return examTopics(track,t,year).map(({title,questions},i) => {
      const topics = labels[i].map((title): Topic => ({title, questions: []}));
      for (const q of questions) topics[Number(patterns[i].test(q.problem!.stem))].questions.push(q);
      if (!year) for (const problem of archive) {
        if (problem.topic !== i) continue;
        const { paper, number, sub, answer } = problem;
        topics[Number(sub)].questions.push({
          problem, number, answer, prompt: '', expression: '', solution: '',
          source: 'MAA · ' + paper.slice(0,4) + ' AMC ' + track.slice(3) + paper[4] + ' · #' + number,
          url: 'https://live.poshenloh.com/past-contests/' + track + '/' + paper + '#problem-' + number,
        });
      }
      return {title, topics: topics.filter(topic => topic.questions.length)};
    });
  }
  const pre = track === 'precalculus';
  const original = pre ? textbook(t) : [];
  const names = pre ? [
    t('Polynomial and rational functions', '多项式与有理函数'),
    t('Exponential and logarithmic functions', '指数与对数函数'),
    t('Trigonometric and polar functions', '三角函数与极坐标'),
    t('Parameters, vectors and matrices', '参数、向量与矩阵'),
  ] : [
    t('Algebra','代数'), t('Advanced Math','高等数学'),
    t('Problem-Solving and Data Analysis','问题解决与数据分析'), t('Geometry and Trigonometry','几何与三角函数'),
  ];
  return names.map((title,i) => {
    const topics: Topic[] = original.slice(i*5,i*5+5);
    const groups = new Map<string,Topic>();
    for (const row of exercises) {
      if (row.u !== i + (pre ? 0 : 4)) continue;
      const {book,sec,slug,id,n,task,q,answer,guide,choices} = row;
      const base = 'https://openstax.org/books/' + book + '/pages/';
      const group = groups.get(row.title) ?? {title: t(row.title,row.zh), questions: [] as Question[]};
      group.questions.push({
        source: 'OpenStax · ' + book.replace(/-/g, ' ') + ' · ' + sec + ' · #' + n,
        url: base + slug + '#' + id,
        solution: base + 'chapter-' + sec.split('.')[0] + '#' + id + '-solution',
        prompt: task, expression: q, promptChinese: guide, answer, choices,
      });
      groups.set(row.title,group);
    }
    return {title, topics: [...topics,...groups.values()]};
  });
}

// Shuffle within topics and rotate across them until every item is exhausted.
export function mixedRound(groups: number[][]) {
  const shuffle = (ids: number[]) => ids.map(id => ({id, key: Math.random()})).sort((a,b) => a.key-b.key).map(x => x.id);
  const queues = shuffle(groups.map((_,i) => i)).map(i => shuffle(groups[i]));
  const round: number[] = [];
  while (queues.some(queue => queue.length)) {
    for (const queue of queues) if (queue.length) round.push(queue.pop()!);
  }
  return round;
}
