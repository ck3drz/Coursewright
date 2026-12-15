import { useState } from 'react';
import type { Course, CourseProgress, CourseTerm } from '../types';
import { courseTermStatus, type TermStatus } from '../lib/pace';
import { formatMinutes } from '../lib/plan';
import { courseHref } from '../lib/routes';
import { plural } from '../lib/text';

const DEFAULT_TERM_DAYS = 28;

function toIso(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function defaultTerm(today: Date): CourseTerm {
  const deadline = new Date(today.getFullYear(), today.getMonth(), today.getDate() + DEFAULT_TERM_DAYS);
  return { start: toIso(today), deadline: toIso(deadline) };
}

/** Короткая строка о состоянии курса относительно срока. */
export function termMessage(status: TermStatus): string {
  const days = `${status.daysLeft} ${plural(status.daysLeft, ['день', 'дня', 'дней'])}`;
  switch (status.state) {
    case 'ahead':
      return `Опережаете график на ${formatMinutes(-status.lagMinutes)}`;
    case 'ontrack':
      return `По графику. До срока ${days}`;
    case 'behind':
      return `Отстаёте на ${formatMinutes(status.lagMinutes)}. До срока ${days}, нужно ${formatMinutes(status.requiredPerDay)} в день`;
    case 'overdue':
      return `Срок прошёл. Осталось ${formatMinutes(status.remainingMinutes)}`;
  }
}

export function TermPanel({
  course,
  progress,
  term,
  onChange,
}: {
  course: Course;
  progress?: CourseProgress;
  term?: CourseTerm;
  onChange: (term: CourseTerm | null) => void;
}) {
  const [editing, setEditing] = useState(false);

  if (!term) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-line p-4">
        <p className="text-sm text-muted">Задайте срок, чтобы видеть, успеваете ли вы.</p>
        <button
          type="button"
          onClick={() => {
            onChange(defaultTerm(new Date()));
            setEditing(true);
          }}
          className="rounded-lg border border-line px-3 py-1.5 text-sm transition hover:border-accent/40"
        >
          Задать срок
        </button>
      </div>
    );
  }

  const status = courseTermStatus(course, progress, term);
  const tone = status.state === 'behind' || status.state === 'overdue' ? 'text-danger' : 'text-ink';

  return (
    <section className="rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={`text-sm ${tone}`}>{termMessage(status)}</p>
        <div className="flex items-center gap-3 text-xs">
          <button type="button" onClick={() => setEditing((value) => !value)} className="text-muted hover:text-ink">
            {editing ? 'Готово' : 'Изменить даты'}
          </button>
          <button type="button" onClick={() => onChange(null)} className="text-muted hover:text-danger">
            Убрать срок
          </button>
        </div>
      </div>
      {editing && (
        <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-muted">
          <label className="flex flex-col gap-1">
            Начало
            <input
              type="date"
              value={term.start}
              onChange={(event) => {
                const start = event.target.value;
                if (start && start <= term.deadline) onChange({ ...term, start });
              }}
              className="rounded-lg border border-line bg-paper px-2 py-1.5 text-ink"
            />
          </label>
          <label className="flex flex-col gap-1">
            Срок сдачи
            <input
              type="date"
              value={term.deadline}
              min={term.start}
              onChange={(event) => {
                const deadline = event.target.value;
                if (deadline && deadline >= term.start) onChange({ ...term, deadline });
              }}
              className="rounded-lg border border-line bg-paper px-2 py-1.5 text-ink"
            />
          </label>
        </div>
      )}
    </section>
  );
}

/** На главной — только курсы, которые отстают или просрочены. */
export function TermWarnings({
  courses,
  progress,
}: {
  courses: Course[];
  progress: Record<string, CourseProgress>;
}) {
  const late = courses.flatMap((course) => {
    const term = progress[course.id]?.term;
    if (!term) return [];
    const status = courseTermStatus(course, progress[course.id], term);
    return status.state === 'behind' || status.state === 'overdue' ? [{ course, status }] : [];
  });
  if (late.length === 0) return null;

  return (
    <section className="mt-6 space-y-2">
      {late.map(({ course, status }) => (
        <a
          key={course.id}
          href={courseHref(course.id)}
          className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-sm transition hover:border-accent/40"
        >
          <span className="font-medium text-ink">{course.title}</span>
          <span className="text-danger">{termMessage(status)}</span>
        </a>
      ))}
    </section>
  );
}
