import QuestionTranslation from '@/components/practice/QuestionTranslation';
import AmcText from '@/components/practice/AmcText';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import FilterChips from '@/components/FilterChips';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useLanguage } from '@/contexts/LanguageContext';
import { mixedRound, practiceUnits } from '@/lib/practiceUnits';
import { ArrowRight, Square } from 'lucide-react';
import { QuestionBody, SavedAnswer } from '@/components/practice/PracticeQuestionParts';
import { Card, CardContent } from '@/components/ui/card';
import { usePracticeCapture } from '@/hooks/usePracticeCapture';
import { unitDraft } from '@/lib/unitDraft';
import type { SavedPracticeAnswer } from '@/lib/studentPractice';
import type { PracticeItem } from '@/lib/practiceFeedback';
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
  const [roundKey,setRoundKey] = useState(0);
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
  if (round.length) return <Session key={roundKey} practiceTopic={code=>{
    setRound(questions.flatMap((q,i)=>q.code===code?[i]:[]));
    setRoundKey(n=>n+1);
  }} record={(id, ok) => record(round[id], ok)} track={track} items={round.map(i => questions[i])} close={() => setRound([])} />;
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

function Session({ track, items, close, record, practiceTopic }: {
  track: Track; items: PracticeItem[]; close: () => void; record: (id:number, ok:boolean)=>void; practiceTopic:(code:string)=>void;
}) {
  const { t,language } = useLanguage();
  const [order,setOrder] = useState(()=>items.map((_,i)=>i));
  const [results,setResults] = useState<boolean[]>([]);
  const [index,setIndex] = useState(0);
  const [translate,setTranslate] = useState(false);
  const [attempt,setAttempt] = useState<SavedPracticeAnswer|null>(null);
  const panel = useRef<HTMLElement>(null);
  const scratchpad = useRef<HTMLTextAreaElement>(null);
  const [submittedNotes,setSubmittedNotes] = useState('');
  const q = items[order[index]];
  const {issued,info} = unitDraft(q,track,t);
  const tracking = usePracticeCapture('preview',track,attempt ? undefined : issued,!!attempt,true);
  const last = index+1 === order.length;
  const missed = order.filter((_,i)=>results[i]===false);
  const translated = language==='zh' && translate;
  const renderText = (text:string) => <AmcText text={text} />;
  const chosen = tracking.capture.selected;
  const prompt = q.problem?.zh ?? [q.promptChinese,q.expression].join(' ');
  const canTranslate = !!q.problem || !!q.method;
  const displayed = translated && canTranslate ? {...issued,stem:prompt,
    options:issued.options.map((o,i)=>({...o,text:q.problem?.translatedChoices?.[i] ?? o.text}))} : issued;
  const translation = language!=='zh' ? null : canTranslate ?
    <Button variant="outline" size="sm" aria-pressed={translate} onClick={()=>setTranslate(!translate)}>
      {translated?t('Show English','切回英文'):t('Translate','显示中文翻译')}
    </Button> :
    <QuestionTranslation key={q.url} stem={issued.stem.replace(/\\\((.*?)\\\)/g,(_,tex)=>'$'+tex+'$')} options={[]} guide={q.promptChinese}/>;
  useEffect(()=>{ panel.current?.scrollIntoView({block:'start'}); },[index,order,attempt]);
  function submit() {
    if (!chosen || attempt || tracking.capture.frozen || !tracking.ready) return;
    const frozen = tracking.freeze();
    setSubmittedNotes(scratchpad.current?.value.trim() ?? '');
    const ok = frozen.selected===info.correct_option_key;
    setAttempt({
      id:q.url,selected_option_id:frozen.selected,correct_option_id:info.correct_option_key,
      submitted_at:new Date().toISOString(),is_correct:ok,solution:info.solution,
      elapsed_seconds:Math.floor(frozen.milliseconds/1000),selection_trajectory:frozen.trajectory,
      timing_complete:frozen.complete,
    });
    record(order[index],ok);
    setResults(previous=>[...previous,ok]);
    if (track==='precalculus') window.dispatchEvent(new CustomEvent('o2i:precal-answer',{detail:ok}));
  }
  function advance(retry?:number[]) {
    setSubmittedNotes('');
    setAttempt(null);
    if (retry) { setResults([]); setOrder(retry); setIndex(0); }
    else setIndex(index+1);
  }
  return <section ref={panel} className="mx-auto mb-28 max-w-5xl scroll-mt-24 space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-semibold">{t('Topic','知识点')} {q.code} · {t('Answered','已答')} {results.length} / {order.length}</h2>
      <Button variant="outline" onClick={close}><Square className="h-4 w-4"/>{t('End session','结束练习')}</Button>
    </header>
    {attempt && <div className="flex flex-wrap items-center gap-3">
      {!last ? <Button onClick={()=>advance()}>{t('Next question','下一题')}<ArrowRight/></Button> : <>
        <span>{t('Final score','本轮得分')} · {order.length-missed.length} / {order.length}</span>
        {!!missed.length && <Button onClick={()=>advance(missed)}>{t('Review missed questions','错题重练')}</Button>}
        <Button onClick={()=>advance(items.map((_,i)=>i))}>{t('Restart quiz','重新练习')}</Button>
      </>}
    </div>}
    <Card><CardContent className="min-w-0 space-y-5 p-4 sm:p-5">
      {attempt ? <>
        {renderText(displayed.stem)}
        {submittedNotes && <details>
          <summary className="cursor-pointer text-sm text-muted-foreground">{t('Your scratch work','本题草稿')}</summary>
          <p className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-muted p-3 [overflow-wrap:anywhere]">{submittedNotes}</p>
        </details>}
        <SavedAnswer question={{...displayed,attempt:{...attempt,solution:info.solution}}} renderText={renderText} practiceTopic={()=>practiceTopic(q.code)} />
      </> : <>
        <QuestionBody question={displayed} selected={chosen} disabled={!tracking.ready || tracking.capture.paused}
          onSelect={tracking.select} local={{translation,renderText}}/>
        <details key={q.url}><summary className="cursor-pointer text-sm text-muted-foreground">{t('Scratchpad','草稿纸')}</summary>
          <textarea ref={scratchpad} className="mt-2 block w-full rounded-xl border bg-background p-3" aria-label={t('Scratchpad','草稿纸')} rows={2}/>
        </details>
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={!chosen || !tracking.ready || tracking.capture.paused} onClick={submit}>{t('Submit answer','提交答案')}</Button>
          <Button variant="outline" onClick={tracking.pause}>{tracking.capture.paused?t('Resume','继续'):t('Pause','暂停')}</Button>
          <span className="text-sm tabular-nums text-muted-foreground">{Math.floor(tracking.capture.milliseconds/1000)} s</span>
        </div>
      </>}
    </CardContent></Card>
  </section>;
}
