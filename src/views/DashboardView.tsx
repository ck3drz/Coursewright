import type { Course, CourseProgress, Schedule } from '../types';
import { CourseCard } from '../components/CourseCard';
import { ProgressBar, ProgressRing } from '../components/Progress';
import { MonthCalendar } from '../components/MonthCalendar';
import { TYPE_LABEL } from '../lib/lessonTypes';
import { courseStats, formatMinutes } from '../lib/plan';
import {
  continueTarget,
  currentStreak,
  overviewStats,
  weekActivity,
} from '../lib/progressStats';
import { WEEKDAYS_SHORT, sameDay } from '../lib/dates';
import { lessonHref } from '../lib/routes';
import { plural } from '../lib/text';
import { ArrowRightIcon, SparkIcon } from '../components/Icons';

interface DashboardViewProps {
  courses: Course[];
  progress: Record<string, CourseProgress>;
  schedule: Schedule;
  onDelete: (course: Course) => void;
  onMoveLesson: (courseId: string, lessonKey: string, iso: string) => void;
  onResetLesson: (courseId: string, lessonKey: string) => void;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function DashboardView({
  courses,
  progress,
  schedule,
  onDelete,
  onMoveLesson,
  onResetLesson,
}: DashboardViewProps) {
  const overview = overviewStats(courses, progress);
  const activity = weekActivity(courses, progress);
  const weekMinutes = activity.reduce((sum, day) => sum + day.minutes, 0);
  const weekLessons = activity.reduce((sum, day) => sum + day.lessons, 0);
  const streak = currentStreak(courses, progress);
  const target = continueTarget(courses, progress);
  const targetStats = target ? courseStats(target.course, progress[target.course.id]) : null;
  const maxMinutes = Math.max(1, ...activity.map((day) => day.minutes));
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
          className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-strong"
        >
          <SparkIcon className="h-4 w-4" />
          Импортировать курс
        </a>
      </header>

      {target && targetStats ? (
        <a
          href={lessonHref(target.course.id, target.lesson.moduleIndex, target.lesson.lessonIndex)}
          className="group mt-7 flex flex-col gap-5 rounded-2xl border border-accent/25 bg-accent-soft/35 p-5 transition hover:border-accent/45 hover:bg-accent-soft/55 sm:flex-row sm:items-center"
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
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-medium text-white">
            Продолжить
            <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </a>
      ) : (
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/25 bg-accent-soft/35 p-5">
          <div>
            <p className="font-display text-xl">Все курсы пройдены</p>
            <p className="mt-1 text-sm text-muted">
              Отличная работа. Можно вернуться к заметкам или импортировать новый курс.
            </p>
          </div>
          <a
            href="#/import"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium transition hover:border-accent/40"
          >
            Новый курс
            <ArrowRightIcon className="h-4 w-4" />
          </a>
        </div>
      )}

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Общий прогресс</p>
            <span className="text-xs tabular-nums text-muted">{overview.percent}%</span>
          </div>
          <div className="mt-3 flex items-center gap-5">
            <ProgressRing percent={overview.percent} size={96} stroke={7} />
            <div>
              <p className="font-display text-2xl leading-none">
                {overview.done}
                <span className="text-muted"> / {overview.lessons}</span>
              </p>
              <p className="mt-1 text-xs text-muted">уроков пройдено</p>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                {overview.courses} {plural(overview.courses, ['курс', 'курса', 'курсов'])} ·{' '}
                {formatMinutes(overview.minutesDone)} за всё время
              </p>
            </div>
          </div>

          <div className="mt-5 border-t border-line pt-4">
            <div className="flex items-center justify-between text-[11px] text-muted">
              <span>Осталось</span>
              <span>{formatMinutes(overview.minutesTotal - overview.minutesDone)}</span>
            </div>
            <ProgressBar percent={overview.percent} className="mt-2" />
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Эта неделя</p>
            <span className="text-xs tabular-nums text-muted">{formatMinutes(weekMinutes)}</span>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-2">
            {activity.map((day, index) => {
              const height = day.minutes === 0 ? 4 : Math.max(12, Math.round((day.minutes / maxMinutes) * 100));
              const isToday = sameDay(day.date, today);
              return (
                <div key={day.iso} className="flex flex-col items-center gap-1.5">
                  <div className="flex h-24 w-full items-end overflow-hidden rounded-lg bg-paper/70">
                    <div
                      className="w-full rounded-md bg-accent/75"
                      style={{ height: `${height}%` }}
                      title={`${day.minutes} мин`}
                    />
                  </div>
                  <span
                    className={`text-[10px] ${isToday ? 'font-medium text-accent' : 'text-muted'}`}
                  >
                    {WEEKDAYS_SHORT[index]}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
            <span>
              <strong className="font-medium text-ink">{weekLessons}</strong>{' '}
              {plural(weekLessons, ['урок', 'урока', 'уроков'])} за неделю
            </span>
            <span>
              <strong className="font-medium text-ink">{streak}</strong>{' '}
              {plural(streak, ['день', 'дня', 'дней'])} подряд
            </span>
          </div>
        </div>
      </section>

      <MonthCalendar
        courses={courses}
        progress={progress}
        schedule={schedule}
        onMoveLesson={onMoveLesson}
        onResetLesson={onResetLesson}
      />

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
