import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-paper">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-center gap-3">
          <Logo />
          <div className="text-sm">
            <p className="font-display text-base leading-tight">поинтер</p>
            <p className="text-xs text-muted">План из нейросети становится курсом</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
          <a href="#/welcome" className="underline decoration-line underline-offset-4 hover:text-ink">
            Как это работает
          </a>
          <a href="#/help" className="underline decoration-line underline-offset-4 hover:text-ink">
            Помощь
          </a>
          <a href="#/about" className="underline decoration-line underline-offset-4 hover:text-ink">
            О проекте
          </a>
          <span>Формат Course Blueprint v1</span>
          <a href="#/format" className="underline decoration-line underline-offset-4 hover:text-ink">
            Документация
          </a>
          <span>Гостевые данные хранятся в браузере</span>
          <a
            href="https://github.com/ck3drz/Pointer"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-line underline-offset-4 hover:text-ink"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
