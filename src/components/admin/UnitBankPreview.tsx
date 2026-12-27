import { unitDraft } from '@/lib/unitDraft';
import { manualQuestionSheets } from '@/lib/questionBankManual';
import { validateQuestionBankSheets } from '@/lib/questionBankImport';
import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { practiceUnits } from '@/lib/practiceUnits';
import type { Track } from '@/lib/examPractice';
import AmcText from '@/components/practice/AmcText';

export default function UnitBankPreview() {
  const { t } = useLanguage();
  const [track, setTrack] = useState<Track>('precalculus');
  const [unit, setUnit] = useState(0);
  const [index, setIndex] = useState(0);
  const units = practiceUnits(track,t);
  const items = units[unit].topics.flatMap(topic => topic.questions.map(q => ({...q,title: topic.title,code:topic.code,skill:topic.skill})));
  const q = items[index];
  const {info,draft} = unitDraft(q,track,t);
  const report = validateQuestionBankSheets(manualQuestionSheets(draft));
  const style = 'min-w-0 max-w-full rounded-lg border bg-background px-3 py-2';
  return <details className="mb-5 rounded-xl border bg-card p-4">
    <summary className="cursor-pointer font-semibold">{t('Practice library · read only','练习题库 · 只读')}</summary>
    <div className="my-4 flex flex-wrap gap-2">
      <select className={style} aria-label={t('Practice track','练习专栏')} value={track} onChange={e => {setTrack(e.target.value as Track); setUnit(0); setIndex(0);}}>
        <option value="precalculus">Precalculus</option>
        <option value="sat">SAT Math</option>
        <option value="amc10">AMC 10</option>
        <option value="amc12">AMC 12</option>
      </select>
      <select className={style} aria-label={t('Unit','单元')} value={unit} onChange={e => {setUnit(Number(e.target.value));setIndex(0);}}>
        {units.map((u,i) => <option value={i} key={i}>{i+1} · {u.title}</option>)}
      </select>
      <select className={style} aria-label={t('Question','题目')} value={index} onChange={e => setIndex(Number(e.target.value))}>
        {items.map((item,i) => <option value={i} key={item.url}>{i+1} · {item.title} · {item.source}</option>)}
      </select>
    </div>
    <p className="text-sm text-muted-foreground">{info.difficulty} · {info.calculator_policy} · {info.course_scope} · {info.primary_topic_code} · {q.title} · {info.practice_skill_codes} · {info.representation_type}</p>
    <p>{t('Pending review','待审核')} · {info.concepts}</p>
    <a href={q.url} target="_blank" rel="noreferrer" className="text-primary underline">{q.source}</a>
    <AmcText text={q.problem?.stem ?? [q.prompt,q.expression].join(' ')} />
    {(q.problem?.choices ?? q.choices)?.map((choice,i) => <AmcText key={i} text={'ABCDE'[i]+'. '+choice} />)}
    <strong>{t('Correct answer','正确答案')}</strong>
    <AmcText text={q.answer} />
    <details>
      <summary>{t('Manual entry checks','手动录题校验')} · {report.issues.length}</summary>
      <ul>{report.issues.map((issue,i)=><li key={i}>{issue.field} · {issue.message}</li>)}</ul>
    </details>
    <AmcText text={info.solution} />
  </details>;
}
