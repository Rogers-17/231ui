import { expect, test } from '@playwright/test';
import { submittedParams } from './helpers';

// Runs in the "no-js" project (JavaScript disabled): native controls must
// render, be labelled and submit, exactly as in browsers below the baseline.
test('the form renders and submits without JavaScript', async ({ page }) => {
  await page.goto('/tests/fixtures/form.html');
  await page.getByLabel('Phone number').fill('0770 123 456');
  await page.getByLabel('County').selectOption('LR-MO');
  await page.getByLabel('Fee (LRD)').fill('1500');
  await page.getByRole('button', { name: 'Submit' }).click();

  await expect(page).toHaveURL(/submitted\.html/);
  const params = submittedParams(page);
  expect(params.get('phone')).toBe('0770 123 456');
  expect(params.get('county')).toBe('LR-MO');
  expect(params.get('fee')).toBe('1500');
  // Normalized fields are an enhancement; servers must normalize themselves.
  expect(params.has('phone_e164')).toBe(false);
});

test('the plain HTML and web components examples render their controls', async ({ page }) => {
  for (const path of ['/examples/html/', '/examples/web-components/']) {
    await page.goto(path);
    await expect(page.getByLabel('County')).toBeVisible();
    await expect(page.getByLabel('County').locator('option')).toHaveCount(16);
  }
});
