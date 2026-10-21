// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Ralf Andreas Vendel made with GitHub
// Copilot (auto mode, GPT-6) assisting. See README.md#ai-usage.
//
import { expect, test } from '@playwright/test';

test.describe('application shell', () => {
  test('renders the application heading', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Belief Reddit');
  });

  test('serves the document with the expected title', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle('Belief Reddit');
  });
});
