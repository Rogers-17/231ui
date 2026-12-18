import { expect, test } from '@playwright/test';
import { errorOf } from './helpers';

// On slow connections people type before the script arrives. Nothing they
// typed may be lost, and validation must start working once it loads.
test('keeps values typed before the bundle loads, then validates', async ({ page }) => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/231ui.min.js', async (route) => {
    await gate;
    await route.continue();
  });

  // Module scripts delay DOMContentLoaded, so only wait for the response.
  await page.goto('/tests/fixtures/form.html', { waitUntil: 'commit' });
  const phone = page.locator('#phone');
  await phone.fill('0770 12');
  expect(await page.evaluate(() => customElements.get('lr-phone-input'))).toBeUndefined();

  release();
  await page.waitForFunction(() => Boolean(customElements.get('lr-phone-input')));
  await expect(phone).toHaveValue('0770 12');
  await expect(phone).toHaveAttribute('type', 'tel');

  await phone.focus();
  await phone.blur();
  await expect(errorOf(page.locator('lr-phone-input'))).toHaveText(
    'This number is too short. Liberian numbers have 9 digits after +231.',
  );
});
