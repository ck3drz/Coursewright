import { describe, expect, it } from 'vitest';
import type { Course, CourseProgress } from '../types';
import { buildMonthPlan } from './monthPlan';
import { dateKey } from './dates';
import { scheduleKey } from './schedule';

const NOW = new Date(2026, 11, 10, 12, 0, 0); // четверг, 10 декабря 2026

function makeCourse(lessonCount = 5, minutes = 30): Course {
  return {
    schema: 'course-blueprint/v1',
    id: 'course-1',
    title: 'Тестовый курс',
    createdAt: 1,
    source: 'import',
    modules: [
      {
        title: 'Модуль 1',
        lessons: Array.from({ length: lessonCount }, (_, index) => ({
          title: `Урок ${index + 1}`,
          type: 'reading' as const,
          estimated_minutes: minutes,
          content: 'Материал урока',
          resources: [],
        })),
      },
    ],
  };
}

function makeProgress(done: Record<string, true> = {}, doneAt: Record<string, number> = {}): CourseProgress {
  return { done, notes: {}, doneAt };
}

describe('buildMonthPlan', () => {
  it('строит сетку месяца с понедельника', () => {
    const course = makeCourse();
    const plan = buildMonthPlan([course], { [course.id]: makeProgress() }, {}, NOW, NOW);

    expect(plan.days).toHaveLength(42);
    expect(dateKey(plan.gridStart)).toBe('2026-11-30');
    expect(dateKey(plan.monthStart)).toBe('2026-12-01');
    expect(plan.isCurrentMonth).toBe(true);
  });

  it('раскладывает уроки от сегодняшнего дня', () => {
    const course = makeCourse();
    const plan = buildMonthPlan([course], { [course.id]: makeProgress() }, {}, NOW, NOW);

    const today = plan.days.find((day) => day.isToday);
    expect(today?.lessons).toHaveLength(1);
    expect(plan.days.filter((day) => day.inMonth).flatMap((day) => day.lessons)).toHaveLength(5);
  });

  it('показывает завершённые уроки на их дате', () => {
    const course = makeCourse();
    const progress = makeProgress(
      { '0.0': true },
      { '0.0': new Date(2026, 11, 8, 18, 0, 0).getTime() },
    );
    const plan = buildMonthPlan([course], { [course.id]: progress }, {}, NOW, NOW);

    const completed = plan.days.find((day) => day.iso === '2026-12-08');
    expect(completed?.lessons).toHaveLength(1);
    expect(completed?.lessons[0].done).toBe(true);
  });

  it('не планирует уроки на прошлый месяц', () => {
    const course = makeCourse();
    const november = new Date(2026, 10, 1);
    const plan = buildMonthPlan([course], { [course.id]: makeProgress() }, {}, NOW, november);

    expect(plan.isPastMonth).toBe(true);
    expect(plan.days.flatMap((day) => day.lessons)).toHaveLength(0);
  });

  it('переносит урок на выбранный день', () => {
    const course = makeCourse();
    const schedule = { [scheduleKey(course.id, '0.0')]: '2026-12-15' };
    const plan = buildMonthPlan([course], { [course.id]: makeProgress() }, schedule, NOW, NOW);

    const movedDay = plan.days.find((day) => day.iso === '2026-12-15');
    expect(movedDay?.lessons.map((item) => item.key)).toContain('0.0');

    const today = plan.days.find((day) => day.isToday);
    expect(today?.lessons.map((item) => item.key)).not.toContain('0.0');
  });

  it('строит предварительный план на будущий месяц', () => {
    const course = makeCourse(40, 60);
    const january = new Date(2027, 0, 1);
    const plan = buildMonthPlan([course], { [course.id]: makeProgress() }, {}, NOW, january);

    expect(plan.isCurrentMonth).toBe(false);
    expect(plan.isPastMonth).toBe(false);
    expect(plan.days.filter((day) => day.inMonth && day.lessons.length > 0).length).toBeGreaterThan(0);
  });

  it('не выходит за пределы месяца', () => {
    const course = makeCourse(40, 60);
    const plan = buildMonthPlan([course], { [course.id]: makeProgress() }, {}, NOW, NOW);
    const planned = plan.days.filter((day) => day.inMonth && day.lessons.length > 0);

    expect(planned.length).toBeGreaterThan(0);
    expect(plan.overflowLessons).toBeGreaterThan(0);
    expect(planned.at(-1)?.date.getMonth()).toBe(11);
  });
});
