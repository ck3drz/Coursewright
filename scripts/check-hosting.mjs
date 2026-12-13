import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Директивы, которые не работают в meta или сломали бы локальную раздачу dist.
const META_OMITTED = new Set(['frame-ancestors', 'upgrade-insecure-requests']);

function read(relativePath) {
  return readFileSync(resolve(root, relativePath), 'utf8');
}

function fail(message) {
  console.error(`[hosting] ${message}`);
  process.exit(1);
}

function parseCsp(value) {
  const directives = new Map();
  for (const part of value.split(';')) {
    const directive = part.trim();
    if (!directive) continue;
    const space = directive.indexOf(' ');
    const name = space === -1 ? directive : directive.slice(0, space);
    const source = space === -1 ? '' : directive.slice(space + 1).trim();
    directives.set(name.toLowerCase(), source);
  }
  return directives;
}

const headersFile = read('public/_headers');
const cspLine = headersFile
  .split(/\r?\n/)
  .find((line) => line.trim().startsWith('Content-Security-Policy:'));

if (!cspLine) fail('В public/_headers нет Content-Security-Policy.');

const csp = cspLine.slice(cspLine.indexOf(':') + 1).trim();

const vercel = JSON.parse(read('vercel.json'));
const globalRule = vercel.headers?.find((rule) => rule.source === '/(.*)');
const vercelCsp = globalRule?.headers?.find(
  (header) => header.key === 'Content-Security-Policy',
)?.value;

if (!vercelCsp) fail('В vercel.json нет Content-Security-Policy для /(.*).');
if (vercelCsp !== csp) fail('CSP в public/_headers и vercel.json расходится.');
if (!/connect-src[^;]*https:\/\/openrouter\.ai/.test(csp)) {
  fail('CSP не разрешает connect-src https://openrouter.ai — AI-режим сломается.');
}
if (!csp.includes("img-src 'self' data:")) {
  fail("CSP должен содержать img-src 'self' data:.");
}
if (!/connect-src[^;]*https:\/\/\*\.supabase\.co/.test(csp)) {
  fail('CSP не разрешает connect-src https://*.supabase.co — вход и синхронизация сломаются.');
}

const sourceHtml = read('index.html');
if (sourceHtml.includes('Content-Security-Policy')) {
  fail(
    'В index.html не должно быть meta CSP: в dev-режиме Vite вставляет инлайновый ' +
      'preamble для Fast Refresh, и script-src его заблокирует. Политику добавляет ' +
      'плагин cspMetaPlugin в production-сборку.',
  );
}

const distIndex = resolve(root, 'dist/index.html');
if (!existsSync(distIndex)) {
  console.log('[hosting] CSP в заголовках согласован; dist не собран, meta CSP не проверен.');
  process.exit(0);
}

const builtHtml = readFileSync(distIndex, 'utf8');
const metaMatch = builtHtml.match(
  /<meta[^>]+http-equiv="Content-Security-Policy"[^>]+content="([^"]+)"/,
);

if (!metaMatch) {
  fail('В dist/index.html нет meta Content-Security-Policy — на GitHub Pages CSP не применится.');
}

const metaCsp = metaMatch[1];
const metaDirectives = parseCsp(metaCsp);

const metaIndex = builtHtml.indexOf(metaMatch[0]);
const firstScript = builtHtml.indexOf('<script');
if (firstScript !== -1 && firstScript < metaIndex) {
  fail(
    'В dist/index.html meta CSP стоит после <script>: браузер не применит политику к ' +
      'уже запрошенным ресурсам. Тег должен идти сразу после <meta charset>.',
  );
}

if (!/connect-src[^;]*https:\/\/openrouter\.ai/.test(metaCsp)) {
  fail('meta CSP не разрешает connect-src https://openrouter.ai — AI-режим сломается.');
}

for (const omitted of META_OMITTED) {
  if (metaDirectives.has(omitted)) {
    fail(`meta CSP не должен содержать ${omitted}: директива в meta не работает или мешает локальной раздаче.`);
  }
}

const headerDirectives = parseCsp(csp);
for (const [name, source] of headerDirectives) {
  if (META_OMITTED.has(name)) continue;
  const metaSource = metaDirectives.get(name);
  if (metaSource === undefined) {
    fail(`В meta CSP нет директивы ${name}, хотя она есть в заголовках.`);
  }
  if (metaSource !== source) {
    fail(`Директива ${name} расходится: заголовки «${source}», meta «${metaSource}».`);
  }
}

for (const name of metaDirectives.keys()) {
  if (!headerDirectives.has(name)) {
    fail(`В meta CSP есть директива ${name}, которой нет в заголовках.`);
  }
}

console.log('[hosting] CSP согласован: заголовки, meta, OpenRouter и Supabase на месте.');
