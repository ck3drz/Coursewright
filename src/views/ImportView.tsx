import { useMemo } from 'react';
import type { CourseBlueprint } from '../types';
import { createDemoCourse } from '../data/demo';
import { courseToJson } from '../lib/export';
import { ImportPanel } from '../components/ImportPanel';
import { PromptCard } from '../components/PromptCard';
import { ArrowLeftIcon, ArrowRightIcon, SparkIcon } from '../components/Icons';

export function ImportView({ onImport }: { onImport: (course: CourseBlueprint) => void }) {
  const demoJson = useMemo(() => courseToJson(createDemoCourse()), []);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <a
        href="#/"
        className="inline-flex items-center gap-1.5 text-xs text-muted transition hover:text-ink"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" />
        Все курсы
      </a>

      <a
        href="#/ai"
        className="mt-5 flex items-center justify-between gap-3 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-on-accent transition hover:bg-accent-strong"
      >
        Сгенерировать курс с AI
        <ArrowRightIcon className="h-4 w-4" />
      </a>

      <h1 className="mt-4 font-display text-4xl tracking-tight sm:text-5xl">Импорт курса</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
        Вставьте JSON, который вернула нейросеть. Это может быть полный курс или каркас без
        материалов — тогда уроки собираются по одному на странице урока. Мы проверим файл по схеме и
        соберём страницу. Файл никуда не отправляется — всё происходит в браузере.
      </p>

      <section
        aria-label="Как импортировать курс"
        className="mt-6 rounded-xl border border-line bg-surface p-4 sm:p-5"
      >
        <p className="text-[10px] text-muted">Как импортировать курс</p>
        <ol className="mt-3 grid gap-2.5 text-xs leading-relaxed text-muted sm:grid-cols-2 lg:grid-cols-4">
          <li className="flex items-start gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[10px] font-medium text-accent">
              1
            </span>
            <span>Скопируйте JSON курса из ответа нейросети или возьмите демо.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[10px] font-medium text-accent">
              2
            </span>
            <span>Вставьте JSON в поле ниже или загрузите файл.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[10px] font-medium text-accent">
              3
            </span>
            <span>Дождитесь статуса «Валиден» — ошибки покажутся рядом с полем.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[10px] font-medium text-accent">
              4
            </span>
            <span>Нажмите «Импортировать курс» и откройте первый урок.</span>
          </li>
        </ol>
      </section>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <ImportPanel demoJson={demoJson} onImport={onImport} />

        <div className="space-y-5">
          <section className="rounded-xl border border-accent/30 bg-accent-soft/30 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] text-accent">
                  Новый эксперимент
                </p>
                <h2 className="mt-1 font-display text-xl">Сгенерировать с помощью AI</h2>
              </div>
              <SparkIcon className="h-5 w-5 shrink-0 text-accent" />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Свой ключ OpenRouter, OpenAI, Gemini, Anthropic или другого OpenAI-совместимого
              сервиса: каркас и материалы уроков по одному запросу. Это сетевой режим: тема и
              структура курса уходят выбранному провайдеру, а ключ хранится только в браузере.
            </p>
            <a
              href="#/ai"
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              Открыть AI-режим
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </a>
          </section>

          <PromptCard />

          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="font-display text-lg">Если файл не проходит</h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted">
              <li>
                <strong className="font-medium text-ink">Пояснения вокруг JSON.</strong> Мы отрежем
                текст до первой {'{'} и после последней {'}'}, но лучше просить модель вернуть только
                файл.
              </li>
              <li>
                <strong className="font-medium text-ink">Версия схемы.</strong> Поле{' '}
                <code className="rounded bg-paper px-1 py-0.5">schema</code> должно быть равно{' '}
                <code className="rounded bg-paper px-1 py-0.5">course-blueprint/v1</code>.
              </li>
              <li>
                <strong className="font-medium text-ink">Тип урока.</strong> Допустимы reading, video,
                exercise, quiz, project, resource.
              </li>
              <li>
                <strong className="font-medium text-ink">Ссылки.</strong> Только http(s) — иначе
                платформа не сможет открыть материал.
              </li>
            </ul>
            <a
              href="#/format"
              className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              Полное описание формата →
            </a>
          </section>
        </div>
      </div>
    </div>
  );
}
