import { useState } from 'react';
import type { Job } from '@/lib/island';
import { useLanguage } from '@/contexts/LanguageContext';
export default function IslandTrials({
  job,
  win,
}: {
  job: Job;
  win: () => void;
}) {
  const { t } = useLanguage(),
    n = job.stage + 1,
    k = job.trial;
  const [input, set] = useState<number[]>([]),
    [seen, hide] = useState(false),
    [miss, fail] = useState(false);
  const values = Array.from(
    { length: n + 3 },
    (_, i) => ((17 * i + 7 * n) % 31) + 2,
  );
  const pattern = values.map((x) => (x % 9) + 1);
  const sorted = values.slice().sort((a, b) => a - b);
  const forms = [
    {
      hint: t(
        'Start facing up. Turn clockwise this many quarter turns.',
        '面朝上，每次顺时针转 90°，选出最后方向。',
      ),
      line: '↻ × ' + (2 + 3 * n),
      keys: ['↑', '→', '↓', '←'],
      goal: [(2 + 3 * n) % 4],
    },
    {
      hint: t('Tap from smallest to largest.', '从小到大依次点击。'),
      line: '↗',
      keys: values.map(String),
      goal: sorted.map((x) => values.indexOf(x)),
    },
    {
      hint: t(
        'Memorize the route, then repeat it.',
        '记住路线，隐藏后按顺序复现。',
      ),
      line: seen ? '· · ·' : pattern.join(' → '),
      keys: Array.from({ length: 9 }, (_, i) => String(i + 1)),
      goal: pattern.map((x) => x - 1),
    },
    {
      hint: t(
        'Choose two different crystals with the target sum.',
        '选择两颗不同的水晶，使总和等于目标。',
      ),
      line: 'Σ = ' + (values[0] + values[n]),
      keys: sorted.map(String),
      goal: [0, 1],
    },
    {
      hint: t(
        'Reflect the numbered square across the vertical axis.',
        '选择方格左右镜像后的位置。',
      ),
      line: String([1, 6, 7, 3, 9][n - 1]) + ' ↔ ?',
      keys: Array.from({ length: 9 }, (_, i) => String(i + 1)),
      goal: [[2, 3, 8, 0, 6][n - 1]],
    },
    {
      hint: t('Find the next star count.', '找下一组星星的数量。'),
      line: [2, 3, 4, 5].map((x) => x * x + n).join(' · ') + ' · ?',
      keys: [25 + n, 35 + n, 36 + n, 37 + n].map(String),
      goal: [2],
    },
    {
      hint: t(
        'Turn on the switches that add up to the track number.',
        '点亮总和等于轨道编号的开关。',
      ),
      line: '⚙ ' + (n * 5 + 2),
      keys: ['1', '2', '4', '8', '16'],
      goal: [0, 1, 2, 3, 4].filter((i) => (n * 5 + 2) & (1 << i)),
    },
    {
      hint: t(
        'Choose the missing side of the rectangular pen.',
        '已知矩形的周长和一边，求另一边。',
      ),
      line: 'P = ' + (4 * n + 10) + '  ▭  ' + (n + 2) + ' × ?',
      keys: [n + 3, n + 2, n + 5, 2 * n + 5].map(String),
      goal: [0],
    },
    {
      hint: t('Keep the same ratio of salt to water.', '保持相同盐水比例。'),
      line: '2 : ' + (n + 3) + ' = 6 : ?',
      keys: [n + 3, 2 * n + 6, 3 * n + 10, 3 * n + 9].map(String),
      goal: [3],
    },
    {
      hint: t(
        'Shift each letter forward. Start again at A after Z.',
        '每个字母向后移动，过 Z 回到 A。',
      ),
      line: 'A B C D E  +' + n,
      keys: 'ABCDEFGHIJ'.split(''),
      goal: [n, n + 1, n + 2, n + 3, n + 4],
    },
  ];
  const f = forms[k];
  const done = input.length === f.goal.length;
  function tap(i: number) {
    const next = [...input, i];
    const ok =
      k === 3
        ? next.length === 1 ||
          (i !== input[0] &&
            sorted[i] + sorted[input[0]] === values[0] + values[n])
        : k === 6
          ? f.goal.includes(i) && !input.includes(i)
          : f.goal[input.length] === i;
    fail(!ok);
    set(ok ? next : []);
  }
  return (
    <div className="space-y-3">
      <p>{f.hint}</p>
      <div className="isle-paper text-center">{f.line}</div>
      {k === 2 && !seen ? (
        <button className="isle-action" onClick={() => hide(true)}>
          {t('Hide route', '隐藏路线')}
        </button>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {f.keys.map((key, i) => (
            <button
              key={i}
              disabled={done}
              className={
                'isle-action ' + (input.includes(i) ? 'important' : '')
              }
              onClick={() => tap(i)}
            >
              {key}
            </button>
          ))}
        </div>
      )}
      <p>
        {miss
          ? t('Try another route', '再试一次')
          : input.map((i) => f.keys[i]).join(' · ')}
      </p>
      {done ? (
        <button className="isle-confirm" onClick={win}>
          ✓ {t('Claim coins', '领取金币')}
        </button>
      ) : (
        <button
          className="isle-action"
          onClick={() => {
            set([]);
            hide(false);
            fail(false);
          }}
        >
          ↺ {t('Reset puzzle', '重置挑战')}
        </button>
      )}
    </div>
  );
}
