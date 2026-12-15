import { defineConfig, devices } from '@playwright/test';

// E2E идёт по собранной статике: service worker и CSP в dev-режиме ведут себя
// иначе, а нам нужен именно production-путь.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: [['list']],
  retries: 1,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node scripts/e2e-server.mjs',
    url: 'http://127.0.0.1:4173/',
    // Свой сервер всегда: чужой процесс на том же порту отдал бы старую сборку.
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
