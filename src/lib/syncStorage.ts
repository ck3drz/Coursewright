import type { AppState } from '../types';
import { loadState, saveState, STORAGE_KEY, type StorageLike } from './store';

const FIRST_ACCOUNT_KEY = 'coursewright/sync/first-account';
const ACCOUNT_STATE_PREFIX = 'coursewright/state/v1/account/';
const BASE_STATE_PREFIX = 'coursewright/sync/base/';

function browserStorage(): StorageLike | undefined {
  return typeof window === 'undefined' ? undefined : window.localStorage;
}

function emptyState(): AppState {
  return { courses: [], progress: {}, schedule: {} };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function loadStoredState(storage: StorageLike, key: string): AppState {
  const raw = storage.getItem(key);
  if (raw === null) return emptyState();
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (cause) {
    throw new Error('Локальные данные повреждены и не будут заменены пустой библиотекой.', { cause });
  }
  if (
    !isRecord(parsed) ||
    !('courses' in parsed) ||
    !Array.isArray(parsed.courses) ||
    !('progress' in parsed) ||
    !isRecord(parsed.progress) ||
    !('schedule' in parsed) ||
    !isRecord(parsed.schedule)
  ) {
    throw new Error('Локальные данные имеют неверный формат и не будут перезаписаны.');
  }
  const normalized = loadState(storage, key);
  if (normalized.courses.length !== parsed.courses.length) {
    throw new Error('Часть локальных курсов повреждена; синхронизация остановлена без перезаписи.');
  }
  return normalized;
}

export function accountStateKey(userId: string): string {
  return `${ACCOUNT_STATE_PREFIX}${encodeURIComponent(userId)}`;
}

function baseStateKey(userId: string): string {
  return `${BASE_STATE_PREFIX}${encodeURIComponent(userId)}`;
}

export function loadAccountState(userId: string, storage = browserStorage()): AppState {
  if (!storage) return emptyState();

  const key = accountStateKey(userId);
  if (storage.getItem(key) !== null) return loadStoredState(storage, key);

  const firstAccount = storage.getItem(FIRST_ACCOUNT_KEY);
  if (firstAccount && firstAccount !== userId) return emptyState();

  const localState = loadStoredState(storage, STORAGE_KEY);
  storage.setItem(FIRST_ACCOUNT_KEY, userId);
  saveState(localState, storage, key);
  return localState;
}

export function loadSyncBase(userId: string, storage = browserStorage()): AppState | null {
  if (!storage) return null;
  const key = baseStateKey(userId);
  const raw = storage.getItem(key);
  if (raw === null) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('courses' in parsed) ||
      !Array.isArray(parsed.courses) ||
      !('progress' in parsed) ||
      !('schedule' in parsed)
    ) {
      throw new Error('Снимок синхронизации имеет неверный формат.');
    }
  } catch (cause) {
    throw new Error(
      'Не удалось прочитать локальную базу сравнения синхронизации. Данные не перезаписаны; очистите данные синхронизации только после создания резервной копии.',
      { cause },
    );
  }

  return loadStoredState(storage, key);
}

export function saveSyncBase(
  userId: string,
  state: AppState,
  storage = browserStorage(),
): void {
  if (!storage) throw new Error('Локальное хранилище недоступно для сохранения синхронизации.');
  storage.setItem(baseStateKey(userId), JSON.stringify(state));
}
