import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculusTopic } from './calculusLabels.ts';
import { spanish } from './i18n/es.ts';

test('Every calculus topic has a Chinese and a Spanish label', () => {
  const source = readFileSync(new URL('../../docs/question-bank/O2I_CED_CODE_REFERENCE.md', import.meta.url), 'utf8');
  const rows = [...source.matchAll(/^\| (\d+\.\d+) \| ([^|]+) \|/gm)];
  assert.equal(rows.length, 111);
  for (const [, code, title] of rows) {
    assert.match(calculusTopic((_, zh) => zh, code, title), /[\u4e00-\u9fff]/);
    assert.ok(calculusTopic(en => spanish[en], code, title), code);
    assert.equal(calculusTopic(en => en, code, title), title);
  }
  assert.equal(calculusTopic((_, zh) => zh, 'extra', 'Custom'), 'Custom');
});
