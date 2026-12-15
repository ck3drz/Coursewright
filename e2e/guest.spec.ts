import { expect, test } from '@playwright/test';

test('лендинг открывается и ведёт в демо-курс', async ({ page }) => {
  await page.goto('/#/welcome');

  await expect(page.getByRole('heading', { name: /План из нейросети/ })).toBeVisible();

  await page.getByRole('button', { name: 'Посмотреть демо' }).click();

  await expect(page).toHaveURL(/#\/course\//);
  await expect(page.getByRole('heading', { name: 'Python за 4 недели' })).toBeVisible();
});

test('задание срока курса сразу открывает поля дат', async ({ page }) => {
  await page.goto('/#/demo');
  await expect(page.getByRole('heading', { name: 'Python за 4 недели' })).toBeVisible();

  await page.getByRole('button', { name: 'Задать срок' }).click();

  await expect(page.getByLabel('Начало')).toBeVisible();
  await expect(page.getByLabel('Срок сдачи')).toBeVisible();
});

test('отметка урока переживает перезагрузку', async ({ page }) => {
  await page.goto('/#/demo');
  await expect(page.getByRole('heading', { name: 'Python за 4 недели' })).toBeVisible();

  await page.getByRole('link', { name: /Как работает Python/ }).first().click();
  const lessonUrl = page.url();
  await page.getByRole('button', { name: /Готово, дальше/ }).click();

  await expect(page.getByRole('heading', { name: 'Переменные и типы данных' })).toBeVisible();

  await page.goto(lessonUrl);
  await expect(page.getByRole('button', { name: /Дальше/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Вернуть в работу' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: /Дальше/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Вернуть в работу' })).toBeVisible();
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
