import { useState } from 'react';
import {
  CHECKLIST_LABELS,
  checklistProgress,
  checklistSteps,
  type OnboardingState,
} from '../lib/onboarding';
import { CheckIcon, ChevronDownIcon } from './Icons';

export function OnboardingChecklist({
  state,
  onSkip,
  firstLessonHref,
}: {
  state: OnboardingState;
  onSkip: () => void;
  firstLessonHref?: string;
}) {
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1024,
  );
  const progress = checklistProgress(state);
  const steps = checklistSteps(state.path);

  return (
    <section
      aria-label="Чеклист обучения"
      className="rounded-xl border border-accent/25 bg-accent-soft/25"
    >
      <div className="flex items-center gap-1 px-3 py-1.5 sm:gap-2 sm:px-4">
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          aria-expanded={!collapsed}
          className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        >
          <span className="min-w-0 truncate text-xs font-medium leading-snug text-ink sm:text-sm">
            Освоение поинтера · {progress.done} из {progress.total}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-muted">
            <span className="hidden sm:inline">{collapsed ? 'Развернуть' : 'Свернуть'}</span>
            <ChevronDownIcon
              className={`h-3.5 w-3.5 transition-transform ${collapsed ? '' : 'rotate-180'}`}
            />
          </span>
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-1.5 text-[11px] text-muted underline decoration-line underline-offset-4 transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:px-2 sm:text-xs"
        >
          <span className="sm:hidden">Пропустить</span>
          <span className="hidden sm:inline">Пропустить обучение</span>
        </button>
      </div>

      {!collapsed && (
        <div className="border-t border-accent/15 px-3 pb-4 pt-3 sm:px-4">
          <ul className="space-y-2" aria-label="Шаги обучения">
            {steps.map((step) => {
              const done = state.steps[step];
              return (
                <li
                  key={step}
                  className="flex items-start gap-2.5 text-sm leading-snug"
                >
                  <span
                    className={[
                      'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                      done
                        ? 'border-accent bg-accent text-on-accent'
                        : 'border-line bg-surface text-transparent',
                    ].join(' ')}
                    aria-hidden="true"
                  >
                    <CheckIcon className="h-3 w-3" />
                  </span>
                  <span className={`min-w-0 flex-1 ${done ? 'text-muted' : 'text-ink'}`}>
                    {CHECKLIST_LABELS[step]}
                    {step === 'inspect-sync' && !done && (
                      <span className="mt-0.5 block text-[10px] leading-relaxed text-muted">
                        Нажмите на значок облака в шапке.
                      </span>
                    )}
                  </span>
                  <span
                    className={`shrink-0 text-[10px] ${done ? 'text-accent' : 'text-muted'}`}
                  >
                    {done ? 'Завершено' : 'Ожидает'}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            {firstLessonHref && !state.steps['open-first-lesson'] ? (
              <a
                href={firstLessonHref}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-on-accent transition hover:bg-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
              >
                Перейти к первому уроку
              </a>
            ) : (
              <span />
            )}
            <a
              href="#/help"
              className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs text-muted underline decoration-line underline-offset-4 transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            >
              Чеклист и помощь
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
