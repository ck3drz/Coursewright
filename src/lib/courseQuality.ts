import type { CourseBlueprint, Lesson } from '../types';

export interface QualityNote {
  path: string;
  message: string;
}

const PLACEHOLDER_HOSTS = [
  'example.com',
  'example.org',
  'example.net',
  'localhost',
  '127.0.0.1',
  'site.com',
  'your-site.com',
  'mysite.com',
  'domain.com',
];

const PLACEHOLDER_TEXT = [
  /lorem ipsum/i,
  /\bTODO\b/,
  /\bTBD\b/,
  /\[(?:вставьте|вставить)[^\]]*\]/i,
  /здесь будет (?:текст|материал|урок|содержание)/i,
  /текст[- ]заглушка/i,
  /заполните этот раздел/i,
];

function stripMarkup(content: string): string {
  return content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/[#>*_~\\|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function proseLength(content: string): number {
  return stripMarkup(content).length;
}

function normalizeTitle(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeContent(content: string): string {
  return content
    .toLowerCase()
    .replace(/```[a-z]*/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[#>*_`~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function placeholderMarker(content: string): string | null {
  for (const pattern of PLACEHOLDER_TEXT) {
    const match = pattern.exec(content);
    if (match) return match[0];
  }
  return null;
}

function suspiciousResource(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return 'адрес не разбирается как ссылка';
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  if (PLACEHOLDER_HOSTS.includes(host) || /\.(example|test|invalid|localhost)$/.test(host)) {
    return `домен ${host} — заглушка`;
  }
  if (url.includes('...') || url.includes('…')) {
    return 'в адресе многоточие вместо пути';
  }
  return null;
}

/**
 * Замечания к одному уроку. Это советы, а не ошибки схемы:
 * импорт не блокируется, но пользователь видит, что стоит поправить.
 */
export function lessonQualityNotes(lesson: Lesson, path = ''): QualityNote[] {
  if (!lesson.content.trim()) return [];

  const notes: QualityNote[] = [];
  const title = lesson.title.trim() || 'без названия';
  const push = (message: string) => notes.push({ path, message });

  const marker = placeholderMarker(lesson.content);
  if (marker) {
    push(
      `В уроке «${title}» осталась заглушка «${marker}». Замените её настоящим материалом.`,
    );
  }

  if (/^\s*#\s/m.test(lesson.content.replace(/```[\s\S]*?```/g, ''))) {
    push(
      `В уроке «${title}» есть заголовок первого уровня («#»). На странице уже показывается название урока — начните материал с «##».`,
    );
  }

  const fences = lesson.content.match(/^\s*```/gm)?.length ?? 0;
  if (fences % 2 === 1) {
    push(`В уроке «${title}» не закрыт блок кода: проверьте тройные обратные кавычки.`);
  }

  const prose = proseLength(lesson.content);
  if (lesson.estimated_minutes >= 40 && prose < 400) {
    push(
      `В уроке «${title}» почти нет текста для ${lesson.estimated_minutes} минут: ${prose} символов без разметки. Добавьте объяснение и примеры.`,
    );
  }

  for (const resource of lesson.resources) {
    const problem = suspiciousResource(resource.url);
    if (problem) {
      push(
        `В уроке «${title}» ссылка «${resource.title}» ведёт на заглушку: ${problem}. Замените её настоящим источником.`,
      );
    }
  }

  const quiz = lesson.quiz;
  if (quiz) {
    if (quiz.questions.length < 3) {
      push(
        `В уроке «${title}» тест из ${quiz.questions.length} ${quiz.questions.length === 1 ? 'вопроса' : 'вопросов'} — для проверки понимания нужно 3–5.`,
      );
    }

    const repeatedOptions = quiz.questions.filter(
      (question) =>
        new Set(question.options.map((option) => option.trim().toLowerCase())).size <
        question.options.length,
    ).length;
    if (repeatedOptions > 0) {
      push(`В уроке «${title}» в вопросах теста повторяются варианты ответа (${repeatedOptions}).`);
    }

    const withoutExplanation = quiz.questions.filter(
      (question) => !question.explanation || question.explanation.trim().length < 10,
    ).length;
    if (withoutExplanation > 0) {
      push(`В уроке «${title}» у ${withoutExplanation} вопросов нет объяснения ответа.`);
    }

    const narrowOptions = quiz.questions.filter((question) => question.options.length < 3).length;
    if (narrowOptions > 0) {
      push(
        `В уроке «${title}» в ${narrowOptions} вопросах меньше трёх вариантов — ответ угадывается.`,
      );
    }

    if (quiz.questions.length >= 4) {
      const positions = new Set(quiz.questions.map((question) => question.correct));
      if (positions.size === 1) {
        push(
          `В уроке «${title}» правильный ответ всегда на позиции ${quiz.questions[0].correct + 1} — переставьте варианты.`,
        );
      }
    }
  }

  return notes;
}

/**
 * Проверка всего курса: качество уроков плюс повторы и баланс теории с практикой.
 * Демо-курс должен проходить её без замечаний.
 */
export function analyzeCourse(course: CourseBlueprint): QualityNote[] {
  const notes: QualityNote[] = [];
  const titles = new Map<string, string>();
  const contents = new Map<string, string>();
  let lessonsTotal = 0;
  let practiceLessons = 0;
  let quizLessons = 0;

  course.modules.forEach((module, moduleIndex) => {
    module.lessons.forEach((lesson, lessonIndex) => {
      lessonsTotal += 1;
      const path = `modules[${moduleIndex}].lessons[${lessonIndex}]`;
      const title = lesson.title.trim() || 'без названия';

      notes.push(...lessonQualityNotes(lesson, path));

      const titleKey = normalizeTitle(lesson.title);
      const firstTitle = titles.get(titleKey);
      if (firstTitle) {
        notes.push({
          path,
          message: `Урок «${title}» повторяет название урока «${firstTitle}». Переименуйте, чтобы различать их по прогрессу.`,
        });
      } else {
        titles.set(titleKey, title);
      }

      const contentKey = normalizeContent(lesson.content);
      if (contentKey.length >= 300) {
        const firstContent = contents.get(contentKey);
        if (firstContent) {
          notes.push({
            path,
            message: `Материал урока «${title}» дословно повторяет урок «${firstContent}». Перепишите или объедините их.`,
          });
        } else {
          contents.set(contentKey, title);
        }
      }

      if (lesson.type === 'exercise' || lesson.type === 'project') practiceLessons += 1;
      if (lesson.type === 'quiz') quizLessons += 1;
    });
  });

  if (lessonsTotal >= 6 && practiceLessons === 0) {
    notes.push({
      path: 'modules',
      message: `В курсе ${lessonsTotal} уроков, но нет ни упражнений, ни проектов — добавьте практику.`,
    });
  }

  if (lessonsTotal >= 8 && quizLessons === 0) {
    notes.push({
      path: 'modules',
      message: `В курсе ${lessonsTotal} уроков, но нет проверочных уроков — добавьте тест, чтобы человек мог проверить себя.`,
    });
  }

  return notes;
}
