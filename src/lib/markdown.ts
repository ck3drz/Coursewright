import { marked } from 'marked';
import DOMPurify from 'dompurify';
import katex from 'katex';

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

function renderKatex(source: string, displayMode: boolean): string {
  return katex.renderToString(source, { ...KATEX_OPTIONS, displayMode });
}

// Одиночный $...$ — по правилам Pandoc: без пустого края и без $ внутри, а закрывающий $
// не перед цифрой. Так цены вроде «$5 и $10» остаются текстом, а формулы в скобках,
// кавычках и перед «;» рендерятся. Готовый marked-katex-extension требовал пробел перед $
// и знак препинания после, из-за чего «($x$)» и «$x$;» не работали, а «$5, ... $x$»
// склеивалось в одну красную ошибку KaTeX.
const INLINE_DOLLAR = /\$(?!\$)(?!\s)((?:\\[\s\S]|[^\\\n$])*?(?:\\[\s\S]|[^\\\n$\s]))\$(?!\d)/y;
const INLINE_DOUBLE_DOLLAR = /\$\$(?!\$)((?:\\[\s\S]|[^\\\n])+?)\$\$(?!\$)/y;
const BLOCK_DOUBLE_DOLLAR = /^\$\$\n((?:\\[\s\S]|[^\\])+?)\n\$\$(?:\n+|$)/;

function matchAt(pattern: RegExp, src: string, index: number): RegExpExecArray | null {
  pattern.lastIndex = index;
  return pattern.exec(src);
}

function matchStart(pattern: RegExp, src: string): RegExpExecArray | null {
  pattern.lastIndex = 0;
  return pattern.exec(src);
}

function findDollarMath(src: string): number | undefined {
  let index = src.indexOf('$');
  while (index !== -1) {
    if (src[index - 1] !== '\\') {
      if (src.startsWith('$$', index)) {
        if (matchAt(INLINE_DOUBLE_DOLLAR, src, index)) return index;
        index = src.indexOf('$', index + 2);
        continue;
      }
      if (matchAt(INLINE_DOLLAR, src, index)) return index;
    }
    index = src.indexOf('$', index + 1);
  }
  return undefined;
}

marked.use({
  extensions: [
    {
      name: 'dollarKatexBlock',
      level: 'block',
      start(src) {
        const open = src.indexOf('$$\n');
        if (open === -1) return undefined;
        return src.indexOf('\n$$', open + 3) === -1 ? undefined : open;
      },
      tokenizer(src) {
        const match = BLOCK_DOUBLE_DOLLAR.exec(src);
        if (!match) return undefined;
        return {
          type: 'dollarKatexBlock',
          raw: match[0],
          text: match[1].trim(),
          displayMode: true,
        };
      },
      renderer(token) {
        return `${renderKatex(token.text, true)}\n`;
      },
    },
    {
      name: 'dollarKatexInline',
      level: 'inline',
      start: findDollarMath,
      tokenizer(src) {
        const display = matchStart(INLINE_DOUBLE_DOLLAR, src);
        if (display) {
          return {
            type: 'dollarKatexInline',
            raw: display[0],
            text: display[1].trim(),
            displayMode: true,
          };
        }

        const inline = matchStart(INLINE_DOLLAR, src);
        if (inline) {
          return {
            type: 'dollarKatexInline',
            raw: inline[0],
            text: inline[1].trim(),
            displayMode: false,
          };
        }

        return undefined;
      },
      renderer(token) {
        return renderKatex(token.text, token.displayMode === true);
      },
    },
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
        let index = src.indexOf('\\[');
        while (index !== -1) {
          if (src.indexOf('\\]', index + 2) !== -1) return index;
          index = src.indexOf('\\[', index + 2);
        }
        return undefined;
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

const SANITIZE_OPTIONS = {
  // mathMl и svg нужны для MathML-копии KaTeX и его растяжимых SVG-элементов,
  // а semantics/annotation сохраняют исходный TeX для скринридеров и копирования.
  // annotation-xml намеренно не добавляем: это HTML-точка интеграции.
  USE_PROFILES: { html: true, mathMl: true, svg: true },
  ADD_TAGS: ['semantics', 'annotation'],
};

let hookRegistered = false;

function registerLinkHook(): void {
  if (hookRegistered) return;
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName !== 'A') return;
    const href = node.getAttribute('href') ?? '';
    // Внутренние hash-ссылки остаются в приложении: новая вкладка перезагрузила бы его.
    if (/^(?:https?:)?\/\//i.test(href)) {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
  });
  hookRegistered = true;
}

function sanitize(html: string): string {
  registerLinkHook();
  return DOMPurify.sanitize(html, SANITIZE_OPTIONS);
}

export function renderMarkdown(source: string): string {
  if (!source.trim()) return '';
  const html = marked.parse(source, { async: false });
  return sanitize(typeof html === 'string' ? html : '');
}

/** Инлайновая разметка без абзаца — для вопросов, вариантов и объяснений теста. */
export function renderInlineMarkdown(source: string): string {
  if (!source.trim()) return '';
  const html = marked.parseInline(source, { async: false });
  return sanitize(typeof html === 'string' ? html : '');
}
