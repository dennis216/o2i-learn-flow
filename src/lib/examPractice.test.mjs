import test from 'node:test';
import assert from 'node:assert/strict';
import { examTopics } from './examPractice.ts';
import { textbook } from './precalculus.ts';

const english = en => en;
test('four textbook units have four topics of five distinct linked exercises each', () => {
  const topics = textbook(english);
  assert.equal(topics.length, 16);
  const urls = new Set();
  for (const topic of topics) {
    assert.equal(topic.questions.length, 5);
    for (const q of topic.questions) {
      assert.ok(q.expression && q.prompt && q.answer);
      assert.equal(new URL(q.solution).hash, new URL(q.url).hash + '-solution');
      urls.add(q.url);
    }
  }
  assert.equal(urls.size, 80);
});

for (const [track, key] of Object.entries({
  sat: ['C','-32','A','D','A','C','C','C','D','A','3.44','6','C','B','B','B','B','D'],
  amc10: [...'DBEECABDDECACEDDDACEBDBEE'],
  amc12: [...'DEBBCDDAAEEBACDDAADBEADEE'],
})) {
  test(track + ' covers each source number with the keyed choice', () => {
    const sorted = examTopics(track, english).flatMap(t => t.questions)
      .sort((a, b) => Number(a.source.split('#')[1]) - Number(b.source.split('#')[1]));
    assert.equal(sorted.length, key.length);
    sorted.forEach((q, i) => {
      assert.ok(q.source.endsWith('#' + (i+1)));
      assert.match(q.url, /\.pdf#page=\d+$/);
      assert.equal(q.answer, key[i], q.source);
    });
  });
}
