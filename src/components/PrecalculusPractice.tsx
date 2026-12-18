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
      given: '2⁵ = 32', find: 'log₂(32)', choices: ['5', '16', '4'],
      correct: 0, explanation: 'log₂(32) = log₂(2⁵) = 5',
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
  const [review, setReview] = useState<number[] | null>(null);
  const round = review ? review.map(i => questions[i]) : questions;
  const question = round[index];
  const missed = answers.flatMap((answer, i) => answer === round[i].correct ? [] : [review?.[i] ?? i]);
  function start(ids: number[] | null) {
    setReview(ids);
    setAnswers([]);
    setIndex(0);
  }
  const answered = answers.length > index;
  const last = index === round.length - 1;
  const score = answers.length - missed.length;

  return (
    <section className="mb-24 max-w-3xl space-y-5 rounded-2xl border bg-card p-5 sm:p-8">
      <div className="flex gap-2" aria-hidden="true">
        {round.map((item, i) => <span key={item.find} className={`h-1.5 flex-1 rounded-full ${i < answers.length ? 'bg-primary' : i === index ? 'bg-primary/40' : 'bg-muted'}`} />)}
      </div>
      <div aria-live="polite">
        {review && <p className="mb-2 font-semibold text-primary">{t('Review missed questions', '错题重练')}</p>}
        <p className="text-sm font-medium text-muted-foreground">{index + 1} / {round.length} · {question.topic}</p>
        <h2 className="mt-3 text-xl font-semibold">{question.given}</h2>
        <p className="mt-2 text-lg">{question.find} = ?</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {question.choices.map((choice, i) => (
          <Button key={choice} variant={answers[index] === i ? 'default' : 'outline'}
            className="h-12 text-lg disabled:opacity-100" disabled={answered}
            onClick={() => {
              setAnswers([...answers, i]);
              window.dispatchEvent(new CustomEvent('o2i:precal-answer', { detail: i === question.correct }));
            }}>
            {choice}
          </Button>
        ))}
      </div>
      {answered && <div role="status" className="space-y-2 rounded-xl bg-muted p-4">
        <p className="font-semibold">{answers[index] === question.correct
          ? t('Correct!', '答对了！')
          : t('Correct answer', '正确答案') + ' · ' + question.choices[question.correct]}</p>
        <p>{question.explanation}</p>
        {last && <p className="font-semibold">{t('Final score', '本轮得分')} · {score} / {round.length}</p>}
      </div>}
      {answered && <div className="flex flex-wrap gap-3">
        {last && missed.length > 0 && <Button onClick={() => start(missed)}>
          {t('Review missed questions', '错题重练')} · {missed.length}
        </Button>}
        <Button variant={last && missed.length ? 'outline' : 'default'}
          onClick={() => last ? start(null) : setIndex(index + 1)}>
          {last ? t('Restart quiz', '重新练习') : t('Next problem', '下一题')}
        </Button>
      </div>}
    </section>
  );
}

