import { expect, test } from '@playwright/test';
import { collectWarnings, errorOf, waitForElements } from './helpers';

test.describe('<lr-phone-input>', () => {
  let warnings: string[] = [];

  test.beforeEach(async ({ page }) => {
    warnings = collectWarnings(page);
    await page.goto('/tests/fixtures/phone.html');
    await waitForElements(page);
  });

  test('adds telephone input defaults without overriding author attributes', async ({ page }) => {
    const phone = page.locator('#phone');
    await expect(phone).toHaveAttribute('type', 'tel');
    await expect(phone).toHaveAttribute('inputmode', 'tel');
    await expect(phone).toHaveAttribute('autocomplete', 'tel');
    await expect(page.locator('#phone5')).toHaveAttribute('type', 'text');
  });

  test('does not validate while typing; shows the error on blur', async ({ page }) => {
    const host = page.locator('#basic');
    const phone = page.locator('#phone');
    await phone.fill('0770 12');
    await expect(errorOf(host)).toHaveCount(0);
    await expect(phone).not.toHaveAttribute('aria-invalid', 'true');

    await phone.blur();
    const error = errorOf(host);
    await expect(error).toBeVisible();
    await expect(error).toHaveText(
      'This number is too short. Liberian numbers have 9 digits after +231.',
    );
    await expect(phone).toHaveAttribute('aria-invalid', 'true');
    await expect(phone).toHaveAccessibleDescription(
      'For example 0770 123 456. This number is too short. Liberian numbers have 9 digits after +231.',
    );
  });

  test('clears the error as soon as the value becomes valid', async ({ page }) => {
    const host = page.locator('#basic');
    const phone = page.locator('#phone');
    await phone.fill('0770 12');
    await phone.blur();
    await expect(errorOf(host)).toBeVisible();

    await phone.fill('0770 123 456');
    await expect(errorOf(host)).toBeHidden();
    await expect(phone).not.toHaveAttribute('aria-invalid');
    await expect(phone).toHaveAttribute('aria-describedby', 'phone-hint');
  });

  test('rejects unallocated ranges unless allow-unallocated is set', async ({ page }) => {
    await page.locator('#phone').fill('123456789');
    await page.locator('#phone').blur();
    await expect(errorOf(page.locator('#basic'))).toHaveText(
      'Check the number. It does not start like a Liberian phone number.',
    );

    await page.locator('#phone4').fill('123456789');
    await page.locator('#phone4').blur();
    await expect(errorOf(page.locator('#relaxed'))).toBeHidden();
  });

  test('formats on blur and fills the hidden E.164 field', async ({ page }) => {
    const phone = page.locator('#phone2');
    await phone.fill('0770123456');
    await phone.blur();
    await expect(phone).toHaveValue('+231 770 123 456');
    await expect(page.locator('#formatted input[type="hidden"][name="phone_e164"]')).toHaveValue(
      '+231770123456',
    );

    const national = page.locator('#phone3');
    await national.fill('+231886123456');
    await national.blur();
    await expect(national).toHaveValue('0886 123 456');
  });

  test('uses data-msg-* overrides, then the messages property', async ({ page }) => {
    const host = page.locator('#custom');
    const phone = page.locator('#phone5');
    await phone.fill('0770');
    await phone.blur();
    const error = page.locator('#phone5-error');
    await expect(error).toHaveText('Custom: too short.');
    await expect(errorOf(host)).toHaveCount(1); // the author's element is reused

    await host.evaluate((element) => {
      (element as HTMLElement & { messages: Record<string, string> }).messages = {
        TOO_SHORT: 'From the property.',
      };
    });
    await expect(error).toHaveText('From the property.');
  });

  test('dispatches lr-validate only when the state changes; input events still bubble', async ({
    page,
  }) => {
    await page.evaluate(() => {
      const w = window as unknown as { log: unknown[]; inputs: number };
      w.log = [];
      w.inputs = 0;
      document.addEventListener('lr-validate', (event) => {
        if ((event.target as Element).id === 'basic') w.log.push((event as CustomEvent).detail);
      });
      document.addEventListener('input', () => w.inputs++);
    });
    const phone = page.locator('#phone');
    await phone.fill('077');
    await phone.fill('0770 1');
    await phone.fill('0770 123 456');
    const result = await page.evaluate(() => {
      const w = window as unknown as { log: unknown[]; inputs: number };
      return { log: w.log, inputs: w.inputs };
    });
    expect(result.log).toEqual([
      { valid: false, code: 'TOO_SHORT' },
      { valid: true, code: null },
    ]);
    expect(result.inputs).toBeGreaterThanOrEqual(3);
  });

  test('exposes the parsed number and forwards disabled', async ({ page }) => {
    await page.locator('#phone2').fill('0886 123 456');
    const e164 = await page
      .locator('#formatted')
      .evaluate(
        (element) => (element as HTMLElement & { phone: { e164: string } | null }).phone?.e164,
      );
    expect(e164).toBe('+231886123456');

    await page.locator('#formatted').evaluate((element) => element.setAttribute('disabled', ''));
    await expect(page.locator('#phone2')).toBeDisabled();
    await expect(page.locator('#formatted input[type="hidden"]')).toBeDisabled();

    await page.locator('#formatted').evaluate((element) => element.removeAttribute('disabled'));
    await expect(page.locator('#phone2')).toBeEnabled();
  });

  test('warns once, without throwing, when the input is missing', async ({ page }) => {
    await expect(page.locator('#broken')).toBeAttached();
    const missing = warnings.filter((text) => text.includes('<lr-phone-input> expects'));
    expect(missing).toHaveLength(1);
  });
});
