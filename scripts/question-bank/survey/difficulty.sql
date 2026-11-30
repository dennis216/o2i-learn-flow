-- First-attempt accuracy by difficulty label: does "hard" actually play harder than "easy"?
WITH first AS (
  SELECT DISTINCT ON (a.user_id,a.question_id) a.question_id,a.is_correct,a.elapsed_seconds,a.timing_complete
  FROM public.question_practice_attempts a ORDER BY a.user_id,a.question_id,a.submitted_at,a.id)
SELECT v.difficulty::text AS difficulty,count(DISTINCT q.id) AS published,count(f.question_id) AS first_attempts,
  round(100.0*count(*) FILTER (WHERE f.is_correct)/nullif(count(f.question_id),0)) AS pct_correct,
  round(avg(f.elapsed_seconds) FILTER (WHERE f.timing_complete)) AS avg_seconds
FROM public.questions q JOIN public.question_versions v ON v.id=q.current_version_id
LEFT JOIN first f ON f.question_id=q.id
WHERE q.status='approved' GROUP BY v.difficulty ORDER BY v.difficulty
