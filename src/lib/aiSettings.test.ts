import { describe, expect, it } from 'vitest';
import type { StorageLike } from './store';
import { defaultAiSettings, loadAiSettings, saveAiSettings } from './aiSettings';

function memoryStorage(): StorageLike & { value: string | null } {
  const store = {
    value: null as string | null,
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

describe('aiSettings', () => {
  it('не сохраняет ключ без явного согласия', () => {
    const storage = memoryStorage();

    saveAiSettings({ apiKey: 'secret', model: 'test/model', remember: false }, storage);

    expect(storage.value).toBeNull();
    expect(loadAiSettings(storage).apiKey).toBe('');
  });

  it('помнит ключ без запоминания до перезагрузки вкладки', () => {
    saveAiSettings({ apiKey: 'session-key', model: 'test/model', remember: false });

    expect(loadAiSettings().apiKey).toBe('session-key');
  });

  it('сохраняет и загружает ключ при включённом запоминании', () => {
    const storage = memoryStorage();

    saveAiSettings({ apiKey: 'secret', model: 'test/model', remember: true }, storage);

    expect(loadAiSettings(storage)).toEqual({
      apiKey: 'secret',
      model: 'test/model',
      remember: true,
    });
  });

  it('возвращает настройки по умолчанию для битых данных', () => {
    const storage = memoryStorage();
    storage.value = '{не json';

    expect(loadAiSettings(storage)).toEqual(defaultAiSettings());
  });

  it('заменяет удалённую из OpenRouter модель на актуальную', () => {
    const storage = memoryStorage();
    storage.value = JSON.stringify({
      apiKey: 'secret',
      model: 'google/gemini-2.0-flash-exp:free',
      remember: true,
    });

    expect(loadAiSettings(storage)).toEqual({
      apiKey: 'secret',
      model: defaultAiSettings().model,
      remember: true,
    });
  });
});
