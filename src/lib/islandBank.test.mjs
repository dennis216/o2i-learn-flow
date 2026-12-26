// The island's question deck: site questions only, well-formed, and dealt
// without early repeats, also after a wrong answer moves to a new question.
import test from 'node:test';
import assert from 'node:assert/strict';
import { islandBank, deal, skipKey } from './islandBank.ts';

const zh = (en, cn) => cn;
const en = (e) => e;

for (const [name, t] of [
  ['zh', zh],
  ['en', en],
]) {
  test(`bank (${name}): every card is a well-formed site question`, () => {
    const bank = islandBank(t);
    assert.ok(bank.length > 100, 'bank has ' + bank.length + ' cards');
    const ids = new Set();
    for (const q of bank) {
      assert.ok(!ids.has(q.id), 'duplicate id ' + q.id);
      ids.add(q.id);
      assert.ok(q.stem.trim(), 'empty stem ' + q.id);
      assert.ok(q.source && q.source.trim(), 'no source ' + q.id);
      assert.ok(
        q.choices.length >= 2 && q.choices.length <= 5,
        'choices ' + q.id,
      );
      assert.ok(
        q.choices.every((c) => typeof c === 'string' && c.trim()),
        'blank choice ' + q.id,
      );
      assert.equal(
        new Set(q.choices).size,
        q.choices.length,
        'repeated choice ' + q.id,
      );
      assert.ok(
        Number.isInteger(q.correct) &&
          q.correct >= 0 &&
          q.correct < q.choices.length,
        'key ' + q.id,
      );
      assert.ok(q.solution && q.solution.trim(), 'no solution ' + q.id);
      assert.ok(
        [0, 1, 2].includes(q.course) &&
          q.unit >= 1 &&
          [0, 1, 2].includes(q.level),
        'tags ' + q.id,
      );
    }
  });
}

test('deal: a run of answers does not repeat a question before its deck is used up', () => {
  const bank = islandBank(zh);
  const units = [1, 2, 3, 4];
  for (const level of [0, 1, 2]) {
    const sizes = Object.fromEntries(
      units.map((u) => [
        u,
        bank.filter((q) => q.course === 0 && q.unit === u && q.level === level)
          .length,
      ]),
    );
    const skip = {};
    const used = Object.fromEntries(units.map((u) => [u, new Set()]));
    // Mix right answers (seed + 1) with misses (skip that unit), as in play.
    for (let seed = 0, n = 0; n < 400; n++) {
      const q = deal(bank, 0, units, level, seed, skip);
      const u = q.unit;
      if (used[u].size >= sizes[u]) break; // this deck is used up
      assert.ok(
        !used[u].has(q.id),
        `level ${level}: ${q.id} came back after ${n} questions`,
      );
      used[u].add(q.id);
      if (n % 3 === 1) {
        const k = skipKey(0, u, level);
        skip[k] = (skip[k] ?? 0) + 1;
      } else seed++;
    }
  }
});

test('deal: after a miss the new question has the same unit and level but a different id', () => {
  const bank = islandBank(zh);
  const units = [2];
  const a = deal(bank, 0, units, 1, 5);
  const b = deal(bank, 0, units, 1, 5, { [skipKey(0, 2, 1)]: 1 });
  assert.equal(a.unit, b.unit);
  assert.equal(a.level, b.level);
  assert.notEqual(a.id, b.id);
});

test('every stem and choice renders in KaTeX without errors', async () => {
  const katex = (await import('katex')).default;
  const { stemTex, typeset } = await import('./islandTex.ts');
  const render = (t) => {
    for (const m of t.matchAll(
      /\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]|\$([^$]+)\$/g,
    ))
      katex.renderToString(m[1] ?? m[2] ?? m[3], {
        throwOnError: true,
        strict: false,
      });
  };
  const bad = [];
  for (const q of islandBank(zh)) {
    try {
      render(stemTex(q.stem));
    } catch (e) {
      bad.push(q.id + ' stem: ' + e.message.slice(0, 60));
    }
    for (const c of q.choices)
      try {
        render(typeset(c));
      } catch (e) {
        bad.push(q.id + ' choice ' + c + ': ' + e.message.slice(0, 60));
      }
  }
  assert.deepEqual(bad, []);
});
