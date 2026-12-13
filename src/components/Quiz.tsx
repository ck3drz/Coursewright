import { useId, useState } from 'react';
import type { Quiz as QuizData, QuizResult } from '../types';
import { CheckIcon, ArrowRightIcon } from './Icons';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inlineHtml(text: string): string {
  return escapeHtml(text)
    .replace(
      /`([^`]+)`/g,
      '<code class="rounded bg-paper px-1 py-0.5 font-mono text-[0.9em]">$1</code>',
    )
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold">$1</strong>');
}

interface QuizProps {
  quiz: QuizData;
  result?: QuizResult;
  onComplete: (result: { score: number; passed: boolean }) => void;
}

export function Quiz({ quiz, result, onComplete }: QuizProps) {
  const id = useId();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);

  const total = quiz.questions.length;
  const answered = Object.keys(answers).length;
  const allAnswered = answered === total;
  const passed = checked && score >= quiz.pass_score;
  const bestScore = Math.max(result?.bestScore ?? 0, checked ? score : 0);

  function check() {
    if (!allAnswered) return;
    const correct = quiz.questions.reduce(
      (sum, question, index) => sum + (answers[index] === question.correct ? 1 : 0),
      0,
    );
    const percent = Math.round((correct / total) * 100);
    setScore(percent);
    setChecked(true);
    onComplete({ score: percent, passed: percent >= quiz.pass_score });
  }

  function retry() {
    setAnswers({});
    setChecked(false);
    setScore(0);
  }

  return (
    <section className="mt-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Проверка знаний</p>
          <h2 className="mt-1 font-display text-xl leading-tight">Тест по уроку</h2>
          <p className="mt-1 text-xs text-muted">
            {total} {total === 1 ? 'вопрос' : total < 5 ? 'вопроса' : 'вопросов'} · порог{' '}
            {quiz.pass_score}%
          </p>
        </div>
        {result && result.attempts > 0 && (
          <span className="rounded-full border border-line bg-paper/70 px-2.5 py-1 text-[11px] text-muted">
            Лучший: {bestScore}%
          </span>
        )}
      </div>

      <div className="mt-5 space-y-6">
        {quiz.questions.map((question, questionIndex) => {
          const selected = answers[questionIndex];
          return (
            <fieldset key={`${id}-${questionIndex}`} className="min-w-0 border-t border-line pt-5 first:border-0 first:pt-0">
              <legend className="w-full text-sm font-medium leading-relaxed text-ink">
                <span className="mr-1.5 tabular-nums text-muted">{questionIndex + 1}.</span>
                <span dangerouslySetInnerHTML={{ __html: inlineHtml(question.prompt) }} />
              </legend>

              <div className="mt-3 space-y-2">
                {question.options.map((option, optionIndex) => {
                  const isSelected = selected === optionIndex;
                  const isCorrect = checked && optionIndex === question.correct;
                  const isWrong = checked && isSelected && optionIndex !== question.correct;

                  return (
                    <label
                      key={optionIndex}
                      className={[
                        'flex items-start gap-3 rounded-xl border px-3 py-2.5 text-sm transition',
                        isCorrect
                          ? 'border-accent/50 bg-accent-soft/70'
                          : isWrong
                            ? 'border-danger/50 bg-danger/5'
                            : isSelected
                              ? 'border-accent/40 bg-accent-soft/35'
                              : 'border-line bg-paper/40 hover:border-accent/30',
                        checked ? 'cursor-default' : 'cursor-pointer',
                      ].join(' ')}
                    >
                      <input
                        type="radio"
                        name={`${id}-${questionIndex}`}
                        checked={isSelected}
                        disabled={checked}
                        onChange={() =>
                          setAnswers((prev) => ({ ...prev, [questionIndex]: optionIndex }))
                        }
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-accent)]"
                      />
                      <span className="min-w-0 flex-1 leading-relaxed">{option}</span>
                      {isCorrect && <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />}
                    </label>
                  );
                })}
              </div>

              {checked && question.explanation && (
                <p
                  className="mt-2.5 rounded-lg bg-paper/70 px-3 py-2 text-xs leading-relaxed text-muted"
                  dangerouslySetInnerHTML={{ __html: inlineHtml(question.explanation) }}
                />
              )}
            </fieldset>
          );
        })}
      </div>

      <div className="mt-5 border-t border-line pt-4">
        {!checked ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-muted">
              Отвечено {answered} из {total}
            </span>
            <button
              type="button"
              onClick={check}
              disabled={!allAnswered}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
            >
              Проверить
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div
            className={[
              'flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3',
              passed ? 'bg-accent-soft/70 text-accent' : 'bg-danger/5 text-danger',
            ].join(' ')}
          >
            <div>
              <p className="text-sm font-medium">
                {passed ? 'Тест пройден' : 'Пока не хватает баллов'}
              </p>
              <p className="mt-0.5 text-xs opacity-80">
                {score}% · порог {quiz.pass_score}% · попыток: {result?.attempts ?? 1}
              </p>
            </div>
            <button
              type="button"
              onClick={retry}
              className="rounded-full border border-current px-3.5 py-1.5 text-xs font-medium transition hover:bg-surface/60"
            >
              Пройти заново
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
