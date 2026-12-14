import { useState } from 'react';
import type { PwaState } from '../lib/usePwaUpdate';

export function InstallCard({ pwa }: { pwa: PwaState }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleInstall() {
    setBusy(true);
    setError(null);
    try {
      await pwa.install();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="font-display text-lg">Приложение</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Coursewright можно установить на устройство: отдельная иконка, окно без адресной строки
        и работа без интернета. Курсы, прогресс и заметки остаются в этом браузере.
      </p>

      {pwa.needRefresh && (
        <div className="mt-4 rounded-lg border border-accent/40 bg-accent-soft/40 p-3.5">
          <p className="text-sm text-ink">Доступна новая версия Coursewright.</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Обновление перезагрузит страницу. Незавершённый тест начнётся заново.
          </p>
          <button
            type="button"
            onClick={pwa.applyUpdate}
            className="mt-3 rounded-lg bg-accent px-3.5 py-2 text-sm font-medium text-on-accent transition hover:bg-accent-strong"
          >
            Обновить сейчас
          </button>
        </div>
      )}

      {pwa.installed ? (
        <p className="mt-4 text-xs text-muted">Приложение открыто в отдельном окне.</p>
      ) : pwa.canInstall ? (
        <button
          type="button"
          onClick={handleInstall}
          disabled={busy}
          className="mt-4 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-on-accent transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? 'Открываем установку…' : 'Установить приложение'}
        </button>
      ) : pwa.ios ? (
        <div className="mt-4 rounded-lg border border-line bg-paper p-3.5 text-xs leading-relaxed text-muted">
          <p className="font-medium text-ink">Установка на iPhone и iPad</p>
          <p className="mt-1">
            Откройте сайт в Safari, нажмите «Поделиться» и выберите «На экран „Домой“».
          </p>
        </div>
      ) : (
        <p className="mt-4 text-xs leading-relaxed text-muted">
          Установка доступна из меню браузера: в Chrome и Edge — «Установить приложение», в
          Firefox — «Добавить на главный экран».
        </p>
      )}

      <p aria-live="polite" className="mt-3 text-xs leading-relaxed text-muted">
        {pwa.offline
          ? 'Сейчас нет сети. Изменения сохраняются на устройстве и уйдут после подключения.'
          : 'Вход и синхронизация требуют интернета, остальное работает без сети.'}
      </p>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      )}
    </section>
  );
}
