import { expect, test } from '@playwright/test';

test('провайдер AI выбирается и переживает перезагрузку', async ({ page }) => {
  await page.goto('/#/ai');

  const provider = page.getByLabel('Провайдер');
  await expect(provider).toHaveValue('openrouter');

  await provider.selectOption('openai');

  await expect(page.getByLabel('API-ключ OpenAI')).toBeVisible();
  await expect(page.getByLabel('Модель')).toHaveValue('gpt-4.1-mini');

  await page.reload();

  await expect(page.getByLabel('Провайдер')).toHaveValue('openai');
  await expect(page.getByLabel('API-ключ OpenAI')).toBeVisible();
});
