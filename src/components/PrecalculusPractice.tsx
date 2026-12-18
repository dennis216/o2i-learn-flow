import QuestionTranslation from '@/components/practice/QuestionTranslation';
import AmcText from '@/components/practice/AmcText';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import FilterChips from '@/components/FilterChips';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useLanguage } from '@/contexts/LanguageContext';
import { mixedRound, practiceUnits } from '@/lib/practiceUnits';
import { reviewData, type PracticeItem } from '@/lib/practiceFeedback';
import type { Track } from '@/lib/examPractice';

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
  const units = practiceUnits(track,t,year);
  const topics = units.flatMap(unit => unit.topics);
  const [round, setRound] = useState<number[]>([]);
  const questions: PracticeItem[] = topics.flatMap(group => group.questions.map(q => ({ ...q, title: group.title, code:group.code, skill:group.skill })));
  const paper = amc && year ? questions.map((_,i) => i).sort((a,b) => questions[a].number! - questions[b].number!) : [];
  const [history, setHistory] = useState<{ id: number; ok: boolean }[]>([]);
  function record(id: number, ok: boolean) {
    setHistory(previous => [{ id, ok }, ...previous.filter(row => row.id !== id)]);
  }
  const topicsGrid = (unit: number) => <div className="grid gap-2 md:grid-cols-2">
    {units[unit].topics.map(({ title, questions: items, code }) => (
      <button key={title} className="flex min-w-0 items-baseline justify-between gap-4 rounded-xl bg-[hsl(var(--education-teal)/0.07)] px-4 py-3 text-left transition-colors hover:bg-[hsl(var(--education-teal)/0.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => setRound(items.map(q => questions.findIndex(x => x.url === q.url && x.source === q.source)))}>
        <span className="min-w-0 break-words font-semibold text-foreground">{code + ' · '}{title}</span>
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
      {amc && year > 0 && <button className="font-medium text-primary underline underline-offset-4" onClick={() => setRound(paper)}>{t('Practice in paper order','按原卷顺序练习')}</button>}
      {history.some(row => !row.ok) && <button className="font-medium text-primary underline" onClick={() => setRound(history.filter(row => !row.ok).map(row => row.id))}>{t('Review missed questions', '错题重练')}</button>}
      {pre && <Link className="font-medium text-primary underline underline-offset-4" to="/playground?track=precalculus">{t('Explore the graphs', '探索互动图像')} →</Link>}
    </div>
    <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
    <div className="min-w-0">
    <h2 className="mb-4 text-xl font-semibold">{t('Practice by topic', '按知识点练习')}</h2>
    <Accordion type="multiple" className="border-t">
      {units.map(({title,topics},i) => {
        const groups = topics.map(topic => topic.questions.map(q => questions.findIndex(x => x.url === q.url)));
        const count = groups.flat().length;
        if (!count) return null;
        return <AccordionItem value={String(i)} key={i}>
          <AccordionTrigger className="px-1 text-left text-lg font-semibold hover:no-underline hover:text-primary">
            <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">{t(`Unit ${i+1}`, `第 ${i+1} 单元`)} · {title}
              <span className="text-sm font-normal text-muted-foreground">{t(`${count} questions`, `${count} 道题`, `${count} preguntas`)}</span>
            </span>
          </AccordionTrigger>
          <AccordionContent>{topicsGrid(i)}
            <Button className="mt-4" variant="outline" onClick={() => setRound(mixedRound(groups))}>
              {t('Mixed unit practice', '单元总练习')}
            </Button>
          </AccordionContent>
        </AccordionItem>;
      })}
    </Accordion>
    {amc && year > 0 && <>
      <h2 className="mb-4 mt-8 text-xl font-semibold">{t('Choose a problem', '按题号练习')}</h2>
      <div className="grid grid-cols-5 gap-2 lg:grid-cols-9">
        {paper.map((id) => <button key={id} className="h-11 rounded-xl border bg-card font-semibold hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setRound([id])}>{questions[id].number}</button>)}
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
    <p className="mt-6 text-sm text-muted-foreground">
      {amc ? '© MAA AMC · LIVE, by Po-Shen Loh' : <>
        {t('Adapted exercises and answer choices','教材练习改编，选项经整理')} · Jay Abramson, Lynn Marecek et al. · OpenStax · {' '}
        <a className="underline" href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noreferrer">CC BY-NC-SA 4.0</a>
      </>}
    </p>
  </section>;
}

function Session({ track, items, close, record }: { record: (id: number, ok: boolean) => void; track: Track; items: PracticeItem[]; close: () => void }) {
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
  const info = reviewData(q,track,t);
  const [retrying,setRetrying] = useState(false);
  const [revealed,setRevealed] = useState(false);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'start' });
  }, [index, order]);
  const marked = index < results.length;
  const missed = order.filter((_, i) => results[i] === false);
  const last = index + 1 === order.length;
  function grade(ok: boolean) {
    if (!ok && (q.problem || q.choices) && !retrying) {
      setRetrying(true);
      setDraft('');
      return;
    }
    record(order[index], ok);
    setResults([...results, ok]);
    if (pre) window.dispatchEvent(new CustomEvent('o2i:precal-answer', { detail: ok }));
  }
  function advance(retry?: number[]) {
    setDraft('');
    setNotes(''); setRetrying(false); setRevealed(false);
    if (retry) { setResults([]); setOrder(retry); setIndex(0); }
    else setIndex(index + 1);
  }
  return <section ref={panel} className="scroll-mt-24 mb-28 space-y-5 rounded-2xl border bg-card p-3 sm:p-6">
    <div className="flex flex-wrap justify-between gap-3">
      <button className="text-primary underline" onClick={close}>← {t('Practice by topic', '按知识点练习')}</button>
      <span>{index+1} / {order.length}</span>
    </div>
    <div className="flex overflow-hidden" aria-hidden="true">{order.map((id,i) => <span key={id} className={`h-1.5 flex-1 rounded-full ${i < results.length ? 'bg-primary' : i === index ? 'bg-primary/40' : 'bg-muted'}`} />)}</div>
    <div className="mx-auto max-w-3xl">
    <div className="min-w-0 space-y-4">
    <div aria-live="polite" className="space-y-2">
      <p className="text-sm leading-relaxed text-muted-foreground">
        {info.difficulty} · {info.calculator_policy.replace(/_/g,' ')} · {info.course_scope} · {t('Topic','知识点')} {q.code} · {q.title} · {t('Skill','技能')} {info.practice_skill_codes}
      </p>
      <p className="text-xs text-muted-foreground">{q.source}</p>
      {!q.problem && !q.method && language === 'zh' && <QuestionTranslation key={q.url}
        stem={[q.prompt,q.expression].join(' ').replace(/\\\((.*?)\\\)/g, (_, tex) => '$'+tex+'$')}
        options={[]} guide={q.promptChinese} />}
      {language === 'zh' && (q.problem || q.method) && <Button variant="outline" size="sm" aria-pressed={translate} onClick={() => setTranslate(!translate)}>
        {translated ? t('Show English', '切回英文') : t('Translate', '显示中文翻译')}
      </Button>}
      {q.problem ? <div className="text-lg"><AmcText text={translated ? q.problem.zh : q.problem.stem} /></div> : <h2 className="text-lg font-medium"><AmcText text={q.prompt} /></h2>}
      {translated && q.method && q.promptChinese && <p>{q.promptChinese}</p>}
      {!q.problem && <div className="text-lg"><AmcText text={q.expression} /></div>}
    </div>
    {!q.problem ? <div className="grid gap-3">
      {q.choices?.map((choice, i) => <button key={choice} aria-pressed={draft === choice} disabled={marked}
        onClick={() => setDraft(choice)}
        className={`flex min-w-0 items-center gap-4 rounded-xl border p-3 text-left focus-visible:ring-2 focus-visible:ring-ring ${marked && (results[index] || revealed) && choice === q.answer ? 'border-primary bg-primary/10' : draft === choice ? (marked ? 'border-destructive' : 'border-primary bg-primary/10') : 'hover:border-primary'}`}>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted font-semibold">{'ABCD'[i]}</span>
        <AmcText text={choice} />
      </button>)}
      <details><summary className="cursor-pointer text-sm text-muted-foreground">{t('Scratchpad', '草稿纸')}</summary>
        <textarea className="mt-2 block w-full rounded-xl border bg-background p-3" aria-label={t('Scratchpad', '草稿纸')} rows={2} value={notes} onChange={e => setNotes(e.target.value)} />
      </details>
      {!q.choices && !marked && <div className="space-y-3">
        {!draft ? <Button onClick={() => setDraft('reveal')}>{t('Show answer','查看答案')}</Button> : <>
          <AmcText text={q.answer} />
          <Button onClick={() => grade(true)}>{t('I got it right','我答对了')}</Button>
          <Button variant="outline" onClick={() => grade(false)}>{t('Review later','需要复习')}</Button>
        </>}
      </div>}
      {q.choices && !marked && <Button className="justify-self-start" disabled={!draft} onClick={() => grade(draft === q.answer)}>{t('Submit answer', '提交答案')}</Button>}
    </div> : <div className="grid min-w-0 gap-3">
      {(translated && q.problem.translatedChoices ? q.problem.translatedChoices : q.problem.choices).map((choice, i) => {
        const letter = 'ABCDE'[i];
        return <button key={letter} disabled={marked} aria-pressed={draft === letter}
          onClick={() => setDraft(letter)}
          className={`flex min-w-0 items-center gap-4 rounded-xl border p-3 text-left focus-visible:ring-2 focus-visible:ring-ring ${marked && (results[index] || revealed) && letter === q.answer ? 'border-primary bg-primary/10' : draft === letter ? (marked ? 'border-destructive' : 'border-primary bg-primary/10') : 'hover:border-primary'}`}>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted font-semibold">{letter}</span>
          <AmcText text={choice} />
        </button>;
      })}
      {!marked && <Button className="justify-self-start" disabled={!draft} onClick={() => grade(draft === q.answer)}>{t('Submit answer','提交答案')}</Button>}
      <p className="text-xs text-muted-foreground">© MAA AMC · {q.source} · {t('Educational use', '教学使用')}</p>
    </div>}
    {retrying && !marked && <div role="status" className="rounded-xl bg-muted p-4">
      <strong>{t('Try again','再试一次')} · {t('Hint','提示')}</strong>
      <p>{info.hint}</p>
    </div>}
    {marked && <div role="status" className="space-y-3 rounded-xl bg-muted p-4">
      <p className="font-semibold">{results[index] ? t('Correct','正确') : t('Incorrect','错误')}</p>
      {!results[index] && !revealed ? <>
        <p>{t('Hint','提示')} · {info.hint}</p>
        <Button variant="outline" onClick={() => setRevealed(true)}>{t('Show explanation','查看解析')}</Button>
      </> : <>
        <p className="font-medium">{t('Explanation','解析')}</p>
        <p>{info.solution}</p>
        {q.problem && !info.worked && <p className="text-sm text-muted-foreground">{t('Related skills','相关技能')} · {info.concepts}</p>}
        <AmcText text={[info.correct_option_key,info.choice].filter(Boolean).join(' · ')} />
      </>}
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
