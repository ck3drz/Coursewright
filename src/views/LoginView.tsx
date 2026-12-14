import { useState, type FormEvent } from 'react';
import {
  AUTH_ERROR_KEY,
  isEmailCodeComplete,
  sendMagicLink,
  signInWithGoogle,
  signOut,
  verifyEmailCode,
} from '../lib/auth';
import { currentRedirectTo } from '../lib/supabase';
import type { AuthUser } from '../lib/auth';
import { detectStandalone } from '../lib/pwa';
import { AuthSetupCard } from '../components/AuthSetupCard';
import { ArrowLeftIcon, ArrowRightIcon } from '../components/Icons';

type Busy = null | 'send' | 'verify';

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
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(takeStoredError);
  const [googleBusy, setGoogleBusy] = useState(false);
  const standalone = detectStandalone();

  async function handleSend(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy('send');
    try {
      await sendMagicLink(email, currentRedirectTo());
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(null);
    }
  }

  async function handleVerify(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy('verify');
    try {
      await verifyEmailCode(email, code);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(null);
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
        Аккаунт синхронизирует курсы, прогресс, заметки и расписание между устройствами. Без входа
        библиотека по-прежнему хранится только в этом браузере.
      </p>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_0.9fr]">
        {!configured ? (
          <AuthSetupCard />
        ) : user ? (
          <section className="rounded-xl border border-accent/30 bg-accent-soft/30 p-5 sm:p-6">
            <p className="text-[10px] text-accent">Вы вошли</p>
            <h2 className="mt-1 break-all font-display text-xl">{user.email || user.id}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Курсы синхронизируются с этим аккаунтом. Состояние синхронизации и конфликты можно
              посмотреть на странице аккаунта.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href="#/account"
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-on-accent transition hover:bg-accent-strong"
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
                className="rounded-lg border border-line px-4 py-2 text-sm text-muted transition hover:border-danger/50 hover:text-danger"
              >
                Выйти
              </button>
            </div>
          </section>
        ) : (
          <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
            {standalone && (
              <p className="mb-4 rounded-xl border border-accent/30 bg-accent-soft/30 px-3.5 py-2.5 text-xs leading-relaxed text-ink">
                Вы в установленном приложении. Ссылка из письма откроет Coursewright в браузере, а
                не здесь, поэтому входите по коду из того же письма.
              </p>
            )}

            {sent ? (
              <form onSubmit={handleVerify} className="space-y-3">
                <p
                  role="status"
                  className="rounded-xl border border-accent/30 bg-accent-soft/40 px-3.5 py-2.5 text-sm leading-relaxed text-ink"
                >
                  Письмо отправлено на <span className="font-medium break-all">{email}</span>.
                  Введите код из письма — он работает и в приложении.
                </p>

                <label className="block text-sm">
                  <span className="text-xs text-muted">Код из письма</span>
                  <input
                    type="text"
                    required
                    autoFocus
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6,10}"
                    maxLength={10}
                    value={code}
                    onChange={(event) =>
                      setCode(event.target.value.replace(/\D/g, '').slice(0, 10))
                    }
                    placeholder="123456"
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 font-mono text-lg tracking-[0.3em] outline-none transition focus:border-accent"
                  />
                </label>

                <button
                  type="submit"
                  disabled={busy === 'verify' || !isEmailCodeComplete(code)}
                  className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-on-accent transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy === 'verify' ? 'Проверяем код…' : 'Войти по коду'}
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setSent(false);
                      setCode('');
                      setError(null);
                    }}
                    className="text-muted transition hover:text-ink"
                  >
                    Изменить почту
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      void handleSend(event);
                    }}
                    disabled={busy === 'send'}
                    className="text-accent transition hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busy === 'send' ? 'Отправляем…' : 'Отправить письмо ещё раз'}
                  </button>
                </div>

                <p className="text-[11px] leading-relaxed text-muted">
                  Ссылка из письма тоже работает, но откроет сайт в браузере. В установленном
                  приложении используйте код.
                </p>
              </form>
            ) : (
              <form onSubmit={handleSend} className="space-y-3">
                <label className="block text-sm">
                  <span className="text-xs text-muted">Почта</span>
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
                  disabled={busy === 'send'}
                  className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-on-accent transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy === 'send' ? 'Отправляем…' : 'Прислать код и ссылку'}
                </button>

                <p className="text-[11px] leading-relaxed text-muted">
                  В письме будет одноразовый код и ссылка. Код вводят прямо здесь, поэтому он
                  подходит и для установленного приложения.
                </p>
              </form>
            )}

            {error && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
              >
                {error}
              </p>
            )}

            <div className="my-4 flex items-center gap-3 text-[10px] text-muted">
              <span className="h-px flex-1 bg-line" />
              или
              <span className="h-px flex-1 bg-line" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={googleBusy}
              className="w-full rounded-lg border border-line bg-paper px-4 py-2.5 text-sm font-medium text-ink transition hover:border-accent/50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {googleBusy ? 'Открываем Google…' : 'Войти через Google'}
            </button>

            <p className="mt-4 text-xs leading-relaxed text-muted">
              Пароля нет: присылаем одноразовый код и ссылку. Ключ OpenRouter остаётся отдельно и в
              аккаунт не попадает.
            </p>
          </section>
        )}

        <aside className="space-y-4">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="font-display text-lg">Что будет дальше</h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted">
              <li>Вход по коду из письма, по ссылке или через Google.</li>
              <li>Сессия хранится в браузере и переживает перезагрузку.</li>
              <li>Курсы, прогресс, заметки и расписание синхронизируются через Supabase.</li>
              <li>Без аккаунта всё работает локально, как раньше.</li>
            </ul>
          </section>

          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="font-display text-lg">Приватность</h2>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Данные аккаунта хранятся в Supabase и защищены RLS. Гостевая библиотека остаётся на
              устройстве; ключ OpenRouter не синхронизируется.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
