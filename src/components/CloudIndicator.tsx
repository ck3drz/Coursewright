import { useEffect, useId, useRef, useState } from 'react';
import type { IndicatorKind, IndicatorState } from '../lib/syncIndicator';

const CLOUD = 'M7 18a4.5 4.5 0 0 1-.9-8.9A6 6 0 0 1 17.5 9a4 4 0 0 1 .5 8H7Z';

function badge(kind: IndicatorKind): string | null {
  if (kind === 'synced') return 'M9.5 14.5l2 2 3.5-3.5';
  if (kind === 'error' || kind === 'conflict') return 'M12 11v3M12 16.5v.01';
  if (kind === 'syncing') return 'M9.5 14.5h5';
  return null;
}

/** Облако с признаком состояния. Цвет не единственный носитель смысла: есть форма знака и подпись. */
function CloudGlyph({ kind }: { kind: IndicatorKind }) {
  const mark = badge(kind);
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={CLOUD} strokeDasharray={kind === 'guest' ? '2.5 2.5' : undefined} />
      {kind === 'offline' ? <path d="M4 4l16 16" /> : null}
      {mark ? <path d={mark} /> : null}
    </svg>
  );
}

export function CloudIndicator({
  indicator,
  onRetry,
  onBackup,
}: {
  indicator: IndicatorState;
  onRetry: () => void;
  onBackup: () => void;
}) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();
  const needsAttention = indicator.kind === 'error' || indicator.kind === 'conflict';
  const tone =
    indicator.kind === 'synced'
      ? 'text-muted'
      : needsAttention
        ? 'text-danger'
        : 'text-muted';

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    function onPointer(event: MouseEvent) {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [open]);

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${indicator.label}. ${indicator.detail}`}
        className={`inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-2 text-xs transition-colors hover:bg-accent-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${tone}`}
      >
        <CloudGlyph kind={indicator.kind} />
        <span className="hidden whitespace-nowrap lg:inline">{indicator.label}</span>
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label="Статус синхронизации"
          className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2.5rem)] rounded-xl border border-line bg-surface p-4 text-sm shadow-lg"
        >
          <p className={`font-medium ${needsAttention ? 'text-danger' : 'text-ink'}`}>{indicator.label}</p>
          <p className="mt-1 text-muted">{indicator.detail}</p>
          {(needsAttention || indicator.kind === 'offline') && (
            <div className="mt-3 flex flex-wrap gap-2">
              {indicator.kind === 'error' && (
                <button type="button" onClick={onRetry} className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-on-accent">
                  Повторить
                </button>
              )}
              <button type="button" onClick={onBackup} className="rounded-lg border border-line px-3 py-1.5 text-xs">
                Скачать резервную копию
              </button>
            </div>
          )}
          {indicator.kind === 'synced' && (
            <a href="#/account" className="mt-3 inline-block text-xs text-accent hover:underline">
              Управление синхронизацией
            </a>
          )}
          {indicator.kind === 'guest' && (
            <a href="#/login" className="mt-3 inline-block text-xs text-accent hover:underline">
              Войти
            </a>
          )}
        </div>
      )}
    </div>
  );
}
