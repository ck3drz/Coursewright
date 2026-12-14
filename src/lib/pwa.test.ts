import { describe, expect, it } from 'vitest';
import {
  detectStandalone,
  isIos,
  isNewSession,
  isStandalone,
  requestPersistentStorage,
} from './pwa';

describe('isStandalone', () => {
  it('считает установленным отдельное окно и iOS-режим', () => {
    expect(isStandalone('standalone')).toBe(true);
    expect(isStandalone('browser', true)).toBe(true);
    expect(isStandalone('browser')).toBe(false);
    expect(isStandalone('minimal-ui')).toBe(false);
  });
});

describe('detectStandalone', () => {
  it('в среде без window считает, что приложение открыто в браузере', () => {
    expect(detectStandalone()).toBe(false);
  });
});

describe('isIos', () => {
  it('узнаёт iPhone, iPad и iPod', () => {
    expect(isIos('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe(true);
    expect(isIos('Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)')).toBe(true);
    expect(isIos('Mozilla/5.0 (Linux; Android 15)')).toBe(false);
    expect(isIos('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe(false);
  });
});

describe('isNewSession', () => {
  it('возвращает true только при первом вызове в сессии', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        values.set(key, value);
      },
      removeItem: (key: string) => {
        values.delete(key);
      },
    };

    expect(isNewSession(storage)).toBe(true);
    expect(isNewSession(storage)).toBe(false);
  });

  it('не падает, если хранилище недоступно', () => {
    const storage = {
      getItem: () => {
        throw new Error('private mode');
      },
      setItem: () => undefined,
      removeItem: () => undefined,
    };

    expect(isNewSession(storage)).toBe(false);
    expect(isNewSession(null)).toBe(false);
  });
});

describe('requestPersistentStorage', () => {
  it('не просит повторно, если данные уже защищены', async () => {
    let persistCalls = 0;
    const manager = {
      persisted: async () => true,
      persist: async () => {
        persistCalls += 1;
        return true;
      },
    };

    await expect(requestPersistentStorage(manager)).resolves.toBe(true);
    expect(persistCalls).toBe(0);
  });

  it('возвращает отказ браузера без исключения', async () => {
    const manager = {
      persisted: async () => false,
      persist: async () => false,
    };

    await expect(requestPersistentStorage(manager)).resolves.toBe(false);
  });

  it('молча переживает отсутствие Storage API и ошибки', async () => {
    await expect(requestPersistentStorage(null)).resolves.toBe(false);

    const broken = {
      persisted: async () => {
        throw new Error('denied');
      },
      persist: async () => true,
    };
    await expect(requestPersistentStorage(broken)).resolves.toBe(false);
  });
});
