import { amcFigures } from './amcFigures.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { examTopics } from './examPractice.ts';
import { textbook } from './precalculus.ts';

const english = en => en;
test('four textbook units have five topics of five distinct linked exercises each', () => {
  const topics = textbook(english);
  assert.equal(topics.length, 20);
  const urls = new Set();
  for (const topic of topics) {
    assert.equal(topic.questions.length, 5);
    for (const q of topic.questions) {
      assert.ok(q.expression && q.prompt && q.answer);
      assert.equal(new URL(q.solution).hash, new URL(q.url).hash + '-solution');
      assert.equal(new Set(q.choices).size, 4);
      assert.ok(q.choices.includes(q.answer));
      assert.ok(q.promptChinese && q.method[1]);
      urls.add(q.url);
    }
  }
  assert.equal(urls.size, 100);
});

for (const [track, key] of Object.entries({
  sat: ['C','-32','A','D','A','C','C','C','D','A','3.44','6','C','B','B','B','B','D'],
  amc10: [...'DBEECABDDECACEDDDACEBDBEB'],
  amc12: [...'DEBBCDDAAEEBACDDAADBEADEE'],
})) {
  test(track + ' covers each source number with the keyed choice', () => {
    const sorted = examTopics(track, english).flatMap(t => t.questions).filter(q => track !== 'sat' || q.source.includes('Digital SAT'))
      .sort((a, b) => Number(a.source.split('#')[1]) - Number(b.source.split('#')[1]));
    assert.equal(sorted.length, key.length);
    sorted.forEach((q, i) => {
      assert.ok(q.source.endsWith('#' + (i+1)));
      if (track === 'sat') assert.match(q.url, /\.pdf#page=\d+$/);
      assert.equal(q.answer, key[i], q.source);
    });
  });
}

for (const [track, year, key] of [
  ['amc10',2025,'EBDAECEBCCEDDBADEBAACBDCA'],
  ['amc12',2025,'EBABDBCEEBABDDCDACECAECCE'],
  ['amc10',2022,'DBEECABDDECACEDDDACEBDBEB'],
  ['amc12',2022,'DEBBCDDAAEEBACDDAADBEADEE'],
  ['amc10',2023,'EAADEDBDEDCBCBEBADEDDDCCA'],
  ['amc12',2023,'EAAEBDEDCDCDBEABEDCCABBCC'],
  ['amc10',2024,'ABBBDDBABCDECDEDEDECCBDBC'],
  ['amc12',2024,'ABBDDBDAECDEDCDCDADDBCBDB'],
]) {
  test(track + ' ' + year + 'A has the full paper and local diagrams', () => {
    const items = examTopics(track, english, year).flatMap(t => t.questions).sort((a,b) => a.number-b.number);
    assert.equal(items.length, 25);
    items.forEach((q, i) => {
      assert.equal(q.number, i+1);
      assert.equal(q.answer, key[i], q.source);
      assert.equal(q.problem.choices.length, 5);
      assert.ok(q.problem.choices.every(s => s.trim()));
      assert.ok(q.problem.stem.trim());
      assert.match(q.problem.zh, /[一-龥]/);
      assert.doesNotMatch(q.problem.stem, /<img|https?:/);
      for (const [, file] of q.problem.stem.matchAll(/\[diagram:([^\]]+)\]/g)) {
        assert.match(amcFigures[file], /^data:image\/svg\+xml;base64,/);
      }
    });
  });
}

