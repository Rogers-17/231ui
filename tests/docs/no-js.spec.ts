import { expect, test } from '@playwright/test';
import { PAGES } from './site';

// With JavaScript disabled, every page renders its content and navigation;
// enhancements that need JavaScript stay hidden or explain themselves.
test.describe('docs without JavaScript', () => {
  test('every page renders a heading, content and navigation', async ({ page }) => {
    // One page load per page: allow for all of them.
    test.setTimeout(PAGES.length * 3_000);
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 }), path).toBeVisible();
      await expect(page.locator('main'), path).toBeVisible();
      await expect(page.getByRole('navigation', { name: 'Main', exact: true }), path).toBeVisible();
    }
  });

  test('examples render as plain HTML; copy buttons and the theme select stay hidden', async ({
    page,
  }) => {
    await page.goto('/docs/components/phone-input/');
    await expect(page.locator('#phone-basic')).toBeVisible();
    await expect(page.locator('[data-copy]').first()).toBeHidden();
    for (const theme of await page.locator('[data-site-theme]').all()) {
      await expect(theme).toBeHidden();
    }
  });

  test('search and playground explain that they need JavaScript', async ({ page }) => {
    await page.goto('/search/');
    await expect(page.getByText('Search needs JavaScript')).toBeVisible();
    await page.goto('/playground/');
    await expect(page.getByText('The playground needs JavaScript')).toBeVisible();
    await expect(page.locator('[data-playground]')).toBeHidden();
  });

  test('the landing decoder shows its decoded sample', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('0770 123 456')).toBeVisible();
    await expect(page.locator('#decoder-phone-status')).toHaveText('Valid Liberian number');
    await expect(page.locator('[data-decoder-e164]')).toHaveText('phone=+231770123456');
    await expect(page.getByRole('tablist', { name: 'Demo' })).toBeHidden();
    await expect(page.locator('#decoder-phone-input')).toBeHidden();
  });
});
