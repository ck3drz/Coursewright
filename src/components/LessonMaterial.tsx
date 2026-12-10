import { useState } from 'react';
import type { ReactNode } from 'react';
import type { CourseBlueprint } from '../types';
import type { ValidationIssue } from '../lib/validate';
import { buildLessonPrompt, parseLessonMaterial, type LessonPatch } from '../lib/lessonMaterial';
import { CopyButton } from './CopyButton';
import { CheckIcon, CloseIcon, PencilIcon, PlusIcon } from './Icons';

interface LessonMaterialProps {
  course: CourseBlueprint;
  moduleIndex: number;
  lessonIndex: number;
  hasContent: boolean;
  onApply: (patch: LessonPatch) => void;
}

function StepNumber({ children }: { children: ReactNode }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[11px] font-medium tabular-nums text-accent">
      {children}
    </span>
  );
}

export function LessonMaterial({
  course,
  moduleIndex,
  lessonIndex,
  hasContent,
  onApply,
}: LessonMaterialProps) {
  const [open, setOpen] = useState(!hasContent);
  const [text, setText] = useState('');
  const [issues, setIssues] = useState<ValidationIssue[] | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [applied, setApplied] = useState(false);

  const prompt = buildLessonPrompt(course, moduleIndex, lessonIndex);

  function apply() {
    const result = parseLessonMaterial(text);
    if (!result.ok) {
      setIssues(result.issues);
      setWarnings([]);
      return;
    }

    setIssues(null);
    setWarnings(result.warnings);
    setApplied(true);
    setText('');
    onApply(result.patch);
    if (result.warnings.length === 0) setOpen(false);
  }

  if (hasContent && !open) {
    return (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-muted">
          Материал можно заменить: промпт соберёт урок заново по тому же плану.
        </p>
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setApplied(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-muted transition hover:border-accent/40 hover:text-ink"
        >
          <PencilIcon className="h-3.5 w-3.5" />
          Перегенерировать материал
        </button>
      </div>
    );
  }

  return (
    <section
      className={[
        'mt-4 rounded-2xl border p-5',
        hasContent ? 'border-line bg-surface' : 'border-accent/25 bg-accent-soft/25',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-muted">
            {hasContent ? 'Материал урока' : 'Материала пока нет'}
          </p>
          <h2 className="mt-1 font-display text-xl leading-tight">
            {hasContent ? 'Перегенерировать урок' : 'Соберите урок за два шага'}
          </h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">
            Промпт просит у модели только один урок — это дешевле, чем генерировать весь курс, и
            подходит для бесплатных лимитов.
          </p>
        </div>

        {hasContent && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Свернуть генератор"
            className="rounded-full p-1.5 text-muted transition hover:bg-paper hover:text-ink"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-5 space-y-5">
        <div className="flex gap-3">
          <StepNumber>1</StepNumber>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Скопируйте промпт урока</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              Вставьте его в любую нейросеть — даже в бесплатную версию.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <CopyButton text={prompt} label="Скопировать промпт урока" />
              <details className="text-xs text-muted">
                <summary className="cursor-pointer select-none hover:text-ink">
                  Посмотреть промпт
                </summary>
                <pre className="mt-2 max-h-56 overflow-auto rounded-lg border border-line bg-paper/70 p-3 font-mono text-[10px] leading-relaxed whitespace-pre-wrap text-ink/80">
                  {prompt}
                </pre>
              </details>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <StepNumber>2</StepNumber>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Вставьте ответ нейросети</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              Подойдёт JSON урока или просто Markdown — разберём оба варианта.
            </p>
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={6}
              spellCheck={false}
              placeholder={'{\n  "title": "…",\n  "content": "## …"\n}\n\nили просто текст урока в Markdown'}
              className="mt-2 w-full resize-y rounded-xl border border-line bg-paper/60 p-3 font-mono text-[11px] leading-relaxed text-ink placeholder:text-muted/60 focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15"
            />
          </div>
        </div>
      </div>

      {issues && issues.length > 0 && (
        <div className="mt-4 rounded-xl border border-clay/25 bg-clay/5 p-3">
          <p className="text-xs font-medium text-clay">Не получилось разобрать ответ</p>
          <ul className="mt-1.5 space-y-1">
            {issues.slice(0, 6).map((issue, index) => (
              <li key={`${issue.path}-${index}`} className="text-[11px] leading-relaxed text-ink/80">
                {issue.path && (
                  <code className="mr-1.5 rounded bg-surface px-1 py-0.5 font-mono text-[10px] text-clay">
                    {issue.path}
                  </code>
                )}
                {issue.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {applied && warnings.length > 0 && (
        <div className="mt-4 rounded-xl border border-gold/30 bg-gold/5 p-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-ink">
            <CheckIcon className="h-3.5 w-3.5 text-accent" />
            Материал применён
          </p>
          <ul className="mt-1 space-y-1">
            {warnings.map((warning) => (
              <li key={warning} className="text-[11px] leading-relaxed text-muted">
                {warning}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-muted">Материал заменит содержание и материалы урока.</p>
        <button
          type="button"
          onClick={apply}
          disabled={!text.trim()}
          className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-medium text-white transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
        >
          <PlusIcon className="h-3.5 w-3.5" />
          Применить материал
        </button>
      </div>
    </section>
  );
}
