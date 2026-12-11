import { useRef, useState } from 'react';
import type { CourseBlueprint } from '../types';
import {
  AiGenerationError,
  applyLessonPatchToBlueprint,
  flattenBlueprintLessons,
  generateLesson,
  generateSkeleton,
  type BlueprintLesson,
} from '../lib/aiGeneration';
import { loadAiSettings, saveAiSettings, type AiSettings } from '../lib/aiSettings';
import {
  FREE_MODEL_SUGGESTIONS,
  OpenRouterError,
  openRouterChat,
  type ChatFn,
} from '../lib/openrouter';
import { formatMinutes } from '../lib/plan';
import { TYPE_LABEL } from '../lib/lessonTypes';
import { plural } from '../lib/text';
import type { ValidationIssue } from '../lib/validate';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  SparkIcon,
  WarningIcon,
} from '../components/Icons';

interface AiGenerateViewProps {
  onImport: (course: CourseBlueprint) => void;
}

type BusyState = 'skeleton' | 'lessons' | 'lesson' | null;

interface Progress {
  done: number;
  total: number;
  current: string;
}

interface LessonFailure {
  title: string;
  message: string;
}

const EMPTY_PROGRESS: Progress = { done: 0, total: 0, current: '' };

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function lessonCount(blueprint: CourseBlueprint): number {
  return blueprint.modules.reduce((sum, module) => sum + module.lessons.length, 0);
}

function minutesCount(blueprint: CourseBlueprint): number {
  return blueprint.modules.reduce(
    (sum, module) =>
      sum + module.lessons.reduce((acc, lesson) => acc + lesson.estimated_minutes, 0),
    0,
  );
}

function errorHint(error: OpenRouterError): string {
  const provider = error.provider ? ` (${error.provider})` : '';
  if (error.status === 401) return 'Ключ не принят. Проверьте его в OpenRouter.';
  if (error.status === 402) return 'На аккаунте OpenRouter закончились средства.';
  if (error.status === 429) {
    const wait = error.retryAfter
      ? `Повторите примерно через ${error.retryAfter} с.`
      : 'Подождите 1–5 минут.';
    return `Лимит запросов${provider}. ${wait} Можно выбрать другую бесплатную модель.`;
  }
  if (error.status === 404) return 'Модель не найдена. Проверьте её ID в каталоге OpenRouter.';
  if (error.status === 0 || error.status === 200) return '';
  return `OpenRouter вернул ошибку ${error.status}${provider}.`;
}

function describeError(error: unknown): { message: string; issues: ValidationIssue[] } {
  if (error instanceof AiGenerationError) {
    return { message: error.message, issues: error.issues };
  }
  if (error instanceof OpenRouterError) {
    const detail = error.status === 429 ? '' : error.message;
    return { message: `${errorHint(error)} ${detail}`.trim(), issues: [] };
  }
  if (error instanceof Error && error.name === 'AbortError') {
    return { message: 'Генерация остановлена.', issues: [] };
  }
  return {
    message: error instanceof Error ? error.message : 'Неизвестная ошибка генерации.',
    issues: [],
  };
}

