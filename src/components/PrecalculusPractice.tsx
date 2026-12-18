import { useState } from 'react';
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
  const topics = pre ? textbook(t) : examTopics(track, t);
  const units = [
    t('Polynomial and rational functions', '多项式与有理函数'),
    t('Exponential and logarithmic functions', '指数与对数函数'),
    t('Trigonometric and polar functions', '三角函数与极坐标'),
    t('Parameters, vectors and matrices', '参数、向量与矩阵'),
  ];
  const [unit, setUnit] = useState(-1);
  const [round, setRound] = useState<number[]>([]);
  const questions = topics.flatMap(group => group.questions.map(q => ({ ...q, title: group.title })));
  const [history, setHistory] = useState<{ id: number; ok: boolean }[]>([]);
  function record(id: number, ok: boolean) {
    setHistory(previous => [{ id, ok }, ...previous.filter(row => row.id !== id)]);
  }
  const topicsGrid = (from: number) => <div className="grid gap-2 md:grid-cols-2">
    {topics.slice(from, from + 4).map(({ title, questions: items }, offset) => (
      <button key={title} className="flex min-w-0 items-baseline justify-between gap-4 rounded-xl bg-[hsl(var(--education-teal)/0.07)] px-4 py-3 text-left transition-colors hover:bg-[hsl(var(--education-teal)/0.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => setRound(items.map(q => questions.findIndex(x => x.url === q.url && x.source === q.source)))}>
        <span className="min-w-0 break-words font-semibold text-foreground">{pre && (from/4+1) + '.' + (offset+1) + ' · '}{title}</span>
        <span className="shrink-0 text-sm text-muted-foreground">{t(`${items.length} questions`, `${items.length} 道题`, `${items.length} preguntas`)}</span>
      </button>
    ))}
  </div>;
  if (round.length) return <Session record={(id, ok) => record(round[id], ok)} track={track} items={round.map(i => questions[i])} close={() => setRound([])} />;
  return <section className="mb-24">
    <div className="mb-10 flex flex-wrap items-center gap-x-6 gap-y-3">
      <Button size="lg" className="h-12 px-8 text-base font-semibold" onClick={() => setRound(sample(questions.length).slice(0, 5))}>{t('Try 5 questions', '先练 5 题')}</Button>
      <button className="font-medium text-primary underline underline-offset-4" onClick={() => setRound(sample(questions.length))}>{t('Free practice', '自由练习')}</button>
      {history.some(row => !row.ok) && <button className="font-medium text-primary underline" onClick={() => setRound(history.filter(row => !row.ok).map(row => row.id))}>{t('Review missed questions', '错题重练')}</button>}
      {pre && <Link className="font-medium text-primary underline underline-offset-4" to="/playground?track=precalculus">{t('Explore the graphs', '探索互动图像')} →</Link>}
      <span className="text-sm text-muted-foreground">{t('Questions', '题目总数')} · {questions.length}</span>
    </div>
    <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
    <div className="min-w-0">
    <h2 className="mb-4 text-xl font-semibold">{t('Practice by topic', '按知识点练习')}</h2>
    {pre ? <>
      <FilterChips className="mb-5" label={t('Filter topics by unit', '按单元筛选知识点')} value={unit} onChange={setUnit}
        options={[{ value: -1, label: t('All', '全部') }, ...units.map((_, i) => ({ value: i, label: t(`Unit ${i+1}`, `第 ${i+1} 单元`) }))]} />
      {unit !== -1 ? <>{topicsGrid(unit*4)}<Button className="mt-4" variant="outline" onClick={() => setRound(Array.from({length:20}, (_,j) => unit*20+j))}>{t('Practice all 20', '练完整单元 20 题')}</Button></> : <Accordion type="multiple" className="border-t">
        {units.map((title, i) => <AccordionItem value={String(i)} key={i}>
          <AccordionTrigger className="px-1 text-left text-lg font-semibold hover:no-underline hover:text-primary">
            <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">{t(`Unit ${i+1}`, `第 ${i+1} 单元`)} · {title}
              <span className="text-sm font-normal text-muted-foreground">{t('4 Topics · 20 questions', '4 个知识点 · 20 道题')}</span>
            </span>
          </AccordionTrigger>
          <AccordionContent>{topicsGrid(i*4)}
            <Button className="mt-4" variant="outline" onClick={() => setRound(Array.from({ length: 20 }, (_, j) => i*20+j))}>
              {t('Practice all 20', '练完整单元 20 题')}
            </Button>
          </AccordionContent>
        </AccordionItem>)}
      </Accordion>}
    </> : topicsGrid(0)}
    </div>
    <aside>
      <h2 className="mb-4 text-xl font-semibold">{t('Recent answers', '最近的答题记录')}</h2>
      {!history.length && <p className="text-muted-foreground">{t('Your answers will appear here once you start practicing.', '完成练习后，可以在这里查看答题记录。')}</p>}
      {history.slice(0,5).map(({id,ok}) => <button key={id} className="block w-full border-b py-3 text-left" onClick={() => setRound([id])}>
        <span className="block font-medium">{questions[id].title} · {questions[id].source.split(' · ').pop()}</span>
        <span className="text-sm text-muted-foreground">{ok ? t('Correct', '正确') : t('Incorrect', '错误')}</span>
      </button>)}
      <p className="mt-3 text-sm text-muted-foreground">{t('History clears when you leave this track.', '切换科目或离开页面后，记录会清空。')}</p>
    </aside>
    </div>
    <p className="mt-6 text-sm text-muted-foreground">{pre ? <>{t('Adapted notation and instructions', '题目符号与指令经整理')} · Jay Abramson et al., <a className="underline" href="https://openstax.org/details/books/precalculus-2e" target="_blank" rel="noreferrer">OpenStax Precalculus 2e</a> · <a className="underline" href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noreferrer">CC BY-NC-SA 4.0</a></> : questions[0].source.split(' · #')[0]}</p>
  </section>;
}

