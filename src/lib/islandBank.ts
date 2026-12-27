import { chineseMath, promptZh } from './islandWording.ts';
import { practiceUnits } from './practiceUnits.ts';
import { reviewData } from './practiceFeedback.ts';
import type { Translate } from './islandQuestions';
export type IslandCard = {
  live?: { count: number; draw: () => Promise<IslandCard> };
  image?: string;
  judge?: (
    i: number,
  ) => Promise<{ correct: number; solution: string; selected: number }>;
  id: string;
  course: number;
  unit: number;
  level: number;
  source: string;
  skill?: string;
  formulaKey?: string;
  stem: string;
  choices: string[];
  correct: number;
  solution: string;
};
export type Selection = Record<number, number[]>;
export function courseUnits(t: Translate) {
  const calc = [
    t('Limits and continuity', '极限与连续'),
    t('Differentiation basics', '导数基础'),
    t('Composite and implicit functions', '复合函数与隐函数'),
    t('Applications of differentiation', '导数的情境应用'),
    t('Analytical applications', '导数的分析应用'),
    t('Integration and accumulation', '积分与累积'),
    t('Differential equations', '微分方程'),
    t('Applications of integration', '积分应用'),
    t('Parametric and polar curves', '参数曲线与极坐标'),
    t('Infinite sequences and series', '无穷数列与级数'),
  ];
  return [
    [
      t('Polynomial and rational functions', '多项式与有理函数'),
      t('Exponential and logarithmic functions', '指数与对数函数'),
      t('Trigonometric and polar functions', '三角函数与极坐标'),
      t('Parameters, vectors and matrices', '参数、向量与矩阵'),
    ],
    calc.slice(0, 8),
    calc,
  ];
}
// Use Practice's original stems, keyed choices, source identifiers and feedback.
// Within each unit rank by the site's tier first, then notation complexity.
export function islandBank(t: Translate): IslandCard[] {
  return practiceUnits('precalculus', t).flatMap((u, unit) => {
    const data = u.topics.flatMap((g) =>
      g.questions.map((q) => {
        const info = reviewData(
          { ...q, code: g.code, skill: g.skill, title: g.title },
          'precalculus',
          t,
        );
        const rank =
          ['easy', 'medium', 'hard'].indexOf(info.difficulty) * 10000 +
          q.expression.length +
          q.answer.length / 2;
        return {
          rank,
          id: q.url,
          course: 0,
          unit: unit + 1,
          level: 0,
          source: q.source,
          skill: g.title,
          formulaKey: g.skill,
          stem: t(
            [q.prompt, q.expression].filter(Boolean).join('\n'),
            promptZh(q.prompt, q.promptChinese || q.prompt, q.expression),
          ),
          // Section 3.8 reuses #11's expression in four cards. Only correct
          // its inverse label here, leaving Practice and its answer keys intact.
          choices: (q.url.includes('/3-8-inverses-and-radical-functions#')
            ? q.choices.map((choice) =>
                choice === '\\(f(x)=\\sqrt{9-x}\\)'
                  ? '\\(f^{-1}(x)=\\sqrt{9-x}\\)'
                  : choice,
              )
            : q.choices
          ).map((x) => t(x, chineseMath(x))),
          correct: q.choices.indexOf(q.answer),
          solution: q.url.endsWith('#fs-id1165137579624')
            ? t(info.solution, chineseMath(info.solution)) +
              '\n' +
              '\\(x=9-y^2,\\quad y\\ge0\\;\\Rightarrow\\; y=\\sqrt{9-x},\\quad x\\le9\\)'
            : t(info.solution, chineseMath(info.solution)),
        };
      }),
    );
    return data
      .sort((a, b) => a.rank - b.rank)
      .map((c, i) => ({ ...c, level: Math.floor((i * 3) / data.length) }));
  });
}
export function readCards(raw: unknown): IslandCard[] {
  if (!Array.isArray(raw) || !raw.length || raw.length > 5000) throw Error();
  const ids = new Set<string>();
  const text = (s: unknown): s is string =>
    typeof s === 'string' && s.trim().length > 0 && s.length <= 6000;
  return raw.map((r) => {
    const course = r.course === 'AB' ? 1 : r.course === 'BC' ? 2 : r.course;
    const level = r.level ?? r.tier - 1;
    const choices = r.choices ?? r.options;
    const solution = r.solution ?? r.explanation;
    const id = r.id == null ? '' : String(r.id);
    const correct = r.correct ?? r.answerIndex;
    if (
      ![1, 2].includes(course) ||
      !Number.isInteger(r.unit) ||
      r.unit < 1 ||
      r.unit > (course === 1 ? 8 : 10) ||
      ![0, 1, 2].includes(level) ||
      !text(id) ||
      ids.has(course + ':' + id) ||
      !text(r.stem) ||
      !text(solution) ||
      !text(r.source) ||
      !Array.isArray(choices) ||
      choices.length < 2 ||
      choices.length > 5 ||
      !choices.every(text) ||
      new Set(choices).size !== choices.length ||
      !Number.isInteger(correct) ||
      correct < 0 ||
      correct >= choices.length
    )
      throw Error();
    ids.add(course + ':' + id);
    return {
      course,
      level,
      unit: r.unit,
      id: course + ':' + id,
      correct,
      source: r.source,
      stem: r.stem,
      solution,
      choices,
    };
  });
}
export const skipKey = (course: number, unit: number, level: number) =>
  course + '.' + unit + '.' + level;
