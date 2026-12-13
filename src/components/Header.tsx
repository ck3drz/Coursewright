import type { Route } from '../types';
import type { AuthUser } from '../lib/auth';
import { Logo } from './Logo';

function linkClass(active: boolean): string {
  return [
    'text-sm transition-colors',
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
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#/" className="flex min-w-0 items-center gap-2.5" aria-label="Coursewright — на главную">
          <Logo />
          <span className="truncate text-[15px] font-medium tracking-tight text-ink">coursewright</span>
        </a>

        <nav className="flex shrink-0 items-center gap-4 sm:gap-6" aria-label="Основная навигация">
          <a href="#/" className={`hidden sm:inline ${linkClass(inLibrary)}`}>
            Курсы
          </a>
          <a href="#/schedule" className={`hidden sm:inline ${linkClass(route.name === 'schedule')}`}>
            Расписание
          </a>
          <a href="#/ai" className={`hidden sm:inline ${linkClass(route.name === 'ai')}`}>
            AI
          </a>
          <a href="#/format" className={`hidden md:inline ${linkClass(route.name === 'format')}`}>
            Формат
          </a>
          <a href="#/about" className={`hidden md:inline ${linkClass(route.name === 'about')}`}>
            О проекте
          </a>
          {authEnabled && (
            <a
              href="#/account"
              className={`hidden sm:inline ${linkClass(route.name === 'account' || route.name === 'login')}`}
              title={user ? 'Аккаунт' : 'Войти'}
            >
              {user ? 'Аккаунт' : 'Войти'}
            </a>
          )}
          <a
            href="#/import"
            className="rounded-lg bg-accent px-3.5 py-2 text-sm font-medium text-white transition hover:bg-accent-strong"
          >
            Добавить курс
          </a>
        </nav>
      </div>
    </header>
  );
}
