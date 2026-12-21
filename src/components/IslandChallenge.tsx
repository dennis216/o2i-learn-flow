import { verifyStep } from '@/lib/islandGuide';
import { formula } from '@/lib/islandWording';
import { useLayoutEffect, useEffect, useRef, useState } from 'react';
import katex from 'katex';
import { useLanguage } from '@/contexts/LanguageContext';
import { subjects, levels } from '@/lib/islandMath';
import IslandScratch, { ResizeGrip } from './IslandScratch';
import type { Job, IslandStyle } from '@/lib/island';
import type { IslandCard } from '@/lib/islandBank';
import { cue } from './islandAudio';

function typeset(source: string) {
  if (/\\[([]|\$/.test(source)) return source;
  // Some of the published multiple choice distractors use Unicode math.
  const supers = '⁰¹²³⁴⁵⁶⁷⁸⁹⁻ˣʸᵉᵇ',
    subs = '₀₁₂₃₄₅₆₇₈₉ₐ';
  const tex = source
    .replace(
      /[⁰¹²³⁴⁵⁶⁷⁸⁹⁻ˣʸᵉᵇ]+/gu,
      (s) =>
        '^{' +
        [...s].map((c) => '0123456789-xyeb'[supers.indexOf(c)]).join('') +
        '}',
    )
    .replace(
      /[₀₁₂₃₄₅₆₇₈₉ₐ]+/gu,
      (s) =>
        '_{' + [...s].map((c) => '0123456789a'[subs.indexOf(c)]).join('') + '}',
    )
    .replace(/\^\(([^()]*)\)/g, '^{$1}')
    .replace(/√\(([^()]+)\)/g, '\\sqrt{$1}')
    .replace(/√(\d+|[a-z])/g, '\\sqrt{$1}')
    .replace(/∄/g, '\\nexists ')
    .replace(/%/g, '\\%')
    .replace(/−/g, '-')
    .replace(/°/g, '^{\\circ}')
    .replace(/·/g, '\\cdot ')
    .replace(/\b(arctan|sin|cos|log|ln|det|min|max)(?![a-z])/gi, '\\$1 ');
  return (
    '\\(' +
    tex.replace(/[\u3400-\u9fff]+|[A-Za-z]{3,}(?: [A-Za-z]+)*/gu, (w, i) =>
      tex[i - 1] === '\\' ? w : '\\text{' + w + '}',
    ) +
    '\\)'
  );
}
function MathLine({
  text,
  choice = false,
}: {
  text: string;
  choice?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const fit = () => {
      for (const part of el.querySelectorAll<HTMLElement>('.isle-tex')) {
        part.style.fontSize = '';
        if (part.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0)
          part.style.fontSize = (el.clientWidth - 3) / part.scrollWidth + 'em';
      }
    };
    let last = -1;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth !== last) {
        last = el.clientWidth;
        fit();
      }
    });
    observer.observe(el);
    fit();
    document.fonts?.ready.then(() => {
      if (el.isConnected) fit();
    });
    return () => observer.disconnect();
  }, [text]);
  text = choice ? typeset(text) : text;

  return (
    <div ref={ref} className="isle-equation">
      {text
        .split(/(\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\$[^$]+\$)/g)
        .map((part, i) =>
          i % 2 ? (
            <span
              className="isle-tex"
              key={i}
              dangerouslySetInnerHTML={{
                __html: katex.renderToString(
                  part.startsWith('$') ? part.slice(1, -1) : part.slice(2, -2),
                  {
                    throwOnError: false,
                    strict: false,
                    trust: false,
                    maxExpand: 300,
                    maxSize: 12,
                  },
                ),
              }}
            />
          ) : (
            part
          ),
        )}
    </div>
  );
}
export default function IslandChallenge({
  course,
  level,
  size,
  resize,
  draftKey,
  job,
  card: slot,
  finish,
  miss,
}: {
  course: number;
  level: number;
  size: IslandStyle;
  resize: (v: IslandStyle) => void;
  draftKey: string;
  job: Job;
  card: IslandCard;
  finish: (q: IslandCard) => void;
  miss: (q: IslandCard) => void;
}) {
  const { t } = useLanguage();
  const [picked, choose] = useState<number | null>(null);
  // A first tap only marks a choice; a second tap or the confirm button
  // submits, so a stray tap or a held movement key never answers.
  const [marked, mark] = useState<number | null>(null);
  const shown = useRef(0),
    options = useRef<HTMLDivElement>(null);
  const [issued, setCard] = useState<IslandCard | null>(null),
    [error, report] = useState(false),
    [waiting, wait] = useState(false),
    [retry, again] = useState(0);
  const card = slot?.live ? issued : slot;
  const pending = useRef(false),
    alive = useRef(true);
  useEffect(() => {
    let open = true;
    alive.current = true;
    if (slot?.live)
      slot.live.draw().then(
        (v) => {
          if (open) setCard(v);
        },
        () => {
          if (open) report(true);
        },
      );
    return () => {
      open = false;
      alive.current = false;
    };
  }, [slot, retry]);
  async function submit(i: number) {
    if (pending.current || !card || picked !== null) return;
    pending.current = true;
    report(false);
    try {
      let done = card;
      if (card.judge) {
        wait(true);
        const result = await card.judge(i);
        if (!alive.current) return;
        i = result.selected;
        done = {
          ...card,
          correct: result.correct,
          solution: result.solution,
          judge: undefined,
        };
        setCard(done);
      }
      choose(i);
      cue(i === done.correct ? 'right' : 'wrong');
      if (i !== done.correct) miss(done);
    } catch {
      if (alive.current) report(true);
    } finally {
      pending.current = false;
      if (alive.current) wait(false);
    }
  }
  const feedback = useRef<HTMLDivElement>(null);
  const checked = picked !== null,
    good = picked === card?.correct;
  useEffect(() => {
    mark(null);
    shown.current = performance.now();
  }, [card]);
  useEffect(() => {
    if (marked !== null)
      options.current?.children[marked]?.scrollIntoView({ block: 'nearest' });
  }, [marked]);
  function pick(i: number) {
    if (checked || waiting) return;
    if (marked === i) return void submit(i);
    mark(i);
    cue('pick');
  }
  useEffect(() => {
    if (checked) feedback.current?.scrollIntoView({ block: 'nearest' });
    else feedback.current?.closest('.isle-dialog')?.scrollTo({ top: 0 });
  }, [checked]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat ||
        checked ||
        !card ||
        (e.target instanceof HTMLElement &&
          e.target.closest('textarea,input,select,[contenteditable]'))
      )
        return;
      // Ignore keys still held from walking when the question opened.
      if (performance.now() - shown.current < 400) return;
      if (e.key === 'Enter' && marked !== null) {
        if (e.target instanceof HTMLButtonElement) return;
        e.preventDefault();
        void submit(marked);
        return;
      }
      const k = e.key.toLowerCase();
      const i = '12345'.includes(k) ? +k - 1 : 'abcde'.indexOf(k);
      if (i >= 0 && i < card.choices.length) {
        e.preventDefault();
        pick(i);
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  if (!card && slot?.live)
    return error ? (
      <button
        className="isle-action"
        onClick={() => {
          report(false);
          again((n) => n + 1);
        }}
      >
        {t('Question unavailable. Retry', '暂时无法取题，点此重试')}
      </button>
    ) : (
      <p>{t('Loading…', '加载中…')}</p>
    );
  if (!card)
    return (
      <p>
        {t(
          'No matching site question. Load the course file before continuing.',
          '没有匹配的站内原题，请先载入课程文件。',
        )}
      </p>
    );
  const rule =
    card.skill === '1.5' && card.stem.includes('\\frac')
      ? '\\lim \\frac{f}{g}=\\frac{\\lim f}{\\lim g},\\quad\\lim g\\ne 0'
      : card.skill === '1.6' && card.stem.includes('x+5')
        ? '\\frac{1}{a}-\\frac{1}{b}=\\frac{b-a}{ab}'
        : card.skill === '1.6' && card.stem.includes('sqrt')
          ? '(a-b)(a+b)=a^2-b^2'
          : formula(card.formulaKey || card.skill || '');
  return (
    <div className="space-y-3">
      <ResizeGrip resize={resize} />
      <small>
        {subjects(t)[course]} · {t('Unit', '单元')} {card.unit} ·{' '}
        {levels(t)[card.level ?? level]}
      </small>
      <IslandScratch size={size} resize={resize} draftKey={draftKey} />
      <div className="isle-parchment" data-letter={job.id === 'bottle'}>
        <small>
          {job.id === 'bottle'
            ? t('From the bottle · East Reef', '瓶中信 · 东礁')
            : t('Keeper’s field notes', '守塔手记')}
        </small>
        <MathLine text={card.stem} />
        {card.image && (
          <img
            src={card.image}
            referrerPolicy="no-referrer"
            alt={t('Question diagram', '题目配图')}
            className="max-w-full mx-auto"
          />
        )}
        <small>{card.source}</small>
      </div>
      <details className="isle-hint">
        <summary>
          {t('Topic and formulas', '知识点与公式提示')} ·{' '}
          {card.skill || card.source}
        </summary>
        {rule && <MathLine text={'\\(' + rule + '\\)'} />}
        {!rule && <p>{verifyStep(card.formulaKey || card.skill || '', t)}</p>}
      </details>
      <div className="grid gap-2" ref={options}>
        {card.choices.map((value, i) => (
          <button
            key={i}
            className="isle-option"
            disabled={checked || waiting}
            aria-pressed={!checked && marked === i}
            data-result={
              checked && i === card.correct
                ? 'right'
                : picked === i
                  ? 'miss'
                  : ''
            }
            onClick={() => pick(i)}
          >
            <b>{'ABCDE'[i]}</b>
            <MathLine text={value} choice />
          </button>
        ))}
      </div>
      {!checked && (
        <div className="isle-submit">
          <button
            className="isle-confirm"
            disabled={marked === null || waiting}
            onClick={() => marked !== null && void submit(marked)}
          >
            {marked === null
              ? t('Pick an answer', '先选一个答案')
              : t('Confirm answer', '确认答案') + ' ' + 'ABCDE'[marked]}
          </button>
        </div>
      )}
      {waiting && <p>{t('Checking answer…', '正在核对答案…')}</p>}
      {error && (
        <p role="alert">
          {t(
            'Could not check the answer. Try again.',
            '暂时无法判分，请重试。',
          )}
        </p>
      )}
      {checked && (
        <div
          ref={feedback}
          className="isle-notes isle-verdict space-y-2"
          data-effect={good ? card.stem.length % 3 : 3}
          aria-live="polite"
        >
          <b>
            {good ? t('Solved', '解答正确') : t('Explanation', '错题解析')} ·{' '}
            {t('Correct answer', '正确答案')} {'ABCDE'[card.correct]}
          </b>
          {!good && (
            <>
              <p>
                {t('Your choice', '你的选择')} {'ABCDE'[picked]}
              </p>
              <MathLine text={card.choices[picked]} choice />
            </>
          )}
          {rule && (
            <>
              <h4>① {t('Key relationship', '关键关系')}</h4>
              <MathLine text={'\\(' + rule + '\\)'} />
            </>
          )}
          <h4>
            {rule ? '②' : '①'} {t('Work it out', '解题过程')}
          </h4>
          <MathLine text={card.solution} />
          <h4>
            {rule ? '③' : '②'} {t('Check the result', '验算与易错点')}
          </h4>
          <p>{verifyStep(card.formulaKey || card.skill || '', t)}</p>
          <MathLine text={card.choices[card.correct]} choice />
          <button
            className="isle-confirm"
            onClick={() => {
              if (good) finish(card);
              else {
                choose(null);
                mark(null);
              }
            }}
          >
            {good ? job.name + ' ✓' : t('Try this question again', '重做本题')}
          </button>
        </div>
      )}
    </div>
  );
}
