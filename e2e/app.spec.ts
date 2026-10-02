import { expect, test } from '@playwright/test';

test.describe('application shell', () => {
  test('renders the application heading', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Welcome to Belief Reddit!',
    );
  });

  test('serves the document with the expected title', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/FE/);
  });
});
