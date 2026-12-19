export function DemoNotice() {
  return (
    <aside
      role="note"
      aria-label="Демо-режим"
      className="rounded-xl border border-accent/25 bg-accent-soft/35 px-4 py-3 text-xs leading-relaxed text-ink"
    >
      <p className="font-medium">Вы находитесь в демо-режиме</p>
      <p className="mt-0.5 text-muted">Изменения не повлияют на ваши реальные курсы.</p>
    </aside>
  );
}
