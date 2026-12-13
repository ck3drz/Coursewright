import type { Course, CourseProgress } from '../types';
import { CourseCard } from '../components/CourseCard';
import { ProgressBar, ProgressRing } from '../components/Progress';
import { TYPE_LABEL } from '../lib/lessonTypes';
import { courseStats, formatMinutes } from '../lib/plan';
import { continueTarget, overviewStats } from '../lib/progressStats';
import { lessonHref } from '../lib/routes';
import { plural } from '../lib/text';
import { ArrowRightIcon, SparkIcon } from '../components/Icons';

interface DashboardViewProps {
  courses: Course[];
  progress: Record<string, CourseProgress>;
  onDelete: (course: Course) => void;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function DashboardView({ courses, progress, onDelete }: DashboardViewProps) {
  const overview = overviewStats(courses, progress);
  const target = continueTarget(courses, progress);
  const targetStats = target ? courseStats(target.course, progress[target.course.id]) : null;
  const today = new Date();

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Личный кабинет</p>
          <h1 className="mt-2 font-display text-4xl leading-none tracking-tight sm:text-5xl">
            Мои курсы
          </h1>
          <p className="mt-2 text-sm text-muted">
            {capitalize(
              today.toLocaleDateString('ru-RU', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              }),
            )}{' '}
            · {overview.courses} {plural(overview.courses, ['курс', 'курса', 'курсов'])} ·{' '}
            {overview.done} из {overview.lessons} уроков пройдено
          </p>
        </div>
        <a
          href="#/import"
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-strong"
        >
          <SparkIcon className="h-4 w-4" />
          Импортировать курс
        </a>
      </header>

      {target && targetStats ? (
        <a
          href={lessonHref(target.course.id, target.lesson.moduleIndex, target.lesson.lessonIndex)}
          className="group mt-7 flex flex-col gap-5 rounded-xl border border-accent/25 bg-accent-soft/35 p-5 transition hover:border-accent/45 hover:bg-accent-soft/55 sm:flex-row sm:items-center"
        >
          <ProgressRing percent={targetStats.percent} size={84} stroke={6} />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-[0.18em] text-accent">Продолжить обучение</p>
            <p className="mt-1 truncate font-display text-xl leading-snug">{target.course.title}</p>
            <p className="mt-1 text-sm text-muted">
              Следующий шаг: {target.lesson.lesson.title}
            </p>
            <p className="mt-0.5 text-[11px] text-muted">
              {target.lesson.moduleTitle} · {TYPE_LABEL[target.lesson.lesson.type]} ·{' '}
              {formatMinutes(target.lesson.lesson.estimated_minutes)}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white">
            Продолжить
            <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </a>
      ) : (
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/25 bg-accent-soft/35 p-5">
          <div>
            <p className="font-display text-xl">Все курсы пройдены</p>
            <p className="mt-1 text-sm text-muted">
              Отличная работа. Можно вернуться к заметкам или импортировать новый курс.
            </p>
          </div>
          <a
            href="#/import"
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium transition hover:border-accent/40"
          >
            Новый курс
            <ArrowRightIcon className="h-4 w-4" />
          </a>
        </div>
      )}

      <section className="mt-6 rounded-xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <ProgressRing percent={overview.percent} size={80} stroke={6} />
            <div>
              <p className="text-2xl font-medium tabular-nums">
                {overview.done}
                <span className="text-muted"> / {overview.lessons}</span>
              </p>
              <p className="mt-1 text-sm text-muted">уроков пройдено</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:text-right">
            <div>
              <dt className="text-[13px] text-subtle">Курсы</dt>
              <dd className="font-medium tabular-nums">{overview.courses}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-subtle">Осталось</dt>
              <dd className="font-medium tabular-nums">
                {formatMinutes(overview.minutesTotal - overview.minutesDone)}
              </dd>
            </div>
          </dl>
        </div>
        <ProgressBar percent={overview.percent} className="mt-5" />
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Библиотека</p>
            <h2 className="mt-1 font-display text-2xl tracking-tight">Все курсы</h2>
          </div>
          <a href="#/import" className="text-sm font-medium text-accent hover:underline">
            + Добавить
          </a>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              progress={progress[course.id]}
              onDelete={() => onDelete(course)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
