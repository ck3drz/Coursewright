import { describe, expect, it } from 'vitest';
import { buildSkeletonPrompt, estimateCourseVolume, PROMPT_TEXT } from './prompt';

describe('estimateCourseVolume', () => {
  it('считает недели и часы из диапазона', () => {
    expect(estimateCourseVolume('4 недели', '2–3 часа')).toEqual({
      weeks: 4,
      hours: 10,
      lessons: 15,
    });
  });

  it('переводит месяцы в недели', () => {
    const volume = estimateCourseVolume('2 месяца', '5 часов');
    expect(volume.weeks).toBe(8);
    expect(volume.hours).toBe(40);
  });

  it('понимает дни и минуты', () => {
    const volume = estimateCourseVolume('10 дней', '90 минут');
    expect(volume.weeks).toBe(1.4);
    expect(volume.hours).toBe(2.1);
  });

  it('держит границы количества уроков', () => {
    expect(estimateCourseVolume('100 недель', '40 часов').lessons).toBe(30);
    expect(estimateCourseVolume('1 неделя', '1 час').lessons).toBe(4);
  });

  it('не выдумывает объём, если чисел нет', () => {
    expect(estimateCourseVolume('семестр', 'сколько получится')).toEqual({
      weeks: null,
      hours: null,
      lessons: null,
    });
  });

  it('не строит ориентир для курса короче получаса', () => {
    expect(estimateCourseVolume('1 день', '15 минут').hours).toBeNull();
  });
});

describe('buildSkeletonPrompt', () => {
  it('подставляет посчитанный объём', () => {
    const prompt = buildSkeletonPrompt({
      topic: 'Python',
      audience: 'Новичкам',
      duration: '4 недели',
      hoursPerWeek: '2–3 часа',
    });

    expect(prompt).toContain('около 10 ч');
    expect(prompt).toContain('15 уроков');
    expect(prompt).toContain(
      'Кому: Новичкам. Срок: 4 недели. Сколько времени в неделю: 2–3 часа.',
    );
    expect(prompt).not.toContain('ТЕМА КУРСА');
    expect(prompt).not.toContain('АУДИТОРИЯ');
  });

  it('оставляет ручной расчёт, если объём не разобрать', () => {
    const prompt = buildSkeletonPrompt({
      topic: 'Python',
      duration: 'семестр',
      hoursPerWeek: 'сколько получится',
    });

    expect(prompt).toContain('Объём: посчитай его сам');
    expect(prompt).not.toContain('примерно');
  });

  it('добавляет цель обучения, если она указана', () => {
    const prompt = buildSkeletonPrompt({
      topic: 'Python',
      audience: 'Новичкам',
      goal: 'научиться писать скрипты',
      duration: '4 недели',
      hoursPerWeek: '2–3 часа',
    });

    expect(prompt).toContain('Цель обучения: научиться писать скрипты.');
    expect(prompt).toContain(
      'Кому: Новичкам. Срок: 4 недели. Сколько времени в неделю: 2–3 часа.',
    );
  });

  it('требует проект в финале и запрещает повторять названия', () => {
    const prompt = buildSkeletonPrompt({ topic: 'Python' });

    expect(prompt).toContain('небольшой проект');
    expect(prompt).toContain('не повторяй названия уроков');
    expect(prompt).toContain('description формулируй как результат');
  });
});

describe('PROMPT_TEXT', () => {
  it('просит оформлять формулы в LaTeX', () => {
    expect(PROMPT_TEXT).toContain('LaTeX');
    expect(PROMPT_TEXT).toContain('$$...$$');
    expect(PROMPT_TEXT).toContain('\\[...\\]');
    expect(PROMPT_TEXT).toContain('\\(...\\)');
    expect(PROMPT_TEXT).toContain('$...$');
  });
});
