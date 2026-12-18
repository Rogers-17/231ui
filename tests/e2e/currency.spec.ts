import { expect, test } from '@playwright/test';
import { collectWarnings, errorOf, waitForElements } from './helpers';

type MoneyHost = HTMLElement & { money: { currency: string; minor: bigint } | null };

test.describe('<lr-currency-input>', () => {
  let warnings: string[] = [];

  test.beforeEach(async ({ page }) => {
    warnings = collectWarnings(page);
    await page.goto('/tests/fixtures/currency.html');
    await waitForElements(page);
  });

  test('rejects extra decimals instead of rounding', async ({ page }) => {
    const amount = page.locator('#amount');
    await amount.fill('1500.505');
    await amount.blur();
    await expect(errorOf(page.locator('#with-select'))).toHaveText(
      'Use at most two decimal places.',
    );
    await expect(amount).toHaveValue('1500.505');

    await amount.fill('1,500.50');
    await expect(errorOf(page.locator('#with-select'))).toBeHidden();
    await expect(page.locator('#with-select input[name="amount_decimal"]')).toHaveValue('1500.50');
  });

  test('reads the currency from the select and keeps exact minor units', async ({ page }) => {
    await page.locator('#amount').fill('0.10');
    await page.locator('#currency').selectOption('USD');
    const money = await page.locator('#with-select').evaluate((element) => {
      const value = (element as MoneyHost).money;
      return value && { currency: value.currency, minor: value.minor.toString() };
    });
    expect(money).toEqual({ currency: 'USD', minor: '10' });
  });

  test('groups digits on blur when format="grouped"', async ({ page }) => {
    const amount = page.locator('#amount2');
    await amount.fill('1234567.5');
    await amount.blur();
    await expect(amount).toHaveValue('1,234,567.50');
    await expect(errorOf(page.locator('#grouped'))).toHaveCount(0);
  });

  test('negatives are opt-in', async ({ page }) => {
    await page.locator('#amount2').fill('-5');
    await page.locator('#amount2').blur();
    await expect(errorOf(page.locator('#grouped'))).toHaveText('Enter an amount of zero or more.');

    await page.locator('#amount3').fill('-5');
    await page.locator('#amount3').blur();
    await expect(errorOf(page.locator('#negative'))).toHaveCount(0);
  });

  test('explains malformed amounts', async ({ page }) => {
    await page.locator('#amount3').fill('12abc');
    await page.locator('#amount3').blur();
    await expect(errorOf(page.locator('#negative'))).toHaveText(
      'Enter an amount using digits, for example 1,500.00.',
    );
  });

  test('warns when no currency is configured', async ({ page }) => {
    await expect(page.locator('#no-currency')).toBeAttached();
    expect(warnings.filter((text) => text.includes('needs a currency'))).toHaveLength(1);
  });
});
