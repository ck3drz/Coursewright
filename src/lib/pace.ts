import type { Course, CourseProgress, CourseTerm } from '../types';
import { flattenCourse, isDone } from './plan';

/** Отставание меньше этого порога (в минутах) считаем нормой. */
export const BEHIND_THRESHOLD_MINUTES = 60;

export type TermState = 'ahead' | 'ontrack' | 'behind' | 'overdue';

export interface TermStatus {
  state: TermState;
  /** Положительное значение — отстаём, отрицательное — опережаем. */
  lagMinutes: number;
  expectedMinutes: number;
  doneMinutes: number;
  totalMinutes: number;
  remainingMinutes: number;
  daysLeft: number;
  /** Сколько минут в день нужно, чтобы уложиться в срок. */
  requiredPerDay: number;
}

const DAY_MS = 86_400_000;

function parseDay(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Число дней между двумя датами, включая обе. */
function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS) + 1;
}

export function courseTermStatus(
  course: Course,
  progress: CourseProgress | undefined,
  term: CourseTerm,
  today: Date = new Date(),
): TermStatus {
  const start = parseDay(term.start);
  const deadline = parseDay(term.deadline);
  const now = startOfDay(today);

  const flat = flattenCourse(course);
  const totalMinutes = flat.reduce((sum, item) => sum + item.lesson.estimated_minutes, 0);
  const doneMinutes = flat
    .filter((item) => isDone(progress, item.key))
    .reduce((sum, item) => sum + item.lesson.estimated_minutes, 0);
  const remainingMinutes = totalMinutes - doneMinutes;

  const termDays = Math.max(1, daysBetween(start, deadline));
  const elapsedDays = Math.min(termDays, Math.max(0, daysBetween(start, now)));
  const expectedMinutes = (elapsedDays / termDays) * totalMinutes;
  const lagMinutes = Math.round(expectedMinutes - doneMinutes);

  const daysLeft = daysBetween(now, deadline);
  const requiredPerDay = daysLeft > 0 ? Math.ceil(remainingMinutes / daysLeft) : remainingMinutes;

  let state: TermState;
  if (remainingMinutes > 0 && daysLeft <= 0) state = 'overdue';
  else if (lagMinutes >= BEHIND_THRESHOLD_MINUTES) state = 'behind';
  else if (lagMinutes <= -BEHIND_THRESHOLD_MINUTES) state = 'ahead';
  else state = 'ontrack';

  return {
    state,
    lagMinutes,
    expectedMinutes: Math.round(expectedMinutes),
    doneMinutes,
    totalMinutes,
    remainingMinutes,
    daysLeft: Math.max(0, daysLeft),
    requiredPerDay,
  };
}
