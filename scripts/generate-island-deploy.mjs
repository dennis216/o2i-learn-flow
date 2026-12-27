// Builds the production package for 20261226000000_island_saves.sql.
// node scripts/generate-island-deploy.mjs  → docs/island/deploy/{00,10,20}_*.sql
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const VERSION = '20261226000000';
const NAME = 'island_saves';
const dir = new URL('../docs/island/deploy/', import.meta.url);
const sql = readFileSync(new URL(`../supabase/migrations/${VERSION}_${NAME}.sql`, import.meta.url), 'utf8');
if (sql.includes('$island_sql$')) throw new Error('Migration text must not contain the wrapper tag.');
if (/[ \t]\n|\r/.test(sql)) throw new Error('Migration must use LF line ends without trailing spaces (the package normalizes pasted text).');
const hash = createHash('md5').update(sql).digest('hex');
const FNS = ['public.island_load()', 'public.island_save(jsonb,integer)', 'public.island_answer(jsonb)', 'public.island_record()'];
const TABLES = ['island.saves', 'island.answers'];
const all = (list, test) => list.map(test).join(' AND ');
const oids = TABLES.map((t) => `to_regclass('${t}')`).join(',');

export const files = {
  '00_preflight_readonly.sql': `-- Read only. baseline_ok must be true.
SELECT jsonb_build_object(
 'baseline_ok', NOT EXISTS(SELECT 1 FROM supabase_migrations.schema_migrations WHERE version='${VERSION}')
  AND to_regnamespace('island') IS NULL
  AND NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname LIKE 'island\\_%')
  AND to_regprocedure('auth.uid()') IS NOT NULL AND has_table_privilege('auth.users','REFERENCES'),
 'latest_migration', (SELECT max(version) FROM supabase_migrations.schema_migrations),
 'role', current_user
) AS preflight;
`,
  '10_deploy.sql': `-- Run once, after 00_preflight_readonly.sql. One transaction. Only adds; touches no existing table.
BEGIN;
DO $deploy$
DECLARE migration_sql text := $island_sql$${sql}$island_sql$;
BEGIN
  LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
  IF EXISTS(SELECT 1 FROM supabase_migrations.schema_migrations WHERE version='${VERSION}') THEN
    RAISE EXCEPTION 'Already registered; do not rerun. Use 20_verify_readonly.sql.';
  END IF;
  -- Pasting through an editor or clipboard can turn line ends into CRLF or add trailing spaces; undo that first.
  migration_sql := regexp_replace(replace(migration_sql, E'\\r', ''), '[ \\t]+\\n', E'\\n', 'g');
  IF md5(migration_sql) <> '${hash}' THEN
    RAISE EXCEPTION 'Package text does not match the repository migration (got % characters, md5 %; expected ${sql.length} characters).',
      length(migration_sql), md5(migration_sql);
  END IF;
  EXECUTE migration_sql;
  INSERT INTO supabase_migrations.schema_migrations(version,name,statements) VALUES('${VERSION}','${NAME}',ARRAY[migration_sql]);
END;
$deploy$;
COMMIT;
`,
  '20_verify_readonly.sql': `-- Read only, after 10_deploy.sql. all_checks_pass must be true.
WITH checks(name,ok) AS (
  SELECT 'ledger',EXISTS(SELECT 1 FROM supabase_migrations.schema_migrations WHERE version='${VERSION}' AND name='${NAME}' AND md5(statements[1])='${hash}')
  UNION ALL SELECT 'rls_on',(SELECT count(*)=2 AND bool_and(relrowsecurity) FROM pg_class WHERE oid IN (${oids}))
  UNION ALL SELECT 'schema_closed',NOT has_schema_privilege('anon','island','USAGE') AND NOT has_schema_privilege('authenticated','island','USAGE')
  UNION ALL SELECT 'tables_closed',${all(TABLES, (t) => `NOT has_table_privilege('anon','${t}','SELECT,INSERT,UPDATE,DELETE') AND NOT has_table_privilege('authenticated','${t}','SELECT,INSERT,UPDATE,DELETE')`)}
  UNION ALL SELECT 'signed_in_can_call',${all(FNS, (f) => `has_function_privilege('authenticated','${f}','EXECUTE')`)}
  UNION ALL SELECT 'signed_out_cannot_call',${all(FNS, (f) => `NOT has_function_privilege('anon','${f}','EXECUTE')`)}
  UNION ALL SELECT 'deleted_with_account',(SELECT count(*)=2 FROM pg_constraint WHERE contype='f' AND confdeltype='c' AND confrelid='auth.users'::regclass AND conrelid IN (${oids}))
)
SELECT jsonb_build_object('all_checks_pass',bool_and(ok),'checks',jsonb_agg(jsonb_build_object('name',name,'ok',ok) ORDER BY name)) FROM checks;
`,
};

// The three steps in one paste: anything unexpected raises, and then nothing at all is changed.
const PRE = files['00_preflight_readonly.sql'].match(/'baseline_ok', ([\s\S]*?),\n 'latest_migration'/)[1];
files['all_in_one.sql'] = `-- Preflight, deployment and check in one paste. The result must show "all_checks_pass": true.
-- If anything is unexpected it stops with an error and the database stays as it was.
${files['10_deploy.sql'].slice(files['10_deploy.sql'].indexOf('BEGIN;')).replace('BEGIN\n  LOCK TABLE', () => `BEGIN
  IF NOT (${PRE}) THEN
    RAISE EXCEPTION 'Preflight failed: already deployed, or the database is not as expected. Nothing was changed.';
  END IF;
  LOCK TABLE`)}
${files['20_verify_readonly.sql']}`;

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(dir, { recursive: true });
  for (const [name, text] of Object.entries(files)) writeFileSync(new URL(name, dir), text);
  console.log(`Wrote ${Object.keys(files).length} files to docs/island/deploy/ (migration md5 ${hash}).`);
}
