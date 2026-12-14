import type { StorageLike } from './store';

export type ThemeName = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'coursewright/theme/v1';

export function parseTheme(raw: string | null): ThemeName | null {
  return raw === 'light' || raw === 'dark' ? raw : null;
}

export function readStoredTheme(storage?: StorageLike): ThemeName | null {
  try {
    const target = storage ?? (typeof window === 'undefined' ? undefined : window.localStorage);
    if (!target) return null;
    return parseTheme(target.getItem(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeStoredTheme(theme: ThemeName, storage?: StorageLike): void {
  try {
    const target = storage ?? (typeof window === 'undefined' ? undefined : window.localStorage);
    target?.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Приватный режим может запретить запись: тема просто не запомнится.
  }
}

export function resolveTheme(stored: ThemeName | null, prefersDark: boolean): ThemeName {
  return stored ?? (prefersDark ? 'dark' : 'light');
}

const THEME_COLORS: Record<ThemeName, string> = {
  light: '#fafaf8',
  dark: '#111111',
};

export function applyTheme(theme: ThemeName): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  // Статус-бар установленного приложения должен совпадать с фоном темы.
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', THEME_COLORS[theme]);
}
