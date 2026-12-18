import { expect, test } from '@playwright/test';
import { errorOf, submittedParams, waitForElements } from './helpers';

test.describe('form participation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tests/fixtures/form.html');
    await waitForElements(page);
  });

  test('blocks an invalid submit, shows every error and focuses the first', async ({ page }) => {
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page).toHaveURL(/form\.html/);
    await expect(page.locator('#phone')).toBeFocused();
    for (const id of ['phone', 'county', 'fee']) {
      await expect(page.locator(`#${id}`)).toHaveAttribute('aria-invalid', 'true');
    }
    await expect(errorOf(page.locator('lr-phone-input'))).toHaveText('Enter a phone number.');
    await expect(errorOf(page.locator('lr-county-select'))).toHaveText('Select a county.');
    await expect(errorOf(page.locator('lr-currency-input'))).toHaveText('Enter an amount.');
  });

  test('focuses the first invalid control in document order', async ({ page }) => {
    await page.locator('#phone').fill('0770 123 456');
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.locator('#county')).toBeFocused();
  });

  test('submits raw values plus normalized hidden fields', async ({ page }) => {
    await page.locator('#name').fill('Test Person');
    await page.locator('#phone').fill('0770 123 456');
    await page.locator('#county').selectOption('LR-MO');
    await page.locator('#fee').fill('1,500');
    await page.getByRole('button', { name: 'Submit' }).click();

    await expect(page).toHaveURL(/submitted\.html/);
    const params = submittedParams(page);
    expect(params.get('phone')).toBe('0770 123 456');
    expect(params.get('phone_e164')).toBe('+231770123456');
    expect(params.get('county')).toBe('LR-MO');
    expect(params.get('fee')).toBe('1,500');
    expect(params.get('fee_decimal')).toBe('1500.00');
  });

  test('reset clears visible errors', async ({ page }) => {
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(errorOf(page.locator('lr-phone-input'))).toBeVisible();

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(errorOf(page.locator('lr-phone-input'))).toBeHidden();
    await expect(page.locator('#phone')).not.toHaveAttribute('aria-invalid');
  });
});

test('upgrades elements when the classic bundle runs in <head> before their children', async ({
  page,
}) => {
  const warnings: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'warning') warnings.push(message.text());
  });
  await page.goto('/tests/fixtures/head-script.html');
  await expect(page.locator('#phone')).toHaveAttribute('type', 'tel');
  await expect(page.getByLabel('County')).toHaveCount(1);
  await expect(page.locator('lr-county-select select option')).toHaveCount(16);
  expect(warnings.filter((text) => text.includes('expects'))).toEqual([]);
});
