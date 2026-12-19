import { defineConfig, devices } from '@playwright/test';

// Smoke tests for the starters, run by `pnpm test:starters` against copies
// installed from the packed tarballs outside the repository. Not part of
// `pnpm test:e2e`. STARTER_URL is set by scripts/test-starters.mjs.
export default defineConfig({
  testDir: 'tests/starters',
  outputDir: 'test-results/starters',
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: 'list',
  use: { trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
