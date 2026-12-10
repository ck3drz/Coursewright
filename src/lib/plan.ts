import type { Course, CourseProgress, Lesson } from '../types';

export interface FlatLesson {
  key: string;
  moduleIndex: number;
  lessonIndex: number;
  moduleTitle: string;
  lesson: Lesson;
}

export interface CourseStats {
  total: number;
  done: number;
  percent: number;
  minutesTotal: number;
  minutesDone: number;
  minutesLeft: number;
}

export function lessonKey(moduleIndex: number, lessonIndex: number): string {
  return `${moduleIndex}.${lessonIndex}`;
}

export function flattenCourse(course: Course): FlatLesson[] {
  return course.modules.flatMap((module, moduleIndex) =>
    module.lessons.map((lesson, lessonIndex) => ({
      key: lessonKey(moduleIndex, lessonIndex),
      moduleIndex,
      lessonIndex,
      moduleTitle: module.title,
      lesson,
    })),
  );
}

export function isDone(progress: CourseProgress | undefined, key: string): boolean {
  return Boolean(progress?.done[key]);
}

export function courseStats(course: Course, progress?: CourseProgress): CourseStats {
  const lessons = flattenCourse(course);
  const doneLessons = lessons.filter((item) => isDone(progress, item.key));

  const minutesTotal = lessons.reduce((sum, item) => sum + item.lesson.estimated_minutes, 0);
  const minutesDone = doneLessons.reduce((sum, item) => sum + item.lesson.estimated_minutes, 0);

  return {
    total: lessons.length,
    done: doneLessons.length,
    percent: lessons.length === 0 ? 0 : Math.round((doneLessons.length / lessons.length) * 100),
    minutesTotal,
    minutesDone,
    minutesLeft: minutesTotal - minutesDone,
  };
}

export function nextLesson(course: Course, progress?: CourseProgress): FlatLesson | null {
  return flattenCourse(course).find((item) => !isDone(progress, item.key)) ?? null;
}

export function moduleStats(course: Course, moduleIndex: number, progress?: CourseProgress) {
  const module = course.modules[moduleIndex];
  if (!module) return { total: 0, done: 0 };
  const total = module.lessons.length;
  const done = module.lessons.filter((_, lessonIndex) =>
    isDone(progress, lessonKey(moduleIndex, lessonIndex)),
  ).length;
  return { total, done };
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} мин`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} ч` : `${hours} ч ${rest} мин`;
}
