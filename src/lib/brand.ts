/** Название продукта и префикс ключей хранилища в браузере. */
export const BRAND_NAME = 'поинтер';
export const STORAGE_PREFIX = 'pointer/';
const LEGACY_PREFIX = 'coursewright/';

/** Минимальный интерфейс Web Storage, нужный для переноса ключей. */
export interface KeyedStorage {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Переносит данные со старого префикса на новый. Старые ключи удаляются,
 * если новый уже есть, данные не перезаписываются. Возвращает число перенесённых ключей.
 */
export function migrateLegacyStorage(storage: KeyedStorage): number {
  const legacy: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key?.startsWith(LEGACY_PREFIX)) legacy.push(key);
  }
  let moved = 0;
  for (const oldKey of legacy) {
    const value = storage.getItem(oldKey);
    const newKey = STORAGE_PREFIX + oldKey.slice(LEGACY_PREFIX.length);
    if (value !== null && storage.getItem(newKey) === null) {
      storage.setItem(newKey, value);
      moved += 1;
    }
    storage.removeItem(oldKey);
  }
  return moved;
}
