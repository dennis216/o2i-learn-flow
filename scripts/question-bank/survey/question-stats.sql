-- Per published question: label vs first-attempt results. IDs only; used to flag mislabeled difficulty.
WITH first AS (
  SELECT DISTINCT ON (a.user_id,a.question_id) a.question_id,a.is_correct,a.elapsed_seconds,a.timing_complete
  FROM public.question_practice_attempts a ORDER BY a.user_id,a.question_id,a.submitted_at,a.id)
SELECT q.external_id,t.topic_code,v.difficulty::text AS difficulty,count(f.question_id) AS first_attempts,
  count(*) FILTER (WHERE f.is_correct) AS first_correct,
  round(avg(f.elapsed_seconds) FILTER (WHERE f.timing_complete)) AS avg_seconds
FROM public.questions q JOIN public.question_versions v ON v.id=q.current_version_id
JOIN public.curriculum_topics t ON t.id=v.primary_topic_id
LEFT JOIN first f ON f.question_id=q.id
WHERE q.status='approved' GROUP BY q.external_id,t.topic_code,v.difficulty ORDER BY t.topic_code,q.external_id
