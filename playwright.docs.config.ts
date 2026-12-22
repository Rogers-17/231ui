import { defineConfig, devices } from '@playwright/test';

// Documentation site tests (ADR-0010) against the built site in apps/docs/dist,
// served with the production headers from apps/docs/vercel.json (strict CSP).
// Run `pnpm build` (or `pnpm --filter @231ui-apps/docs build`) first.
const PORT = 4232;

export default defineConfig({
  testDir: 'tests/docs',
  outputDir: 'test-results/docs',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report/docs' }]]
    : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: /no-js\.spec/ },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
      testIgnore: /no-js\.spec|build\.spec/,
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
      testIgnore: /no-js\.spec|build\.spec/,
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 7'] },
      testIgnore: /no-js\.spec|build\.spec/,
    },
    {
      name: 'no-js',
      use: { ...devices['Desktop Chrome'], javaScriptEnabled: false },
      testMatch: /no-js\.spec/,
    },
  ],
  webServer: {
    command: `node scripts/serve.mjs ${PORT} apps/docs/dist apps/docs/vercel.json`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
