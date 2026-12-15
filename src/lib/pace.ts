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

export interface TrendSeries {
  /** Накопленные минуты по плану: по одной точке на каждый день от старта до срока. */
  plan: number[];
  /** Накопленные минуты факта от старта до сегодня. */
  actual: number[];
  totalMinutes: number;
  todayIndex: number;
}

function isoOf(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Минуты выполненных уроков по дням (ключ — YYYY-MM-DD). */
function doneMinutesByDay(course: Course, progress: CourseProgress | undefined): Map<string, number> {
  const byDay = new Map<string, number>();
  const minutesByKey = new Map(flattenCourse(course).map((item) => [item.key, item.lesson.estimated_minutes]));
  for (const [key, at] of Object.entries(progress?.doneAt ?? {})) {
    if (!progress?.done[key]) continue;
    const minutes = minutesByKey.get(key);
    if (!minutes) continue;
    const day = isoOf(new Date(at));
    byDay.set(day, (byDay.get(day) ?? 0) + minutes);
  }
  return byDay;
}

export function trendSeries(
  course: Course,
  progress: CourseProgress | undefined,
  term: CourseTerm,
  today: Date = new Date(),
): TrendSeries {
  const start = parseDay(term.start);
  const deadline = parseDay(term.deadline);
  const now = startOfDay(today);

  const totalMinutes = flattenCourse(course).reduce((sum, item) => sum + item.lesson.estimated_minutes, 0);
  const days = Math.max(1, daysBetween(start, deadline));
  const plan = Array.from({ length: days }, (_, index) => Math.round((totalMinutes * (index + 1)) / days));

  const todayIndex = Math.min(days - 1, Math.max(0, daysBetween(start, now) - 1));
  const byDay = doneMinutesByDay(course, progress);
  const actual: number[] = [];
  let running = 0;
  // Уроки, выполненные до старта, считаем в первой точке.
  for (const [day, minutes] of byDay) if (day < term.start) running += minutes;
  for (let index = 0; index <= todayIndex; index += 1) {
    running += byDay.get(isoOf(addDays(start, index))) ?? 0;
    actual.push(running);
  }
  return { plan, actual, totalMinutes, todayIndex };
}

export interface OverallPace {
  /** Минуты выполненных уроков за последние 7 дней (включая сегодня). */
  last7Minutes: number;
  /** Средний темп в минутах в день за 7 дней. */
  perDay: number;
  /** Сколько минут в день нужно по всем курсам со сроком; null, если сроков нет. */
  requiredPerDay: number | null;
}

export function overallPace(
  courses: Course[],
  progress: Record<string, CourseProgress>,
  today: Date = new Date(),
): OverallPace {
  const now = startOfDay(today);
  const from = isoOf(addDays(now, -6));
  const to = isoOf(now);
  let last7Minutes = 0;
  let required = 0;
  let withTerm = 0;

  for (const course of courses) {
    const courseProgress = progress[course.id];
    for (const [day, minutes] of doneMinutesByDay(course, courseProgress)) {
      if (day >= from && day <= to) last7Minutes += minutes;
    }
    const term = courseProgress?.term;
    if (term) {
      withTerm += 1;
      const status = courseTermStatus(course, courseProgress, term, today);
      if (status.remainingMinutes > 0) required += status.requiredPerDay;
    }
  }

  return {
    last7Minutes,
    perDay: Math.round(last7Minutes / 7),
    requiredPerDay: withTerm > 0 ? required : null,
  };
}
