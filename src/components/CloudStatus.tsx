import { useEffect, useId, useRef, useState } from 'react';
import type { AuthUser } from '../lib/auth';
import type { CloudSyncStatus } from '../lib/useCloudSync';
import { ArrowRightIcon, CloseIcon } from './Icons';

function CloudIcon({ off = false, className }: { off?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M7.5 18.5h9.2a3.8 3.8 0 0 0 .6-7.55A5.8 5.8 0 0 0 6.1 9.2a4.7 4.7 0 0 0 1.4 9.3Z" />
      {off && <path d="m4 4 16 16" />}
    </svg>
  );
}

export interface CloudStatusProps {
  user: AuthUser | null;
  authEnabled: boolean;
  status: CloudSyncStatus;
  error: string | null;
  offline: boolean;
  /** Один раз показывает, что облачный индикатор можно открыть. */
  training?: boolean;
  onInspect?: () => void;
}

export function CloudStatus({
  user,
  authEnabled,
  status,
  error,
  offline,
  training = false,
  onInspect,
}: CloudStatusProps) {
  const [open, setOpen] = useState(false);
  const [openedWithTraining, setOpenedWithTraining] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const shortLabel = offline
    ? 'Офлайн'
    : user
      ? status === 'syncing'
        ? 'Синхронизация…'
        : status === 'synced'
          ? 'Синхронизировано'
          : status === 'conflict'
            ? 'Конфликт'
            : status === 'error'
              ? 'Ошибка синхронизации'
              : 'Аккаунт'
      : 'Локально';

  const accessibleLabel = offline
    ? 'Статус синхронизации: офлайн'
    : user
      ? `Статус синхронизации: ${shortLabel.toLowerCase()}`
      : 'Статус синхронизации: данные только на этом устройстве';
  const buttonLabel = training ? `${accessibleLabel}. Есть подсказка обучения` : accessibleLabel;

  const title = offline
    ? 'Вы работаете офлайн'
    : user
      ? status === 'synced'
        ? 'Изменения синхронизированы'
        : status === 'syncing'
          ? 'Идёт синхронизация'
          : status === 'conflict'
            ? 'Есть спорные изменения'
            : status === 'error'
              ? 'Синхронизация не удалась'
              : 'Синхронизация включена'
      : 'Данные на этом устройстве';

  const body = offline
    ? 'Изменения сохраняются локально и синхронизируются после восстановления сети.'
    : user
      ? status === 'synced'
        ? 'Теперь курс, прогресс и заметки доступны на других устройствах, если вы вошли в тот же аккаунт.'
        : status === 'error'
          ? 'Изменения сохранены локально. Синхронизация повторится автоматически или вручную в аккаунте.'
          : status === 'conflict'
            ? 'Остальные данные синхронизированы. Для спорных записей выберите версию в окне выбора.'
            : 'Курсы, прогресс, заметки и расписание синхронизируются с вашим аккаунтом.'
      : 'Сейчас данные сохраняются только на этом устройстве. Войдите, чтобы синхронизировать курс и прогресс между устройствами.';

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      setOpenedWithTraining(training);
      onInspect?.();
    }
  }

  function close() {
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={buttonLabel}
        title={buttonLabel}
        className="relative inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2 text-muted transition hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <CloudIcon off={offline || !user} className="h-4 w-4 shrink-0" />
        <span className="hidden whitespace-nowrap text-xs lg:inline">{shortLabel}</span>
        {training && (
          <span
            aria-hidden="true"
            className="absolute right-1 top-1 h-2 w-2 rounded-full bg-accent ring-2 ring-surface"
          />
        )}
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Статус синхронизации"
          className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-surface p-4 shadow-[0_12px_32px_-16px_rgba(17,17,17,0.35)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {openedWithTraining && (
                <p className="text-[10px] font-medium text-accent">Подсказка обучения</p>
              )}
              <p className="font-display text-base leading-snug text-ink">{title}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                buttonRef.current?.focus();
              }}
              aria-label="Закрыть статус синхронизации"
              className="-mr-1 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">{body}</p>
          {status === 'error' && error && (
            <p className="mt-2 rounded-lg border border-danger/30 bg-danger/5 px-2.5 py-2 text-[11px] leading-relaxed text-danger">
              {error}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {authEnabled && (
              <a
                href={user ? '#/account' : '#/login'}
                onClick={close}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-xs font-medium text-on-accent transition hover:bg-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
              >
                {user ? 'Открыть аккаунт' : 'Войти'}
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </a>
            )}
            {!user && !authEnabled && (
              <span className="text-[11px] leading-relaxed text-muted">
                Аккаунты в этой сборке не настроены.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
