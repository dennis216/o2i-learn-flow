// The study panel of the sandbox game: a chalkboard for the problem, cards
// for the answers, a ladder of hints, scratch paper, the worked solution
// after every answer, and a second go after a miss. The problems, keys and
// solutions are the site's own bank, read only; nothing is written to the
// real learning record.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { islandBank, type IslandCard } from '@/lib/islandBank';
import { formula } from '@/lib/islandWording';
import { verifyStep } from '@/lib/islandGuide';
import { typeset, stemTex } from '@/lib/islandTex';
import { useLanguage } from '@/contexts/LanguageContext';
import { cue } from '../../islandAudio';
import * as S from './sim.ts';
import { view } from './view.ts';
import type { Game, QuizAsk } from './game.ts';
import { iconUrl } from './icons.ts';
import { theSite } from './store.ts';
import { fixCard, upright } from './bankFixes.ts';

let bank: { lang: string; cards: IslandCard[] } | null = null;
export function cards(t: (e: string, z: string) => string, lang: string) {
  if (bank?.lang !== lang) bank = { lang, cards: islandBank(t as never).map((c) => fixCard(c, lang === 'zh')) };
  return bank.cards;
}
const TAIL = /^\s*([，。；、：,.;:）)]+)/;
export function MathText({ text, choice }: { text: string; choice?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!, fit = () => {
      for (const e of el.querySelectorAll<HTMLElement>('.ii-f')) {
        e.style.fontSize = ''; e.style.display = 'inline-block';
        // a piece wider than its line is made just small enough, never cut
        const w = e.scrollWidth, r = el.clientWidth;
        if (r > 0 && w > r + 1) e.style.fontSize = Math.max(0.6, r / w) + 'em';
        // folded onto a second line it flows with the text, so a mark after it follows its last line
        const x = [...e.querySelectorAll('.base')].map((b) => b.getBoundingClientRect().left);
        if (x.some((v, i) => i && v <= x[i - 1])) e.style.display = 'inline';
      }
    };
    fit();
    const o = new ResizeObserver(fit); o.observe(el);
    document.fonts?.ready.then(() => el.isConnected && fit());
    return () => o.disconnect();
  }, [text]);
  const bits = (choice ? typeset(text) : stemTex(text)).split(/(\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\$[^$]+\$)/g);
  return (
    <div ref={ref} className="ii-read ii-tex" style={{ whiteSpace: 'pre-wrap', minWidth: 0, flex: 1 }}>
      {bits.map((x, i) => {
        if (!(i % 2)) return i ? x.replace(TAIL, '') : x;
        // the mark after a formula goes inside its last piece: anywhere else a browser may start a new line with it
        const tail = bits[i + 1].match(TAIL)?.[1] ?? '', end = '</span>'.repeat(3);
        const html = katex.renderToString(upright(x.startsWith('$') ? x.slice(1, -1) : x.slice(2, -2)), { throwOnError: false, strict: false, trust: false, maxExpand: 300, maxSize: 12 });
        return <span key={i} className="ii-f" style={{ display: 'inline-block', maxWidth: '100%', overflowX: 'auto', overflowY: 'hidden', verticalAlign: 'middle', padding: '2px 0' }} dangerouslySetInnerHTML={{ __html: html.endsWith(end) ? `${html.slice(0, -end.length)}<span class="ii-mark">${tail}</span>${end}` : html + tail }} />;
      })}
    </div>
  );
}
/** the answer is a value for x, so it can simply be put back into the equation */
const SOLVED = /^\s*(?:\\\(|\$)?\s*[a-z]\s*=\s*[^,=]*[\d\\]/;
const checkOf = (card: { choices: string[]; correct: number; stem: string; formulaKey?: string; skill?: string }, t: (e: string, z: string) => string) => SOLVED.test(card.choices[card.correct]) && /=/.test(card.stem) && !/极坐标|直角坐标|参数|polar|rectangular|parameter/i.test(card.stem) ? t('Put your answer back into the original equation: the two sides should come out equal. A value that makes a denominator zero, or asks for the log of a negative number, doesn’t count.', '把答案代回原方程，两边应当相等。代进去会让分母为零、或让对数里出现负数的值，不能算解。') : (card.formulaKey || card.skill) === 'Complex arithmetic' && !/[/÷]|frac/.test(card.stem) ? t('Work the real parts and the imaginary parts separately. In a product, every i² becomes −1, so no i² should be left.', '实部和虚部分开算。乘法里每个 i² 都要换成 −1，结果里不应再有 i²。') : verifyStep(card.formulaKey || card.skill || '', t as never);
function Scratch({ t }: { t: (e: string, z: string) => string }) {
  const ref = useRef<HTMLCanvasElement>(null), lines = useRef<number[][]>([]), cur = useRef<number[] | null>(null);
  const draw = () => { const c = ref.current!, g = c.getContext('2d')!; g.fillStyle = '#fffaf0'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#d8dcc8'; for (let y = 16; y < c.height; y += 16) for (let x = 16; x < c.width; x += 16) g.fillRect(x, y, 1, 1); g.strokeStyle = '#2c3a5c'; g.lineWidth = 2.2; g.lineCap = g.lineJoin = 'round'; for (const l of [...lines.current, ...(cur.current ? [cur.current] : [])]) { g.beginPath(); g.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); if (l.length === 2) g.lineTo(l[0] + 0.1, l[1]); g.stroke(); } };
  useEffect(() => { const c = ref.current!; c.width = c.clientWidth; c.height = c.clientHeight; draw(); }, []);
  const at = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * ref.current!.width, ((e.clientY - r.top) / r.height) * ref.current!.height]; };
  return (
    <div>
      <canvas ref={ref} aria-label={t('Scratch paper', '草稿纸')} style={{ width: '100%', height: 210, touchAction: 'none', cursor: 'crosshair', outline: '3px solid #8c5528', pointerEvents: 'auto' }} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); cur.current = at(e); draw(); }} onPointerMove={(e) => { if (cur.current) { cur.current.push(...at(e)); draw(); } }} onPointerUp={() => { if (cur.current) lines.current.push(cur.current); cur.current = null; }} />
      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}><button className="ii-btn" data-quiet="true" onClick={() => { lines.current.pop(); draw(); }}>{t('Undo', '撤销')}</button><button className="ii-btn" data-quiet="true" onClick={() => { lines.current = []; draw(); }}>{t('Clear', '擦掉')}</button></div>
    </div>
  );
}
export default function Quiz({ g, t, ask, narrow }: { g: Game; t: (e: string, z: string) => string; ask: QuizAsk; narrow: boolean }) {
  const { language } = useLanguage();
  const all = useMemo(() => cards(t, language), [t, language]);
  const pool = useMemo(() => all.filter((c) => (ask.review ? g.s.learn.wrong.includes(c.id) : (ask.unit === undefined || c.unit === ask.unit) && (ask.level === undefined || c.level === ask.level))), [all, ask]); // eslint-disable-line react-hooks/exhaustive-deps
  const deal = (not?: string) => { const l = g.s.learn, unseen = pool.filter((c) => !l.seen.includes(c.id) && c.id !== not), from = unseen.length ? unseen : pool.filter((c) => c.id !== not); return from[Math.floor(Math.random() * from.length)] ?? pool[0]; };
  const [card, setCard] = useState<IslandCard | undefined>(() => deal()), [mark, setMark] = useState<number | null>(null), [picked, pick] = useState<number | null>(null), [hint, setHint] = useState(0), [redo, setRedo] = useState(false), [paper, setPaper] = useState(false), [right, setRight] = useState(0), [n, setN] = useState(1);
  if (import.meta.env.DEV) (window as unknown as { __card: unknown }).__card = card;
  const body = useRef<HTMLDivElement>(null), shown = useRef(performance.now()), sol = useRef<HTMLDivElement>(null);
  const checked = picked !== null, good = checked && picked === card?.correct, rule = card ? formula(card.formulaKey || card.skill || '') : '';
  const goal = ask.need ?? ask.count, won = goal !== undefined && right >= goal;
  // the third hint takes away one wrong choice
  const gone = useMemo(() => { if (!card || hint < 3) return -1; const w = card.choices.map((_, i) => i).filter((i) => i !== card.correct); return w[card.id.length % w.length]; }, [card, hint]);
  const submit = (i: number | null) => {
    if (i === null || checked || !card) return;
    pick(i);
    const ok = i === card.correct;
    S.answered(g.s, card, ok, redo);
    theSite()?.answered({ id: crypto.randomUUID(), q: card.id, unit: card.unit, level: card.level, choice: i, right: ok, redo, at: Date.now() });
    if (ok && !redo) { setRight((v) => v + 1); g.say(redo ? ['Solved', '这次弄懂了'] : ['A star', '学习星'], { icon: 'star' }); }
    cue(ok ? 'right' : 'wrong');
    g.save(); g.touch();
  };
  const next = () => { if (ask.need && ask.count && ask.count > ask.need && n >= ask.count && !won) { g.say([`${right} out of ${ask.count} this time. Try again whenever you like.`, `这次 ${ask.count} 题答对 ${right} 题，随时可以再来。`]); leave(); return; } setCard(deal(card?.id)); setMark(null); pick(null); setHint(0); setRedo(false); setN((v) => v + 1); shown.current = performance.now(); body.current?.scrollTo({ top: 0 }); cue('page'); };
  const again = () => { setMark(null); pick(null); setRedo(true); shown.current = performance.now(); body.current?.scrollTo({ top: 0 }); cue('page'); };
  const leave = () => { g.open(null); ask.done?.(right); };
  useEffect(() => { if (checked) sol.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [checked]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const c = e.key.toLowerCase();
      if (!card && ['e', 'E', ' ', 'Enter', 'Escape'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) leave(); return; }
      if (!card) return;
      if (c === 'escape') { e.preventDefault(); e.stopPropagation(); leave(); return; }
      e.stopPropagation();
      if (e.repeat || performance.now() - shown.current < 350) return;
      if (c === 'enter') { if (e.target instanceof HTMLButtonElement) return; if (!checked) submit(mark); else if (won) leave(); else if (good) next(); else again(); return; }
      if (checked) return;
      const i = '12345'.includes(c) ? +c - 1 : 'abcde'.indexOf(c);
      if (i >= 0 && i < card.choices.length && i !== gone) { setMark(i); cue('pick'); }
    };
    addEventListener('keydown', k, true);
    return () => removeEventListener('keydown', k, true);
  });
  const Btn = ({ children, quiet, ...o }: { children: React.ReactNode; quiet?: boolean; disabled?: boolean; onClick: () => void }) => <button className="ii-btn" data-quiet={!!quiet} {...o}>{children}</button>;
  // a phone held sideways: little height, enough width
  const low = view.h < 520 && view.w > 600, two = !(low ? false : narrow) && !card?.choices.some((c) => c.length > (low ? 80 : 62));
  if (!card) return <div className="ii-wood ii-pop" style={{ padding: 16 }}><p>{ask.review ? t('No mistakes to review. Nice work!', '错题本是空的，都弄懂了。') : t('No matching problem.', '没有匹配的题目。')}</p><Btn onClick={leave}>{t('Close', '关闭')}</Btn></div>;
  return (
    <div className="ii-wood ii-pop" style={{ width: narrow ? '100%' : 'min(1040px,100%)', maxHeight: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: low ? 0 : 8 }} role="dialog" aria-label={t('Problem', '题目')}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: low ? 2 : 8 }}>
        <img src={iconUrl('book')} width={32} height={32} alt="" /><div style={{ minWidth: 0, ...(narrow && !low ? {} : { display: 'flex', gap: 10, alignItems: 'baseline', flexWrap: 'wrap' }) }}><h2 style={{ fontSize: 21 }}>{t(...ask.where)}</h2>
        <span style={{ color: 'var(--ink2)', ...(narrow ? { whiteSpace: 'nowrap', fontSize: 14 } : {}) }}>{t('Unit ', '第 ')}{card.unit}{t('', ' 单元')} · {t(['Basic', 'Standard', 'Challenge'][card.level], ['基础', '标准', '挑战'][card.level])}{narrow ? '' : ' · ' + (card.skill ?? '')}</span></div>
        <span style={{ flex: 1 }} />
        {goal !== undefined ? <span title={t('Correct answers needed', '需要答对的题数')} style={{ display: 'flex' }}>{Array.from({ length: goal }, (_, i) => <img key={i} src={iconUrl('star')} width={narrow && !low ? 16 : 24} height={narrow && !low ? 16 : 24} alt="" style={{ filter: i < right ? undefined : 'grayscale(1) brightness(.7)', opacity: i < right ? 1 : 0.5 }} />)}</span> : <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><img src={iconUrl('star')} width={24} height={24} alt="" />{g.s.learn.stars}</span>}
        <button className="ii-btn" data-quiet="true" aria-label={t('Leave', '退出')} onClick={leave} style={{ minWidth: 44, padding: '2px 6px' }}>✕</button>
      </div>
      <div ref={body} style={{ overflow: 'auto', minHeight: 0, flex: 1, paddingRight: 4 }}>
        <div className="ii-cols" style={{ display: 'flex', gap: 14 }}>
          <div style={{ flex: 1.25, minWidth: 0 }}>
            <div className="ii-board" style={{ padding: low ? '0 8px' : narrow ? '6px 8px' : '12px 18px', fontSize: 20, minHeight: low ? 0 : 110 }}><div style={{ fontSize: narrow ? '1em' : '1.1em' }}><MathText text={card.stem} />{card.image && <img src={card.image} alt={t('Diagram', '题目配图')} style={{ maxWidth: '100%', margin: '8px auto', imageRendering: 'auto' }} />}</div></div>
            <div style={{ display: 'grid', gridTemplateColumns: two ? 'repeat(2,minmax(0,1fr))' : 'minmax(0,1fr)', gap: low ? 4 : 8, marginTop: low ? 4 : 10 }}>
              {card.choices.map((c, i) => <button key={i} className="ii-opt" disabled={checked || i === gone} data-mark={!checked && mark === i} data-r={checked && i === card.correct ? 'right' : checked && i === picked ? 'miss' : ''} style={{ minHeight: low ? 44 : undefined, opacity: i === gone ? 0.35 : 1, textDecoration: i === gone ? 'line-through' : undefined }} aria-pressed={mark === i} onClick={() => { if (mark === i) submit(i); else { setMark(i); cue('pick'); } }}><b>{'ABCDE'[i]}</b><MathText text={c} choice /></button>)}
            </div>
          </div>
          {(hint > 0 || paper || checked) && <div style={{ flex: 1, minWidth: 0 }}>
            {hint > 0 && !checked && <div className="ii-tag" style={{ marginBottom: 10, padding: '6px 12px 8px' }}>
              <h3>{t('Topic', '考点')}</h3><div className="ii-read">{card.skill || card.source}</div>
              {hint > 1 && <><h3 style={{ marginTop: 6 }}>{t('Method', '可以用的关系')}</h3>{rule ? <MathText text={'\\(' + rule + '\\)'} /> : <div className="ii-read">{verifyStep(card.formulaKey || card.skill || '', t as never)}</div>}</>}
              {hint > 2 && <div className="ii-read" style={{ marginTop: 6 }}>{t('One wrong choice is crossed out.', '已经划掉一个错误选项。')}</div>}
            </div>}
            {paper && !checked && <Scratch t={t} />}
            {checked && <div ref={sol} className="ii-tag" style={{ padding: '8px 12px 10px' }} aria-live="polite">
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><img src={iconUrl(good ? 'star' : 'scroll')} width={32} height={32} alt="" /><h2 style={{ color: good ? 'var(--grn)' : 'var(--red)' }}>{good ? t('Correct', '答对了') : t('Not quite', '这次不对')}</h2></div>
              {!good && <p className="ii-read" style={{ margin: '6px 0' }}>{t(`You chose ${'ABCDE'[picked!]}; the answer is ${'ABCDE'[card.correct]}.`, `你选了 ${'ABCDE'[picked!]}，正确答案是 ${'ABCDE'[card.correct]}。`)}</p>}
              {rule && <><h3>{t('Key relationship', '关键关系')}</h3><MathText text={'\\(' + rule + '\\)'} /></>}
              <h3 style={{ marginTop: 6 }}>{t('Solution', '解题过程')}</h3><MathText text={card.solution} />
              <div style={{ display: 'flex', gap: 10, alignItems: 'baseline', marginTop: 6 }}><b style={{ color: 'var(--grn)', whiteSpace: 'nowrap' }}>{t('Answer', '答案')} {'ABCDE'[card.correct]}</b><MathText text={card.choices[card.correct]} choice /></div>
              <h3 style={{ marginTop: 6 }}>{t('Check your answer', '检验')}</h3><div className="ii-read">{checkOf(card, t)}</div>
              {!good && <p style={{ color: 'var(--ink2)', margin: '8px 0 0', fontSize: 14 }}>{t('Saved to your mistakes notebook.', '已放进错题本，改天再做对就会移除。')}</p>}
            </div>}
          </div>}
        </div>
      </div>
      {/* what to do next stays in reach however long the problem is */}
      <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center', flexWrap: low ? 'nowrap' : 'wrap', flex: 'none' }}>
        {!checked ? <>
          <Btn disabled={mark === null} onClick={() => submit(mark)}>{mark === null ? t('Choose an answer', '先选一个答案') : t('Submit ', '提交 ') + 'ABCDE'[mark]}</Btn>
          <Btn quiet disabled={hint >= 3} onClick={() => { setHint((v) => v + 1); cue('page'); }}>{t('Hint ', '提示 ')}{hint}/3</Btn>
          <Btn quiet onClick={() => { setPaper((v) => !v); cue('page'); }}>{paper ? t('Close scratch paper', '收起草稿纸') : t('Scratch paper', '草稿纸')}</Btn>
        </> : <>
          {won ? <Btn onClick={leave}>{ask.seal ? t('Open the door', '打开石门') : t('Finish', '完成')}</Btn> : good ? <Btn onClick={next}>{t('Next', '下一题')}</Btn> : <><Btn onClick={again}>{t('Try it again', '自己重做一遍')}</Btn><Btn quiet onClick={next}>{t('Another one', '换一题')}</Btn></>}
          {!won && <Btn quiet onClick={leave}>{t('Done', '先到这里')}</Btn>}
        </>}
        <span style={{ marginLeft: 'auto', color: 'var(--ink2)', fontSize: 14, textAlign: 'right', minWidth: 0 }}>{t('Source: ', '来源：')}{card.source}{!narrow && !matchMedia('(pointer: coarse)').matches && <><br />{t('A–E to choose, Enter to submit, Esc to leave', 'A–E 选择，回车提交，Esc 退出')} · {t('No. ', '第 ')}{n}{t('', ' 题')}</>}</span>
      </div>
    </div>
  );
}
