import type { Course, CourseProgress } from '../types';
import { currentStreak, weekActivity } from '../lib/progressStats';
import { WEEKDAYS_SHORT, sameDay } from '../lib/dates';
import { plural } from '../lib/text';
import { formatMinutes } from '../lib/plan';

interface WeekActivityProps {
  courses: Course[];
  progress: Record<string, CourseProgress>;
}

export function WeekActivity({ courses, progress }: WeekActivityProps) {
  const activity = weekActivity(courses, progress);
  const weekMinutes = activity.reduce((sum, day) => sum + day.minutes, 0);
  const weekLessons = activity.reduce((sum, day) => sum + day.lessons, 0);
  const streak = currentStreak(courses, progress);
  const maxMinutes = Math.max(1, ...activity.map((day) => day.minutes));
  const today = new Date();

  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <div className="flex items-center justify-between">
        <p className="text-[13px] text-muted">Эта неделя</p>
        <span className="text-sm tabular-nums text-muted">{formatMinutes(weekMinutes)}</span>
      </div>

      <div className="mt-5 grid grid-cols-7 gap-2">
        {activity.map((day, index) => {
          const height = day.minutes === 0 ? 4 : Math.max(12, Math.round((day.minutes / maxMinutes) * 100));
          const isToday = sameDay(day.date, today);
          return (
            <div key={day.iso} className="flex flex-col items-center gap-1.5">
              <div className="flex h-24 w-full items-end overflow-hidden rounded-md bg-paper">
                <div className="w-full rounded-sm bg-accent" style={{ height: `${height}%` }} title={`${day.minutes} мин`} />
              </div>
              <span className={`text-xs ${isToday ? 'font-medium text-accent' : 'text-muted'}`}>
                {WEEKDAYS_SHORT[index]}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-sm text-muted">
        <span>
          <strong className="font-medium text-ink">{weekLessons}</strong>{' '}
          {plural(weekLessons, ['урок', 'урока', 'уроков'])} за неделю
        </span>
        <span>
          <strong className="font-medium text-ink">{streak}</strong>{' '}
          {plural(streak, ['день', 'дня', 'дней'])} подряд
        </span>
      </div>
    </section>
  );
}
