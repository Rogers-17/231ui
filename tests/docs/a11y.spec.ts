import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { EXAMPLE_PAGES, PAGES, THEMES, useTheme, waitForElements } from './site';

// axe-core (WCAG 2.2 A/AA rules) on every page and every live example, in the
// light and dark themes, before and after example errors are shown.
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('docs accessibility (axe-core)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'axe results do not vary by engine');

  for (const theme of THEMES) {
    for (const path of PAGES) {
      test(`${path} (${theme})`, async ({ page }) => {
        // Example pages run axe twice (before and after errors show): allow for that.
        if (EXAMPLE_PAGES.includes(path)) test.slow();
        await useTheme(page, theme);
        await page.goto(path);
        await expect(page.locator('html')).toHaveAttribute('data-lr-theme', theme);
        if (EXAMPLE_PAGES.includes(path)) await waitForElements(page);

        const before = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(before.violations).toEqual([]);

        if (!EXAMPLE_PAGES.includes(path)) return;
        // Show errors: submit every example form that has required fields while empty.
        const submits = page.locator('[data-site-preview] form button[type="submit"]');
        for (let index = 0; index < (await submits.count()); index += 1) {
          await submits.nth(index).click();
        }
        const after = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(after.violations).toEqual([]);
      });
    }
  }
});
