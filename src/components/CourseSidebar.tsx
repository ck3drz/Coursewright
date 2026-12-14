import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Course, CourseProgress } from '../types';
import { isDone, lessonKey, moduleStats } from '../lib/plan';
import { lessonHref } from '../lib/routes';
import { TYPE_LABEL, TYPE_TINT } from '../lib/lessonTypes';
import { Logo } from './Logo';
import { BookIcon, CheckIcon, CodeIcon, PlusIcon, SparkIcon } from './Icons';

interface CourseSidebarProps {
  courseTitle: string;
  course?: Course;
  progress?: CourseProgress;
  current?: { moduleIndex: number; lessonIndex: number };
}

function CourseOutline({
  course,
  progress,
  current,
}: {
  course: Course;
  progress?: CourseProgress;
  current?: { moduleIndex: number; lessonIndex: number };
}) {
  const currentRef = useRef<HTMLAnchorElement | null>(null);
  const currentModule = current?.moduleIndex;
  const currentLesson = current?.lessonIndex;

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'nearest' });
  }, [currentModule, currentLesson]);

  return (
    <nav aria-label="Оглавление курса" className="mt-3">
      <ol className="space-y-5">
        {course.modules.map((module, moduleIndex) => {
          const stats = moduleStats(course, moduleIndex, progress);
          return (
            <li key={moduleIndex}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="min-w-0 font-medium text-ink">
                  <span className="mr-1.5 text-xs tabular-nums text-subtle">
                    {String(moduleIndex + 1).padStart(2, '0')}
                  </span>
                  {module.title}
                </span>
                <span className="shrink-0 text-xs tabular-nums text-subtle">
                  {stats.done}/{stats.total}
                </span>
              </div>
              <ol className="ml-2 mt-2 space-y-0.5 border-l border-line pl-3">
                {module.lessons.map((lesson, lessonIndex) => {
                  const done = isDone(progress, lessonKey(moduleIndex, lessonIndex));
                  const active = currentModule === moduleIndex && currentLesson === lessonIndex;
                  return (
                    <li key={lessonIndex}>
                      <a
                        ref={active ? currentRef : undefined}
                        href={lessonHref(course.id, moduleIndex, lessonIndex)}
                        aria-current={active ? 'step' : undefined}
                        className={[
                          'flex min-h-10 items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] leading-snug transition-shadow',
                          TYPE_TINT[lesson.type],
                          active ? 'font-medium text-ink ring-1 ring-accent' : done ? 'text-muted hover:ring-1 hover:ring-line' : 'text-ink hover:ring-1 hover:ring-line',
                        ].join(' ')}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            done ? 'border-accent bg-accent text-on-accent' : 'border-subtle'
                          }`}
                          aria-hidden="true"
                        >
                          {done && <CheckIcon className="h-2.5 w-2.5" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block">{lesson.title}</span>
                          <span className="block text-[11px] text-subtle">
                            {TYPE_LABEL[lesson.type]} · {lesson.estimated_minutes} мин
                          </span>
                        </span>
                        <span className="sr-only">{done ? 'выполнено' : 'не выполнено'}</span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function SideLink({
  href,
  active = false,
  children,
  icon,
}: {
  href: string;
  active?: boolean;
  children: ReactNode;
  icon: ReactNode;
}) {
  return (
    <a
      href={href}
      className={[
        'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors',
        active
          ? 'bg-accent-soft font-medium text-accent'
          : 'text-muted hover:bg-paper hover:text-ink',
      ].join(' ')}
    >
      <span className={active ? 'text-accent' : 'text-muted'}>{icon}</span>
      {children}
    </a>
  );
}

export function CourseSidebar({ courseTitle, course, progress, current }: CourseSidebarProps) {
  const [outlineOpen, setOutlineOpen] = useState(true);
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col overflow-y-auto border-r border-line bg-paper/95 px-5 py-6 lg:flex">
      <a href="#/" className="flex items-center gap-3" aria-label="Coursewright — на главную">
        <Logo className="h-8 w-8" />
        <span className="font-display text-[1.2rem] leading-none tracking-tight text-ink">
          Coursewright
        </span>
      </a>
      <p className="mt-2 text-[10px] text-muted">Личный курс</p>

      <nav className="mt-8 space-y-1" aria-label="Основная навигация">
        <SideLink href="#/" active icon={<BookIcon className="h-4 w-4" />}>
          Главная
        </SideLink>
        <SideLink href="#/format" icon={<CodeIcon className="h-4 w-4" />}>
          Формат
        </SideLink>
        <SideLink href="#/ai" icon={<SparkIcon className="h-4 w-4" />}>
          AI-режим
        </SideLink>
      </nav>

      <div className="mt-8 border-t border-line pt-6">
        <p className="text-[10px] text-muted">Открыт курс</p>
        <p className="mt-2 line-clamp-4 font-display text-[1.05rem] leading-snug text-ink">
          {courseTitle}
        </p>
        {course && (
          <div className="mt-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-muted">Оглавление</span>
              <button
                type="button"
                onClick={() => setOutlineOpen((open) => !open)}
                aria-expanded={outlineOpen}
                className="rounded-md px-2 py-1 text-xs text-muted transition-colors hover:bg-paper hover:text-ink"
              >
                {outlineOpen ? 'Скрыть' : 'Показать'}
              </button>
            </div>
            {outlineOpen && <CourseOutline course={course} progress={progress} current={current} />}
          </div>
        )}
      </div>

      <div className="mt-auto space-y-2 pt-8">
        <a
          href="#/import"
          className="flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-on-accent transition hover:bg-accent-strong"
        >
          <PlusIcon className="h-4 w-4" />
          Новый курс
        </a>
        <p className="text-[11px] leading-relaxed text-muted">
          Прогресс, заметки и блоки хранятся в этом браузере.
        </p>
      </div>
    </aside>
  );
}
