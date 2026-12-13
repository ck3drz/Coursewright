import type { Route } from '../types';
import type { AuthUser } from '../lib/auth';
import { Logo } from './Logo';

function navClass(active: boolean): string {
  return [
    'rounded-full px-2.5 py-1.5 text-sm transition-colors sm:px-3',
    active ? 'bg-paper text-ink shadow-[inset_0_0_0_1px_var(--color-line)]' : 'text-muted hover:text-ink',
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
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-8">
        <a href="#/" className="flex min-w-0 items-center gap-2.5 sm:gap-3" aria-label="Coursewright — на главную">
          <Logo />
          <span className="truncate font-display text-[1.25rem] leading-none tracking-tight text-ink sm:text-[1.4rem]">
            Coursewright
          </span>
          <span className="hidden rounded-full border border-line px-2 py-0.5 text-[10px] uppercase tracking-[0.18em] text-muted md:inline">
            beta
          </span>
        </a>

        <nav className="flex shrink-0 items-center gap-1 sm:gap-2" aria-label="Основная навигация">
          <a
            href="#/"
            className={`hidden sm:inline-flex ${navClass(
              route.name === 'library' || route.name === 'course' || route.name === 'lesson',
            )}`}
          >
            Главная
          </a>
          <a href="#/format" className={navClass(route.name === 'format')}>
            Формат
          </a>
          <a
            href="#/ai"
            className={`hidden sm:inline-flex ${navClass(route.name === 'ai')}`}
          >
            AI
          </a>
          <a
            href="#/about"
            className={`hidden md:inline-flex ${navClass(route.name === 'about')}`}
          >
            О проекте
          </a>
          {authEnabled && (
            <a
              href="#/account"
              className={`hidden sm:inline-flex ${navClass(
                route.name === 'account' || route.name === 'login',
              )}`}
              title={user ? 'Аккаунт' : 'Войти'}
            >
              {user ? 'Аккаунт' : 'Войти'}
            </a>
          )}
          <a
            href="#/import"
            className="rounded-full bg-accent px-3 py-1.5 text-sm font-medium text-white transition hover:bg-accent-strong sm:px-3.5"
          >
            Импорт
          </a>
        </nav>
      </div>
    </header>
  );
}
