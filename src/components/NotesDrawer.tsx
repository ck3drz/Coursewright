import { useEffect, useState } from 'react';
import type { CustomBlock } from '../types';
import { Markdown } from './Markdown';
import {
  ChevronDownIcon,
  CloseIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from './Icons';

interface NotesDrawerProps {
  open: boolean;
  onClose: () => void;
  courseTitle: string;
  note: string;
  blocks: CustomBlock[];
  onNoteChange: (note: string) => void;
  onAddBlock: (title: string, content: string) => void;
  onDeleteBlock: (blockId: string) => void;
}

export function NotesDrawer({
  open,
  onClose,
  courseTitle,
  note,
  blocks,
  onNoteChange,
  onAddBlock,
  onDeleteBlock,
}: NotesDrawerProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  function addBlock() {
    if (!title.trim() || !content.trim()) return;
    onAddBlock(title.trim(), content.trim());
    setTitle('');
    setContent('');
  }

  return (
    <div
      className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-ink/30 backdrop-blur-[1px] transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Заметки и мои блоки"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-line bg-paper shadow-[-24px_0_70px_-40px_rgba(30,31,23,0.6)] transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'invisible translate-x-full'
        }`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Мои материалы</p>
            <h2 className="mt-1 font-display text-xl leading-tight">Заметки и блоки</h2>
            <p className="mt-0.5 truncate text-xs text-muted">{courseTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть панель"
            className="rounded-full border border-line bg-surface p-2 text-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 space-y-7 overflow-y-auto px-5 py-5">
          <section>
            <label
              htmlFor="course-note"
              className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-muted"
            >
              <PencilIcon className="h-3.5 w-3.5" />
              Заметки к курсу
            </label>
            <textarea
              id="course-note"
              value={note}
              onChange={(event) => onNoteChange(event.target.value)}
              rows={7}
              placeholder="Общие мысли, вопросы, что перечитать, куда вернуться…"
              className="mt-2 w-full resize-y rounded-xl border border-line bg-surface px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted/70 focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15"
            />
            <p className="mt-1 text-[11px] text-muted">Сохраняется автоматически в этом браузере.</p>
          </section>

          <section>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[11px] uppercase tracking-[0.16em] text-muted">Свои блоки</h3>
              <span className="text-[11px] text-muted">
                {blocks.length > 0 ? `${blocks.length} шт.` : 'пока нет'}
              </span>
            </div>

            {blocks.length > 0 && (
              <div className="mt-2 space-y-2">
                {blocks.map((block) => (
                  <details key={block.id} className="rounded-xl border border-line bg-surface">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
                      <span className="truncate">{block.title}</span>
                      <ChevronDownIcon className="details-chevron h-4 w-4 shrink-0 text-muted transition-transform" />
                    </summary>
                    <div className="border-t border-line px-3 py-3">
                      <Markdown source={block.content} />
                      <button
                        type="button"
                        onClick={() => onDeleteBlock(block.id)}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[11px] text-muted transition hover:border-danger/40 hover:text-danger"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                        Удалить блок
                      </button>
                    </div>
                  </details>
                ))}
              </div>
            )}

            <div className="mt-3 rounded-xl border border-line bg-surface p-3">
              <p className="text-xs font-medium">Добавить блок</p>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Название, например «Шпаргалка по функциям»"
                className="mt-2 w-full rounded-lg border border-line bg-paper/60 px-2.5 py-2 text-xs text-ink placeholder:text-muted/70 focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15"
              />
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                rows={5}
                placeholder="Текст в Markdown: конспект, чек-лист, ссылка, что угодно."
                className="mt-2 w-full resize-y rounded-lg border border-line bg-paper/60 px-2.5 py-2 text-xs leading-relaxed text-ink placeholder:text-muted/70 focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15"
              />
              <button
                type="button"
                onClick={addBlock}
                disabled={!title.trim() || !content.trim()}
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-accent px-3 py-2 text-xs font-medium text-white transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                Добавить блок в курс
              </button>
            </div>
          </section>
        </div>

        <footer className="border-t border-line px-5 py-3 text-[11px] leading-relaxed text-muted">
          Блоки появятся в конце страницы курса, сразу после модулей.
        </footer>
      </aside>
    </div>
  );
}
