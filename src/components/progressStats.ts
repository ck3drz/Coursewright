import type { Course, CourseProgress, Lesson } from '../types';
import { courseStats, flattenCourse, nextLesson } from './plan';
import { addDays, dateKey, mondayOf, startOfLocalDay } from './dates';

export interface CompletionEvent {
  courseId: string;
  courseTitle: string;
  moduleIndex: number;
  lessonIndex: number;
  moduleTitle: string;
  lesson: Lesson;
  key: string;
  at: number;
}

export function completionEvents(
  courses: Course[],
  progress: Record<string, CourseProgress>,
): CompletionEvent[] {
  const events: CompletionEvent[] = [];

  for (const course of courses) {
    const courseProgress = progress[course.id];
    if (!courseProgress?.doneAt) continue;

    const byKey = new Map(flattenCourse(course).map((item) => [item.key, item]));

    for (const [key, at] of Object.entries(courseProgress.doneAt)) {
      if (!courseProgress.done[key]) continue;
      const item = byKey.get(key);
      if (!item) continue;

      events.push({
        courseId: course.id,
        courseTitle: course.title,
        moduleIndex: item.moduleIndex,
        lessonIndex: item.lessonIndex,
        moduleTitle: item.moduleTitle,
        lesson: item.lesson,
        key,
        at,
      });
    }
  }

  return events;
}

export interface OverviewStats {
  courses: number;
  lessons: number;
  done: number;
  percent: number;
  minutesTotal: number;
  minutesDone: number;
}

export function overviewStats(
  courses: Course[],
  progress: Record<string, CourseProgress>,
): OverviewStats {
  let lessons = 0;
  let done = 0;
  let minutesTotal = 0;
  let minutesDone = 0;

  for (const course of courses) {
    const stats = courseStats(course, progress[course.id]);
    lessons += stats.total;
    done += stats.done;
    minutesTotal += stats.minutesTotal;
    minutesDone += stats.minutesDone;
  }

  return {
    courses: courses.length,
    lessons,
    done,
    percent: lessons === 0 ? 0 : Math.round((done / lessons) * 100),
    minutesTotal,
    minutesDone,
  };
}

export interface DayActivity {
  date: Date;
  iso: string;
  minutes: number;
  lessons: number;
}

export function weekActivity(
  courses: Course[],
  progress: Record<string, CourseProgress>,
  now: Date = new Date(),
): DayActivity[] {
  const start = mondayOf(now);
  const end = addDays(start, 7);
  const events = completionEvents(courses, progress).filter((event) => {
    const at = new Date(event.at);
    return at >= start && at < end;
  });

  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(start, index);
    const dayEvents = events.filter((event) => dateKey(new Date(event.at)) === dateKey(date));
    return {
      date,
      iso: dateKey(date),
      minutes: dayEvents.reduce((sum, event) => sum + event.lesson.estimated_minutes, 0),
      lessons: dayEvents.length,
    };
  });
}

export function currentStreak(
  courses: Course[],
  progress: Record<string, CourseProgress>,
  now: Date = new Date(),
): number {
  const days = new Set(
    completionEvents(courses, progress).map((event) => dateKey(new Date(event.at))),
  );

  let cursor = startOfLocalDay(now);
  if (!days.has(dateKey(cursor))) cursor = addDays(cursor, -1);

  let streak = 0;
  while (days.has(dateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function continueTarget(
  courses: Course[],
  progress: Record<string, CourseProgress>,
): { course: Course; lesson: NonNullable<ReturnType<typeof nextLesson>> } | null {
  const ordered = [...courses].sort((a, b) => {
    const aTime = progress[a.id]?.lastOpenedAt ?? a.createdAt;
    const bTime = progress[b.id]?.lastOpenedAt ?? b.createdAt;
    return bTime - aTime;
  });

  for (const course of ordered) {
    const lesson = nextLesson(course, progress[course.id]);
    if (lesson) return { course, lesson };
  }
  return null;
}

export function dailyActivity(
  courses: Course[],
  progress: Record<string, CourseProgress>,
  weeks: number,
  now: Date = new Date(),
): DayActivity[] {
  const today = startOfLocalDay(now);
  const start = addDays(mondayOf(today), -(weeks - 1) * 7);
  const events = completionEvents(courses, progress);
  const byDay = new Map<string, { minutes: number; lessons: number }>();
  for (const event of events) {
    const key = dateKey(new Date(event.at));
    const entry = byDay.get(key) ?? { minutes: 0, lessons: 0 };
    entry.minutes += event.lesson.estimated_minutes;
    entry.lessons += 1;
    byDay.set(key, entry);
  }
  const days = Math.round((today.getTime() - start.getTime()) / 86_400_000) + 1;
  return Array.from({ length: days }, (_, index) => {
    const date = addDays(start, index);
    const iso = dateKey(date);
    const entry = byDay.get(iso) ?? { minutes: 0, lessons: 0 };
    return { date, iso, minutes: entry.minutes, lessons: entry.lessons };
  });
}
