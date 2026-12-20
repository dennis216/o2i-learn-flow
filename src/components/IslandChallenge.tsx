import { useState, useEffect } from 'react';
import katex from 'katex';
import {
  BookOpen,
  Check,
  Lightbulb,
  ChevronRight,
  RotateCcw,
  Feather,
  X,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { subjects, exercise, levels } from '@/lib/islandMath';
import IslandScratch from './IslandScratch';
import type { Job, IslandStyle } from '@/lib/island';

function Formula({ source }: { source: string }) {
  return (
    <div
      className="overflow-x-auto py-1"
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(source, {
          displayMode: true,
          throwOnError: false,
          trust: false,
        }),
      }}
    />
  );
}
export default function IslandChallenge({
  course,
  size,
  resize,
  draftKey,
  level,
  job,
  seed,
  finish,
  miss,
  retry,
}: {
  course: number;
  size: IslandStyle;
  resize: (change: IslandStyle) => void;
  draftKey: string;
  level: number;
  job: Job;
  seed: number;
  finish: () => void;
  miss: () => void;
  retry: () => void;
}) {
  const { t } = useLanguage();
  const [picked, choose] = useState<number | null>(null),
    [help, hint] = useState(level === 0);
  const q = exercise(t, course, job.topic, seed, level, job.field),
    page = q;
  const prompts = [
    t(
      'Break the seal with the value of this expression.',
      '算出封蜡上的数值，打开瓶塞。',
    ),
    t(
      'The sample doubles every season. How many rings are marked?',
      '样本标记每季翻倍，共有几道？',
    ),
    t(
      'Tree growth has rate 2x. Find total growth.',
      '树木生长速率为 2x，求总生长量。',
    ),
    t(
      'Each layer is half as thick. Find total thickness.',
      '每层厚度减半，求总厚度。',
    ),
    t('Find the vertical reach of the wheel blade.', '求水轮叶片的竖直分量。'),
    t('Find the blade speed after three seconds.', '求第 3 秒时叶片的速度。'),
    t('Find the squared speed of the blade tip.', '求叶尖速率的平方。'),
    t('Use the shadow model to read the dial.', '用影长模型读出日晷刻度。'),
    t('Use the rock profile to calibrate the drill.', '用岩面曲线校准钻头。'),
    t('Decode the weather vane signal.', '解读风向标信号。'),
    t('Use the river curve to plot your route.', '根据河道曲线规划路线。'),
    t('Use the harvest model to price the shells.', '用收成模型给贝壳定价。'),
  ];
  const prompt =
    q.data?.prompt ??
    (job.id === 'bottle'
      ? prompts[0]
      : course < 3 && job.id.startsWith('study')
        ? prompts[job.topic < 2 ? 1 + job.topic * 3 + course : job.topic + 5]
        : '');
  const checked = picked !== null,
    good = picked === q.answer;
  const label = [
    t('Growth and accumulation', '生长与累积'),
    t('Angles and motion', '角度与运动'),
    t('Functions and change', '函数与变化'),
    t('Design and extrema', '设计与最值'),
    t('Signals and patterns', '信号与规律'),
    t('Paths and slopes', '轨迹与斜率'),
    t('Output and revenue', '产量与收益'),
  ][job.topic];
  function select(x: number) {
    if (checked) return;
    choose(x);
    if (x !== q.answer) miss();
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        (e.target instanceof HTMLElement &&
          e.target.closest('input,textarea,select,[contenteditable]')) ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.repeat
      )
        return;
      const i = 'abcd'.indexOf(e.key.toLowerCase());
      if (i >= 0 && i < 4 && !checked) {
        e.preventDefault();
        choose(q.options[i]);
        if (q.options[i] !== q.answer) miss();
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [checked, q, miss]);
  return (
    <div className="isle-quiz">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <BookOpen size={17} />
        {subjects(t)[course]} · {levels(t)[level]}{' '}
        {course < 3 && !q.data ? ' · ' + label : ''}
      </div>
      <IslandScratch size={size} resize={resize} draftKey={draftKey} />
      <div className="isle-paper">
        <p className="text-sm leading-5">
          {q.data
            ? q.data.unit
            : job.id === 'bottle'
              ? t(
                  'The cork is locked. The number on the seal is the key.',
                  '瓶塞被锁住了，封蜡上刻着一道算式。',
                )
              : job.id.startsWith('study')
                ? t(
                    'Use the field reading to restore this beacon.',
                    '从记录中算出信标的读数，就能让它重新亮起。',
                  )
                : t(
                    'A number is missing from the field notes. Find it to complete this task.',
                    '手札里被雨水抹掉了一个数。算出它，补全这条记录。',
                  )}
        </p>
        {!prompt && (
          <p className="text-sm leading-5">
            {course === 4
              ? t(
                  'Identify the given lengths and the quantity you need before calculating.',
                  '先区分已知量与待求量，再选用相应的几何公式。',
                )
              : course === 5
                ? t(
                    'Check what the symbol asks for before combining the data.',
                    '先看题目要求哪种统计量，再处理数据。',
                  )
                : t(
                    'Mark the known values on your scratchpad. Which rule connects them?',
                    '在草稿纸上写下已知量，想想哪个公式能把它们联系起来。',
                  )}
          </p>
        )}
        {prompt && (
          <p className="text-sm text-center font-semibold">{prompt}</p>
        )}
        <Formula source={page.problem + (q.transform ? ' = u' : ' = \\; ?')} />
        {q.transform && (
          <>
            <p className="text-sm text-center">
              {t(
                'The first value is only the input. Apply the second formula before choosing.',
                '第一步的结果只作输入。把它代入第二个式子，再选择答案。',
              )}
            </p>
            <Formula source={q.transform + ' = ?'} />
          </>
        )}
      </div>
      <div className="isle-answers grid grid-cols-2 gap-3">
        {q.options.map((x, i) => {
          const correct = checked && x === q.answer,
            bad = picked === x && !correct;
          return (
            <button
              key={x}
              disabled={checked}
              data-result={correct ? 'right' : bad ? 'miss' : ''}
              className="isle-option"
              onClick={() => select(x)}
            >
              <span>{'ABCD'[i]}</span>
              <strong>{x}</strong>
              {correct ? <Check size={19} /> : bad ? <X size={19} /> : null}
            </button>
          );
        })}
      </div>
      {!checked && (
        <button
          className="inline-flex gap-2 items-center text-sm font-semibold"
          onClick={() => hint(!help)}
        >
          <Lightbulb size={18} />
          {help ? t('Hide hint', '收起提示') : t('Get a hint', '看看提示')}
        </button>
      )}
      {(checked || help) && (
        <div className="isle-notes" aria-live="polite">
          {checked && (
            <h3 className="flex items-center font-bold gap-2 mb-1">
              <Feather size={17} />
              {good
                ? t('Solved', '解答正确')
                : t('Review this step', '再看一步')}
            </h3>
          )}
          <p className="text-sm leading-6">{page.hint}</p>
          {checked && (
            <Formula
              source={page.step + ' \\quad \\Longrightarrow \\quad ' + q.answer}
            />
          )}
        </div>
      )}
      {checked && (
        <button
          className="isle-confirm"
          onClick={() => (good ? finish() : retry())}
        >
          {good ? (
            <>
              {job.name} ✓
              <ChevronRight size={19} />
            </>
          ) : (
            <>
              <RotateCcw size={18} />
              {t('Retry', '换题再试')}
            </>
          )}
        </button>
      )}
    </div>
  );
}
