import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { wrap } from './readonly-query.mjs';

test('wraps a single query in a read-only transaction', () => {
  assert.equal(wrap('-- note\nSELECT 1;\n'), "BEGIN READ ONLY; SET LOCAL statement_timeout='60s'; SELECT 1; COMMIT;");
  assert.match(wrap("WITH x AS (SELECT ';' AS s) SELECT * FROM x"), /^BEGIN READ ONLY;/);
});

test('rejects writes and multiple statements', () => {
  assert.throws(() => wrap('UPDATE public.questions SET status=status'));
  assert.throws(() => wrap('SELECT 1; DELETE FROM public.questions'));
  assert.throws(() => wrap('SELECT 1; SELECT 2'));
});

test('every survey query is accepted and never selects question text', () => {
  const dir = new URL('./survey/', import.meta.url);
  const files = readdirSync(dir).filter(f => f.endsWith('.sql'));
  assert.ok(files.length >= 4);
  for (const f of files) {
    const sql = readFileSync(new URL(f, dir), 'utf8');
    wrap(sql);
    assert.doesNotMatch(sql, /\b(stem|solution|option_text)\b/, f);
  }
});
