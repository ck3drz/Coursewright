import { expect, test } from '@playwright/test';

test('импортированный курс рендерит формулы KaTeX, а цены остаются текстом', async ({ page }) => {
  await page.goto('/#/import');

  const lesson = {
    title: 'Формулы в уроке',
    type: 'reading',
    estimated_minutes: 20,
    content: [
      '## Квадратное уравнение',
      '',
      'Формула $a^2 + b^2 = c^2$ и цены $5 и $10.',
      '',
      '$$',
      '\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
      '$$',
      '',
      '\\[',
      '\\int_0^1 x^2\\,dx = \\frac{1}{3}.',
      '\\]',
    ].join('\n'),
    quiz: {
      pass_score: 80,
      questions: [
        {
          prompt: 'Чему равно $1+1$?',
          options: ['$1$', '$2$', '$3$'],
          correct: 1,
          explanation: 'Сумма двух единиц равна $2$.',
        },
        {
          prompt: 'Чему равно $2 \\cdot 3$?',
          options: ['$4$', '$5$', '$6$'],
          correct: 2,
          explanation: 'Дважды три равно $6$.',
        },
        {
          prompt: 'Чему равно $4 - 4$?',
          options: ['$0$', '$1$', '$2$'],
          correct: 0,
          explanation: 'Разность одинаковых чисел равна $0$.',
        },
      ],
    },
  };
  const course = {
    schema: 'course-blueprint/v1',
    title: 'Курс с формулами',
    modules: [{ title: 'Математика', lessons: [lesson] }],
  };

  await page.getByRole('textbox', { name: 'JSON курса' }).fill(JSON.stringify(course));
  await page.getByRole('button', { name: 'Импортировать курс' }).click();
  await expect(page).toHaveURL(/#\/course\//);

  await page.getByRole('link', { name: /Формулы в уроке/ }).click();
  await expect(page).toHaveURL(/#\/course\/.+\/lesson\/0\/0/);
  await expect(page.getByRole('heading', { name: 'Формулы в уроке' })).toBeVisible();

  const article = page.locator('article');
  await expect(article.locator('.katex')).toHaveCount(3);
  await expect(article.locator('.katex-display')).toHaveCount(2);
  await expect(article).toContainText('$5 и $10');
  await expect(article).not.toContainText('$a^2');
  await expect(article.locator('annotation').first()).toContainText('a^2 + b^2 = c^2');
  await expect(article.locator('annotation').nth(1)).toContainText('\\frac{-b');

  const quiz = page.locator('section', { hasText: 'Тест по уроку' });
  await expect(quiz.locator('.katex').first()).toBeVisible();
  await expect(quiz).not.toContainText('$1+1$');
});
