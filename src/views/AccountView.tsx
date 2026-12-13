import { useState } from 'react';
import type { AuthUser } from '../lib/auth';
import { signOut } from '../lib/auth';
import { AuthSetupCard } from '../components/AuthSetupCard';
import { ArrowLeftIcon, ArrowRightIcon } from '../components/Icons';

export function AccountView({ user, configured }: { user: AuthUser | null; configured: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    setBusy(true);
    setError(null);
    try {
      await signOut();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
      <a
        href="#/"
        className="inline-flex items-center gap-1.5 text-xs text-muted transition hover:text-ink"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" />
        Все курсы
      </a>

      <h1 className="mt-4 font-display text-4xl tracking-tight sm:text-5xl">Аккаунт</h1>

      {!configured ? (
        <div className="mt-8">
          <AuthSetupCard />
        </div>
      ) : !user ? (
        <section className="mt-8 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="font-display text-xl">Вы не вошли</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Вход нужен только для будущей синхронизации. Сейчас библиотека хранится в этом браузере
            и работает без аккаунта.
          </p>
          <a
            href="#/login"
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-strong"
          >
            Войти
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </a>
        </section>
      ) : (
        <div className="mt-8 space-y-5">
          <section className="rounded-2xl border border-accent/30 bg-accent-soft/30 p-5 sm:p-6">
            <p className="text-[10px] uppercase tracking-[0.18em] text-accent">Вы вошли</p>
            <h2 className="mt-1 break-all font-display text-xl">{user.email || 'Без почты'}</h2>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex flex-wrap gap-2">
                <dt className="text-muted">ID пользователя</dt>
                <dd className="break-all font-mono text-ink">{user.id}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="font-display text-lg">Синхронизация</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Вход уже работает, но курсы, прогресс и заметки пока остаются в браузере. Перенос
              между устройствами включим отдельным этапом — тогда здесь появится состояние
              синхронизации.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Ключ OpenRouter не синхронизируется никогда: на новом устройстве его нужно ввести
              заново. Это следствие режима BYOK.
            </p>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="font-display text-lg">Сессия</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Сессия хранится в этом браузере. Выход завершает её, локальная библиотека остаётся на
              месте.
            </p>
            {error && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
              >
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              disabled={busy}
              className="mt-4 rounded-full border border-danger/40 px-4 py-2 text-sm text-danger transition hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? 'Выходим…' : 'Выйти из аккаунта'}
            </button>
          </section>

          <p className="text-xs leading-relaxed text-muted">
            Удаление аккаунта и данных появится вместе с синхронизацией — до этого в облаке хранятся
            только почта и сессия.
          </p>
        </div>
      )}
    </div>
  );
}
