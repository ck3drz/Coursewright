import { useState } from 'react';
import type { Route } from '../types';
import type { AuthUser } from '../lib/auth';
import { applyTheme, writeStoredTheme, type ThemeName } from '../lib/theme';
import { Logo } from './Logo';

function linkClass(active: boolean): string {
  return [
    'inline-flex min-h-11 shrink-0 items-center whitespace-nowrap text-sm transition-colors',
    active ? 'text-ink' : 'text-muted hover:text-ink',
  ].join(' ');
}

export function Header({
  route,
  user = null,
  authEnabled = false,
}: {
  route: Route;
  user?: AuthUser | null;
  authEnabled?: boolean;
}) {
  const inLibrary = route.name === 'library' || route.name === 'course' || route.name === 'lesson';
  const [theme, setTheme] = useState<ThemeName>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  );
  const nextTheme: ThemeName = theme === 'dark' ? 'light' : 'dark';

  function toggleTheme() {
    applyTheme(nextTheme);
    writeStoredTheme(nextTheme);
    setTheme(nextTheme);
  }
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-5 sm:flex-nowrap sm:px-8">
        <a
          href="#/"
          className="order-1 flex h-14 min-w-0 items-center gap-2.5"
          aria-label="Coursewright — на главную"
        >
          <Logo />
          <span className="truncate text-[15px] font-medium tracking-tight text-ink">coursewright</span>
        </a>

        <a
          href="#/import"
          className="order-2 inline-flex min-h-11 items-center rounded-lg bg-accent px-3.5 text-sm font-medium text-on-accent transition hover:bg-accent-strong sm:order-3"
        >
          Добавить курс
        </a>

        <nav
          className="order-3 -mx-5 flex w-full items-center gap-5 overflow-x-auto px-5 pb-1 sm:order-2 sm:mx-0 sm:w-auto sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0"
          aria-label="Основная навигация"
        >
          <a href="#/" className={linkClass(inLibrary)} aria-current={inLibrary ? 'page' : undefined}>
            Курсы
          </a>
          <a href="#/schedule" className={linkClass(route.name === 'schedule')} aria-current={route.name === 'schedule' ? 'page' : undefined}>
            Расписание
          </a>
          <a href="#/ai" className={linkClass(route.name === 'ai')} aria-current={route.name === 'ai' ? 'page' : undefined}>
            AI
          </a>
          <a href="#/format" className={linkClass(route.name === 'format')} aria-current={route.name === 'format' ? 'page' : undefined}>
            Формат
          </a>
          <a href="#/about" className={linkClass(route.name === 'about')} aria-current={route.name === 'about' ? 'page' : undefined}>
            О проекте
          </a>
          <button
            type="button"
            onClick={toggleTheme}
            className={`${linkClass(false)} cursor-pointer`}
            aria-label={nextTheme === 'dark' ? 'Включить тёмную тему' : 'Включить светлую тему'}
          >
            {nextTheme === 'dark' ? 'Тёмная тема' : 'Светлая тема'}
          </button>
          {authEnabled && (
            <a
              href="#/account"
              className={linkClass(route.name === 'account' || route.name === 'login')}
              title={user ? 'Аккаунт' : 'Войти'}
              aria-current={route.name === 'account' || route.name === 'login' ? 'page' : undefined}
            >
              {user ? 'Аккаунт' : 'Войти'}
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}
