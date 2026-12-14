import { useMemo } from 'react';
import type { Course, CourseProgress } from '../types';
import { currentStreak, dailyActivity } from '../lib/progressStats';
import { addDays, dateKey, startOfLocalDay } from '../lib/dates';
import { plural } from '../lib/text';

const WEEKS = 18;
const LEVEL_CLASS = ['bg-line', 'bg-accent/30', 'bg-accent/60', 'bg-accent'];
const WEEKDAY_LABELS: Record<number, string> = { 0: 'Пн', 2: 'Ср', 4: 'Пт' };

function levelOf(lessons: number): number {
  return Math.min(lessons, 3);
}

function monthName(date: Date): string {
  return date.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '');
}

export function ActivityHeatmap({
  courses,
  progress,
}: {
  courses: Course[];
  progress: Record<string, CourseProgress>;
}) {
  const days = useMemo(() => dailyActivity(courses, progress, WEEKS), [courses, progress]);
  const byIso = useMemo(() => new Map(days.map((day) => [day.iso, day])), [days]);
  const today = startOfLocalDay(new Date());
  const start = days[0]?.date ?? today;
  const columns = Array.from({ length: WEEKS }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)),
  );
  const monthLabels = columns.map((column, week) => {
    const month = column[0].getMonth();
    const previous = week > 0 ? columns[week - 1][0].getMonth() : -1;
    return month !== previous ? monthName(column[0]) : '';
  });
  const totalLessons = days.reduce((sum, day) => sum + day.lessons, 0);
  const streak = currentStreak(courses, progress);
  const todayLabel = today.getTime();

  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-medium tracking-tight">Активность</h2>
        <p className="text-sm text-muted">
          <span className="tabular-nums text-ink">{totalLessons}</span>{' '}
          {plural(totalLessons, ['урок', 'урока', 'уроков'])} за {WEEKS} недель ·{' '}
          <span className="tabular-nums text-ink">{streak}</span>{' '}
          {plural(streak, ['день', 'дня', 'дней'])} подряд
        </p>
      </div>

      <div className="mt-5 overflow-x-auto pb-1">
        <div
          className="flex gap-[3px]"
          role="img"
          aria-label={`Активность за ${WEEKS} недель: ${totalLessons} ${plural(totalLessons, ['урок', 'урока', 'уроков'])}`}
        >
          <div className="flex w-6 shrink-0 flex-col gap-[3px] pt-[15px] text-[10px] text-subtle">
            {Array.from({ length: 7 }, (_, index) => (
              <span key={index} className="h-3 leading-3">
                {WEEKDAY_LABELS[index] ?? ''}
              </span>
            ))}
          </div>

          {columns.map((column, week) => (
            <div key={week} className="flex flex-col gap-[3px]">
              <span className="mb-[3px] h-3 whitespace-nowrap text-[10px] leading-3 text-subtle">
                {monthLabels[week]}
              </span>
              {column.map((day) => {
                if (day.getTime() > todayLabel) {
                  return <span key={dateKey(day)} className="h-3 w-3" aria-hidden="true" />;
                }
                const info = byIso.get(dateKey(day));
                const lessons = info?.lessons ?? 0;
                const minutes = info?.minutes ?? 0;
                const isToday = day.getTime() === todayLabel;
                const label = `${day.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}: ${
                  lessons === 0
                    ? 'нет уроков'
                    : `${lessons} ${plural(lessons, ['урок', 'урока', 'уроков'])}, ${minutes} мин`
                }`;
                return (
                  <span
                    key={dateKey(day)}
                    title={label}
                    className={`h-3 w-3 rounded-[3px] ${LEVEL_CLASS[levelOf(lessons)]} ${
                      isToday ? 'ring-1 ring-ink' : ''
                    }`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end gap-1.5 text-[11px] text-subtle">
        <span>Меньше</span>
        {LEVEL_CLASS.map((className) => (
          <span key={className} className={`h-3 w-3 rounded-[3px] ${className}`} />
        ))}
        <span>Больше</span>
      </div>
    </section>
  );
}
