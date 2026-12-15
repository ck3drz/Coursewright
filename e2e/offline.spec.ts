import { expect, test } from '@playwright/test';

test('оболочка открывается без сети после установки service worker', async ({ page, context }) => {
  await page.goto('/#/demo');
  await expect(page.getByRole('heading', { name: 'Python за 4 недели' })).toBeVisible();

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Python за 4 недели' })).toBeVisible();
  expect(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

  await context.setOffline(true);
  await page.goto('/#/demo');

  await expect(page.getByRole('heading', { name: 'Python за 4 недели' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Как работает Python/ }).first()).toBeVisible();

  await context.setOffline(false);
});
