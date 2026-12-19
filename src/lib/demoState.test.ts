import { describe, expect, it } from 'vitest';
import type { StorageLike } from './store';
import { STORAGE_KEY } from './store';
import { DEMO_STORAGE_KEY, emptyDemoState, loadDemoState, saveDemoState } from './demoState';

function memoryStorage(): StorageLike & { values: Map<string, string> } {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}

describe('demoState', () => {
  it('хранит демо отдельно от настоящей библиотеки', () => {
    expect(DEMO_STORAGE_KEY).not.toBe(STORAGE_KEY);

    const storage = memoryStorage();
    const demo = emptyDemoState();
    demo.progress.done['0.0'] = true;
    demo.progress.notes['0.0'] = 'мысль';

    saveDemoState(demo, storage);

    expect(storage.values.has(DEMO_STORAGE_KEY)).toBe(true);
    expect(storage.values.has(STORAGE_KEY)).toBe(false);

    const loaded = loadDemoState(storage);
    expect(loaded?.course.id).toBe(demo.course.id);
    expect(loaded?.course.source).toBe('demo');
    expect(loaded?.progress.done['0.0']).toBe(true);
    expect(loaded?.progress.notes['0.0']).toBe('мысль');
  });

  it('без сохранённого демо возвращает null', () => {
    expect(loadDemoState(memoryStorage())).toBeNull();
  });

  it('устойчиво читает повреждённые данные', () => {
    const storage = memoryStorage();
    storage.setItem(DEMO_STORAGE_KEY, '{не json');
    expect(loadDemoState(storage)).toBeNull();
  });
});
