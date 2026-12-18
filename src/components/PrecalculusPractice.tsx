import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';

export default function PrecalculusPractice() {
  const { t } = useLanguage();
  const [answers, setAnswers] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const questions = [
    {
      topic: t('Function composition', '复合函数'),
      given: 'f(x) = 2x + 1,  g(x) = x²', find: 'f(g(3))', choices: ['13', '19', '49'],
      correct: 1, explanation: 'g(3) = 9 → f(9) = 2 × 9 + 1 = 19',
    },
    {
      topic: t('Logarithms', '对数'),
      given: '2ˣ = 32', find: 'x', choices: ['5', '16', '4'],
      correct: 0, explanation: '32 = 2 × 2 × 2 × 2 × 2 = 2⁵',
    },
    {
      topic: t('Unit circle', '单位圆'),
      given: 'θ = 5π/6', find: 'sin(θ)', choices: ['−1/2', '√3/2', '1/2'],
      correct: 2, explanation: 'sin(π − π/6) = sin(π/6) = 1/2',
    },
    {
      topic: t('Rational functions', '有理函数'),
      given: 'f(x) = (x² − 9)/(x − 3),  x ≠ 3', find: 'f(4)', choices: ['1', '7', '3'],
      correct: 1, explanation: '(x − 3)(x + 3)/(x − 3) = x + 3 → 4 + 3 = 7',
    },
    {
      topic: t('Geometric sequences', '等比数列'),
      given: 'a₁ = 3,  aₙ₊₁ = 2aₙ', find: 'a₅', choices: ['48', '96', '30'],
      correct: 0, explanation: '3 → 6 → 12 → 24 → 48',
    },
  ];
  const question = questions[index];
  const answered = answers.length > index;
  const last = index === questions.length - 1;
  const score = answers.filter((answer, i) => answer === questions[i].correct).length;

  return (
    <section className="max-w-3xl space-y-5 rounded-2xl border bg-card p-5 sm:p-8">
      <div aria-live="polite">
        <p className="text-sm font-medium text-muted-foreground">{index + 1} / {questions.length} · {question.topic}</p>
        <h2 className="mt-3 text-xl font-semibold">{question.given}</h2>
        <p className="mt-2 text-lg">{question.find} = ?</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {question.choices.map((choice, i) => (
          <Button key={choice} variant={answers[index] === i ? 'default' : 'outline'}
            className="h-12 text-lg disabled:opacity-100" disabled={answered}
            onClick={() => setAnswers([...answers, i])}>
            {choice}
          </Button>
        ))}
      </div>
      {answered && <div role="status" className="space-y-2 rounded-xl bg-muted p-4">
        <p className="font-semibold">{answers[index] === question.correct
          ? t('Correct!', '答对了！')
          : t('Correct answer', '正确答案') + ' · ' + question.choices[question.correct]}</p>
        <p>{question.explanation}</p>
        {last && <p className="font-semibold">{t('Final score', '本轮得分')} · {score} / {questions.length}</p>}
      </div>}
      {answered && <Button onClick={() => {
        if (last) setAnswers([]);
        setIndex(last ? 0 : index + 1);
      }}>{last ? t('Restart quiz', '重新练习') : t('Next problem', '下一题')}</Button>}
    </section>
  );
}

