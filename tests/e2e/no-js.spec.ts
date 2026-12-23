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

test('the CSS-only components work without JavaScript', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto('/examples/html/components.html');
  // The navbar menu is a native <details>.
  await page.getByText('Menu', { exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible();
  await page.getByText('Account menu', { exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Account' })).toBeHidden();
  for (const element of await page.locator('[data-hidden-check] [hidden]').all()) {
    await expect(element).toBeHidden();
  }
});

test('the interactive components fall back to readable content without JavaScript', async ({
  page,
}) => {
  await page.goto('/tests/fixtures/interactive.html');
  // Dialogs are sections of the page; their openers stay hidden.
  await expect(page.getByRole('heading', { name: 'Delete order 1042?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete order' })).toBeHidden();
  // Tabs read as stacked sections.
  await expect(page.getByRole('heading', { name: 'Delivery' })).toBeVisible();
  await expect(page.getByText('Home delivery in Montserrado County.')).toBeVisible();
  // The dropdown is a native <details>.
  await page.getByText('Order actions').click();
  await expect(page.getByRole('link', { name: 'Edit order' })).toBeVisible();
});
