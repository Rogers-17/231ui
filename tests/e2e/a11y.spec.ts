import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { waitForElements } from './helpers';

// axe-core scans for WCAG 2.2 A/AA issues in both themes, before and after
// errors are shown. Automated checks find only part of all issues; a manual
// screen reader pass is still required before a component is labelled stable.
const PAGES = ['phone', 'county', 'currency', 'form'] as const;
const THEMES = ['light', 'dark'] as const;
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('accessibility (axe-core)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'axe results do not vary by engine');

  for (const name of PAGES) {
    for (const theme of THEMES) {
      test(`${name}: ${theme} theme, default and error states`, async ({ page }) => {
        await page.goto(`/tests/fixtures/${name}.html`);
        await waitForElements(page);
        await page.evaluate((value) => {
          document.documentElement.setAttribute('data-lr-theme', value);
        }, theme);

        const before = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(before.violations).toEqual([]);

        // Show errors: one invalid value plus a submit attempt for required fields.
        const firstInput = page.locator('form input:not([type="hidden"])').first();
        if ((await firstInput.count()) > 0) {
          await firstInput.fill('12');
          await firstInput.blur();
        }
        await page.getByRole('button', { name: 'Submit' }).click();
        await expect(page.locator('[data-lr-error]:not([hidden])').first()).toBeVisible();

        const after = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(after.violations).toEqual([]);
      });
    }
  }
});
