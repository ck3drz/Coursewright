import { expect, test } from '@playwright/test';

const panel = '#panel-password';

test('вкладки входа переключают панели', async ({ page }) => {
  await page.goto('/#/login');

  const passwordTab = page.getByRole('tab', { name: 'Пароль' });
  const linkTab = page.getByRole('tab', { name: 'Ссылка из письма' });

  await expect(passwordTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#panel-password')).toBeVisible();
  await expect(page.locator('#panel-link')).toBeHidden();

  await linkTab.click();

  await expect(linkTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#panel-link')).toBeVisible();
  await expect(page.locator('#panel-password')).toBeHidden();
});

test('стрелки переключают вкладки и переносят фокус', async ({ page }) => {
  await page.goto('/#/login');

  await page.getByRole('tab', { name: 'Пароль' }).focus();
  await page.keyboard.press('ArrowRight');

  const linkTab = page.getByRole('tab', { name: 'Ссылка из письма' });
  await expect(linkTab).toHaveAttribute('aria-selected', 'true');
  await expect(linkTab).toBeFocused();
});

test('несовпадающие пароли не уходят в сеть', async ({ page }) => {
  await page.goto('/#/login');

  await page.getByRole('button', { name: 'Нет аккаунта? Создать' }).click();
  await page.locator(panel).getByLabel('Почта').fill('user@example.com');
  await page
    .locator(panel)
    .locator('input[autocomplete="new-password"]')
    .first()
    .fill('long-password-1');
  await page.locator(panel).getByLabel('Повторите пароль').fill('long-password-2');
  await page.locator(panel).getByRole('button', { name: 'Создать аккаунт' }).click();

  await expect(page.getByRole('alert')).toHaveText('Пароли не совпадают.');
});

test('отказ Supabase показывается по-русски', async ({ page }) => {
  await page.route('**/auth/v1/token**', async (route) => {
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
    };
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: cors });
      return;
    }
    await route.fulfill({
      status: 400,
      headers: cors,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 400,
        error_code: 'invalid_credentials',
        msg: 'Invalid login credentials',
      }),
    });
  });

  await page.goto('/#/login');
  await page.locator(panel).getByLabel('Почта').fill('user@example.com');
  await page
    .locator(panel)
    .locator('input[autocomplete="current-password"]')
    .fill('wrong-password-1');
  await page.locator(panel).getByRole('button', { name: 'Войти', exact: true }).click();

  await expect(page.getByRole('alert')).toHaveText('Неверная почта или пароль.');
});
