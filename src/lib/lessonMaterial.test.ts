import { describe, expect, it } from 'vitest';
import { demoBlueprint } from '../data/demo';
import { buildLessonPrompt, parseLessonMaterial } from './lessonMaterial';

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
    expect(prompt).toContain('Модуль');
    expect(prompt).toContain('1500–3500');
    expect(prompt).toContain('Следующий урок');
  });

  it('добавляет требование теста для quiz-урока', () => {
    const prompt = buildLessonPrompt(demoBlueprint, 1, 3);
    expect(prompt).toContain('Этот урок — тест');
    expect(prompt).toContain('quiz');
  });
});
