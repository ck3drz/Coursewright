import { useState } from 'react';
import { PROMPT_TEXT, SKELETON_PROMPT_TEXT } from '../lib/prompt';
import { CopyButton } from './CopyButton';

type PromptTab = 'skeleton' | 'full';

export function PromptCard() {
  const [tab, setTab] = useState<PromptTab>('skeleton');
  const text = tab === 'skeleton' ? SKELETON_PROMPT_TEXT : PROMPT_TEXT;

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl">Промпт для нейросети</h2>
          <p className="mt-1 text-sm text-muted">
            {tab === 'skeleton'
              ? 'Сначала каркас — так вы не тратите лимиты на весь курс сразу.'
              : 'Полный курс одним файлом: подходит, когда лимитов достаточно.'}
          </p>
        </div>
        <CopyButton text={text} />
      </div>

      <div className="mt-4 inline-flex rounded-full border border-line bg-paper/60 p-1">
        <button
          type="button"
          onClick={() => setTab('skeleton')}
          className={[
            'rounded-full px-3 py-1.5 text-xs font-medium transition',
            tab === 'skeleton' ? 'bg-accent text-white' : 'text-muted hover:text-ink',
          ].join(' ')}
        >
          Каркас
        </button>
        <button
          type="button"
          onClick={() => setTab('full')}
          className={[
            'rounded-full px-3 py-1.5 text-xs font-medium transition',
            tab === 'full' ? 'bg-accent text-white' : 'text-muted hover:text-ink',
          ].join(' ')}
        >
          Весь курс
        </button>
      </div>

      <pre className="mt-4 max-h-72 overflow-auto rounded-xl border border-line bg-paper/70 p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-ink/80">
        {text}
      </pre>

      <p className="mt-3 text-xs leading-relaxed text-muted">
        {tab === 'skeleton'
          ? 'После импорта откройте урок и нажмите «Скопировать промпт урока» — материал соберётся по одному фрагменту.'
          : 'Модель вернёт JSON. Если она добавит пояснения или обернёт ответ в блок кода — Coursewright уберёт обёртку сам.'}
      </p>
    </section>
  );
}
