import { expect, test } from '@playwright/test';
import { errorOf, waitForElements } from './helpers';

test.describe('<lr-county-select>', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tests/fixtures/county.html');
    await waitForElements(page);
  });

  test('keeps server-rendered county options as they are', async ({ page }) => {
    const select = page.locator('#county');
    await expect(select.locator('option')).toHaveCount(3);
    await expect(select).toHaveAttribute('autocomplete', 'address-level1');
  });

  test('adds all 15 counties to a select without county options', async ({ page }) => {
    const options = page.locator('#county2 option');
    await expect(options).toHaveCount(16);
    await expect(options.nth(1)).toHaveAttribute('value', 'LR-BM');
    await expect(page.locator('#county2 option[value="LR-MO"]')).toHaveText('Montserrado');
  });

  test('renders a labelled select when there are no children', async ({ page }) => {
    const select = page.getByLabel('County of birth');
    await expect(select).toHaveAttribute('name', 'county3');
    await expect(select).toHaveAttribute('required', '');
    await expect(select.locator('option')).toHaveCount(16);
    await expect(select.locator('option').first()).toHaveText('Choose one');
  });

  test('shows required errors on submit and focuses the first invalid select', async ({ page }) => {
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page).toHaveURL(/county\.html/);
    await expect(errorOf(page.locator('#empty'))).toHaveText('Select a county.');
    await expect(errorOf(page.locator('#rendered'))).toHaveText('Select a county.');
    await expect(page.locator('#county2')).toBeFocused();

    await page.locator('#county2').selectOption('LR-MO');
    await expect(errorOf(page.locator('#empty'))).toBeHidden();
    const code = await page
      .locator('#empty')
      .evaluate(
        (element) => (element as HTMLElement & { county: { code: string } | null }).county?.code,
      );
    expect(code).toBe('LR-MO');
  });

  test('rejects values that are not county codes', async ({ page }) => {
    await page.locator('#county').evaluate((select) => {
      select.appendChild(new Option('Somewhere else', 'LR-XX'));
    });
    await page.locator('#county').focus();
    await page.locator('#county').selectOption('LR-XX');
    await page.locator('#county').blur();
    await expect(errorOf(page.locator('#server'))).toHaveText('Select a county from the list.');
  });
});