test('100 SAT math references have distinct sources, guides and answer keys', () => {
  const all = examTopics('sat', english).flatMap(topic => topic.questions);
  assert.equal(all.length, 100);
  assert.equal(new Set(all.map(q => q.source)).size, 100);
  for (const q of all) {
    assert.ok(q.promptChinese && q.answer);
    assert.match(q.url, /\.pdf#page=\d+$/);
  }
});

for (const track of ['amc10','amc12']) {
  test(track + ' combines four distinct contests', () => {
    const all = examTopics(track, english, 0).flatMap(topic => topic.questions);
    assert.equal(all.length, 100);
    assert.equal(new Set(all.map(q => q.source)).size, 100);
  });
}

for (const track of ['precalculus','sat','amc10','amc12']) {
  test(track + ' has four complete mixed units with unique source exercises', async () => {
    const { practiceUnits, mixedRound } = await import('./practiceUnits.ts');
    const units = practiceUnits(track,english);
    assert.equal(units.length,4);
    const urls = new Set();
    for (const {topics} of units) {
      assert.ok(topics.length >= 2);
      const groups = topics.map(t => t.questions.map(q => {
        urls.add(q.url);
        assert.ok(q.answer && (q.problem?.stem || q.expression));
        if (q.choices) assert.ok(q.choices.includes(q.answer));
        if (track === 'sat') assert.equal(q.choices.length,4);
        if (q.problem) assert.ok(q.problem.choices['ABCDE'.indexOf(q.answer)]);
        return urls.size;
      }));
      const round = mixedRound(groups);
      assert.equal(round.length,100);
      assert.equal(new Set(round).size,100);
      assert.ok(groups.every(g => round.slice(0,groups.length).some(id => g.includes(id))));
    }
    assert.equal(urls.size,400);
  });
}

test('AMC levels have distinct stems, including local diagram references', async () => {
  const { practiceUnits } = await import('./practiceUnits.ts');
  const [ten,twelve] = ['amc10','amc12'].map(track=>practiceUnits(track,english).flatMap(u=>u.topics.flatMap(g=>g.questions)));
  const normalize = s => s.replace(/\[diagram:[^\]]+\]|[^a-z0-9]/gi,'').toLowerCase();
  const seen = new Set(ten.map(q=>normalize(q.problem.stem)));
  for (const q of twelve) assert.ok(!seen.has(normalize(q.problem.stem)),q.source);
  const words = q => new Set(q.problem.stem.replace(/\[diagram:[^\]]+\]/g,'').toLowerCase().match(/[a-z0-9]+/g));
  for (const item of twelve) {
    const a = words(item);
    for (const other of ten.filter(q=>q.url.split('/').pop().split('#')[0]===item.url.split('/').pop().split('#')[0])) {
      const b = words(other);
      const overlap = [...a].filter(w=>b.has(w)).length;
      assert.ok(overlap/new Set([...a,...b]).size < 0.7,item.source);
    }
  }
  for (const year of [2022,2023,2024,2025]) {
    const chosen = practiceUnits('amc12',english,year).flatMap(u=>u.topics.flatMap(g=>g.questions));
    assert.ok(chosen.length && chosen.every(q=>twelve.some(item=>item.url===q.url)));
  }
});

test('each practice item has a skill and a keyed explanation', async () => {
  const { practiceUnits } = await import('./practiceUnits.ts');
  const { reviewData } = await import('./practiceFeedback.ts');
  for (const track of ['amc10','amc12','precalculus','sat']) {
    for (const unit of practiceUnits(track,english)) for (const {code,skill,title,questions} of unit.topics) {
      for (const q of questions) {
        const info = reviewData({...q,code,skill,title},track,english);
        assert.ok(info.solution && info.choice && code && skill);
        assert.match(info.correct_option_key,/^[ABCDE]$/);
        if (q.problem) assert.equal(info.calculator_policy,'no_calculator');
      }
    }
  }
});

test('manual entry checks for local drafts preserve unresolved source and taxonomy issues', async () => {
  const { practiceUnits } = await import('./practiceUnits.ts');
  const { unitDraft } = await import('./unitDraft.ts');
  const { manualQuestionSheets } = await import('./questionBankManual.ts');
  const { validateQuestionBankSheets } = await import('./questionBankImport.ts');
  for (const track of ['precalculus','sat','amc10','amc12']) {
    for (const unit of practiceUnits(track,english)) for (const {title,code,skill,questions} of unit.topics) {
      for (const item of questions) {
        const {draft,issued,info} = unitDraft({...item,title,code,skill},track,english);
        assert.equal(issued.attempt,null);
        assert.equal(issued.options.filter(o=>o.id===info.correct_option_key).length,1);
        assert.equal(new Set(issued.options.map(o=>o.text)).size,issued.options.length);
        assert.ok(!('hint' in info));
        const report = validateQuestionBankSheets(manualQuestionSheets(draft));
        assert.ok(report.issues.some(i=>i.field==='course_scope'));
        for (const issue of report.issues) {
          assert.ok(['source_page','source_document','course_scope','primary_topic_code','practice_skill_codes','image_url'].includes(issue.field),item.source+' '+issue.message);
        }
      }
    }
  }
});
