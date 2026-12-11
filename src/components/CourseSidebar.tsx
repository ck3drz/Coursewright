import type { ReactNode } from 'react';
import { Logo } from './Logo';
import { BookIcon, CodeIcon, PlusIcon, SparkIcon } from './Icons';

interface CourseSidebarProps {
  courseTitle: string;
}

function SideLink({
  href,
  active = false,
  children,
  icon,
}: {
  href: string;
  active?: boolean;
  children: ReactNode;
  icon: ReactNode;
}) {
  return (
    <a
      href={href}
      className={[
        'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors',
        active
          ? 'bg-accent-soft font-medium text-accent'
          : 'text-muted hover:bg-paper hover:text-ink',
      ].join(' ')}
    >
      <span className={active ? 'text-accent' : 'text-muted'}>{icon}</span>
      {children}
    </a>
  );
}

export function CourseSidebar({ courseTitle }: CourseSidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col overflow-y-auto border-r border-line bg-paper/95 px-5 py-6 backdrop-blur-md lg:flex">
      <a href="#/" className="flex items-center gap-3" aria-label="Coursewright — на главную">
        <Logo className="h-8 w-8" />
        <span className="font-display text-[1.2rem] leading-none tracking-tight text-ink">
          Coursewright
        </span>
      </a>
      <p className="mt-2 text-[10px] uppercase tracking-[0.2em] text-muted">Личный курс</p>

      <nav className="mt-8 space-y-1" aria-label="Основная навигация">
        <SideLink href="#/" active icon={<BookIcon className="h-4 w-4" />}>
          Главная
        </SideLink>
        <SideLink href="#/format" icon={<CodeIcon className="h-4 w-4" />}>
          Формат
        </SideLink>
        <SideLink href="#/ai" icon={<SparkIcon className="h-4 w-4" />}>
          AI-режим
        </SideLink>
      </nav>

      <div className="mt-8 border-t border-line pt-6">
        <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Открыт курс</p>
        <p className="mt-2 line-clamp-4 font-display text-[1.05rem] leading-snug text-ink">
          {courseTitle}
        </p>
      </div>

      <div className="mt-auto space-y-2 pt-8">
        <a
          href="#/import"
          className="flex items-center justify-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-strong"
        >
          <PlusIcon className="h-4 w-4" />
          Новый курс
        </a>
        <p className="text-[11px] leading-relaxed text-muted">
          Прогресс, заметки и блоки хранятся в этом браузере.
        </p>
      </div>
    </aside>
  );
}
