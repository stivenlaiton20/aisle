import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;

/**
 * The end-to-end tests run against the production build, because that is
 * where prerendering, streaming and the proxy behave as they will when
 * deployed. Build first: `npm run build`, then `npm run e2e`.
 *
 * Locally they drive the installed Chrome, so nothing is downloaded. CI
 * installs Playwright's Chromium instead.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], channel: process.env.CI ? undefined : 'chrome' },
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], channel: process.env.CI ? undefined : 'chrome' },
    },
  ],
  webServer: {
    command: 'npm run start',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    env: {
      PORT: String(PORT),
      HOSTNAME: '127.0.0.1',
      AISLE_CART_SECRET: 'end-to-end-tests-only-secret-0123456789',
      AISLE_SITE_URL: `http://localhost:${PORT}`,
    },
  },
});
