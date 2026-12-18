import AmcText from '@/components/practice/AmcText';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import FilterChips from '@/components/FilterChips';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useLanguage } from '@/contexts/LanguageContext';
import { textbook } from '@/lib/precalculus';
import { examTopics, type Question, type Track } from '@/lib/examPractice';

function sample(size: number) {
  const ids = Array.from({ length: size }, (_, i) => i);
  for (let i = size - 1; i > 0; --i) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

export default function PrecalculusPractice({ track }: { track: Track }) {
  const { t } = useLanguage();
  const pre = track === 'precalculus';
  const amc = track === 'amc10' || track === 'amc12';
  const [year, setYear] = useState(0);
  const topics = pre ? textbook(t) : examTopics(track, t, year);
  const units = [
    t('Polynomial and rational functions', '多项式与有理函数'),
    t('Exponential and logarithmic functions', '指数与对数函数'),
    t('Trigonometric and polar functions', '三角函数与极坐标'),
    t('Parameters, vectors and matrices', '参数、向量与矩阵'),
  ];
  const [unit, setUnit] = useState(-1);
  const [round, setRound] = useState<number[]>([]);
  const questions: (Question & { title: string })[] = topics.flatMap(group => group.questions.map(q => ({ ...q, title: group.title })));
  const paper = amc && year ? questions.map((_,i) => i).sort((a,b) => questions[a].number! - questions[b].number!) : [];
  const [history, setHistory] = useState<{ id: number; ok: boolean }[]>([]);
  function record(id: number, ok: boolean) {
    setHistory(previous => [{ id, ok }, ...previous.filter(row => row.id !== id)]);
  }
  const topicsGrid = (from: number) => <div className="grid gap-2 md:grid-cols-2">
    {topics.slice(from, from + (pre ? 5 : 4)).map(({ title, questions: items }, offset) => (
      <button key={title} className="flex min-w-0 items-baseline justify-between gap-4 rounded-xl bg-[hsl(var(--education-teal)/0.07)] px-4 py-3 text-left transition-colors hover:bg-[hsl(var(--education-teal)/0.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => setRound(items.map(q => questions.findIndex(x => x.url === q.url && x.source === q.source)))}>
        <span className="min-w-0 break-words font-semibold text-foreground">{pre && (from/5+1) + '.' + (offset+1) + ' · '}{title}</span>
        <span className="shrink-0 text-sm text-muted-foreground">{t(`${items.length} questions`, `${items.length} 道题`, `${items.length} preguntas`)}</span>
      </button>
    ))}
  </div>;
  if (round.length) return <Session record={(id, ok) => record(round[id], ok)} track={track} items={round.map(i => questions[i])} close={() => setRound([])} />;
  return <section className="mb-24">
    {amc && <div className="mb-6 flex flex-wrap items-center gap-3">
      <span className="font-semibold">{t('Contest year', '竞赛年份')}</span>
      <FilterChips label={t('Contest year', '竞赛年份')} value={year}
        options={[{ value: 0, label: t('All', '全部') }, ...[2025,2024,2023,2022].map(value => ({ value, label: value + ' A' }))]}
        onChange={next => { if (next !== year) { setYear(next); setHistory([]); } }} />
    </div>}
    <div className="mb-10 flex flex-wrap items-center gap-x-6 gap-y-3">
      <Button size="lg" className="h-12 px-8 text-base font-semibold" onClick={() => setRound(sample(questions.length).slice(0, 5))}>{t('Try 5 questions', '先练 5 题')}</Button>
      <button className="font-medium text-primary underline underline-offset-4" onClick={() => setRound(sample(questions.length))}>{t('Free practice', '自由练习')}</button>
      {amc && year > 0 && <button className="font-medium text-primary underline underline-offset-4" onClick={() => setRound(paper)}>{t('Full paper · 25 questions', '整卷练习 · 25 题')}</button>}
      {history.some(row => !row.ok) && <button className="font-medium text-primary underline" onClick={() => setRound(history.filter(row => !row.ok).map(row => row.id))}>{t('Review missed questions', '错题重练')}</button>}
      {pre && <Link className="font-medium text-primary underline underline-offset-4" to="/playground?track=precalculus">{t('Explore the graphs', '探索互动图像')} →</Link>}
      <span className="text-sm text-muted-foreground">{t('Questions', '题目总数')} · {amc && year > 0 ? questions.length + ' / 100' : questions.length}</span>
    </div>
    <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
    <div className="min-w-0">
    <h2 className="mb-4 text-xl font-semibold">{t('Practice by topic', '按知识点练习')}</h2>
    {pre ? <>
      <FilterChips className="mb-5" label={t('Filter topics by unit', '按单元筛选知识点')} value={unit} onChange={setUnit}
        options={[{ value: -1, label: t('All', '全部') }, ...units.map((_, i) => ({ value: i, label: t(`Unit ${i+1}`, `第 ${i+1} 单元`) }))]} />
      {unit !== -1 ? <>{topicsGrid(unit*5)}<Button className="mt-4" variant="outline" onClick={() => setRound(Array.from({length:25}, (_,j) => unit*25+j))}>{t('Practice all 25', '练完整单元 25 题')}</Button></> : <Accordion type="multiple" className="border-t">
        {units.map((title, i) => <AccordionItem value={String(i)} key={i}>
          <AccordionTrigger className="px-1 text-left text-lg font-semibold hover:no-underline hover:text-primary">
            <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">{t(`Unit ${i+1}`, `第 ${i+1} 单元`)} · {title}
              <span className="text-sm font-normal text-muted-foreground">{t('5 Topics · 25 questions', '5 个知识点 · 25 道题')}</span>
            </span>
          </AccordionTrigger>
          <AccordionContent>{topicsGrid(i*5)}
            <Button className="mt-4" variant="outline" onClick={() => setRound(Array.from({ length: 25 }, (_, j) => i*25+j))}>
              {t('Practice all 25', '练完整单元 25 题')}
            </Button>
          </AccordionContent>
        </AccordionItem>)}
      </Accordion>}
    </> : topicsGrid(0)}
    {amc && year > 0 && <>
      <h2 className="mb-4 mt-8 text-xl font-semibold">{t('Choose a problem', '按题号练习')}</h2>
      <div className="grid grid-cols-5 gap-2 lg:grid-cols-9">
        {paper.map((id,i) => <button key={id} className="h-11 rounded-xl border bg-card font-semibold hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setRound([id])}>{i+1}</button>)}
      </div>
    </>}
    </div>
    <aside>
      <h2 className="mb-4 text-xl font-semibold">{t('Recent answers', '最近的答题记录')}</h2>
      {!history.length && <p className="text-muted-foreground">{t('Your answers will appear here once you start practicing.', '完成练习后，可以在这里查看答题记录。')}</p>}
      {history.slice(0,5).map(({id,ok}) => <button key={id} className="block w-full border-b py-3 text-left" onClick={() => setRound([id])}>
        <span className="block font-medium">{questions[id].title} · {amc ? questions[id].source.slice(6) : questions[id].source.split(' · ').pop()}</span>
        <span className="text-sm text-muted-foreground">{ok ? t('Correct', '正确') : t('Incorrect', '错误')}</span>
      </button>)}
      <p className="mt-3 text-sm text-muted-foreground">{t('History clears when you change papers or leave this track.', '切换试卷、科目或离开页面后，记录会清空。')}</p>
    </aside>
    </div>
    <p className="mt-6 text-sm text-muted-foreground">{pre ? <>{t('Adapted notation and instructions', '题目符号与指令经整理')} · Jay Abramson et al., OpenStax Precalculus 2e · CC BY-NC-SA 4.0</> : amc ? '© MAA AMC · LIVE, by Po-Shen Loh' : 'College Board · Digital SAT Math'}</p>
  </section>;
}

function Session({ track, items, close, record }: { record: (id: number, ok: boolean) => void; track: Track; items: (Question & { title: string })[]; close: () => void }) {
  const { t } = useLanguage();
  const pre = track === 'precalculus';
  const [order, setOrder] = useState(items.map((_, i) => i));
  const [results, setResults] = useState<boolean[]>([]);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState('');
  const { language } = useLanguage();
  const [translate, setTranslate] = useState(false);
  const translated = language === 'zh' && translate;
  const [notes, setNotes] = useState('');
  const q = items[order[index]];
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'start' });
  }, [index, order]);
  const [numerator, denominator = '1'] = draft.trim().replace('−', '-').split('/');
  const numeric = Number(numerator) / Number(denominator);
  const valid = /^[-+−]?(?:\d+\.?\d*|\.\d+)(?:\s*\/\s*\d+)?$/.test(draft.trim()) && Number.isFinite(numeric);
  const marked = index < results.length;
  const missed = order.filter((_, i) => results[i] === false);
  const last = index + 1 === order.length;
  function grade(ok: boolean) {
    record(order[index], ok);
    setResults([...results, ok]);
    if (pre) window.dispatchEvent(new CustomEvent('o2i:precal-answer', { detail: ok }));
  }
  function advance(retry?: number[]) {
    setDraft('');
    setNotes('');
    if (retry) { setResults([]); setOrder(retry); setIndex(0); }
    else setIndex(index + 1);
  }
  return <section ref={panel} className="scroll-mt-24 mb-28 space-y-5 rounded-2xl border bg-card p-3 sm:p-6">
    <div className="flex flex-wrap justify-between gap-3">
      <button className="text-primary underline" onClick={close}>← {t('Practice by topic', '按知识点练习')}</button>
      <span>{index+1} / {order.length}</span>
    </div>
    <div className="flex gap-px" aria-hidden="true">{order.map((id,i) => <span key={id} className={`h-1.5 flex-1 rounded-full ${i < results.length ? 'bg-primary' : i === index ? 'bg-primary/40' : 'bg-muted'}`} />)}</div>
    <div className={pre || q.problem ? 'mx-auto max-w-3xl' : 'grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]'}>
    {track === 'sat' && <iframe key={q.source} src={q.url + '&view=Fit&navpanes=0'} title={q.source} referrerPolicy="no-referrer"
      className="order-last h-[65vh] lg:order-first lg:h-[76vh] w-full rounded-xl border" />}

    <div className="min-w-0 space-y-4">
    <div aria-live="polite" className="space-y-2">
      <p className="text-sm text-muted-foreground">{q.title} · {q.source}</p>
      {language === 'zh' && (q.problem || q.promptChinese) && <Button variant="outline" size="sm" aria-pressed={translate} onClick={() => setTranslate(!translate)}>
        {translated ? t('Show English', '切回英文') : track === 'sat' ? t('Chinese reading guide', '显示中文读题提示') : t('Translate', '显示中文翻译')}
      </Button>}
      {q.problem ? <div className="text-lg"><AmcText text={translated ? q.problem.zh : q.problem.stem} /></div> : <h2 className="text-lg font-medium">{q.prompt}</h2>}
      {translated && q.promptChinese && <p>{q.promptChinese}</p>}
      {pre ? <p className="break-words text-xl font-semibold">{q.expression}</p> :
        <p className="font-semibold text-primary">{t('Correct answer', '正确答案')} · {q.answer.split(';').join(' · ')}</p>}
    </div>
    {pre ? <div className="grid gap-3">
      {q.choices?.map((choice, i) => <button key={choice} aria-pressed={draft === choice} disabled={marked}
        onClick={() => setDraft(choice)}
        className={`flex min-w-0 items-center gap-4 rounded-xl border p-3 text-left focus-visible:ring-2 focus-visible:ring-ring ${marked && choice === q.answer ? 'border-primary bg-primary/10' : draft === choice ? (marked ? 'border-destructive' : 'border-primary bg-primary/10') : 'hover:border-primary'}`}>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted font-semibold">{'ABCD'[i]}</span>
        <span className="break-words">{choice}</span>
      </button>)}
      <details><summary className="cursor-pointer text-sm text-muted-foreground">{t('Scratchpad', '草稿纸')}</summary>
        <textarea className="mt-2 block w-full rounded-xl border bg-background p-3" aria-label={t('Scratchpad', '草稿纸')} rows={2} value={notes} onChange={e => setNotes(e.target.value)} />
      </details>
      {!marked && <Button className="justify-self-start" disabled={!draft} onClick={() => grade(draft === q.answer)}>{t('Submit answer', '提交答案')}</Button>}
    </div> : q.problem ? <div className="grid min-w-0 gap-3">
      {(translated && q.problem.translatedChoices ? q.problem.translatedChoices : q.problem.choices).map((choice, i) => {
        const letter = 'ABCDE'[i];
        return <button key={letter} disabled={marked} aria-pressed={draft === letter}
          onClick={() => { setDraft(letter); grade(letter === q.answer); }}
          className={`flex min-w-0 items-center gap-4 rounded-xl border p-3 text-left focus-visible:ring-2 focus-visible:ring-ring ${marked && letter === q.answer ? 'border-primary bg-primary/10' : draft === letter ? 'border-destructive' : 'hover:border-primary'}`}>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted font-semibold">{letter}</span>
          <AmcText text={choice} />
        </button>;
      })}
      <p className="text-xs text-muted-foreground">© MAA AMC · {q.source} · {t('Educational use', '教学使用')}</p>
    </div> : /^[-0-9]/.test(q.answer) ? <form className="flex flex-wrap gap-3" onSubmit={e => {
      e.preventDefault();
      if (valid && !marked) grade(q.answer.split(';').some(value => {
        const [a, b = '1'] = value.split('/');
        return Math.abs(numeric - Number(a)/Number(b)) < 1e-9;
      }));
    }}>
      <input className="min-w-0 max-w-full rounded-lg border bg-background p-2" aria-label={t('Your answer', '你的答案')} disabled={marked}
        value={draft} onChange={e => setDraft(e.target.value)} />
      <Button disabled={marked || !valid}>{t('Check answer', '检查答案')}</Button>
    </form> : <div className="flex flex-wrap gap-3">
      {Array.from('ABCD').map(c => <Button key={c} variant={draft === c ? 'default' : 'outline'} disabled={marked}
        onClick={() => { setDraft(c); grade(c === q.answer); }}>{c}</Button>)}
    </div>}
    {marked && <div role="status" className="space-y-3 rounded-xl bg-muted p-4">
      {!pre ? <p className="font-semibold">{results[index] ? t('Correct', '正确') : t('Incorrect', '错误')}</p> :
      <p className="break-words font-semibold">{marked && (results[index] ? '✓ ' : '✗ ')}{t('Correct answer', '正确答案')} · {q.answer}</p>}
      {pre && q.method && <p>{q.method[translated ? 1 : 0]}</p>}
      {marked && last && <p className="font-semibold">{t('Final score', '本轮得分')} · {order.length - missed.length} / {order.length}</p>}
    </div>}
    {marked && <div className="flex flex-wrap gap-3">
      {last && missed.length > 0 && <Button onClick={() => advance(missed)}>{t('Review missed questions', '错题重练')} · {missed.length}</Button>}
      <Button onClick={() => advance(last ? items.map((_,i) => i) : undefined)}>{last ? t('Restart quiz', '重新练习') : t('Next problem', '下一题')}</Button>
    </div>}
    </div>
    </div>
  </section>;
}
