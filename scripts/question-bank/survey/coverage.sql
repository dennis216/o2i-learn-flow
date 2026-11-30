-- Published questions per Topic and difficulty (current versions only). Aggregates, no question text.
SELECT u.unit_number AS unit,t.topic_code,t.is_bc_only AS bc_only,
  count(q.id) AS published,
  count(q.id) FILTER (WHERE v.difficulty='easy') AS easy,
  count(q.id) FILTER (WHERE v.difficulty='medium') AS medium,
  count(q.id) FILTER (WHERE v.difficulty='hard') AS hard,
  count(q.id) FILTER (WHERE q.external_id LIKE 'arena_legacy_%') AS legacy,
  count(q.id) FILTER (WHERE v.image_url IS NOT NULL) AS with_image
FROM public.curriculum_topics t
JOIN public.curriculum_units u ON u.id=t.unit_id
LEFT JOIN public.question_versions v ON v.primary_topic_id=t.id
LEFT JOIN public.questions q ON q.current_version_id=v.id AND q.status='approved'
GROUP BY u.unit_number,t.order_index,t.topic_code,t.is_bc_only
ORDER BY u.unit_number,t.order_index
