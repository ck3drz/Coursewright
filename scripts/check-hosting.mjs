import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function read(relativePath) {
  return readFileSync(resolve(root, relativePath), 'utf8');
}

function fail(message) {
  console.error(`[hosting] ${message}`);
  process.exit(1);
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

console.log('[hosting] CSP согласован, OpenRouter разрешён.');
