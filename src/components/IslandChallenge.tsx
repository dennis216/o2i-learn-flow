import { useState, useEffect, useRef } from 'react';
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
  // A tap or a number key only marks a choice; Enter, the confirm button or a
  // second tap on the same choice submits it. Letters are left to walking
  // (A and D move the player), so a stray key never answers the question.
  const [picked, choose] = useState<number | null>(null),
    [marked, mark] = useState<number | null>(null),
    [help, hint] = useState(level === 0);
  const opened = useRef(Date.now());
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
  function submit(x: number | null) {
    if (checked || x === null) return;
    choose(x);
    if (x !== q.answer) miss();
  }
  function select(x: number) {
    if (checked) return;
    if (marked === x) submit(x);
    else mark(x);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        checked ||
        Date.now() - opened.current < 400 ||
        (e.target instanceof HTMLElement &&
          e.target.closest('input,textarea,select,button,[contenteditable]')) ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.repeat
      )
        return;
      const i = '1234'.indexOf(e.key);
      if (i >= 0) {
        e.preventDefault();
        mark(q.options[i]);
      } else if (e.key === 'Enter' && marked !== null) {
        e.preventDefault();
        submit(marked);
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  return (
    <div className="isle-quiz">
      <div className="isle-ask">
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
          <Formula
            source={page.problem + (q.transform ? ' = u' : ' = \\; ?')}
          />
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
      </div>
      <div className="isle-reply">
        <div className="isle-answers grid grid-cols-2 gap-3">
          {q.options.map((x, i) => {
            const correct = checked && x === q.answer,
              bad = picked === x && !correct;
            return (
              <button
                key={x}
                disabled={checked}
                aria-pressed={!checked && marked === x}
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
                source={
                  page.step + ' \\quad \\Longrightarrow \\quad ' + q.answer
                }
              />
            )}
          </div>
        )}
        <div className="isle-submit">
          {!checked && (
            <button
              className="isle-confirm"
              disabled={marked === null}
              onClick={() => submit(marked)}
            >
              {marked === null
                ? t('Choose an answer', '先选一个答案')
                : t('Check answer', '确认答案')}
              <kbd>Enter</kbd>
            </button>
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
      </div>
    </div>
  );
}
