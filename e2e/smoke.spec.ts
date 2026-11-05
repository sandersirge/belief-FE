// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Georg Lumila and Ralf Andreas Vendel
// made with GitHub Copilot (auto mode, GPT-6) assisting. See README.md#ai-usage.
//
import { expect, test } from '@playwright/test';

/**
 * Smoke suite: a deliberately small, fast, read-only check that a running instance
 * of the application is alive and sane. It is tagged `@smoke` so it can be run on
 * its own against a deployed environment via `E2E_BASE_URL`.
 *
 * Keep this suite minimal — it verifies that a deployment came up correctly, not
 * that features behave correctly. Feature behavior belongs in the other e2e specs.
 *
 * Local runs mock startup requests so they need no backend. Deployed runs never
 * mock requests: they check the public API, including uploaded images when present.
 */
test.describe('smoke', { tag: '@smoke' }, () => {
  test.beforeEach(async ({ page }) => {
    if (process.env['E2E_BASE_URL']) {
      return;
    }
    await page.route('**/posts', async (route) => {
      if (route.request().method() !== 'GET') {
        await route.fallback();
        return;
      }
      await route.fulfill({ json: [] });
    });
    await page.route('**/auth/me', async (route) => {
      await route.fulfill({ json: { id: 1, username: 'smoke' } });
    });
    await page.routeWebSocket('ws://localhost:8000/ws/posts', (socket) =>
      socket.onMessage((message) => socket.send(message)),
    );
  });

  test.describe('deployed integration smoke', () => {
    test.skip(!process.env['E2E_BASE_URL'], 'Requires a deployed frontend and backend');

    test('loads posts through the same-origin API', async ({ page, request, baseURL }) => {
      const health = await request.get('/api/health');
      expect(health.status()).toBe(200);
      expect(await health.json()).toEqual({ status: 'ok' });

      // The feed may supersede its first snapshot after the WebSocket handshake, discarding
      // that response body, so the browser check only requires a successful load.
      const browserPosts = page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === '/api/posts' && response.status() === 200,
      );
      await page.goto('/');
      await browserPosts;
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      const response = await request.get('/api/posts');
      expect(response.status()).toBe(200);
      const posts: { image_url: string | null }[] = await response.json();
      expect(Array.isArray(posts)).toBe(true);

      const imagePost = posts.find((post) => post.image_url !== null);
      if (imagePost?.image_url) {
        const imageURL = new URL(imagePost.image_url, baseURL);
        expect(imageURL.origin).toBe(new URL(baseURL!).origin);
        expect(imageURL.pathname).toMatch(/^\/uploads\//);
        const image = await request.get(imageURL.href);
        // TODO: remove once uploads use persistent storage. They are in an emptyDir for now, so a
        // backend deploy loses the files while the database still lists them.
        if (image.status() === 404) {
          const warning = `Upload missing after a backend deploy: ${imageURL.pathname}`;
          test.info().annotations.push({ type: 'warning', description: warning });
          console.warn(warning);
          return;
        }
        expect(image.status()).toBe(200);
        expect(image.headers()['content-type']).toMatch(/^image\//);
        await expect(page.locator('.post-image').first()).toBeVisible();
        await expect
          .poll(() =>
            page
              .locator('.post-image')
              .first()
              .evaluate((element: HTMLImageElement) => element.naturalWidth),
          )
          .toBeGreaterThan(0);
      }
    });
  });

  test('serves the application shell', async ({ page }) => {
    const response = await page.goto('/');

    expect(response?.status()).toBeLessThan(400);
    await expect(page.locator('app-belief-shell')).toBeAttached();
  });

  test('renders without console errors', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() !== 'error') {
        return;
      }
      // Visitors have no session, so restoration's 401 is the expected signed-out result.
      const source = message.location().url;
      const expectedSignedOut =
        source !== '' &&
        new URL(source).pathname.endsWith('/auth/me') &&
        message.text().includes('401');
      if (!expectedSignedOut) {
        consoleErrors.push(message.text());
      }
    });
    page.on('pageerror', (error) => consoleErrors.push(error.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('redirects unknown paths to the feed', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() !== 'error') {
        return;
      }
      const source = message.location().url;
      const expectedSignedOut =
        source !== '' &&
        new URL(source).pathname.endsWith('/auth/me') &&
        message.text().includes('401');
      if (!expectedSignedOut) {
        consoleErrors.push(message.text());
      }
    });
    page.on('pageerror', (error) => consoleErrors.push(error.message));

    const response = await page.goto('/does-not-exist');

    expect(response?.status()).toBeLessThan(400);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
