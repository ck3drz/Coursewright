import { useState, type FormEvent } from 'react';
import {
  isEmailCodeComplete,
  sendMagicLink,
  signInWithLoginLink,
  verifyEmailCode,
} from '../lib/auth';
import { currentRedirectTo } from '../lib/supabase';

type Busy = null | 'send' | 'link' | 'verify';

/**
 * Резервный вход: ссылка или код из письма. Нужен, когда в проекте настроен
 * SMTP, и удобен в браузере; в установленном приложении на iOS ссылка
 * открывается в Safari, поэтому основной путь — пароль.
 */
export function LinkLoginForm({ standalone }: { standalone: boolean }) {
  const [email, setEmail] = useState('');
  const [link, setLink] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);

  async function requestLink() {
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

  async function handleSend(event: FormEvent) {
    event.preventDefault();
    await requestLink();
  }

  async function handleLink(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy('link');
    try {
      await signInWithLoginLink(link);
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

  return (
    <div>
      {standalone && (
        <p className="mb-4 rounded-xl border border-accent/30 bg-accent-soft/30 px-3.5 py-2.5 text-xs leading-relaxed text-ink">
          Вы в установленном приложении. Ссылка из письма откроется в браузере, а не здесь.
          Скопируйте её из письма и вставьте ниже — вход произойдёт в приложении.
        </p>
      )}

      {sent ? (
        <div className="space-y-4">
          <p
            role="status"
            className="rounded-xl border border-accent/30 bg-accent-soft/40 px-3.5 py-2.5 text-sm leading-relaxed text-ink"
          >
            Письмо отправлено на <span className="font-medium break-all">{email}</span>.
          </p>

          <form onSubmit={handleLink} className="space-y-3">
            <label className="block text-sm">
              <span className="text-xs text-muted">Ссылка из письма</span>
              <textarea
                required
                autoFocus
                rows={3}
                value={link}
                onChange={(event) => setLink(event.target.value)}
                placeholder="Вставьте ссылку целиком"
                className="mt-1 w-full resize-none rounded-xl border border-line bg-paper px-3.5 py-2.5 font-mono text-xs leading-relaxed outline-none transition focus:border-accent"
              />
            </label>

            <button
              type="submit"
              disabled={busy === 'link' || !link.trim()}
              className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-on-accent transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy === 'link' ? 'Проверяем ссылку…' : 'Войти по ссылке'}
            </button>

            <p className="text-[11px] leading-relaxed text-muted">
              Не нажимайте ссылку в письме, а скопируйте её и вставьте здесь. Так вход произойдёт в
              этом приложении, а не в браузере. Письмо можно вставлять целиком.
            </p>
          </form>

          <div>
            <button
              type="button"
              onClick={() => setShowCode((value) => !value)}
              className="text-xs text-accent transition hover:underline"
            >
              {showCode ? 'Скрыть вход по коду' : 'Есть код из письма?'}
            </button>

            {showCode && (
              <form onSubmit={handleVerify} className="mt-3 space-y-3">
                <label className="block text-sm">
                  <span className="text-xs text-muted">Код из письма</span>
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6,10}"
                    maxLength={10}
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="123456"
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 font-mono text-lg tracking-[0.3em] outline-none transition focus:border-accent"
                  />
                </label>

                <button
                  type="submit"
                  disabled={busy === 'verify' || !isEmailCodeComplete(code)}
                  className="w-full rounded-lg border border-line bg-paper px-4 py-2.5 text-sm font-medium text-ink transition hover:border-accent/50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy === 'verify' ? 'Проверяем код…' : 'Войти по коду'}
                </button>

                <p className="text-[11px] leading-relaxed text-muted">
                  Код появляется в письме, только если в шаблоне Supabase добавлен{' '}
                  <code className="rounded bg-paper px-1 py-0.5">{'{{ .Token }}'}</code>. Без правки
                  шаблонов используйте ссылку.
                </p>
              </form>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setSent(false);
                setLink('');
                setCode('');
                setShowCode(false);
                setError(null);
              }}
              className="text-muted transition hover:text-ink"
            >
              Изменить почту
            </button>
            <button
              type="button"
              onClick={() => {
                void requestLink();
              }}
              disabled={busy === 'send'}
              className="text-accent transition hover:underline disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy === 'send' ? 'Отправляем…' : 'Отправить письмо ещё раз'}
            </button>
          </div>
        </div>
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
            {busy === 'send' ? 'Отправляем…' : 'Прислать ссылку для входа'}
          </button>

          <p className="text-[11px] leading-relaxed text-muted">
            Письмо отправляется только если в проекте Supabase настроен SMTP. Пароль работает
            всегда и не требует почты.
          </p>
        </form>
      )}

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5"
        >
          <p className="text-sm leading-relaxed text-danger">{error}</p>
          {sent && (
            <button
              type="button"
              onClick={() => {
                void requestLink();
              }}
              disabled={busy === 'send'}
              className="mt-2 text-xs font-medium text-danger underline underline-offset-2 transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy === 'send' ? 'Отправляем…' : 'Прислать новую ссылку'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
