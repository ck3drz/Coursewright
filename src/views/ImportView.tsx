import { useMemo } from 'react';
import type { CourseBlueprint } from '../types';
import { createDemoCourse } from '../data/demo';
import { courseToJson } from '../lib/export';
import { ImportPanel } from '../components/ImportPanel';
import { PromptCard } from '../components/PromptCard';
import { ArrowLeftIcon } from '../components/Icons';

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

      <h1 className="mt-4 font-display text-4xl tracking-tight sm:text-5xl">Импорт курса</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
        Вставьте JSON, который вернула нейросеть. Это может быть полный курс или каркас без
        материалов — тогда уроки собираются по одному на странице урока. Мы проверим файл по схеме и
        соберём страницу. Файл никуда не отправляется — всё происходит в браузере.
      </p>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <ImportPanel demoJson={demoJson} onImport={onImport} />

        <div className="space-y-5">
          <PromptCard />

          <section className="rounded-2xl border border-line bg-surface p-5">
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