export function deal(
  bank: IslandCard[],
  course: number,
  units: number[],
  level: number,
  seed: number,
  skip: Record<string, number> = {},
) {
  // Interleave chosen units so a short session includes each one. A wrong
  // answer moves only that unit's deck on (skip), so the retry is a new
  // question and no question returns before its deck has been used up.
  const unit = units[seed % units.length];
  const deck = bank.filter(
    (q) => q.course === course && q.unit === unit && q.level === level,
  );
  return deck[
    (Math.floor(seed / units.length) +
      (skip[skipKey(course, unit, level)] ?? 0)) %
      deck.length
  ];
}
export function available(bank: IslandCard[], sel: Selection, level: number) {
  return (
    Object.keys(sel).length > 0 &&
    Object.entries(sel).every(
      ([c, units]) =>
        units.length &&
        units.every((u) =>
          bank.some(
            (q) => q.course === +c && q.unit === u && q.level === level,
          ),
        ),
    )
  );
}

export function answeredCards(
  questions: import('./studentPractice').IssuedPracticeQuestion[],
  ids: string[],
) {
  const result = new Map<string, IslandCard>();
  for (const q of questions) {
    if (
      !ids.includes(q.version_id) ||
      !q.attempt?.solution ||
      q.requires_figure ||
      q.image_url
    )
      continue;
    const correct = q.options.findIndex(
      (o) => o.id === q.attempt.correct_option_id,
    );
    const unit = Number(q.topic.code.split('.')[0]),
      level = ['easy', 'medium', 'hard'].indexOf(q.difficulty);
    if (
      !Number.isInteger(unit) ||
      unit < 1 ||
      unit > 10 ||
      level < 0 ||
      correct < 0 ||
      q.options.length < 2 ||
      q.options.length > 5
    )
      continue;
    const id = 'site-' + q.version_id;
    result.set(id, {
      id,
      unit,
      level,
      course: 1,
      skill: q.topic.code,
      source: 'O2I · ' + q.topic.code,
      stem: q.stem,
      choices: q.options.map((o) => o.text),
      correct,
      solution: q.attempt.solution,
    });
  }
  return Array.from(result.values());
}

type Send = (
  action: 'catalog' | 'next' | 'answer',
  args: Record<string, unknown>,
) => Promise<unknown>;
// A live slot contains a count, never an answer key. Only draw on opening a challenge.
export async function liveDeck(send: Send): Promise<IslandCard[]> {
  const catalog = (await send('catalog', {})) as {
    counts: Record<string, number>;
  };
  const rows: IslandCard[] = [];
  for (const [k, count] of Object.entries(catalog.counts)) {
    const unit = Number(k);
    if (
      !Number.isInteger(unit) ||
      unit < 1 ||
      unit > 10 ||
      !Number.isSafeInteger(count) ||
      count <= 0
    )
      continue;
    for (const level of [0, 1, 2]) {
      const id = 'o2i-live-' + unit + '-' + level;
      let pending: Promise<IslandCard> | undefined;
      const issue = async () => {
        const result = (await send('next', {
          runId: crypto.randomUUID(),
          units: [unit],
          currentUnit: unit,
          tier: level + 1,
          preferCurrent: true,
        })) as {
          status: string;
          unit: number;
          tier: number;
          issue_id: string;
          topic: string;
          stem: string;
          opts: string[];
          image_url?: string;
        };
        if (
          result?.status !== 'ok' ||
          result.unit !== unit ||
          ![1, 2, 3].includes(result.tier) ||
          !result.issue_id ||
          !result.stem ||
          !Array.isArray(result.opts) ||
          result.opts.length !== 4 ||
          !result.opts.every((x) => typeof x === 'string' && x.trim()) ||
          typeof result.topic !== 'string'
        )
          throw Error(result?.status);
        const card: IslandCard = {
          id: 'issue-' + result.issue_id,
          course: 1,
          unit,
          level: result.tier - 1,
          source: 'O2I · ' + result.topic,
          skill: result.topic.split(' ')[0],
          stem: result.stem,
          image: result.image_url?.startsWith('https://')
            ? result.image_url
            : undefined,
          choices: result.opts,
          correct: -1,
          solution: '',
          async judge(i) {
            if (!Number.isInteger(i) || i < 0 || i >= 4) throw Error();
            const a = (await send('answer', {
              issueId: result.issue_id,
              index: i,
            })) as {
              status: string;
              selected_index: number;
              correct_index: number;
              explanation: string;
            };
            if (
              a.status !== 'ok' ||
              ![0, 1, 2, 3].includes(a.correct_index) ||
              ![0, 1, 2, 3].includes(a.selected_index) ||
              !a.explanation
            )
              throw Error();
            pending = undefined;
            return {
              selected: a.selected_index,
              correct: a.correct_index,
              solution: a.explanation,
            };
          },
        };
        if (result.image_url && !card.image) throw Error();
        return card;
      };
      rows.push({
        course: 1,
        id,
        unit,
        level,
        source: 'O2I',
        stem: '',
        solution: '',
        correct: -1,
        choices: [],
        live: {
          count,
          draw() {
            return (pending ??= issue().catch((e) => {
              pending = undefined;
              throw e;
            }));
          },
        },
      });
    }
  }
  return rows;
}
