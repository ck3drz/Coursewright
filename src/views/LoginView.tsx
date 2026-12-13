import { useState, type FormEvent } from 'react';
import {
  AUTH_ERROR_KEY,
  sendMagicLink,
  signInWithGoogle,
  signOut,
} from '../lib/auth';
import { currentRedirectTo } from '../lib/supabase';
import type { AuthUser } from '../lib/auth';
import { AuthSetupCard } from '../components/AuthSetupCard';
import { ArrowLeftIcon, ArrowRightIcon } from '../components/Icons';

type Status = 'idle' | 'sending' | 'sent';

function takeStoredError(): string | null {
  try {
    const stored = window.sessionStorage.getItem(AUTH_ERROR_KEY);
    if (stored) window.sessionStorage.removeItem(AUTH_ERROR_KEY);
    return stored;
  } catch {
    return null;
  }
}

export function LoginView({ user, configured }: { user: AuthUser | null; configured: boolean }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(takeStoredError);
  const [googleBusy, setGoogleBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setStatus('sending');
    try {
      await sendMagicLink(email, currentRedirectTo());
      setStatus('sent');
    } catch (cause) {
      setStatus('idle');
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  }

  async function handleGoogle() {
    setError(null);
    setGoogleBusy(true);
    try {
      await signInWithGoogle(currentRedirectTo());
    } catch (cause) {
      setGoogleBusy(false);
      setError(cause instanceof Error ? cause.message : String(cause));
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

      <h1 className="mt-4 font-display text-4xl tracking-tight sm:text-5xl">Вход</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        Аккаунт нужен, чтобы однажды открыть свои курсы на другом устройстве. Пока вход работает
        отдельно от данных: библиотека остаётся в браузере.
      </p>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_0.9fr]">
        {!configured ? (
          <AuthSetupCard />
        ) : user ? (
          <section className="rounded-2xl border border-accent/30 bg-accent-soft/30 p-5 sm:p-6">
            <p className="text-[10px] uppercase tracking-[0.18em] text-accent">Вы вошли</p>
            <h2 className="mt-1 break-all font-display text-xl">{user.email || user.id}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Сессия сохранена в этом браузере. Управление аккаунтом — на отдельной странице.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href="#/account"
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-strong"
              >
                Аккаунт
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => {
                  void signOut().catch((cause: unknown) =>
                    setError(cause instanceof Error ? cause.message : String(cause)),
                  );
                }}
                className="rounded-full border border-line px-4 py-2 text-sm text-muted transition hover:border-danger/50 hover:text-danger"
              >
                Выйти
              </button>
            </div>
          </section>
        ) : (
          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <form onSubmit={handleSubmit} className="space-y-3">
              <label className="block text-sm">
                <span className="text-xs uppercase tracking-[0.14em] text-muted">Почта</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm outline-none transition focus:border-accent"
                />
              </label>

              <button
                type="submit"
                disabled={status === 'sending'}
                className="w-full rounded-full bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-60"
              >
                {status === 'sending' ? 'Отправляем…' : 'Прислать ссылку для входа'}
              </button>
            </form>

            {status === 'sent' && (
              <p
                role="status"
                className="mt-3 rounded-xl border border-accent/30 bg-accent-soft/40 px-3.5 py-2.5 text-sm text-ink"
              >
                Ссылка отправлена на {email}. Откройте письмо на этом устройстве. Если его нет —
                проверьте «Спам» и попробуйте ещё раз.
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
              >
                {error}
              </p>
            )}

            <div className="my-4 flex items-center gap-3 text-[10px] uppercase tracking-[0.18em] text-muted">
              <span className="h-px flex-1 bg-line" />
              или
              <span className="h-px flex-1 bg-line" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={googleBusy}
              className="w-full rounded-full border border-line bg-paper px-4 py-2.5 text-sm font-medium text-ink transition hover:border-accent/50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {googleBusy ? 'Открываем Google…' : 'Войти через Google'}
            </button>

            <p className="mt-4 text-xs leading-relaxed text-muted">
              Пароля нет: мы присылаем одноразовую ссылку. Ключ OpenRouter остаётся отдельно и
              в аккаунт не попадает.
            </p>
          </section>
        )}

        <aside className="space-y-4">
          <section className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-display text-lg">Что будет дальше</h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted">
              <li>Вход по ссылке из письма или через Google.</li>
              <li>Сессия хранится в браузере и переживает перезагрузку.</li>
              <li>Синхронизация курсов и прогресса — следующий этап.</li>
              <li>Без аккаунта всё работает локально, как раньше.</li>
            </ul>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-display text-lg">Приватность</h2>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              На этом этапе в Supabase уходят только почта и служебные данные сессии. Заметки,
              прогресс и ключ OpenRouter остаются в браузере.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
