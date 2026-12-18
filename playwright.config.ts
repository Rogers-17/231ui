import { defineConfig, devices } from '@playwright/test';

// End-to-end tests for @231ui/web against the built browser bundles.
// Run `pnpm build` first; `pnpm test:e2e` serves the repository root.
const PORT = 4231;

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: /no-js\.spec/ },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testIgnore: /no-js\.spec/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testIgnore: /no-js\.spec/ },
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'] }, testIgnore: /no-js\.spec/ },
    {
      name: 'no-js',
      use: { ...devices['Desktop Chrome'], javaScriptEnabled: false },
      testMatch: /no-js\.spec/,
    },
  ],
  webServer: {
    command: `node scripts/serve.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}/tests/fixtures/submitted.html`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
