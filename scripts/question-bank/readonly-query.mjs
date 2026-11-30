// Runs one read-only SQL file against production through the Supabase Management API and prints the rows (#78).
// Usage: node scripts/question-bank/readonly-query.mjs scripts/question-bank/survey/coverage.sql
// Token: SUPABASE_ACCESS_TOKEN or ~/.supabase/access-token. Never writes: API read_only plus BEGIN READ ONLY.
// Only point it at queries whose output is aggregates or IDs; question text must not end up in Git.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJECT = 'lxoaeaewcrshjkigzyqe';

/** One SELECT/WITH statement, wrapped in a read-only transaction. */
export function wrap(sql) {
  const body = sql.replace(/--[^\n]*/g, '').trim().replace(/;\s*$/, '');
  assert.ok(/^(SELECT|WITH)\b/i.test(body), 'Only a single SELECT or WITH query is allowed.');
  assert.ok(!body.replace(/'[^']*'/g, '').includes(';'), 'One statement per file.');
  return `BEGIN READ ONLY; SET LOCAL statement_timeout='60s'; ${body}; COMMIT;`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [file] = process.argv.slice(2);
  assert.ok(file, 'Usage: readonly-query.mjs <file.sql>');
  const token = process.env.SUPABASE_ACCESS_TOKEN ?? readFileSync(resolve(homedir(), '.supabase/access-token'), 'utf8').trim();
  const response = await fetch(`https://api.supabase.com/v1/projects/${PROJECT}/database/query`, {
    method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: wrap(readFileSync(file, 'utf8')), read_only: true }), signal: AbortSignal.timeout(90000),
  });
  const result = await response.json();
  assert.ok(response.ok, 'Read-only query failed: ' + String(result.message ?? response.status).split('\n')[0]);
  if (Array.isArray(result) && result.length && process.stdout.isTTY) console.table(result);
  else console.log(JSON.stringify(result, null, 2));
}
