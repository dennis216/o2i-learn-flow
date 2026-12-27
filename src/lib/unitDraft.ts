import type { ManualQuestion } from './questionBankManual.ts';
import type { IssuedPracticeQuestion } from './studentPractice.ts';
import type { Track } from './examPractice.ts';
import { reviewData, type PracticeItem } from './practiceFeedback.ts';

export function unitDraft(q: PracticeItem, track: Track, t: (en:string,zh:string)=>string) {
  const info = reviewData(q,track,t);
  const options = (q.problem?.choices ?? q.choices ?? []).map((text,i)=>({
    key: 'ABCDEF'[i], text, explanation:'', misconceptionCode:'',
  }));
  // Web sources have a printed number and a URL, but no physical PDF page.
  const currency = (s:string)=>s.replace(/(?<!\\)\$/g,()=> '\\$');
  const draft: ManualQuestion = {
    fields: {
      external_id: info.external_id, source_document:q.source, source_question_number:String(info.source_question_number),
      source_transcription_notes:q.url, ai_inference_notes:'Provisional skill, difficulty and solution mapping. Verify against the original before publication.', stem:currency(info.stem), solution:currency(info.solution), correct_option_key:info.correct_option_key,
      difficulty:info.difficulty, course_scope:info.course_scope, primary_topic_code:q.code,
      practice_skill_codes:info.practice_skill_codes.split(', ').join('|'), representation_type:info.representation_type,
      calculator_policy:info.calculator_policy, requires_figure:info.requires_figure,
      figure_reference:info.stem.match(/\[diagram:([^\]]+)\]/)?.[1] ?? '',
      human_review_status:'pending', math_review_status:'pending', source_rights_status:'pending',
      taxonomy_review_status:'pending', render_review_status:'pending',
    }, options:options.map(o=>({...o,text:currency(o.text)})),
  };
  const issued: IssuedPracticeQuestion = {
    question_id:q.url,version_id:q.url,position:1,stem:info.stem, difficulty:info.difficulty,
    calculator_policy:info.calculator_policy,course_scope:info.course_scope,image_url:null,
    requires_figure:info.requires_figure,representation_type:info.representation_type,
    topic:{id:q.code,code:q.code,title:q.title},skills:info.practice_skill_codes.split(', '),
    skill_descriptions:info.descriptions,
    options:options.map(({key,text})=>({id:key,key,text})),attempt:null,
  };
  return {draft,issued,info};
}
