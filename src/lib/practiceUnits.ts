import concepts from './amcConcepts.json' with { type: 'json' };
import archive10 from './amc10Archive.json' with { type: 'json' };
import archive12 from './amc12Archive.json' with { type: 'json' };
import exercises from './openStaxUnits.json' with { type: 'json' };
import { textbook } from './precalculus.ts';
import { examTopics, type Question, type Track } from './examPractice.ts';

type Translate = (en: string, zh: string) => string;
type Topic = { code?: string; skill?: string; title: string; questions: Question[] };
type Unit = { title: string; topics: Topic[] };

// OpenStax exercise and answer adaptations, CC BY-NC-SA 4.0.
// Each reference retains the original book, section, number and exercise fragment.
export const subjects: Record<Track,string> = {precalculus:'Precalculus',sat:'SAT Math',amc10:'AMC 10',amc12:'AMC 12'};
export const conceptOf = (q: Question) => (concepts as Record<string,string>)[q.url.split('/past-contests/')[1]] ?? '';
// Retain shared contest items in AMC 10. The original paper IDs stay intact.
const shared = new Set(["2022A#1","2022A#2","2022A#4","2022A#6","2022A#7","2022A#9","2022A#10","2022A#15","2022A#18","2022A#19","2022A#20","2022A#23","2022A#24","2023A#1","2023A#2","2023A#3","2023A#4","2023A#5","2023A#7","2023A#8","2023A#9","2023A#13","2023A#18","2023A#21","2024A#1","2024A#2","2024A#3","2024A#4","2024A#6","2024A#9","2024A#11","2024A#12","2024A#14","2024A#17","2024A#22","2025A#1","2025A#2","2025A#3","2025A#4","2025A#5","2025A#6","2025A#12","2025A#15","2025A#16","2025A#23"]);
export function practiceUnits(track: Track, t: Translate, year = 0) {
  const english = buildUnits(track,en=>en,year);
  return buildUnits(track,t,year).map((u,i)=>({...u, topics:u.topics.map((g,j)=>({
    ...g, code:g.code!, skill:english[i].topics[j].title,
  }))}));
}

function buildUnits(track: Track, t: Translate, year: number): Unit[] {
  if (track === 'amc10' || track === 'amc12') {
    const archive = track === 'amc10' ? archive10 : archive12;
    const labels = [
      [t('Algebraic reasoning','代数推理'),t('Functions and sequences','函数与数列')],
      [t('Plane geometry','平面几何'),t('Circles and solids','圆与立体几何')],
      [t('Arithmetic and digits','算术与数位'),t('Factors and divisibility','因数与整除')],
      [t('Counting and logic','计数与逻辑'),t('Probability and statistics','概率与统计')],
    ];
    const extra: [RegExp,string][][] = [
      [[/trigonom|sine|cosine|tangent ratio/i,t('Trigonometry','三角函数')],[/complex number|imaginary/i,t('Complex numbers','复数')],[/logarithm|exponent/i,t('Exponents and logarithms','指数与对数')],[/rate|distance|percent|mixture/i,t('Rates and percentages','比率与百分数')],[/quadratic|polynomial/i,t('Polynomials','多项式')]],
      [[/coordinate|slope/i,t('Coordinate geometry','坐标几何')],[/triangle|pythagor/i,t('Triangles','三角形')],[/volume|prism|pyramid|sphere|cube/i,t('Solid geometry','立体几何')]],
      [[/modular|remainder/i,t('Modular arithmetic','同余与余数')],[/digit|number base/i,t('Digits and bases','数位与进制')]],
      [[/probab/i,t('Probability','概率')],[/combin|permut/i,t('Permutations and combinations','排列组合')],[/mean|median|average/i,t('Measures of center','集中趋势')]],
    ];
    const patterns = [/function|sequence|series|polynomial|logarithm/i,/circle|sphere|cube|volume|prism|pyramid/i,/prime|divisi|factor|multiple|remainder/i,/probability|median|mean|average|expected/i];
    return examTopics(track,t,0).map(({title,questions},i) => {
      const topics = labels[i].map((title): Topic => ({title, questions: []}));
      for (const q of questions) if (track === 'amc10' || !shared.has(q.url.split('/').pop()!.replace('#problem-','#'))) topics[Number(patterns[i].test(conceptOf(q)))].questions.push(q);
      for (const problem of archive) {
        if (problem.topic !== i) continue;
        const { paper, number, sub, answer } = problem;
        topics[Number(sub)].questions.push({
          problem, number, answer, prompt: '', expression: '', solution: '',
          source: 'MAA · ' + paper.slice(0,4) + ' AMC ' + track.slice(3) + paper[4] + ' · #' + number,
          url: 'https://live.poshenloh.com/past-contests/' + track + '/' + paper + '#problem-' + number,
        });
      }
      const refined = [...topics.map(g=>({title:g.title,questions:[] as Question[]})),...extra[i].map(([,title])=>({title,questions:[] as Question[]}))];
      topics.forEach((group,j)=>group.questions.forEach(q=>{
        const index = extra[i].findIndex(([pattern])=>pattern.test(conceptOf(q)));
        refined[index<0?j:index+2].questions.push(q);
      }));
      return {title, topics: refined.filter(g=>g.questions.length).map((g,j)=>({
        ...g,code:(i+1)+'.'+(j+1),questions:g.questions.filter(q=>!year || q.url.includes('/'+year+'A#')),
      })).filter(g=>g.questions.length)};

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
    return {title, topics: [...topics,...groups.values()].map((g,j)=>({...g,code:(i+1)+'.'+(j+1)}))};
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
