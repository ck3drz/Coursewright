import { describe, expect, it } from 'vitest';
import { dailyActivity } from './progressStats';
import type { Course, CourseProgress } from '../types';

const course: Course = {
  id: 'c1',
  title: 'Тест',
  goal: '',
  audience: '',
  duration: '',
  modules: [
    {
      title: 'М1',
      description: '',
      lessons: [
        { title: 'А', type: 'reading', estimated_minutes: 20, content: '', resources: [] },
        { title: 'Б', type: 'reading', estimated_minutes: 30, content: '', resources: [] },
      ],
    },
  ],
} as unknown as Course;

describe('dailyActivity', () => {
  it('возвращает дни от начала самой ранней недели до сегодня', () => {
    const now = new Date(2026, 11, 14, 12);
    const days = dailyActivity([course], {}, 4, now);
    expect(days[0].iso).toBe('2026-11-23');
    expect(days[days.length - 1].iso).toBe('2026-12-14');
    expect(days.every((day) => day.lessons === 0)).toBe(true);
  });

  it('считает уроки и минуты по дню выполнения', () => {
    const now = new Date(2026, 11, 14, 12);
    const progress: Record<string, CourseProgress> = {
      c1: {
        done: { '0.0': true, '0.1': true },
        notes: {},
        courseNote: '',
        blocks: [],
        quiz: {},
        doneAt: {
          '0.0': new Date(2026, 11, 14, 9).getTime(),
          '0.1': new Date(2026, 11, 14, 10).getTime(),
        },
      },
    };
    const today = dailyActivity([course], progress, 2, now).at(-1);
    expect(today?.lessons).toBe(2);
    expect(today?.minutes).toBe(50);
  });
});
