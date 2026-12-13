import { describe, expect, it } from 'vitest';
import type { StorageLike } from './store';
import { parseTheme, readStoredTheme, resolveTheme, THEME_STORAGE_KEY, writeStoredTheme } from './theme';

function memoryStorage(initial?: string): StorageLike & { value: string | null } {
  const store = {
    value: initial ?? null,
    getItem: () => store.value,
    setItem: (_key: string, next: string) => {
      store.value = next;
    },
    removeItem: () => {
      store.value = null;
    },
  };
  return store;
}

describe('theme', () => {
  it('принимает только light и dark', () => {
    expect(parseTheme('dark')).toBe('dark');
    expect(parseTheme('light')).toBe('light');
    expect(parseTheme('system')).toBeNull();
    expect(parseTheme(null)).toBeNull();
  });

  it('выбранная тема важнее системной', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('без выбора следует системной теме', () => {
    expect(resolveTheme(null, true)).toBe('dark');
    expect(resolveTheme(null, false)).toBe('light');
  });

  it('сохраняет и читает выбор', () => {
    const storage = memoryStorage();
    writeStoredTheme('dark', storage);
    expect(storage.value).toBe('dark');
    expect(readStoredTheme(storage)).toBe('dark');
  });

  it('игнорирует битое значение в хранилище', () => {
    const storage = memoryStorage('purple');
    expect(readStoredTheme(storage)).toBeNull();
  });

  it('использует отдельный ключ, не трогая библиотеку', () => {
    expect(THEME_STORAGE_KEY).toBe('coursewright/theme/v1');
    expect(THEME_STORAGE_KEY).not.toBe('coursewright/state/v1');
  });
});
