import { expect, test } from '@playwright/test';

test('лендинг открывается и ведёт в демо-курс', async ({ page }) => {
  await page.goto('/#/welcome');

  await expect(page.getByRole('heading', { name: /План из нейросети/ })).toBeVisible();

  await page.getByRole('button', { name: 'Посмотреть демо' }).click();

  await expect(page).toHaveURL(/#\/course\//);
  await expect(page.getByRole('heading', { name: 'Python за 4 недели' })).toBeVisible();
});

test('отметка урока переживает перезагрузку', async ({ page }) => {
  await page.goto('/#/demo');
  await expect(page.getByRole('heading', { name: 'Python за 4 недели' })).toBeVisible();

  await page.getByRole('link', { name: /Как работает Python/ }).first().click();
  await page.getByRole('button', { name: 'Отметить выполненным' }).click();

  await expect(page.getByRole('button', { name: 'Выполнено' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: 'Выполнено' })).toBeVisible();
});

test('глубокая ссылка на урок открывается напрямую', async ({ page }) => {
  await page.goto('/#/demo');
  await expect(page.getByRole('heading', { name: 'Python за 4 недели' })).toBeVisible();

  await page.getByRole('link', { name: /Как работает Python/ }).first().click();
  const lessonUrl = page.url();

  await page.goto('/#/welcome');
  await page.goto(lessonUrl);

  await expect(page.getByRole('heading', { name: /Как работает Python/ })).toBeVisible();
});
