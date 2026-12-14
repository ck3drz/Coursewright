import type { StorageLike } from './store';

export const PWA_SESSION_KEY = 'coursewright/pwa/session';

export function isStandalone(displayMode: string, navigatorStandalone = false): boolean {
  return displayMode === 'standalone' || navigatorStandalone;
}

interface NavigatorStandalone extends Navigator {
  standalone?: boolean;
}

/** Определяет, открыто ли приложение в отдельном окне прямо сейчас. */
export function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const navigatorStandalone = (navigator as NavigatorStandalone).standalone === true;
  const displayMode = window.matchMedia?.('(display-mode: standalone)').matches
    ? 'standalone'
    : 'browser';
  return isStandalone(displayMode, navigatorStandalone);
}

export function isIos(userAgent: string): boolean {
  return /iphone|ipad|ipod/i.test(userAgent);
}

/**
 * Первый запуск приложения в этой сессии. По нему ожидающее обновление
 * применяется сразу, а внутри сессии — только по кнопке.
 */
export function isNewSession(storage?: StorageLike | null): boolean {
  if (!storage) return false;
  try {
    if (storage.getItem(PWA_SESSION_KEY)) return false;
    storage.setItem(PWA_SESSION_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

interface StorageManagerLike {
  persisted(): Promise<boolean>;
  persist(): Promise<boolean>;
}

/**
 * Просим браузер не выселять данные. Отказ — не ошибка: приложение
 * продолжает работать на обычном localStorage.
 */
export async function requestPersistentStorage(
  manager?: StorageManagerLike | null,
): Promise<boolean> {
  try {
    const target =
      manager ??
      (typeof navigator === 'undefined' ? undefined : (navigator.storage as StorageManagerLike));
    if (!target?.persist) return false;
    if (await target.persisted()) return true;
    return await target.persist();
  } catch {
    return false;
  }
}
