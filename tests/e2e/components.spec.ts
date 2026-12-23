import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// CSS-only general components (Milestone 5) on examples/html/components.html.
const PAGE = '/examples/html/components.html';
const THEMES = ['light', 'dark'] as const;
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('general components (CSS)', () => {
  test('elements with the hidden attribute stay hidden', async ({ page }) => {
    await page.goto(PAGE);
    const hidden = page.locator('[data-hidden-check] [hidden]');
    expect(await hidden.count()).toBeGreaterThanOrEqual(6);
    for (const element of await hidden.all()) await expect(element).toBeHidden();
  });

  test('checkboxes and radios are at least 24 px and keep native behaviour', async ({ page }) => {
    await page.goto(PAGE);
    for (const control of [
      page.getByLabel('Send me order updates by SMS'),
      page.getByLabel('Home delivery'),
    ]) {
      const box = await control.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(24);
      expect(box?.height).toBeGreaterThanOrEqual(24);
    }
    // The label toggles the native control.
    await page.getByText('Send me order updates by SMS').click();
    await expect(page.getByLabel('Send me order updates by SMS')).toBeChecked();
    await page.getByText('Home delivery').click();
    await expect(page.getByLabel('Home delivery')).toBeChecked();
    await expect(page.getByLabel('Pick up at the shop')).not.toBeChecked();
  });

  test('the whole interactive card follows its title link', async ({ page }) => {
    await page.goto(PAGE);
    const card = page.locator('.lr-card--interactive');
    await card.scrollIntoViewIfNeeded();
    const box = await card.boundingBox();
    if (!box) throw new Error('card not rendered');
    // Click the card's bottom edge, away from the title.
    await page.mouse.click(box.x + box.width / 2, box.y + box.height - 8);
    await expect(page).toHaveURL(/#order-1042$/);
  });

  test.describe('at 320 px', () => {
    test.use({ viewport: { width: 320, height: 640 } });

    test('the page does not scroll sideways; the table scrolls in its wrapper', async ({
      page,
    }) => {
      await page.goto(PAGE);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      await expect(page.getByRole('region', { name: 'Recent orders' })).toBeVisible();
    });

    test('the navbar shows its menu; far pagination items are hidden', async ({ page }) => {
      await page.goto(PAGE);
      await expect(page.getByRole('navigation', { name: 'Main', exact: true })).toBeHidden();
      await page.getByText('Menu', { exact: true }).click();
      await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Page 12' })).toBeHidden();
      await expect(page.getByRole('link', { name: 'Page 4' })).toBeVisible();
    });
  });

  test('wide screens show the inline navbar links, not the menu', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(PAGE);
    await expect(page.getByRole('navigation', { name: 'Main', exact: true })).toBeVisible();
    await expect(page.getByText('Menu', { exact: true })).toBeHidden();
    await expect(page.getByRole('link', { name: 'Page 12' })).toBeVisible();
  });

  test('right-to-left mirrors the alert bar and keeps the page within the viewport', async ({
    page,
  }) => {
    await page.goto(PAGE);
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    const borders = await page
      .locator('.lr-alert')
      .first()
      .evaluate((el) => {
        const style = getComputedStyle(el);
        return { left: style.borderLeftWidth, right: style.borderRightWidth };
      });
    expect(parseFloat(borders.right)).toBeGreaterThan(parseFloat(borders.left));
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('reduced motion stops the skeleton pulse', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(PAGE);
    const animation = await page
      .locator('.lr-skeleton')
      .first()
      .evaluate((el) => getComputedStyle(el).animationName);
    expect(animation).toBe('none');
  });

  test('forced colours keep focus rings and borders', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'forced-colors emulation is Chromium only');
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto(PAGE);
    const badge = await page
      .locator('.lr-badge--success')
      .first()
      .evaluate((el) => getComputedStyle(el).borderTopStyle);
    expect(badge).toBe('solid');
    await page.getByRole('link', { name: 'Previous' }).focus();
    const outline = await page
      .getByRole('link', { name: 'Previous' })
      .evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).toBe('solid');
  });

  test.describe('accessibility (axe-core)', () => {
    test.skip(({ browserName }) => browserName !== 'chromium', 'axe results do not vary by engine');

    for (const theme of THEMES) {
      test(`${theme} theme, menu closed and open`, async ({ page }) => {
        await page.goto(PAGE);
        await page.evaluate(
          (value) => document.documentElement.setAttribute('data-lr-theme', value),
          theme,
        );
        expect((await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations).toEqual([]);
        await page.setViewportSize({ width: 375, height: 700 });
        await page.getByText('Menu', { exact: true }).click();
        expect((await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations).toEqual([]);
      });
    }
  });
});