export function AiGenerateView({ onImport }: AiGenerateViewProps) {
  const [settings, setSettings] = useState<AiSettings>(() => loadAiSettings());
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState('Новичок без опыта');
  const [duration, setDuration] = useState('4 недели');
  const [hoursPerWeek, setHoursPerWeek] = useState('2–3 часа');

  const [blueprint, setBlueprint] = useState<CourseBlueprint | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [failures, setFailures] = useState<LessonFailure[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState<BusyState>(null);
  const [progress, setProgress] = useState<Progress>(EMPTY_PROGRESS);
  const abortRef = useRef<AbortController | null>(null);

  const isBusy = busy !== null;
  const chat: ChatFn = (options) => openRouterChat(settings.apiKey, options);

  function abortGeneration() {
    abortRef.current?.abort();
  }

  function handleRememberChange(checked: boolean) {
    const next = { ...settings, remember: checked };
    setSettings(next);
    saveAiSettings(next);
  }

  function retryNotice({ delayMs, error }: { delayMs: number; error: OpenRouterError }) {
    const seconds = Math.ceil(delayMs / 1000);
    const reason =
      error.status === 200
        ? 'Модель вернула пустой ответ.'
        : 'Модель ограничила запросы.';
    setMessage(seconds > 0 ? `${reason} Повторяю через ${seconds} с…` : `${reason} Повторяю…`);
  }

  async function handleSkeleton() {
    if (isBusy) return;
    if (!topic.trim()) {
      setMessage('Укажите тему курса.');
      return;
    }
    if (!settings.apiKey.trim()) {
      setMessage('Введите API-ключ OpenRouter.');
      return;
    }
    if (!settings.model.trim()) {
      setMessage('Укажите ID модели OpenRouter.');
      return;
    }

    saveAiSettings(settings);
    setBlueprint(null);
    setWarnings([]);
    setIssues([]);
    setFailures([]);
    setProgress(EMPTY_PROGRESS);
    setMessage('');
    setBusy('skeleton');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await generateSkeleton(
        chat,
        { topic, audience, duration, hoursPerWeek },
        { model: settings.model, signal: controller.signal, onRetry: retryNotice },
      );
      setBlueprint(result.blueprint);
      setWarnings(result.warnings);
      setProgress({ done: 0, total: lessonCount(result.blueprint), current: '' });
      setMessage(
        `Каркас готов: ${result.blueprint.modules.length} ${plural(result.blueprint.modules.length, ['модуль', 'модуля', 'модулей'])} · ${lessonCount(result.blueprint)} ${plural(lessonCount(result.blueprint), ['урок', 'урока', 'уроков'])}. Теперь можно заполнить материалы.`,
      );
    } catch (error) {
      if (controller.signal.aborted) {
        setMessage('Генерация остановлена.');
      } else {
        const info = describeError(error);
        setMessage(info.message);
        setIssues(info.issues);
      }
    } finally {
      setBusy(null);
      abortRef.current = null;
    }
  }

  async function handleGenerateAll() {
    if (!blueprint || isBusy) return;

    const pending = flattenBlueprintLessons(blueprint).filter(
      (item) => !item.lesson.content.trim(),
    );
    if (pending.length === 0) {
      setMessage('Все уроки уже с материалами. Можно перегенерировать отдельный урок.');
      return;
    }

    setIssues([]);
    setFailures([]);
    setMessage('');
    setProgress({ done: 0, total: pending.length, current: '' });
    setBusy('lessons');

    const controller = new AbortController();
    abortRef.current = controller;

    let current = blueprint;
    let completed = 0;
    let failed = 0;
    let fatalError: string | null = null;

    try {
      for (let index = 0; index < pending.length; index += 1) {
        if (controller.signal.aborted) break;
        const item = pending[index];
        setProgress({ done: completed, total: pending.length, current: item.lesson.title });

        try {
          const result = await generateLesson(
            chat,
            current,
            item.moduleIndex,
            item.lessonIndex,
            { model: settings.model, signal: controller.signal, onRetry: retryNotice },
          );
          current = applyLessonPatchToBlueprint(
            current,
            item.moduleIndex,
            item.lessonIndex,
            result.patch,
          );
          setBlueprint(current);
          completed += 1;
        } catch (error) {
          if (controller.signal.aborted) break;
          failed += 1;
          const info = describeError(error);
          setFailures((prev) => [
            ...prev,
            {
              title: `${item.moduleTitle}: ${item.lesson.title}`,
              message: info.message,
            },
          ]);
          if (
            error instanceof OpenRouterError &&
            (error.status === 401 ||
              error.status === 402 ||
              error.status === 404 ||
              error.status === 429)
          ) {
            fatalError = info.message;
            break;
          }
        }

        setProgress({
          done: completed,
          total: pending.length,
          current: item.lesson.title,
        });

        if (index < pending.length - 1) await delay(400);
      }

      if (controller.signal.aborted) {
        setMessage(
          `Генерация остановлена. Готово ${completed} из ${pending.length} уроков — результат остался в черновике.`,
        );
      } else if (fatalError) {
        setMessage(
          `Генерация остановлена: ${fatalError} Готово ${completed} из ${pending.length} уроков.`,
        );
      } else if (failed > 0) {
        setMessage(
          `Готово ${completed} из ${pending.length} уроков. ${failed} не удалось — их можно повторить по одному.`,
        );
      } else {
        setMessage('Все материалы готовы. Проверьте курс и импортируйте его.');
      }
    } finally {
      setBusy(null);
      abortRef.current = null;
    }
  }

  async function handleOneLesson(item: BlueprintLesson) {
    if (!blueprint || isBusy) return;

    const failureTitle = `${item.moduleTitle}: ${item.lesson.title}`;
    setIssues([]);
    setMessage('');
    setFailures((prev) => prev.filter((failure) => failure.title !== failureTitle));
    setProgress({ done: 0, total: 1, current: item.lesson.title });
    setBusy('lesson');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await generateLesson(
        chat,
        blueprint,
        item.moduleIndex,
        item.lessonIndex,
        { model: settings.model, signal: controller.signal, onRetry: retryNotice },
      );
      const next = applyLessonPatchToBlueprint(
        blueprint,
        item.moduleIndex,
        item.lessonIndex,
        result.patch,
      );
      setBlueprint(next);
      setMessage(
        result.warnings.length > 0
          ? `Урок обновлён. ${result.warnings.join(' ')}`
          : 'Урок обновлён.',
      );
    } catch (error) {
      if (controller.signal.aborted) {
        setMessage('Генерация остановлена.');
      } else {
        const info = describeError(error);
        setMessage(info.message);
        setIssues(info.issues);
      }
    } finally {
      setBusy(null);
      abortRef.current = null;
    }
  }

  function resetDraft() {
    if (isBusy) return;
    setBlueprint(null);
    setWarnings([]);
    setIssues([]);
    setFailures([]);
    setMessage('');
    setProgress(EMPTY_PROGRESS);
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <a
        href="#/"
        className="inline-flex items-center gap-1.5 text-xs text-muted transition hover:text-ink"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" />
        Все курсы
      </a>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-clay" />
            Экспериментальный режим
          </p>
          <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">
            Курс через OpenRouter
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
            Ключ OpenRouter хранится только в вашем браузере. Сначала модель соберёт каркас, затем
            материалы уроков — по одному запросу. Ручной импорт JSON остаётся на странице{' '}
            <a href="#/import" className="font-medium text-accent hover:underline">
              «Импорт»
            </a>
            .
          </p>
        </div>
        <a
          href="https://openrouter.ai/models?max_price=0"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted transition hover:border-accent/40 hover:text-ink"
        >
          Бесплатные модели
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl">Подключение</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Создайте ключ в OpenRouter и вставьте его сюда. Ключ нужен только для запросов к
                  модели.
                </p>
              </div>
              <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-accent">
                BYOK
              </span>
            </div>

            <label className="mt-4 block">
              <span className="text-[11px] uppercase tracking-[0.16em] text-muted">
                API-ключ OpenRouter
              </span>
              <input
                type="password"
                value={settings.apiKey}
                onChange={(event) =>
                  setSettings((prev) => ({ ...prev, apiKey: event.target.value }))
                }
                onBlur={(event) =>
                  saveAiSettings({ ...settings, apiKey: event.currentTarget.value })
                }
                placeholder="sk-or-v1-..."
                autoComplete="off"
                disabled={isBusy}
                className="mt-1.5 w-full rounded-xl border border-line bg-paper/60 px-3 py-2 font-mono text-xs text-ink placeholder:text-muted/60 focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15 disabled:opacity-60"
              />
            </label>
            <a
              href="https://openrouter.ai/keys"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex text-[11px] text-accent hover:underline"
            >
              Получить ключ в OpenRouter →
            </a>

            <label className="mt-3 block">
              <span className="text-[11px] uppercase tracking-[0.16em] text-muted">
                Модель
              </span>
              <input
                type="text"
                list="openrouter-models"
                value={settings.model}
                onChange={(event) =>
                  setSettings((prev) => ({ ...prev, model: event.target.value }))
                }
                onBlur={(event) =>
                  saveAiSettings({ ...settings, model: event.currentTarget.value })
                }
                disabled={isBusy}
                className="mt-1.5 w-full rounded-xl border border-line bg-paper/60 px-3 py-2 font-mono text-xs text-ink placeholder:text-muted/60 focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15 disabled:opacity-60"
              />
              <datalist id="openrouter-models">
                {FREE_MODEL_SUGGESTIONS.map((model) => (
                  <option key={model} value={model} />
                ))}
              </datalist>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                По умолчанию — google/gemma-4-31b-it:free. ID бесплатных моделей меняются, а
                «Provider returned error» или пустой ответ означают лимит провайдера: подождите
                или выберите другую модель.
              </p>
            </label>

            <label className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted">
              <input
                type="checkbox"
                checked={settings.remember}
                onChange={(event) => handleRememberChange(event.target.checked)}
                disabled={isBusy}
                className="mt-0.5 h-3.5 w-3.5 accent-[var(--color-accent)]"
              />
              Запомнить ключ в этом браузере. Без галочки он живёт только до перезагрузки страницы.
            </label>

            <p className="mt-3 flex items-start gap-2 rounded-xl border border-gold/30 bg-gold/5 px-3 py-2 text-[11px] leading-relaxed text-muted">
              <WarningIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-clay" />
              Запросы идут напрямую в OpenRouter. Тема курса и структура отправляются третьей
              стороне. Не отправляйте личные заметки и прогресс.
            </p>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="font-display text-xl">Что за курс</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Чем конкретнее тема, тем лучше каркас. Остальные поля можно оставить по умолчанию.
            </p>

            <label className="mt-4 block">
              <span className="text-[11px] uppercase tracking-[0.16em] text-muted">Тема</span>
              <textarea
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                rows={3}
                disabled={isBusy}
                placeholder="Например: Python для анализа данных с нуля"
                className="mt-1.5 w-full resize-y rounded-xl border border-line bg-paper/60 px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted/60 focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15 disabled:opacity-60"
              />
            </label>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[11px] uppercase tracking-[0.16em] text-muted">
                  Аудитория
                </span>
                <input
                  type="text"
                  value={audience}
                  onChange={(event) => setAudience(event.target.value)}
                  disabled={isBusy}
                  className="mt-1.5 w-full rounded-xl border border-line bg-paper/60 px-3 py-2 text-sm text-ink focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15 disabled:opacity-60"
                />
              </label>
              <label className="block">
                <span className="text-[11px] uppercase tracking-[0.16em] text-muted">Срок</span>
                <input
                  type="text"
                  value={duration}
                  onChange={(event) => setDuration(event.target.value)}
                  disabled={isBusy}
                  className="mt-1.5 w-full rounded-xl border border-line bg-paper/60 px-3 py-2 text-sm text-ink focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15 disabled:opacity-60"
                />
              </label>
            </div>

            <label className="mt-3 block">
              <span className="text-[11px] uppercase tracking-[0.16em] text-muted">
                Сколько времени в неделю
              </span>
              <input
                type="text"
                value={hoursPerWeek}
                onChange={(event) => setHoursPerWeek(event.target.value)}
                disabled={isBusy}
                className="mt-1.5 w-full rounded-xl border border-line bg-paper/60 px-3 py-2 text-sm text-ink focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15 disabled:opacity-60"
              />
            </label>

            <button
              type="button"
              onClick={() => void handleSkeleton()}
              disabled={isBusy || !topic.trim() || !settings.apiKey.trim()}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-white transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
            >
              {busy === 'skeleton' ? (
                'Собираю каркас…'
              ) : (
                <>
                  <SparkIcon className="h-4 w-4" />
                  Сгенерировать каркас
                </>
              )}
            </button>

            {isBusy && (
              <button
                type="button"
                onClick={abortGeneration}
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-line px-4 py-2 text-xs font-medium text-muted transition hover:border-clay/40 hover:text-clay"
              >
                <CloseIcon className="h-3.5 w-3.5" />
                Остановить генерацию
              </button>
            )}
          </section>
        </div>

        <div className="space-y-5">
          {!blueprint && (
            <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <h2 className="font-display text-xl">Как это работает</h2>
              <ol className="mt-4 space-y-4 text-sm leading-relaxed text-muted">
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[11px] font-medium text-accent">
                    1
                  </span>
                  <span>
                    Модель возвращает каркас: модули, уроки, типы и длительности. Coursewright
                    проверяет его тем же валидатором, что и ручной импорт.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[11px] font-medium text-accent">
                    2
                  </span>
                  <span>
                    Материалы генерируются по одному уроку. Если модель ошиблась, запрос повторяется
                    с текстом ошибок валидатора.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[11px] font-medium text-accent">
                    3
                  </span>
                  <span>
                    Готовый черновик импортируется как обычный курс. Дальше работают прогресс,
                    заметки, тесты и календарь.
                  </span>
                </li>
              </ol>
              <p className="mt-4 rounded-xl border border-line bg-paper/60 px-3 py-2 text-[11px] leading-relaxed text-muted">
                Совет: для бесплатных моделей начните с каркаса и 3–5 уроков. Полный курс можно
                дособрать позже — готовые уроки останутся в черновике, пока страница открыта.
              </p>
            </section>
          )}

          {message && (
            <div
              className={[
                'rounded-xl border px-3 py-2 text-xs leading-relaxed',
                issues.length > 0 || failures.length > 0
                  ? 'border-clay/25 bg-clay/5 text-clay'
                  : 'border-accent/25 bg-accent-soft/40 text-accent',
              ].join(' ')}
            >
              {message}
            </div>
          )}

          {issues.length > 0 && (
            <div className="rounded-xl border border-clay/25 bg-clay/5 p-4">
              <p className="flex items-center gap-2 text-sm font-medium text-clay">
                <WarningIcon className="h-4 w-4" />
                Ответ модели не прошёл проверку
              </p>
              <ul className="mt-2 space-y-1.5">
                {issues.slice(0, 8).map((issue, index) => (
                  <li
                    key={`${issue.path}-${index}`}
                    className="text-xs leading-relaxed text-ink/80"
                  >
                    {issue.path && (
                      <code className="mr-1.5 rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] text-clay">
                        {issue.path}
                      </code>
                    )}
                    {issue.message}
                  </li>
                ))}
              </ul>
              {issues.length > 8 && (
                <p className="mt-2 text-[11px] text-muted">И ещё {issues.length - 8}…</p>
              )}
            </div>
          )}

          {blueprint && (
            <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Черновик</p>
                  <h2 className="mt-1 font-display text-2xl leading-tight">{blueprint.title}</h2>
                  {blueprint.goal && (
                    <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">
                      {blueprint.goal}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={resetDraft}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs text-muted transition hover:border-clay/40 hover:text-clay disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                  Сбросить
                </button>
              </div>

              <p className="mt-3 text-xs text-muted">
                {blueprint.modules.length}{' '}
                {plural(blueprint.modules.length, ['модуль', 'модуля', 'модулей'])} ·{' '}
                {lessonCount(blueprint)} {plural(lessonCount(blueprint), ['урок', 'урока', 'уроков'])}{' '}
                · {formatMinutes(minutesCount(blueprint))}
              </p>

              {warnings.length > 0 && (
                <ul className="mt-3 space-y-1">
                  {warnings.map((warning) => (
                    <li key={warning} className="text-[11px] leading-relaxed text-clay">
                      {warning}
                    </li>
                  ))}
                </ul>
              )}

              {busy === 'lessons' && progress.total > 0 && (
                <div className="mt-4">
                  <div className="flex items-center justify-between gap-3 text-[11px] text-muted">
                    <span>Материалы уроков</span>
                    <span className="tabular-nums">
                      {progress.done} из {progress.total}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full bg-accent transition-[width]"
                      style={{
                        width: `${progress.total ? Math.round((progress.done / progress.total) * 100) : 0}%`,
                      }}
                    />
                  </div>
                  {progress.current && (
                    <p className="mt-1 truncate text-[11px] text-muted">
                      Сейчас: {progress.current}
                    </p>
                  )}
                </div>
              )}

              <div className="mt-4 max-h-[28rem] space-y-4 overflow-auto pr-1">
                {blueprint.modules.map((module, moduleIndex) => (
                  <div key={`${moduleIndex}-${module.title}`}>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-muted">
                      Модуль {moduleIndex + 1}
                    </p>
                    <h3 className="mt-0.5 font-display text-lg leading-snug">{module.title}</h3>
                    <ul className="mt-2 space-y-1.5">
                      {module.lessons.map((lesson, lessonIndex) => {
                        const hasContent = Boolean(lesson.content.trim());
                        return (
                          <li
                            key={`${moduleIndex}-${lessonIndex}`}
                            className="flex items-center gap-2 rounded-xl border border-line/80 bg-paper/40 px-2.5 py-2"
                          >
                            <span
                              className={[
                                'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-medium',
                                hasContent
                                  ? 'bg-accent-soft text-accent'
                                  : 'bg-surface text-muted',
                              ].join(' ')}
                            >
                              {hasContent ? (
                                <CheckIcon className="h-3 w-3" />
                              ) : (
                                lessonIndex + 1
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-medium text-ink">{lesson.title}</p>
                              <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted">
                                <span>{TYPE_LABEL[lesson.type]}</span>
                                <span>·</span>
                                <span className="inline-flex items-center gap-0.5">
                                  <ClockIcon className="h-3 w-3" />
                                  {formatMinutes(lesson.estimated_minutes)}
                                </span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void handleOneLesson({
                                  moduleIndex,
                                  lessonIndex,
                                  moduleTitle: module.title,
                                  lesson,
                                })
                              }
                              disabled={isBusy}
                              className="shrink-0 rounded-full border border-line bg-surface px-2.5 py-1 text-[10px] font-medium text-muted transition hover:border-accent/40 hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {hasContent ? 'Обновить' : 'Собрать'}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>

              {failures.length > 0 && (
                <div className="mt-4 rounded-xl border border-clay/25 bg-clay/5 p-3">
                  <p className="text-xs font-medium text-clay">Не удалось собрать</p>
                  <ul className="mt-1.5 space-y-1">
                    {failures.map((failure, index) => (
                      <li
                        key={`${failure.title}-${index}`}
                        className="text-[11px] leading-relaxed text-ink/80"
                      >
                        <span className="font-medium">{failure.title}</span>: {failure.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => void handleGenerateAll()}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-medium text-white transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
                >
                  <SparkIcon className="h-3.5 w-3.5" />
                  {busy === 'lessons' ? 'Генерирую…' : 'Заполнить пустые уроки'}
                </button>
                <button
                  type="button"
                  onClick={() => onImport(blueprint)}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-4 py-2 text-xs font-medium text-accent transition hover:bg-accent-soft/70 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Импортировать курс
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </button>
                <span className="text-[11px] text-muted">
                  Материалы можно дособрать уже внутри курса.
                </span>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
