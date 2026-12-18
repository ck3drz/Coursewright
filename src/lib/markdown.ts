import { marked } from 'marked';
import DOMPurify from 'dompurify';
import katex from 'katex';
import markedKatex from 'marked-katex-extension';

/**
 * Формулы рендерятся локальным KaTeX без доверия к HTML-командам и без падения
 * на синтаксической ошибке: вместо исключения показывается подсвеченный фрагмент.
 */
const KATEX_OPTIONS = {
  throwOnError: false,
  trust: false,
  strict: 'ignore' as const,
  maxExpand: 1000,
  maxSize: 20,
};

marked.setOptions({ gfm: true, breaks: true });

marked.use(markedKatex(KATEX_OPTIONS));

function renderKatex(source: string, displayMode: boolean): string {
  return katex.renderToString(source, { ...KATEX_OPTIONS, displayMode });
}

marked.use({
  extensions: [
    {
      name: 'backslashKatexInline',
      level: 'inline',
      start(src) {
        const match = /\\[(\[]/.exec(src);
        return match ? match.index : undefined;
      },
      tokenizer(src) {
        const inline = /^\\\(((?:\\[\s\S]|[^\\])+?)\\\)/.exec(src);
        if (inline) {
          return {
            type: 'backslashKatexInline',
            raw: inline[0],
            text: inline[1].trim(),
            displayMode: false,
          };
        }

        const display = /^\\\[((?:\\[\s\S]|[^\\])+?)\\\]/.exec(src);
        if (display) {
          return {
            type: 'backslashKatexInline',
            raw: display[0],
            text: display[1].trim(),
            displayMode: true,
          };
        }

        return undefined;
      },
      renderer(token) {
        return renderKatex(token.text, token.displayMode === true);
      },
    },
    {
      name: 'backslashKatexBlock',
      level: 'block',
      start(src) {
        const index = src.indexOf('\\[');
        return index === -1 ? undefined : index;
      },
      tokenizer(src) {
        const match = /^\\\[((?:\\[\s\S]|[^\\])+?)\\\](?:\n+|$)/.exec(src);
        if (!match) return undefined;

        return {
          type: 'backslashKatexBlock',
          raw: match[0],
          text: match[1].trim(),
          displayMode: true,
        };
      },
      renderer(token) {
        return `${renderKatex(token.text, true)}\n`;
      },
    },
  ],
});

let hookRegistered = false;

function registerLinkHook(): void {
  if (hookRegistered) return;
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
  });
  hookRegistered = true;
}

export function renderMarkdown(source: string): string {
  if (!source.trim()) return '';
  registerLinkHook();
  const html = marked.parse(source, { async: false });
  return DOMPurify.sanitize(typeof html === 'string' ? html : '', {
    // mathMl и svg нужны для MathML-копии KaTeX и его растяжимых SVG-элементов,
    // а semantics/annotation сохраняют исходный TeX для скринридеров и копирования.
    // annotation-xml намеренно не добавляем: это HTML-точка интеграции.
    USE_PROFILES: { html: true, mathMl: true, svg: true },
    ADD_TAGS: ['semantics', 'annotation'],
  });
}