function Session({ track, items, close, record }: { record: (id: number, ok: boolean) => void; track: Track; items: (Question & { title: string })[]; close: () => void }) {
  const { t } = useLanguage();
  const pre = track === 'precalculus';
  const [order, setOrder] = useState(items.map((_, i) => i));
  const [results, setResults] = useState<boolean[]>([]);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState('');
  const [revealed, setRevealed] = useState(false);
  const q = items[order[index]];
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
    setRevealed(false);
    if (retry) { setResults([]); setOrder(retry); setIndex(0); }
    else setIndex(index + 1);
  }
  return <section className="mb-28 space-y-5 rounded-2xl border bg-card p-3 sm:p-6">
    <div className="flex flex-wrap justify-between gap-3">
      <button className="text-primary underline" onClick={close}>← {t('Practice by topic', '按知识点练习')}</button>
      <span>{index+1} / {order.length}</span>
    </div>
    <div className="flex gap-px" aria-hidden="true">{order.map((id,i) => <span key={id} className={`h-1.5 flex-1 rounded-full ${i < results.length ? 'bg-primary' : i === index ? 'bg-primary/40' : 'bg-muted'}`} />)}</div>
    <div className={pre ? '' : 'grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]'}>
    {!pre && <iframe key={q.source} src={q.url + '&view=Fit&navpanes=0'} title={q.source} referrerPolicy="no-referrer"
      className="order-last h-[65vh] lg:order-first lg:h-[76vh] w-full rounded-xl border" />}

    <div className="min-w-0 space-y-4">
    <div aria-live="polite" className="space-y-2">
      <p className="text-sm text-muted-foreground">{q.title} · {q.source}</p>
      <h2 className="text-lg font-medium">{q.prompt}</h2>
      {pre ? <p className="break-words text-xl font-semibold">{q.expression}</p> :
        <p className="font-semibold text-primary">{t('Correct answer', '正确答案')} · {q.answer}</p>}
    </div>
    {pre ? <div className="space-y-3">
      <a className="inline-block text-primary underline" target="_blank" rel="noreferrer" href={q.url}>{t('Open original question', '打开原题')} ↗</a>
      <label className="block">{t('Your work (optional)', '草稿（也可以在纸上作答）')}
        <textarea value={draft} onChange={e => setDraft(e.target.value)} readOnly={revealed}
          className="mt-2 block w-full rounded-xl border bg-background p-3" rows={2} />
      </label>
      {!revealed && <Button onClick={() => setRevealed(true)}>{t('Check against answer', '核对参考答案')}</Button>}
    </div> : /^[-0-9]/.test(q.answer) ? <form className="flex flex-wrap gap-3" onSubmit={e => {
      e.preventDefault();
      if (valid && !marked) grade(Math.abs(numeric - Number(q.answer)) < 1e-9);
    }}>
      <input className="min-w-0 max-w-full rounded-lg border bg-background p-2" aria-label={t('Your answer', '你的答案')} disabled={marked}
        value={draft} onChange={e => setDraft(e.target.value)} />
      <Button disabled={marked || !valid}>{t('Check answer', '检查答案')}</Button>
    </form> : <div className="flex flex-wrap gap-3">
      {Array.from(track === 'sat' ? 'ABCD' : 'ABCDE').map(c => <Button key={c} variant={draft === c ? 'default' : 'outline'} disabled={marked}
        onClick={() => { setDraft(c); grade(c === q.answer); }}>{c}</Button>)}
    </div>}
    {(revealed || marked) && <div role="status" className="space-y-3 rounded-xl bg-muted p-4">
      {!pre ? <p className="font-semibold">{results[index] ? t('Correct', '正确') : t('Incorrect', '错误')}</p> :
      <p className="break-words font-semibold">{marked && (results[index] ? '✓ ' : '✗ ')}{t('Correct answer', '正确答案')} · {q.answer}</p>}
      {pre && <a className="inline-block underline" target="_blank" rel="noreferrer" href={q.solution}>{t('Source answer', '查看原书或原卷答案')} ↗</a>}
      {!marked && <div className="flex flex-wrap gap-3">
        <Button onClick={() => grade(true)}>{t('I got it right', '我答对了')}</Button>
        <Button variant="outline" onClick={() => grade(false)}>{t('Review later', '加入错题')}</Button>
      </div>}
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
