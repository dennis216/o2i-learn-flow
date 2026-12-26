-- Read only, after 10_deploy.sql. all_checks_pass must be true.
WITH checks(name,ok) AS (
  SELECT 'ledger',EXISTS(SELECT 1 FROM supabase_migrations.schema_migrations WHERE version='20261226000000' AND name='island_saves' AND md5(statements[1])='3b841e2732aebfd27ff385d0a4ca1792')
  UNION ALL SELECT 'rls_on',(SELECT count(*)=2 AND bool_and(relrowsecurity) FROM pg_class WHERE oid IN (to_regclass('island.saves'),to_regclass('island.answers')))
  UNION ALL SELECT 'schema_closed',NOT has_schema_privilege('anon','island','USAGE') AND NOT has_schema_privilege('authenticated','island','USAGE')
  UNION ALL SELECT 'tables_closed',NOT has_table_privilege('anon','island.saves','SELECT,INSERT,UPDATE,DELETE') AND NOT has_table_privilege('authenticated','island.saves','SELECT,INSERT,UPDATE,DELETE') AND NOT has_table_privilege('anon','island.answers','SELECT,INSERT,UPDATE,DELETE') AND NOT has_table_privilege('authenticated','island.answers','SELECT,INSERT,UPDATE,DELETE')
  UNION ALL SELECT 'signed_in_can_call',has_function_privilege('authenticated','public.island_load()','EXECUTE') AND has_function_privilege('authenticated','public.island_save(jsonb,integer)','EXECUTE') AND has_function_privilege('authenticated','public.island_answer(jsonb)','EXECUTE') AND has_function_privilege('authenticated','public.island_record()','EXECUTE')
  UNION ALL SELECT 'signed_out_cannot_call',NOT has_function_privilege('anon','public.island_load()','EXECUTE') AND NOT has_function_privilege('anon','public.island_save(jsonb,integer)','EXECUTE') AND NOT has_function_privilege('anon','public.island_answer(jsonb)','EXECUTE') AND NOT has_function_privilege('anon','public.island_record()','EXECUTE')
  UNION ALL SELECT 'deleted_with_account',(SELECT count(*)=2 FROM pg_constraint WHERE contype='f' AND confdeltype='c' AND confrelid='auth.users'::regclass AND conrelid IN (to_regclass('island.saves'),to_regclass('island.answers')))
)
SELECT jsonb_build_object('all_checks_pass',bool_and(ok),'checks',jsonb_agg(jsonb_build_object('name',name,'ok',ok) ORDER BY name)) FROM checks;
