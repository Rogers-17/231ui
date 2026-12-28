import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The CLI starter: a page built only from files that `231ui add` copied into
// a clean project outside the repository (ADR-0013).
const url = process.env.STARTER_URL ?? '';
const name = process.env.STARTER_NAME ?? '';

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function open(page: Page): Promise<void> {
  await page.goto(url);
  await page.waitForFunction(() => Boolean(customElements.get('lr-dialog')));
}

test.describe('cli starter', () => {
  test.skip(!url || !name.startsWith('cli'), 'Run through `pnpm test:starters cli`.');

  test('copied CSS and the copied <lr-dialog> work', async ({ page }) => {
    const errors = collectErrors(page);
    await open(page);

    const card = page.locator('.lr-card');
    await expect(card).toBeVisible();
    // card.css applied: a visible border from the copied file.
    expect(await card.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('solid');

    const dialog = page.getByRole('dialog', { name: 'Cancel order 1041?' });
    await expect(dialog).toBeHidden();
    const opener = page.getByRole('button', { name: 'Cancel order' }).first();
    await opener.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('has no axe-core violations in light and dark themes', async ({ page }) => {
    await open(page);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.evaluate(() => document.documentElement.setAttribute('data-lr-theme', 'dark'));
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  test('reflows without horizontal scrolling at 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
