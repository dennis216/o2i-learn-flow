-- Run once, after 00_preflight_readonly.sql. One transaction. Only adds; touches no existing table.
BEGIN;
DO $deploy$
DECLARE migration_sql text := $island_sql$-- Infinity Island: one saved farm per account, and the record of the
-- problems answered in the game. See docs/island/SITE_ZH.md.
--
-- Both tables live in a schema of their own that the API does not expose.
-- Students reach them only through the four functions below, which always
-- act on the caller's own rows. Nothing here reads or writes site points,
-- courses, practice or Arena. The tables are outside `public` so that the
-- account-deletion check, which reviews every public table pointing at an
-- account, is not blocked by a game save: the rows go with the account.

CREATE SCHEMA island;
REVOKE ALL ON SCHEMA island FROM PUBLIC;

CREATE TABLE island.saves (
  user_id  uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  rev      integer NOT NULL DEFAULT 1 CHECK (rev > 0),
  data     jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object' AND octet_length(data::text) < 900000),
  -- the copy before today's first save, for a mistake noticed a day later
  prev     jsonb,
  prev_at  timestamptz,
  saved_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE island.answers (
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  id          uuid NOT NULL,
  question_id text NOT NULL CHECK (length(question_id) BETWEEN 1 AND 300),
  unit        smallint NOT NULL CHECK (unit BETWEEN 0 AND 20),
  level       smallint NOT NULL CHECK (level BETWEEN 0 AND 5),
  choice      smallint NOT NULL CHECK (choice BETWEEN 0 AND 9),
  correct     boolean NOT NULL,
  redo        boolean NOT NULL DEFAULT false,
  answered_at timestamptz NOT NULL,
  PRIMARY KEY (user_id, id)
);
CREATE INDEX island_answers_time ON island.answers (user_id, answered_at DESC);

ALTER TABLE island.saves ENABLE ROW LEVEL SECURITY;
ALTER TABLE island.answers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON island.saves, island.answers FROM PUBLIC, anon, authenticated;

-- The caller's farm, or null.
CREATE FUNCTION public.island_load() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid := auth.uid(); r jsonb;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Sign in first.'; END IF;
  SELECT jsonb_build_object('rev', s.rev, 'data', s.data, 'saved_at', s.saved_at) INTO r FROM island.saves s WHERE s.user_id = me;
  RETURN r;
END $$;

-- Save the caller's farm. p_base is the revision it was made from (0: none).
-- If the account has moved on since, nothing is written and ok is false.
CREATE FUNCTION public.island_save(p_data jsonb, p_base integer) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid := auth.uid(); now_rev integer;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Sign in first.'; END IF;
  IF p_data IS NULL OR jsonb_typeof(p_data -> 'save') IS DISTINCT FROM 'string' OR octet_length(p_data::text) >= 900000 THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Not a save.';
  END IF;
  IF coalesce(p_base, 0) = 0 THEN
    INSERT INTO island.saves (user_id, data) VALUES (me, p_data) ON CONFLICT (user_id) DO NOTHING RETURNING rev INTO now_rev;
    IF now_rev IS NOT NULL THEN RETURN jsonb_build_object('ok', true, 'rev', now_rev); END IF;
  ELSE
    UPDATE island.saves s SET data = p_data, rev = s.rev + 1, saved_at = now(),
      prev    = CASE WHEN s.prev_at IS NULL OR s.prev_at < now() - interval '20 hours' THEN s.data ELSE s.prev END,
      prev_at = CASE WHEN s.prev_at IS NULL OR s.prev_at < now() - interval '20 hours' THEN now() ELSE s.prev_at END
    WHERE s.user_id = me AND s.rev = p_base RETURNING s.rev INTO now_rev;
    IF now_rev IS NOT NULL THEN RETURN jsonb_build_object('ok', true, 'rev', now_rev); END IF;
  END IF;
  SELECT s.rev INTO now_rev FROM island.saves s WHERE s.user_id = me;
  RETURN jsonb_build_object('ok', false, 'rev', coalesce(now_rev, 0));
END $$;

-- Keep up to 50 answers. Sending the same answer twice keeps it once.
CREATE FUNCTION public.island_answer(p_rows jsonb) RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid := auth.uid(); n integer;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Sign in first.'; END IF;
  IF jsonb_typeof(p_rows) IS DISTINCT FROM 'array' OR jsonb_array_length(p_rows) > 50 THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Send at most 50 answers.';
  END IF;
  INSERT INTO island.answers (user_id, id, question_id, unit, level, choice, correct, redo, answered_at)
  SELECT me, (r ->> 'id')::uuid, r ->> 'q', (r ->> 'unit')::smallint, (r ->> 'level')::smallint, (r ->> 'choice')::smallint,
    (r ->> 'right')::boolean, coalesce((r ->> 'redo')::boolean, false), least(to_timestamp((r ->> 'at')::double precision / 1000), now())
  FROM jsonb_array_elements(p_rows) r
  ON CONFLICT (user_id, id) DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

-- The caller's own learning record, newest first: every problem once, with
-- how often it was tried and whether the latest try was right.
CREATE FUNCTION public.island_record() RETURNS TABLE (question_id text, unit smallint, level smallint, tries bigint, rights bigint, last_correct boolean, last_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Sign in first.'; END IF;
  RETURN QUERY SELECT a.question_id, max(a.unit), max(a.level), count(*), count(*) FILTER (WHERE a.correct),
    (array_agg(a.correct ORDER BY a.answered_at DESC, a.id))[1], max(a.answered_at)
  FROM island.answers a WHERE a.user_id = auth.uid() GROUP BY a.question_id ORDER BY max(a.answered_at) DESC;
END $$;

REVOKE ALL ON FUNCTION public.island_load(), public.island_save(jsonb, integer), public.island_answer(jsonb), public.island_record() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.island_load(), public.island_save(jsonb, integer), public.island_answer(jsonb), public.island_record() TO authenticated;

NOTIFY pgrst, 'reload schema';
$island_sql$;
BEGIN
  LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
  IF EXISTS(SELECT 1 FROM supabase_migrations.schema_migrations WHERE version='20261226000000') THEN
    RAISE EXCEPTION 'Already registered; do not rerun. Use 20_verify_readonly.sql.';
  END IF;
  -- Pasting through an editor or clipboard can turn line ends into CRLF or add trailing spaces; undo that first.
  migration_sql := regexp_replace(replace(migration_sql, E'\r', ''), '[ \t]+\n', E'\n', 'g');
  IF md5(migration_sql) <> '3b841e2732aebfd27ff385d0a4ca1792' THEN
    RAISE EXCEPTION 'Package text does not match the repository migration (got % characters, md5 %; expected 6072 characters).',
      length(migration_sql), md5(migration_sql);
  END IF;
  EXECUTE migration_sql;
  INSERT INTO supabase_migrations.schema_migrations(version,name,statements) VALUES('20261226000000','island_saves',ARRAY[migration_sql]);
END;
$deploy$;
COMMIT;
