import { expect, test } from '@playwright/test';

/**
 * Smoke suite: a deliberately small, fast, read-only check that a running instance
 * of the application is alive and sane. It is tagged `@smoke` so it can be run on
 * its own against a deployed environment via `E2E_BASE_URL`.
 *
 * Keep this suite minimal — it verifies that a deployment came up correctly, not
 * that features behave correctly. Feature behavior belongs in the other e2e specs.
 */
test.describe('smoke', { tag: '@smoke' }, () => {
  test('serves the application shell', async ({ page }) => {
    const response = await page.goto('/');

    expect(response?.status()).toBeLessThan(400);
    await expect(page.locator('app-belief-shell')).toBeAttached();
  });

  test('renders without console errors', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') {
        consoleErrors.push(message.text());
      }
    });
    page.on('pageerror', (error) => consoleErrors.push(error.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });
});
