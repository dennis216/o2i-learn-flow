-- Volume of practice data. Includes test and staff accounts; no per-user identifiers are returned.
WITH a AS (SELECT a.*,s.source::text AS source FROM public.question_practice_attempts a JOIN public.question_practice_sessions s ON s.id=a.session_id),
per_user AS (SELECT user_id,count(*) AS n FROM a GROUP BY user_id)
SELECT (SELECT count(*) FROM a) AS attempts,
  (SELECT count(DISTINCT user_id) FROM a) AS users,
  (SELECT min(submitted_at) FROM a) AS first_at,(SELECT max(submitted_at) FROM a) AS last_at,
  (SELECT count(*) FILTER (WHERE timing_complete) FROM a) AS timed_attempts,
  (SELECT jsonb_object_agg(src,n) FROM (SELECT coalesce(source,'?') AS src,count(*) AS n FROM a GROUP BY 1) x) AS by_source,
  (SELECT jsonb_object_agg(bucket,n) FROM (SELECT CASE WHEN n<5 THEN '1-4' WHEN n<20 THEN '5-19' WHEN n<50 THEN '20-49' WHEN n<100 THEN '50-99' ELSE '100+' END AS bucket,count(*) AS n FROM per_user GROUP BY 1) y) AS users_by_attempts,
  (SELECT jsonb_object_agg(m,n) FROM (SELECT coalesce(mode::text,'?') AS m,count(*) AS n FROM public.question_practice_sessions GROUP BY 1) z) AS sessions_by_mode,
  (SELECT count(DISTINCT question_id) FROM a) AS questions_answered
