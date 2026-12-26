-- Read only. baseline_ok must be true.
SELECT jsonb_build_object(
 'baseline_ok', NOT EXISTS(SELECT 1 FROM supabase_migrations.schema_migrations WHERE version='20261226000000')
  AND to_regnamespace('island') IS NULL
  AND NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname LIKE 'island\_%')
  AND to_regprocedure('auth.uid()') IS NOT NULL AND has_table_privilege('auth.users','REFERENCES'),
 'latest_migration', (SELECT max(version) FROM supabase_migrations.schema_migrations),
 'role', current_user
) AS preflight;
