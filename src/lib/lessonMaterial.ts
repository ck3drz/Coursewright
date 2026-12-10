import { SCHEMA_ID, type CourseBlueprint, type LessonResource, type Quiz } from '../types';
import { parseLenientJson, validateBlueprint, type ValidationIssue } from './validate';

export interface LessonPatch {
  content: string;
  resources?: LessonResource[];
  quiz?: Quiz;
}

export type LessonMaterialResult =
  | { ok: true; patch: LessonPatch; warnings: string[] }
  | { ok: false; issues: ValidationIssue[] };

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function stripFence(raw: string): string {
  const match = /^```(?:markdown|md|json)?\s*([\s\S]*?)\s*```$/i.exec(raw.trim());
  return match ? match[1].trim() : raw.trim();
}

export function parseLessonMaterial(raw: string): LessonMaterialResult {
  const source = raw.trim();
  if (!source) {
    return {
      ok: false,
      issues: [{ path: '', message: 'Вставьте ответ нейросети: JSON урока или Markdown.' }],
    };
  }

  const text = stripFence(source);
  const looksJson = text.startsWith('{') || (text.includes('{') && /"content"\s*:/.test(text));

  if (!looksJson) {
    return {
      ok: true,
      patch: { content: text },
      warnings:
        text.length < 300
          ? ['Текст короче 300 символов — проверьте, что материал получился полным.']
          : [],
    };
  }

  const parsed = parseLenientJson(text);
  if (!parsed.ok) return parsed;

  const record = asRecord(parsed.value);
  if (!record) {
    return {
      ok: false,
      issues: [{ path: '', message: 'Ответ должен быть JSON-объектом урока.' }],
    };
  }

  const sourceRecord = asRecord(record.lesson) ?? record;
  const wrapped = {
    schema: SCHEMA_ID,
    title: 'Материал урока',
    modules: [
      {
        title: 'Модуль',
        lessons: [
          {
            title:
              typeof sourceRecord.title === 'string' && sourceRecord.title.trim()
                ? sourceRecord.title
                : 'Урок',
            type: typeof sourceRecord.type === 'string' ? sourceRecord.type : 'reading',
            estimated_minutes:
              typeof sourceRecord.estimated_minutes === 'number'
                ? sourceRecord.estimated_minutes
                : 1,
            content: typeof sourceRecord.content === 'string' ? sourceRecord.content : '',
            ...(sourceRecord.resources !== undefined ? { resources: sourceRecord.resources } : {}),
            ...(sourceRecord.quiz !== undefined ? { quiz: sourceRecord.quiz } : {}),
          },
        ],
      },
    ],
  };

  const result = validateBlueprint(wrapped);
  if (!result.ok) {
    return {
      ok: false,
      issues: result.issues.map((issue) => ({
        ...issue,
        path:
          issue.path.replace(/^modules\[0\]\.lessons\[0\]\.?/, '') || 'урок',
      })),
    };
  }

  const lesson = result.course.modules[0].lessons[0];
  return {
    ok: true,
    patch: {
      content: lesson.content,
      ...(lesson.resources.length > 0 ? { resources: lesson.resources } : {}),
      ...(lesson.quiz ? { quiz: lesson.quiz } : {}),
    },
    warnings: result.warnings,
  };
}

export function buildLessonPrompt(
  course: CourseBlueprint,
  moduleIndex: number,
  lessonIndex: number,
): string {
  const module = course.modules[moduleIndex];
  const lesson = module?.lessons[lessonIndex];
  if (!module || !lesson) return '';

  const flat = course.modules.flatMap((item, mi) =>
    item.lessons.map((flatLesson, li) => ({ item, mi, flatLesson, li })),
  );
  const position = flat.findIndex((entry) => entry.mi === moduleIndex && entry.li === lessonIndex);
  const previous = position > 0 ? flat[position - 1] : null;
  const next = position >= 0 && position < flat.length - 1 ? flat[position + 1] : null;

  const neighbours = [
    previous ? `— Предыдущий урок: ${previous.flatLesson.title} (${previous.item.title})` : '',
    next ? `— Следующий урок: ${next.flatLesson.title} (${next.item.title})` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const quizRule =
    lesson.type === 'quiz'
      ? `\nЭтот урок — тест. Добавь объект quiz с 3–5 вопросами, 3–4 вариантами, полем correct (индекс правильного) и объяснением каждого ответа.`
      : '';

  return `Ты — методист и автор учебного материала. Нужно написать ОДИН урок существующего курса, а не весь курс и не план.

Контекст курса:
— Курс: «${course.title}»
— Цель: ${course.goal ?? 'не указана'}
— Аудитория: ${course.audience ?? 'не указана'}
— Срок: ${course.duration ?? 'не указан'}
— Модуль: ${module.title}${module.description ? ` — ${module.description}` : ''}
— Урок: «${lesson.title}»
— Тип урока: ${lesson.type}
— Ориентировочная длительность: ${lesson.estimated_minutes} мин
${neighbours}

Верни ТОЛЬКО валидный JSON одного урока без пояснений и без markdown-обёртки:

{
  "title": "${lesson.title}",
  "type": "${lesson.type}",
  "estimated_minutes": ${lesson.estimated_minutes},
  "content": "Markdown-конспект урока",
  "resources": [
    { "title": "Название материала", "url": "https://..." }
  ]
}

Требования к content:
— самостоятельный материал, который проходят на платформе, не открывая ссылки;
— 1500–3500 символов: объяснение с нуля, 2–4 примера, типичные ошибки, что проверить после урока;
— Markdown: подзаголовки, списки, блоки кода;
— не писать «см. материалы» или «изучите самостоятельно» вместо объяснения.

resources — 1–3 реальные ссылки для углубления.${quizRule}

Не повторяй дословно другие уроки и не добавляй темы, которых нет в плане.`;
}
