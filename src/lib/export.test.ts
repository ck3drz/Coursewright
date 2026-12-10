import { describe, expect, it } from 'vitest';
import type { Course, CourseProgress } from '../types';
import { demoBlueprint } from '../data/demo';
import { courseToJson, courseToMarkdown, safeFileName } from './export';
import { validateBlueprint } from './validate';

const course: Course = {
  ...structuredClone(demoBlueprint),
  id: 'internal-id',
  createdAt: 123,
  source: 'import',
};

const progress: CourseProgress = {
  done: { '0.0': true },
  notes: { '0.0': 'личная заметка' },
  blocks: [{ id: 'block-1', title: 'Моя шпаргалка', content: '## Личное', createdAt: 1 }],
};

describe('export', () => {
  it('выгружает JSON без внутренних полей', () => {
    const json = courseToJson(course);
    expect(json).not.toContain('internal-id');
    expect(json).not.toContain('createdAt');

    const parsed: unknown = JSON.parse(json);
    const validation = validateBlueprint(parsed);
    expect(validation.ok).toBe(true);
  });

  it('выгружает Markdown с чекбоксами и прогрессом', () => {
    const markdown = courseToMarkdown(course, progress);
    expect(markdown).toContain('# Python за 4 недели');
    expect(markdown).toContain('[x] 1.1');
    expect(markdown).toContain('[ ] 1.2');
    expect(markdown).toContain('Прогресс:** 1 из 14');
    expect(markdown).toContain('## Мои блоки');
    expect(markdown).toContain('### Моя шпаргалка');
    expect(markdown).not.toContain('личная заметка');
  });

  it('делает безопасное имя файла', () => {
    expect(safeFileName('Python за 4 недели')).toBe('python-за-4-недели');
    expect(safeFileName('   ')).toBe('course');
  });
});
