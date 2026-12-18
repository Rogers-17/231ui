import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';

test.describe('web components example (classic bundle)', () => {
  test('works when opened from file://', async ({ page }) => {
    const file = pathToFileURL(resolve('examples/web-components/index.html')).href;
    await page.goto(file);
    const phone = page.getByLabel('Phone number');
    await expect(phone).toHaveAttribute('type', 'tel');

    await phone.fill('0770 12');
    await phone.blur();
    await expect(page.locator('lr-phone-input [data-lr-error]')).toBeVisible();

    await phone.fill('0770123456');
    await page.getByLabel('County').selectOption('LR-NI');
    await page.getByLabel('Amount').fill('2500');
    await page.getByRole('button', { name: 'Continue' }).click();
    const output = page.locator('output');
    await expect(output).toContainText('phone_e164 = +231770123456');
    await expect(output).toContainText('county = LR-NI');
    await expect(output).toContainText('amount_decimal = 2500.00');
  });
});

test.describe('React example', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/examples/react/dist/');
    await page.waitForFunction(() => Boolean(customElements.get('lr-phone-input')));
  });

  test('validates, keeps state across re-renders and submits form data', async ({ page }) => {
    const phone = page.getByLabel('Phone number');
    await phone.fill('0770 12');
    await phone.blur();
    const error = page.locator('lr-phone-input [data-lr-error]');
    await expect(error).toBeVisible();
    await expect(page.locator('#phone-status')).toHaveText('Phone status: TOO_SHORT');

    // React re-renders must not wipe the error, the value or the hidden field.
    await page.getByRole('button', { name: /Re-render/ }).click();
    await page.getByRole('button', { name: /Re-render/ }).click();
    await expect(page.getByRole('button', { name: 'Re-render (3)' })).toBeVisible();
    await expect(error).toBeVisible();
    await expect(phone).toHaveValue('0770 12');
    await expect(page.locator('lr-phone-input [data-lr-error]')).toHaveCount(1);

    await phone.fill('0770 123 456');
    await expect(error).toBeHidden();
    await expect(page.locator('#phone-status')).toHaveText('Phone status: valid');

    await page.getByLabel('County').selectOption('LR-MO');
    await page.getByLabel('Amount (LRD)').fill('1500');
    await page.getByRole('button', { name: 'Continue' }).click();
    const output = page.locator('output');
    await expect(output).toContainText('phone_e164 = +231770123456');
    await expect(output).toContainText('county = LR-MO');
    await expect(output).toContainText('amount_decimal = 1500.00');
  });

  test('blocks submit while invalid', async ({ page }) => {
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByLabel('Phone number')).toBeFocused();
    await expect(page.locator('output')).toHaveText('Submit the form to see the form data.');
  });
});
