import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { EXAMPLE_PAGES, PAGES, THEMES, useTheme, waitForElements } from './site';

// axe-core (WCAG 2.2 A/AA rules) on every page and every live example, in the
// light and dark themes, before and after example errors are shown.
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('docs accessibility (axe-core)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'axe results do not vary by engine');
  // One axe scan takes several seconds per page and example pages are scanned
  // twice; with parallel workers 30 s is not enough (ADR-0010, "Tests").
  test.describe.configure({ timeout: 90_000 });
  // No page-to-page fades or dialog animations while axe scans: it should see a
  // page that is not changing.
  test.use({ reducedMotion: 'reduce' });

  for (const theme of THEMES) {
    for (const path of PAGES) {
      test(`${path} (${theme})`, async ({ page }) => {
        await useTheme(page, theme);
        await page.goto(path);
        await expect(page.locator('html')).toHaveAttribute('data-lr-theme', theme);
        if (EXAMPLE_PAGES.includes(path)) await waitForElements(page);

        const before = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(before.violations).toEqual([]);

        if (!EXAMPLE_PAGES.includes(path)) return;
        // Show errors: submit every visible example form while empty. Forms in
        // closed dialogs are skipped.
        const submits = page.locator('[data-site-preview] form button[type="submit"]:visible');
        for (let index = 0; index < (await submits.count()); index += 1) {
          await submits.nth(index).click();
        }
        const after = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(after.violations).toEqual([]);
      });
    }
  }
});
