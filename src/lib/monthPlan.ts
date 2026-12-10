import type { Course, CourseProgress, Lesson, Schedule } from '../types';
import { flattenCourse, isDone } from './plan';
import { addDays, dateKey, mondayOf, sameDay, startOfLocalDay } from './dates';
import { completionEvents } from './progressStats';
import { scheduleKey } from './schedule';

export const DAILY_MINUTES = 45;

export interface PlanLesson {
  key: string;
  courseId: string;
  courseTitle: string;
  moduleIndex: number;
  lessonIndex: number;
  moduleTitle: string;
  lesson: Lesson;
  done: boolean;
}

export interface PlanDay {
  date: Date;
  iso: string;
  dayNumber: number;
  inMonth: boolean;
  isToday: boolean;
  isPast: boolean;
  minutes: number;
  lessons: PlanLesson[];
}

export interface MonthPlan {
  days: PlanDay[];
  monthStart: Date;
  monthEnd: Date;
  gridStart: Date;
  isCurrentMonth: boolean;
  isPastMonth: boolean;
  overflowLessons: number;
  overflowMinutes: number;
}

function parseIsoDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function buildMonthPlan(
  courses: Course[],
  progress: Record<string, CourseProgress>,
  schedule: Schedule,
  now: Date = new Date(),
  monthDate: Date = now,
): MonthPlan {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 1);
  const gridStart = mondayOf(monthStart);
  const today = startOfLocalDay(now);
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
  const isPastMonth = monthEnd <= today;

  const completions = new Map<string, PlanLesson[]>();
  for (const event of completionEvents(courses, progress)) {
    const key = dateKey(new Date(event.at));
    const list = completions.get(key) ?? [];
    list.push({
      key: event.key,
      courseId: event.courseId,
      courseTitle: event.courseTitle,
      moduleIndex: event.moduleIndex,
      lessonIndex: event.lessonIndex,
      moduleTitle: event.moduleTitle,
      lesson: event.lesson,
      done: true,
    });
    completions.set(key, list);
  }

  const orderedCourses = [...courses].sort((a, b) => {
    const aTime = progress[a.id]?.lastOpenedAt ?? a.createdAt;
    const bTime = progress[b.id]?.lastOpenedAt ?? b.createdAt;
    return bTime - aTime;
  });

  const overrides = new Map<string, PlanLesson[]>();
  const overriddenKeys = new Set<string>();

  const courseQueues = orderedCourses.map((course) => {
    const flat = flattenCourse(course);
    const queue: PlanLesson[] = [];

    for (const item of flat) {
      if (isDone(progress[course.id], item.key)) continue;

      const key = scheduleKey(course.id, item.key);
      const iso = schedule[key];
      if (iso) {
        const date = parseIsoDate(iso);
        if (date && date >= today) {
          overriddenKeys.add(key);
          const list = overrides.get(dateKey(date)) ?? [];
          list.push({
            key: item.key,
            courseId: course.id,
            courseTitle: course.title,
            moduleIndex: item.moduleIndex,
            lessonIndex: item.lessonIndex,
            moduleTitle: item.moduleTitle,
            lesson: item.lesson,
            done: false,
          });
          overrides.set(dateKey(date), list);
          continue;
        }
      }

      queue.push({
        key: item.key,
        courseId: course.id,
        courseTitle: course.title,
        moduleIndex: item.moduleIndex,
        lessonIndex: item.lessonIndex,
        moduleTitle: item.moduleTitle,
        lesson: item.lesson,
        done: false,
      });
    }

    return queue;
  });

  const queue: PlanLesson[] = [];
  let hasMore = true;
  while (hasMore) {
    hasMore = false;
    for (const courseQueue of courseQueues) {
      const next = courseQueue.shift();
      if (next) {
        queue.push(next);
        hasMore = true;
      }
    }
  }

  const assignments = new Map<string, PlanLesson[]>();
  const simulationEnd = monthEnd;

  for (let date = today; date < simulationEnd; date = addDays(date, 1)) {
    const iso = dateKey(date);
    const lessons = [...(completions.get(iso) ?? []), ...(overrides.get(iso) ?? [])];
    let minutes = lessons.reduce((sum, item) => sum + item.lesson.estimated_minutes, 0);

    while (queue.length > 0) {
      const candidate = queue[0];
      const candidateMinutes = candidate.lesson.estimated_minutes;
      if (minutes > 0 && minutes + candidateMinutes > DAILY_MINUTES) break;
      queue.shift();
      lessons.push(candidate);
      minutes += candidateMinutes;
      if (minutes >= DAILY_MINUTES) break;
    }

    assignments.set(iso, lessons);
  }

  const days: PlanDay[] = Array.from({ length: 42 }, (_, index) => {
    const date = addDays(gridStart, index);
    const iso = dateKey(date);
    const inMonth = date >= monthStart && date < monthEnd;
    const isToday = sameDay(date, today);
    const isPast = date < today && !isToday;

    const lessons = !inMonth
      ? []
      : isPast
        ? [...(completions.get(iso) ?? [])]
        : [...(assignments.get(iso) ?? [])];

    return {
      date,
      iso,
      dayNumber: date.getDate(),
      inMonth,
      isToday,
      isPast,
      minutes: lessons.reduce((sum, item) => sum + item.lesson.estimated_minutes, 0),
      lessons,
    };
  });

  return {
    days,
    monthStart,
    monthEnd,
    gridStart,
    isCurrentMonth,
    isPastMonth,
    overflowLessons: isPastMonth ? 0 : queue.length,
    overflowMinutes: isPastMonth
      ? 0
      : queue.reduce((sum, item) => sum + item.lesson.estimated_minutes, 0),
  };
}
