import { describe, expect, it } from 'vitest';
import { courseTermStatus, overallPace, trendSeries } from './pace';
import type { Course, CourseProgress } from '../types';

// 120 минут всего: два урока по 60 минут.
const course = {
  id: 'c1',
  title: 'Тест',
  goal: '',
  audience: '',
  duration: '',
  createdAt: 0,
  source: 'import',
  modules: [
    {
      title: 'М1',
      description: '',
      lessons: [
        { title: 'А', type: 'reading', estimated_minutes: 60, content: '', resources: [] },
        { title: 'Б', type: 'reading', estimated_minutes: 60, content: '', resources: [] },
      ],
    },
  ],
} as unknown as Course;

const term = { start: '2026-12-01', deadline: '2026-12-10' }; // 10 дней
const day5 = new Date(2026, 11, 5, 12);

function progressWithDone(keys: string[]): CourseProgress {
  return {
    done: Object.fromEntries(keys.map((key) => [key, true])),
    notes: {},
    courseNote: '',
    blocks: [],
    quiz: {},
    doneAt: {},
  } as CourseProgress;
}

describe('courseTermStatus', () => {
  it('отстаёт, если к середине срока ничего не сделано', () => {
    const status = courseTermStatus(course, undefined, term, day5);
    expect(status.expectedMinutes).toBe(60);
    expect(status.lagMinutes).toBe(60);
    expect(status.state).toBe('behind');
  });

  it('укладывается в график, если выполнено ровно ожидаемое', () => {
    const status = courseTermStatus(course, progressWithDone(['0.0']), term, day5);
    expect(status.lagMinutes).toBe(0);
    expect(status.state).toBe('ontrack');
  });

  it('опережает график, если выполнено больше ожидаемого', () => {
    const status = courseTermStatus(course, progressWithDone(['0.0', '0.1']), term, day5);
    expect(status.state).toBe('ahead');
  });

  it('считает минуты в день, нужные до срока', () => {
    const status = courseTermStatus(course, progressWithDone(['0.0']), term, day5);
    // Осталось 60 минут за 6 дней (с 5 по 10 декабря включительно).
    expect(status.daysLeft).toBe(6);
    expect(status.requiredPerDay).toBe(10);
  });

  it('помечает просроченный срок, если уроки не закрыты', () => {
    const afterDeadline = new Date(2026, 11, 12, 12);
    const status = courseTermStatus(course, progressWithDone(['0.0']), term, afterDeadline);
    expect(status.state).toBe('overdue');
  });
});

describe('trendSeries', () => {
  it('план заканчивается полной суммой минут к сроку', () => {
    const series = trendSeries(course, undefined, term, day5);
    expect(series.plan.length).toBe(10);
    expect(series.plan.at(-1)).toBe(120);
    expect(series.plan[0]).toBe(12);
  });

  it('факт растёт с датой выполнения и не выходит за сегодня', () => {
    const done = progressWithDone(['0.0']);
    done.doneAt = { '0.0': new Date(2026, 11, 3, 10).getTime() };
    const series = trendSeries(course, done, term, day5);
    expect(series.todayIndex).toBe(4);
    expect(series.actual.length).toBe(5);
    expect(series.actual[1]).toBe(0);
    expect(series.actual[2]).toBe(60);
    expect(series.actual[4]).toBe(60);
  });
});

describe('overallPace', () => {
  it('считает минуты за последние 7 дней и требуемый темп по срокам', () => {
    const done = progressWithDone(['0.0']);
    done.doneAt = { '0.0': new Date(2026, 11, 4, 10).getTime() };
    done.term = term;
    const pace = overallPace([course], { c1: done }, day5);
    expect(pace.last7Minutes).toBe(60);
    expect(pace.perDay).toBe(9);
    expect(pace.requiredPerDay).toBe(10);
  });

  it('без сроков требуемый темп не задан', () => {
    const pace = overallPace([course], {}, day5);
    expect(pace.requiredPerDay).toBeNull();
  });
});
