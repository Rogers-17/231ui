import { expect, test } from '@playwright/test';
import { waitForElements } from './helpers';

// 320 px is the narrowest supported viewport (WCAG 1.4.10 reflow).
const PAGES = [
  '/tests/fixtures/phone.html',
  '/tests/fixtures/county.html',
  '/tests/fixtures/currency.html',
  '/tests/fixtures/form.html',
  '/examples/web-components/',
  '/examples/react/dist/',
];

test.describe('narrow viewport', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const path of PAGES) {
    test(`${path} has no horizontal scrolling at 320 px, with errors shown`, async ({
      page,
    }, testInfo) => {
      await page.goto(path);
      await waitForElements(page);
      const submit = page.getByRole('button', { name: /Submit|Continue/ });
      await submit.click();
      await expect(page.locator('[data-lr-error]:not([hidden])').first()).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      // Screenshots are attached for human review, not compared: pixel
      // baselines differ between operating systems and would make CI flaky.
      if (testInfo.project.name === 'chromium') {
        await testInfo.attach('320px-errors', {
          body: await page.screenshot({ fullPage: true }),
          contentType: 'image/png',
        });
      }
    });
  }
});
