import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Экрану входа нужны переменные Supabase, иначе вместо форм показывается
// инструкция по настройке. Значения фиктивные: настоящих запросов в тестах
// нет, их подменяет page.route.
const env = {
  ...process.env,
  VITE_SUPABASE_URL: 'https://e2e.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'e2e-anon-key',
};

function run(command, args, childEnv) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(command, args, { cwd: root, env: childEnv, stdio: 'inherit' });
    child.on('error', rejectPromise);
    child.on('exit', (code) => {
      if (code === 0) resolvePromise();
      else rejectPromise(new Error(`${command} завершился с кодом ${code}`));
    });
  });
}

await run(process.execPath, [resolve(root, 'node_modules/vite/bin/vite.js'), 'build'], env);

// serve.mjs читает порт из process.env.PORT и слушает 4173 по умолчанию.
await import('./serve.mjs');
