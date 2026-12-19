import { useEffect, useId, useRef, useState } from 'react';

const ITEMS = [
  { href: '#/import', label: 'Импортировать JSON', hint: 'Файл из нейросети в формате Course Blueprint' },
  { href: '#/ai', label: 'Создать с помощью AI', hint: 'Каркас курса по теме, с вашим ключом' },
  { href: '#/demo', label: 'Открыть демо', hint: 'Готовый курс, чтобы посмотреть интерфейс' },
];

/** Единая точка добавления курса: импорт, AI и демо вместо отдельной кнопки в шапке. */
export function AddCourseMenu() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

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
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false);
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
        aria-controls={menuId}
        className="text-sm font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        + Добавить курс
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          className="absolute right-0 top-full z-40 mt-2 w-72 max-w-[calc(100vw-2.5rem)] rounded-xl border border-line bg-surface p-2 shadow-lg"
        >
          {ITEMS.map((item) => (
            <a
              key={item.href}
              role="menuitem"
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 hover:bg-accent-soft focus-visible:bg-accent-soft focus-visible:outline-none"
            >
              <span className="block text-sm text-ink">{item.label}</span>
              <span className="mt-0.5 block text-xs text-muted">{item.hint}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
