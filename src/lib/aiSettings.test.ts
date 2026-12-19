import { describe, expect, it } from 'vitest';
import type { StorageLike } from './store';
import { getAiProvider } from './aiProviders';
import {
  defaultAiSettings,
  forgetAiKey,
  loadAiSettings,
  resolvedModel,
  saveAiSession,
  saveAiSettings,
} from './aiSettings';

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { values: Map<string, string> } {
  const values = new Map(Object.entries(initial));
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

describe('aiSettings', () => {
  it('по умолчанию предлагает OpenRouter и пустой ключ', () => {
    const defaults = defaultAiSettings();

    expect(defaults.provider).toBe('openrouter');
    expect(defaults.apiKey).toBe('');
    expect(defaults.remember).toBe(false);
    expect(defaults.model).toBe(getAiProvider('openrouter').defaultModel);
    expect(defaults.baseUrl).toBe('http://localhost:11434/v1');
  });

  it('не сохраняет ключ без явного согласия, но помнит провайдера и модель', () => {
    const storage = memoryStorage();

    saveAiSettings(
      { ...defaultAiSettings(), apiKey: 'secret', model: 'test/model', remember: false },
      storage,
    );

    const stored = JSON.parse(storage.values.get('coursewright/ai/v1') ?? '{}') as Record<
      string,
      unknown
    >;
    expect(stored.apiKey).toBeUndefined();
    expect(stored.provider).toBe('openrouter');

    const loaded = loadAiSettings(storage);
    expect(loaded.apiKey).toBe('');
    expect(loaded.model).toBe('test/model');
  });

  it('помнит ключ без запоминания до перезагрузки вкладки', () => {
    saveAiSettings({ ...defaultAiSettings(), apiKey: 'session-key', remember: false });

    expect(loadAiSettings().apiKey).toBe('session-key');
  });

  it('держит набранный ключ в памяти вкладки без запоминания', () => {
    saveAiSession({
      ...defaultAiSettings(),
      provider: 'openai',
      apiKey: 'typed-key',
      remember: false,
    });

    expect(loadAiSettings()).toMatchObject({
      provider: 'openai',
      apiKey: 'typed-key',
      remember: false,
    });
  });

  it('сохраняет и загружает ключ при включённом запоминании', () => {
    const storage = memoryStorage();
    const settings = {
      ...defaultAiSettings(),
      provider: 'openai' as const,
      apiKey: 'sk-secret',
      model: 'gpt-4.1-mini',
      remember: true,
    };

    saveAiSettings(settings, storage);

    expect(loadAiSettings(storage)).toEqual(settings);
  });

  it('переносит старые настройки OpenRouter в новую схему', () => {
    const storage = memoryStorage({
      'coursewright/openrouter/v1': JSON.stringify({
        apiKey: 'old-key',
        model: 'google/gemma-4-26b-a4b-it:free',
        remember: true,
      }),
    });

    const loaded = loadAiSettings(storage);

    expect(loaded).toMatchObject({
      provider: 'openrouter',
      apiKey: 'old-key',
      model: 'google/gemma-4-26b-a4b-it:free',
      remember: true,
    });

    saveAiSettings(loaded, storage);
    expect(storage.values.has('coursewright/openrouter/v1')).toBe(false);
    expect(storage.values.has('coursewright/ai/v1')).toBe(true);
  });

  it('заменяет удалённую из OpenRouter модель на актуальную', () => {
    const storage = memoryStorage({
      'coursewright/ai/v1': JSON.stringify({
        provider: 'openrouter',
        apiKey: 'secret',
        model: 'google/gemini-2.0-flash-exp:free',
        remember: true,
      }),
    });

    expect(loadAiSettings(storage)).toMatchObject({
      provider: 'openrouter',
      model: getAiProvider('openrouter').defaultModel,
    });
  });

  it('не теряет адрес своего сервера и не подставляет чужую модель', () => {
    const storage = memoryStorage({
      'coursewright/ai/v1': JSON.stringify({
        provider: 'custom',
        baseUrl: 'https://llm.example.com/v1',
        model: 'qwen3:8b',
        remember: false,
      }),
    });

    const loaded = loadAiSettings(storage);
    expect(loaded.provider).toBe('custom');
    expect(loaded.baseUrl).toBe('https://llm.example.com/v1');
    expect(loaded.model).toBe('qwen3:8b');
    expect(loaded.apiKey).toBe('');
  });

  it('возвращает настройки по умолчанию для битых данных', () => {
    const storage = memoryStorage({ 'coursewright/ai/v1': '{не json' });

    expect(loadAiSettings(storage)).toEqual(defaultAiSettings());
  });

  it('подставляет модель провайдера, если поле очистили', () => {
    const settings = { ...defaultAiSettings(), provider: 'gemini' as const, model: '  ' };

    expect(resolvedModel(settings)).toBe(getAiProvider('gemini').defaultModel);
  });

  it('стирает сохранённый ключ, если запоминание выключили', () => {
    const storage = memoryStorage();
    saveAiSettings({ ...defaultAiSettings(), apiKey: 'secret', remember: true }, storage);

    saveAiSettings({ ...defaultAiSettings(), apiKey: 'secret', remember: false }, storage);

    const stored = JSON.parse(storage.values.get('coursewright/ai/v1') ?? '{}') as Record<
      string,
      unknown
    >;
    expect(stored.apiKey).toBeUndefined();
    expect(loadAiSettings(storage).apiKey).toBe('');
  });

  it('забывает ключ и в памяти вкладки, и в localStorage, сохраняя провайдера и модель', () => {
    const storage = memoryStorage();
    const settings = {
      ...defaultAiSettings(),
      provider: 'openai' as const,
      apiKey: 'sk-secret',
      model: 'gpt-4.1-mini',
      remember: true,
    };
    saveAiSettings(settings, storage);

    forgetAiKey(storage);

    const stored = JSON.parse(storage.values.get('coursewright/ai/v1') ?? '{}') as Record<
      string,
      unknown
    >;
    expect(stored.apiKey).toBeUndefined();
    expect(stored.provider).toBe('openai');
    expect(stored.model).toBe('gpt-4.1-mini');
    expect(stored.remember).toBe(true);
    expect(loadAiSettings(storage).apiKey).toBe('');
    expect(loadAiSettings().apiKey).toBe('');
  });

  it('удаляет старый ключ OpenRouter даже при повреждённых новых настройках', () => {
    const storage = memoryStorage({
      'coursewright/ai/v1': '{не json',
      'coursewright/openrouter/v1': JSON.stringify({
        apiKey: 'sk-old',
        model: 'test/model',
        remember: true,
      }),
    });
    saveAiSession({ ...defaultAiSettings(), apiKey: 'tab-key' });

    forgetAiKey(storage);

    expect(storage.values.has('coursewright/ai/v1')).toBe(false);
    expect(storage.values.has('coursewright/openrouter/v1')).toBe(false);
    expect(loadAiSettings().apiKey).toBe('');
  });
});
