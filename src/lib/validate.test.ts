import { describe, expect, it } from 'vitest';
import { demoBlueprint } from '../data/demo';
import { parseBlueprintText, validateBlueprint } from './validate';

function wrapInFence(json: string): string {
  return `Вот ваш план:\n\n\`\`\`json\n${json}\n\`\`\`\n\nГотово.`;
}

describe('parseBlueprintText', () => {
  it('принимает демо-курс', () => {
    const result = parseBlueprintText(JSON.stringify(demoBlueprint));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.course.modules).toHaveLength(4);
      expect(result.warnings).toHaveLength(0);
    }
  });

  it('снимает markdown-обёртку и текст вокруг JSON', () => {
    const result = parseBlueprintText(wrapInFence(JSON.stringify(demoBlueprint)));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.course.title).toBe('Python за 4 недели');
  });

  it('чинит висячие запятые и умные кавычки', () => {
    const broken = `{
      “schema”: “course-blueprint/v1”,
      “title”: “Курс”,
      “modules”: [
        {
          “title”: “Модуль”,
          “lessons”: [
            { “title”: “Урок”, “type”: “reading”, “estimated_minutes”: 10, }
          ],
        }
      ],
    }`;

    const result = parseBlueprintText(broken);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.course.title).toBe('Курс');
      expect(result.warnings[0]).toMatch(/поправили/);
    }
  });

  it('сообщает об ошибке синтаксиса с позицией', () => {
    const result = parseBlueprintText('{ "schema": "course-blueprint/v1", "title": }');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues[0].message).toMatch(/Синтаксическая ошибка|Не удалось разобрать/);
    }
  });

  it('отклоняет пустой ввод', () => {
    const result = parseBlueprintText('   ');
    expect(result.ok).toBe(false);
  });

  it('отклоняет чужую версию схемы', () => {
    const result = validateBlueprint({ ...demoBlueprint, schema: 'course-blueprint/v2' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].path).toBe('schema');
  });

  it('показывает путь до неверного типа урока', () => {
    const course = structuredClone(demoBlueprint);
    course.modules[0].lessons[0].type = 'podcast' as never;
    const result = validateBlueprint(course);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues[0].path).toBe('modules[0].lessons[0].type');
      expect(result.issues[0].message).toContain('podcast');
    }
  });

  it('отклоняет курс без модулей', () => {
    const result = validateBlueprint({ schema: 'course-blueprint/v1', title: 'Курс', modules: [] });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.some((issue) => issue.path === 'modules')).toBe(true);
  });

  it('отклоняет нецелую длительность урока', () => {
    const course = structuredClone(demoBlueprint);
    course.modules[0].lessons[0].estimated_minutes = 12.5;
    const result = validateBlueprint(course);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues[0].path).toBe('modules[0].lessons[0].estimated_minutes');
    }
  });

  it('предупреждает, если материал заменили ссылками', () => {
    const course = structuredClone(demoBlueprint);
    course.modules[0].lessons[0].content = 'Подробнее в материалах: https://example.com';
    const result = validateBlueprint(course);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.warnings.join(' ')).toMatch(/почти нет текста/);
    }
  });

  it('принимает тест в уроке', () => {
    const result = validateBlueprint(structuredClone(demoBlueprint));
    expect(result.ok).toBe(true);
    if (result.ok) {
      const quizLesson = result.course.modules[1].lessons[3];
      expect(quizLesson.type).toBe('quiz');
      expect(quizLesson.quiz?.questions).toHaveLength(3);
      expect(quizLesson.quiz?.pass_score).toBe(80);
    }
  });

  it('проверяет индекс правильного ответа', () => {
    const course = structuredClone(demoBlueprint);
    const quizLesson = course.modules[1].lessons[3];
    if (quizLesson.quiz) quizLesson.quiz.questions[0].correct = 9;

    const result = validateBlueprint(course);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((issue) => issue.path.endsWith('quiz.questions[0].correct'))).toBe(true);
    }
  });

  it('предупреждает о тесте без вопросов', () => {
    const course = structuredClone(demoBlueprint);
    delete course.modules[1].lessons[3].quiz;

    const result = validateBlueprint(course);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.warnings.join(' ')).toMatch(/нет вопросов/);
    }
  });

  it('отклоняет слишком длинный адрес ссылки', () => {
    const course = structuredClone(demoBlueprint);
    course.modules[0].lessons[0].resources = [
      { title: 'Документация', url: `https://example.com/${'a'.repeat(2048)}` },
    ];

    const result = validateBlueprint(course);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues[0].path).toBe('modules[0].lessons[0].resources[0].url');
      expect(result.issues[0].message).toMatch(/Слишком длинный адрес/);
    }
  });

  it('отклоняет курс с чрезмерным общим объёмом материалов', () => {
    const course = structuredClone(demoBlueprint);
    const template = course.modules[0].lessons[0];
    course.modules = [
      {
        title: 'Модуль',
        lessons: Array.from({ length: 21 }, (_, index) => ({
          ...template,
          title: `Урок ${index + 1}`,
          content: 'а'.repeat(50_000),
          resources: [],
        })),
      },
    ];

    const result = validateBlueprint(course);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((issue) => /общий объём/.test(issue.message))).toBe(true);
    }
  });

  it('отклоняет слишком большой JSON до разбора', () => {
    const result = parseBlueprintText(' '.repeat(2_000_001));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues[0].message).toMatch(/Слишком большой JSON/);
    }
  });

  it('не портит кавычки и запятые внутри строк при починке JSON', () => {
    const course = structuredClone(demoBlueprint);
    const content = 'Текст с “кавычками”, и ,} внутри строки.';
    course.modules[0].lessons[0].content = content;
    const broken = JSON.stringify(course, null, 2).replace(/\n}$/, ',\n}');

    const result = parseBlueprintText(broken);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.course.modules[0].lessons[0].content).toBe(content);
    }
  });
});
