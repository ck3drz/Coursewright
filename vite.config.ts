import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages не отдаёт HTTP-заголовки, поэтому для статики политика
// дублируется meta-тегом. Отличия от public/_headers:
// - frame-ancestors в meta игнорируется (заголовок остаётся для Netlify/Vercel);
// - upgrade-insecure-requests сломал бы локальную раздачу dist по http.
const BUILD_CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self' https://openrouter.ai https://*.supabase.co",
  "form-action 'self'",
].join('; ');

const CSP_MARKER = 'http-equiv="Content-Security-Policy"';

// Тег добавляется только в production-сборку: в dev Vite вставляет инлайновый
// preamble для Fast Refresh, и script-src 'self' заблокировал бы его.
function cspMetaPlugin(): Plugin {
  return {
    name: 'coursewright-csp-meta',
    apply: 'build',
    transformIndexHtml(html) {
      if (html.includes(CSP_MARKER)) return html;
      const tag = `    <meta ${CSP_MARKER} content="${BUILD_CSP}" />`;
      // Вставляем сразу после charset: политика должна оказаться раньше, чем
      // Vite добавит ссылки на скрипты и стили, иначе теги их не покрывают.
      const anchor = '<meta charset="UTF-8" />';
      if (html.includes(anchor)) return html.replace(anchor, `${anchor}\n${tag}`);
      return html.replace(/<head[^>]*>\n?/, (head) => `${head}${tag}`);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), cspMetaPlugin()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
