// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team. See README.md#ai-usage.
//
import { defineConfig, devices } from '@playwright/test';

const deployedURL = process.env['E2E_BASE_URL'];
const baseURL = deployedURL ?? 'http://localhost:4200';
const isCI = !!process.env['CI'];

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 1 : undefined,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // Only start a local dev server when no deployed target is supplied. Smoke runs
  // against a real environment set E2E_BASE_URL and must not boot a local server.
  webServer: deployedURL
    ? undefined
    : {
        command: 'npm start -- --port 4200',
        url: baseURL,
        reuseExistingServer: !isCI,
        timeout: 120_000,
      },
});
