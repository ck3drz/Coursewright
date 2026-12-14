import { ArrowRightIcon } from './Icons';

/**
 * Показывает, как включить аккаунты: без env-переменных Supabase приложение
 * остаётся локальным, и это нормальный режим, а не ошибка.
 */
export function AuthSetupCard() {
  return (
    <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <p className="text-[10px] text-muted">Необязательный режим</p>
      <h2 className="mt-1 font-display text-xl">Аккаунты выключены</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Coursewright работает и без входа: курсы, прогресс и заметки хранятся в этом браузере.
        Чтобы включить аккаунтную синхронизацию между устройствами, подключите свой проект Supabase.
      </p>

      <ol className="mt-4 space-y-2 text-sm leading-relaxed">
        <li>
          <span className="font-medium">1.</span> Примените схему из{' '}
          <code className="rounded bg-paper px-1 py-0.5 text-xs">supabase/schema.sql</code> в SQL
          Editor проекта.
        </li>
        <li>
          <span className="font-medium">2.</span> Задайте переменные сборки{' '}
          <code className="rounded bg-paper px-1 py-0.5 text-xs">VITE_SUPABASE_URL</code> и{' '}
          <code className="rounded bg-paper px-1 py-0.5 text-xs">VITE_SUPABASE_ANON_KEY</code>.
        </li>
        <li>
          <span className="font-medium">3.</span> В{' '}
          <span className="whitespace-nowrap">Authentication → Providers → Email</span> выключите{' '}
          <span className="whitespace-nowrap">Confirm email</span>: тогда вход по паролю работает без
          писем и без SMTP.
        </li>
        <li>
          <span className="font-medium">4.</span> Добавьте адрес сайта в Redirect URLs и включите
          провайдер Google, если он нужен. Ссылку из письма можно вставить на экране входа вручную;
          если правка шаблонов доступна, добавьте{' '}
          <code className="rounded bg-paper px-1 py-0.5 text-xs">{'{{ .Token }}'}</code> в шаблоны
          Magic Link и Confirm signup — тогда в письме будет ещё и код.
        </li>
      </ol>

      <a
        href="https://supabase.com/dashboard"
        target="_blank"
        rel="noreferrer noopener"
        className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
      >
        Открыть Supabase
        <ArrowRightIcon className="h-3.5 w-3.5" />
      </a>
    </section>
  );
}
