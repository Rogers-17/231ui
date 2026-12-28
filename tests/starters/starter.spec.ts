import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// One spec for every starter: they render the same form with the same labels.
const url = process.env.STARTER_URL ?? '';
const name = process.env.STARTER_NAME ?? 'starter';

/** Console errors, page errors and React hydration warnings. */
function collectProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (message) => {
    const text = message.text();
    if (message.type() === 'error' || /hydrat/i.test(text)) problems.push(text);
  });
  page.on('pageerror', (error) => problems.push(error.message));
  return problems;
}

async function open(page: Page): Promise<void> {
  await page.goto(url);
  await page.waitForFunction(() =>
    Boolean(
      customElements.get('lr-phone-input') &&
      customElements.get('lr-county-select') &&
      customElements.get('lr-currency-input'),
    ),
  );
}

test.describe(`${name} starter`, () => {
  test.skip(!url || name.startsWith('cli'), 'Run through `pnpm test:starters`.');

  test('validates, submits and logs no errors or hydration warnings', async ({ page }) => {
    const problems = collectProblems(page);
    await open(page);

    const phone = page.getByLabel('Phone number');
    await phone.fill('0770 12');
    await phone.blur();
    const error = page.locator('lr-phone-input [data-lr-error]');
    await expect(error).toBeVisible();
    await expect(phone).toHaveAttribute('aria-invalid', 'true');

    await phone.fill('0770 123 456');
    await expect(error).toBeHidden();

    await page.getByLabel('Full name').fill('Example Person');
    await page.getByLabel('County').selectOption('LR-NI');
    await page.getByLabel('Amount').fill('2500');
    await page.getByRole('button', { name: 'Register' }).click();

    const output = page.locator('output');
    await expect(output).toContainText('+231770123456');
    await expect(output).toContainText('LR-NI');
    await expect(output).toContainText('2500.00');
    expect(problems).toEqual([]);
  });

  test('has no axe-core violations in light and dark themes', async ({ page }) => {
    await open(page);
    const light = await new AxeBuilder({ page }).analyze();
    expect(light.violations).toEqual([]);

    const toggle = page.getByRole('button', { name: 'Dark theme' });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-lr-theme', 'dark');
    const dark = await new AxeBuilder({ page }).analyze();
    expect(dark.violations).toEqual([]);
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
