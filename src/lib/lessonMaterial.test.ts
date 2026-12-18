import { describe, expect, it } from 'vitest';
import { demoBlueprint } from '../data/demo';
import {
  buildLessonPrompt,
  lessonLengthRange,
  parseLessonMaterial,
  summarizeLesson,
} from './lessonMaterial';

describe('parseLessonMaterial', () => {
  it('принимает обычный Markdown', () => {
    const markdown = '## Переменные\n\nПеременная хранит значение. Пример: `age = 28`.';
    const result = parseLessonMaterial(markdown);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.patch.content).toContain('Переменная хранит значение');
      expect(result.patch.resources).toBeUndefined();
    }
  });

  it('принимает JSON урока с материалами', () => {
    const content = `## Что такое функция\n\n${'Функция возвращает результат. '.repeat(12)}`;
    const raw = JSON.stringify({
      title: 'Функции',
      type: 'reading',
      estimated_minutes: 30,
      content,
      resources: [{ title: 'Документация', url: 'https://docs.python.org/3/' }],
    });

    const result = parseLessonMaterial(raw);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.patch.content).toBe(content);
      expect(result.patch.resources?.[0].title).toBe('Документация');
    }
  });

  it('проверяет тест внутри материала', () => {
    const raw = JSON.stringify({
      content: 'Материал урока',
      quiz: {
        pass_score: 80,
        questions: [{ prompt: 'Вопрос', options: ['A', 'B'], correct: 5 }],
      },
    });

    const result = parseLessonMaterial(raw);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues[0].path).toBe('quiz.questions[0].correct');
    }
  });

  it('снимает markdown-обёртку вокруг JSON', () => {
    const raw = '```json\n{"content":"## Текст\\n\\nМатериал"}\n```';
    const result = parseLessonMaterial(raw);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.patch.content).toContain('## Текст');
  });
});

describe('buildLessonPrompt', () => {
  it('подставляет контекст курса и урока', () => {
    const prompt = buildLessonPrompt(demoBlueprint, 0, 0);
    expect(prompt).toContain('Python за 4 недели');
    expect(prompt).toContain('Как работает Python и где писать код');
    expect(prompt).toContain('Карта курса');
    expect(prompt).toContain('(текущий)');
    expect(prompt).toContain('1500–2700');
    expect(prompt).toContain('Следующий урок');
    expect(prompt).toContain('не используй «#»');
    expect(prompt).toContain('свяжи результат обучения, объяснение, пример и самостоятельное применение');
  });

  it('добавляет требование теста для quiz-урока', () => {
    const prompt = buildLessonPrompt(demoBlueprint, 1, 3);
    expect(prompt).toContain('Этот урок — тест');
    expect(prompt).toContain('3–5 вопросов');
    expect(prompt).toContain('explanation');
    expect(prompt).toContain('"quiz"');
  });

  it('передаёт пройденное, чтобы уроки не повторялись', () => {
    const prompt = buildLessonPrompt(demoBlueprint, 1, 0);
    expect(prompt).toContain('Уже разобрано в предыдущих уроках');
    expect(prompt).toContain('Python — это язык');
    expect(prompt).not.toContain('→ Как работает Python');
  });

  it('просит оформлять формулы в LaTeX', () => {
    const prompt = buildLessonPrompt(demoBlueprint, 0, 0);
    expect(prompt).toContain('LaTeX');
    expect(prompt).toContain('$$...$$');
    expect(prompt).toContain('\\[...\\]');
    expect(prompt).toContain('\\(...\\)');
    expect(prompt).toContain('$...$');
  });
});

describe('lessonLengthRange', () => {
  it('масштабирует объём по длительности', () => {
    expect(lessonLengthRange(15)).toEqual({ min: 1200, max: 2400 });
    expect(lessonLengthRange(25)).toEqual({ min: 1500, max: 2700 });
    expect(lessonLengthRange(120)).toEqual({ min: 2800, max: 4000 });
  });
});

describe('summarizeLesson', () => {
  it('собирает подзаголовки', () => {
    expect(summarizeLesson('## Переменные\n\nТекст.\n\n## Типы\n\nЕщё текст.')).toBe(
      'Переменные; Типы',
    );
  });

  it('падает до первого предложения', () => {
    expect(summarizeLesson('Python — это язык. Он читает файл.')).toBe('Python — это язык.');
  });

  it('берёт больше текста, если первое предложение — одно слово', () => {
    expect(summarizeLesson('Задача. Напишите программу, которая считает сумму.')).toContain(
      'Напишите программу',
    );
  });

  it('обрезает длинную выжимку', () => {
    const summary = summarizeLesson('Слово '.repeat(100), 20);
    expect(summary.length).toBeLessThanOrEqual(20);
    expect(summary.endsWith('…')).toBe(true);
  });
});
