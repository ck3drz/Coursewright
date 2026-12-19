import { describe, expect, it } from 'vitest';
import { BRAND_NAME, migrateLegacyStorage, STORAGE_PREFIX, type KeyedStorage } from './brand';

function fakeStorage(initial: Record<string, string>): KeyedStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    get length() {
      return data.size;
    },
    key: (index) => Array.from(data.keys())[index] ?? null,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

describe('brand', () => {
  it('использует название и новый префикс ключей', () => {
    expect(BRAND_NAME).toBe('поинтер');
    expect(STORAGE_PREFIX).toBe('pointer/');
  });

  it('переносит старые ключи на новый префикс и удаляет старые', () => {
    const storage = fakeStorage({
      'coursewright/state/v1': '{"courses":[]}',
      'coursewright/theme/v1': 'dark',
      'other/key': 'keep',
    });
    expect(migrateLegacyStorage(storage)).toBe(2);
    expect(storage.data.get('pointer/state/v1')).toBe('{"courses":[]}');
    expect(storage.data.get('pointer/theme/v1')).toBe('dark');
    expect(storage.data.has('coursewright/state/v1')).toBe(false);
    expect(storage.data.get('other/key')).toBe('keep');
  });

  it('не перезаписывает уже существующие данные на новом префиксе', () => {
    const storage = fakeStorage({
      'coursewright/theme/v1': 'light',
      'pointer/theme/v1': 'dark',
    });
    expect(migrateLegacyStorage(storage)).toBe(0);
    expect(storage.data.get('pointer/theme/v1')).toBe('dark');
    expect(storage.data.has('coursewright/theme/v1')).toBe(false);
  });
});
