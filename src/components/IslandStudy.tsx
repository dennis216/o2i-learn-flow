import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { subjects, levels } from '@/lib/islandMath';
import {
  courseUnits,
  available,
  type Selection,
  type IslandCard,
} from '@/lib/islandBank';
import type { IslandSave } from '@/lib/island';
import { progress } from '@/lib/islandProgress';

export function Courses({
  cards,
  sel,
  select,
  level,
  choose,
  children,
}: {
  cards: IslandCard[];
  sel: Selection;
  select: (s: Selection) => void;
  level: number;
  choose: (l: number) => void;
  children?: React.ReactNode;
}) {
  const { t } = useLanguage(),
    names = subjects(t),
    labels = courseUnits(t);
  const [c, tab] = useState(Number(Object.keys(sel)[0] || 0));
  const [mixed, mix] = useState(Object.keys(sel).length > 1);
  const descriptions = [
    t('Easy · Short calculations and core ideas', '简单 · 基本概念和短计算'),
    t(
      'Medium · Combine ideas and work through several steps',
      '中等 · 多步推导与综合运用',
    ),
    t(
      'Hard · More complex expressions and reasoning',
      '难 · 较复杂的表达式和推理',
    ),
  ];
  const total = cards.filter((x) => x.course === c && x.level === level).length;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {[0, 1].map((i) => (
          <button
            key={i}
            className={'isle-action ' + (i === c ? 'important' : '')}
            aria-pressed={i === c}
            onClick={() => {
              tab(i);
              if (i !== c && !sel[i]?.length) {
                const first = cards.find(
                  (q) => q.course === i && q.level === level,
                );
                select(
                  first
                    ? { ...(mixed ? sel : {}), [i]: [first.unit] }
                    : mixed
                      ? sel
                      : {},
                );
              }
            }}
          >
            {names[i]}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={mixed}
          onChange={(e) => {
            mix(e.target.checked);
            if (!e.target.checked) select(sel[c] ? { [c]: sel[c] } : {});
          }}
        />
        {t('Mix both courses', '两科混合出题')}
      </label>
      {c === 1 && children}
      <div className="isle-units">
        {labels[c ? 2 : 0].map((label, i) => {
          const u = i + 1,
            n = cards.filter(
              (q) => q.course === c && q.level === level && q.unit === u,
            ).length;
          const live = cards.find(
            (q) => q.course === c && q.level === level && q.unit === u,
          )?.live;
          const active = sel[c]?.includes(u) ?? false;
          return (
            <button
              key={i}
              disabled={!n && !active}
              aria-pressed={active}
              onClick={() => {
                const next = { ...sel },
                  units = active
                    ? sel[c].filter((x) => x !== u)
                    : [...(sel[c] || []), u].sort((a, b) => a - b);
                if (units.length) next[c] = units;
                else delete next[c];
                select(next);
              }}
            >
              <b>{active ? '✓' : u}</b>
              {label}
              <small>
                {live
                  ? live.count + ' ' + t('across levels', '题（全难度）')
                  : n
                    ? n + ' ' + t('questions', '题')
                    : '—'}
              </small>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {levels(t).map((label, i) => (
          <button
            key={i}
            aria-pressed={level === i}
            className={'isle-action ' + (level === i ? 'important' : '')}
            onClick={() => {
              choose(i);
              const next: Selection = {};
              for (const [k, units] of Object.entries(sel)) {
                const keep = units.filter((u) =>
                  cards.some(
                    (q) => q.course === +k && q.level === i && q.unit === u,
                  ),
                );
                if (keep.length) next[k] = keep;
              }
              const first = cards.find((q) => q.level === i && q.course === c);
              if (!next[c] && first) next[c] = [first.unit];
              select(next);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <small>{descriptions[level]}</small>
      {c === 1 && (
        <small>
          {total
            ? t(
                'A dash means there are no site questions at this level.',
                '横线表示该难度暂无站内原题。',
              )
            : t(
                'No O2I questions for this level. Choose another level.',
                '这个难度暂无 O2I 原题，请换一个难度。',
              )}
        </small>
      )}
      <small>
        {Object.entries(sel)
          .map(([k, u]) => names[k] + ' · ' + u.join(', '))
          .join(' + ')}
      </small>
    </>
  );
}
export function Study({
  s,
  cards,
  update,
  practice,
  recall = [],
}: {
  s: IslandSave;
  cards: IslandCard[];
  update: (v: IslandSave) => void;
  recall?: IslandCard[];
  practice: (q: IslandCard) => void;
}) {
  const { t } = useLanguage();
  const [sel, select] = useState<Selection>(s.units || { 0: [1] }),
    [level, choose] = useState(s.difficulty ?? 1);
  const groups = Object.entries(sel).flatMap(([k, list]) =>
    list.map((unit) => ({ course: +k, unit })),
  );
  return (
    <>
      <h2>{t('Study desk', '学习台')}</h2>
      <div className="grid gap-2">
        <Courses {...{ cards, sel, select, level, choose }} />
        <button
          className="isle-action important"
          disabled={!available(cards, sel, level)}
          onClick={() =>
            update({
              ...s,
              units: sel,
              subjects: Object.keys(sel).map(Number),
              difficulty: level,
            })
          }
        >
          {t('Apply to this journey', '应用到当前旅程')}
        </button>
      </div>
      <h3>{t('Practice by unit', '分单元练习')}</h3>
      {groups.map(({ course, unit }) => {
        const deck = cards.filter(
          (q) => q.course === course && q.unit === unit && q.level === level,
        );
        const { seen, right, mastered, weak } = progress(s, deck);
        const next = deck
          .slice()
          .sort(
            (a, b) =>
              (s.record?.[a.id]?.seen || 0) - (s.record?.[b.id]?.seen || 0),
          )[0];
        return (
          <div key={course + '-' + unit} className="isle-study-row">
            <strong>{courseUnits(t)[course ? 2 : 0][unit - 1]}</strong>
            {next?.live ? (
              <p>
                {t(
                  'Online results are in My Review.',
                  '联网答题记录可在站内复习页查看。',
                )}
              </p>
            ) : (
              <p>
                {t('Accuracy', '正确率')}{' '}
                {seen ? Math.round((right * 100) / seen) + '%' : '—'} ·{' '}
                {t('Mastered', '已掌握')} {mastered}/{deck.length}
              </p>
            )}
            {weak && (
              <p>
                {t('Needs work', '薄弱点')} · {weak}
              </p>
            )}
            <button
              className="isle-action"
              disabled={!next}
              onClick={() => practice(next)}
            >
              {t('Practice now', '直接练习')} →
            </button>
          </div>
        );
      })}
      <small>
        {t(
          'Mastery requires at least 80% correct on a question.',
          '单题作答正确率达到 80% 计为掌握。',
        )}
      </small>
      <h3>
        {t('Mistake notebook', '错题本')} · {s.review?.length || 0}
      </h3>
      {s.review?.map((item) => {
        const q = cards.concat(recall).find((a) => a.id === item.questionId);
        return q ? (
          <button
            className="isle-action block"
            key={q.id}
            onClick={() => practice(q)}
          >
            {q.source} →
          </button>
        ) : null;
      })}
    </>
  );
}
