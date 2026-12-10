import { describe, expect, it } from 'vitest';
import type { Course, CourseProgress } from '../types';
import { demoBlueprint } from '../data/demo';
import { courseStats, flattenCourse, formatMinutes, lessonKey, nextLesson } from './plan';

const course: Course = {
  ...structuredClone(demoBlueprint),
  id: 'test-course',
  createdAt: 0,
  source: 'import',
};

function progressWith(doneKeys: string[]): CourseProgress {
  return {
    done: Object.fromEntries(doneKeys.map((key) => [key, true as const])),
    notes: {},
  };
}

describe('plan', () => {
  it('разворачивает модули в плоский список', () => {
    const lessons = flattenCourse(course);
    expect(lessons).toHaveLength(14);
    expect(lessons[0].key).toBe('0.0');
    expect(lessons.at(-1)?.key).toBe('3.1');
  });

  it('считает прогресс и оставшееся время', () => {
    const progress = progressWith(['0.0', '0.1']);
    const stats = courseStats(course, progress);

    expect(stats.total).toBe(14);
    expect(stats.done).toBe(2);
    expect(stats.percent).toBe(14);
    expect(stats.minutesDone).toBe(55);
    expect(stats.minutesLeft).toBe(stats.minutesTotal - 55);
  });

  it('возвращает следующий непройденный урок', () => {
    const progress = progressWith([lessonKey(0, 0)]);
    const next = nextLesson(course, progress);
    expect(next?.key).toBe('0.1');
    expect(next?.lesson.title).toBe('Переменные и типы данных');
  });

  it('возвращает null, когда курс пройден', () => {
    const allKeys = flattenCourse(course).map((item) => item.key);
    expect(nextLesson(course, progressWith(allKeys))).toBeNull();
  });

  it('форматирует минуты', () => {
    expect(formatMinutes(45)).toBe('45 мин');
    expect(formatMinutes(60)).toBe('1 ч');
    expect(formatMinutes(95)).toBe('1 ч 35 мин');
  });
});
