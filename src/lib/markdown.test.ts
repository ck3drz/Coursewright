// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './markdown';

describe('renderMarkdown: формулы', () => {
  it('рендерит inline-формулу в $...$', () => {
    const html = renderMarkdown('Формула $a^2 + b^2 = c^2$ верна.');
    expect(html).toContain('class="katex"');
    expect(html).toContain('katex-mathml');
    expect(html).toContain('<semantics>');
    expect(html).toContain('<annotation encoding="application/x-tex">a^2 + b^2 = c^2</annotation>');
    expect(html).toContain('katex-html');
    expect(html).toContain('style="');
    expect(html).not.toContain('$a^2');
  });

  it('рендерит \\(...\\), \\[...\\] и блочный $$...$$', () => {
    const inline = renderMarkdown('Корень \\(\\sqrt{x}\\) и дробь.');
    expect(inline).toContain('class="katex"');
    expect(inline).not.toContain('katex-display');
    expect(inline).toContain('<path');

    const display = renderMarkdown('\\[\n\\frac{1}{2}\n\\]');
    expect(display).toContain('katex-display');

    const dollarBlock = renderMarkdown('$$\nx^2\n$$');
    expect(dollarBlock).toContain('katex-display');
  });

  it('не превращает цены вроде $5 и $10 в формулы', () => {
    const html = renderMarkdown('Цена $5 и $10 за штуку, итого $15.');
    expect(html).toContain('$5');
    expect(html).toContain('$10');
    expect(html).toContain('$15');
    expect(html).not.toContain('class="katex"');
  });

  it('не трогает формулы в inline-коде и блоках кода', () => {
    const inline = renderMarkdown('Код `$x^2$` и `\\(y\\)` без формул.');
    expect(inline).not.toContain('class="katex"');
    expect(inline).toContain('$x^2$');
    expect(inline).toContain('\\(y\\)');

    const block = renderMarkdown('```tex\n$E = mc^2$\n\\[x\\]\n```');
    expect(block).not.toContain('class="katex"');
    expect(block).toContain('$E = mc^2$');
  });

  it('не падает на синтаксической ошибке KaTeX', () => {
    const html = renderMarkdown('Сломанная формула $\\frac{1}$ и текст.');
    expect(html).toContain('katex');
    expect(html).toContain('и текст');
  });

  it('экранирует XSS и не доверяет \\href', () => {
    const html = renderMarkdown(
      '$\\href{javascript:alert(1)}{клик}$ <script>alert(2)</script> <img src=x onerror=alert(1)> [ссылка](https://example.com)',
    );
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onerror');
    expect(html).not.toMatch(/<a\b[^>]*javascript:/i);
    const links = html.match(/<a\b[^>]*>/g) ?? [];
    expect(links).toHaveLength(1);
    expect(links[0]).toContain('href="https://example.com"');
    expect(links[0]).toContain('target="_blank"');
    expect(links[0]).toContain('rel="noopener noreferrer"');
  });
});
