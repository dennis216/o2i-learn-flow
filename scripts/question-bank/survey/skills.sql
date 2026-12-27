-- Published questions per AP practice skill (mathematical practices, not content sub-skills).
SELECT p.skill_code,count(DISTINCT q.id) AS published
FROM public.curriculum_practice_skills p
LEFT JOIN public.question_practice_skills s ON s.practice_skill_id=p.id
LEFT JOIN public.questions q ON q.current_version_id=s.question_version_id AND q.status='approved'
GROUP BY p.skill_code ORDER BY p.skill_code
