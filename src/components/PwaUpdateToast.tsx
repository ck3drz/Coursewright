export function PwaUpdateToast({
  visible,
  onUpdate,
  onDismiss,
}: {
  visible: boolean;
  onUpdate: () => void;
  onDismiss: () => void;
}) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-4 z-[60] flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-3.5 sm:inset-x-auto sm:left-4 sm:max-w-sm"
    >
      <p className="min-w-0 flex-1 text-sm leading-snug text-ink">
        Доступна новая версия Coursewright.
      </p>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={onUpdate}
          className="rounded-lg bg-accent px-3 py-2 text-sm font-medium text-on-accent transition hover:bg-accent-strong"
        >
          Обновить
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg border border-line px-3 py-2 text-sm text-muted transition hover:text-ink"
        >
          Позже
        </button>
      </div>
    </div>
  );
}
