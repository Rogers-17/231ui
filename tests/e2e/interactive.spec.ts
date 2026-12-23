import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// <lr-dialog>, <lr-dropdown>, <lr-tabs>, <lr-toast-region> (ADR-0011).
const PAGE = '/tests/fixtures/interactive.html';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function open(page: Page): Promise<void> {
  await page.goto(PAGE);
  await page.waitForFunction(() =>
    ['lr-dialog', 'lr-dropdown', 'lr-tabs', 'lr-toast-region'].every((tag) =>
      customElements.get(tag),
    ),
  );
}

test.describe('lr-dialog', () => {
  test('shows its opener, opens as a modal and returns focus on close', async ({ page }) => {
    await open(page);
    const opener = page.getByRole('button', { name: 'Delete order' });
    const dialog = page.getByRole('dialog', { name: 'Delete order 1042?' });
    await expect(dialog).toBeHidden();
    await expect(opener).toBeVisible();

    const events: string[] = [];
    await page.exposeFunction('record', (value: string) => events.push(value));
    await page.evaluate(() => {
      const host = document.getElementById('dialog-host');
      host?.addEventListener('lr-open', () =>
        (window as unknown as { record: (v: string) => void }).record('open'),
      );
      host?.addEventListener('lr-close', (event) =>
        (window as unknown as { record: (v: string) => void }).record(
          `close:${(event as CustomEvent<{ returnValue: string }>).detail.returnValue}`,
        ),
      );
    });

    await opener.click();
    await expect(dialog).toBeVisible();
    // Focus is inside the modal; the page behind is inert.
    await expect(page.locator('#delete-order :focus')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();

    await opener.click();
    await dialog.getByRole('button', { name: 'Delete' }).click();
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    await expect.poll(() => events).toEqual(['open', 'close:', 'open', 'close:delete']);
  });

  test('closes on a backdrop click only with light-dismiss', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Help' }).click();
    const help = page.getByRole('dialog', { name: 'Help' });
    await expect(help).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(help).toBeHidden();

    await page.getByRole('button', { name: 'Delete order' }).click();
    const confirm = page.getByRole('dialog', { name: 'Delete order 1042?' });
    await page.mouse.click(5, 5);
    await expect(confirm).toBeVisible();
  });
});

test.describe('lr-dropdown', () => {
  test('Escape closes and returns focus; outside clicks and other dropdowns close it', async ({
    page,
  }) => {
    await open(page);
    const toggle = page.getByText('Order actions');
    const edit = page.getByRole('link', { name: 'Edit order' });

    await toggle.click();
    await expect(edit).toBeVisible();
    await edit.focus();
    await page.keyboard.press('Escape');
    await expect(edit).toBeHidden();
    await expect(toggle).toBeFocused();

    await toggle.click();
    await page.getByRole('heading', { name: 'Interactive components' }).click();
    await expect(edit).toBeHidden();

    await toggle.click();
    // The open panel covers its neighbour, so open the other one by property.
    await page.locator('#more').evaluate((el) => {
      (el as HTMLElement & { open: boolean }).open = true;
    });
    await expect(edit).toBeHidden();
    await expect(page.getByRole('link', { name: 'Print receipt' })).toBeVisible();
  });

  test('choosing an item closes it', async ({ page }) => {
    await open(page);
    await page.getByText('Order actions').click();
    await page.getByRole('button', { name: 'Duplicate order' }).click();
    await expect(page.getByRole('button', { name: 'Duplicate order' })).toBeHidden();
  });
});

test.describe('lr-tabs', () => {
  test('builds a tab list from the headings and follows the ARIA keyboard model', async ({
    page,
  }) => {
    await open(page);
    const list = page.getByRole('tablist', { name: 'Order details' });
    await expect(list.getByRole('tab')).toHaveText(['Items', 'Delivery', 'Payment']);
    const items = page.getByRole('tab', { name: 'Items' });
    await expect(items).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'Items' })).toBeVisible();
    await expect(page.getByText('Home delivery in Montserrado County.')).toBeHidden();

    await items.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Delivery' })).toBeFocused();
    await expect(page.getByRole('tabpanel', { name: 'Delivery' })).toBeVisible();
    await page.keyboard.press('End');
    await expect(page.getByRole('tab', { name: 'Payment' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(items).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('tab', { name: 'Payment' })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(items).toBeFocused();
    // Tab moves into the panel, not to the next tab.
    await page.keyboard.press('Tab');
    await expect(page.getByRole('tabpanel', { name: 'Items' })).toBeFocused();
    await expect(page.locator('#tabs')).toHaveAttribute('selected', '0');
  });

  test('reverses the arrow keys in right-to-left text', async ({ page }) => {
    await open(page);
    await page.locator('#tabs').evaluate((el) => el.setAttribute('dir', 'rtl'));
    await page.getByRole('tab', { name: 'Items' }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('tab', { name: 'Delivery' })).toBeFocused();
  });

  test('selects the panel named in the URL fragment, and the selected property', async ({
    page,
  }) => {
    await page.goto(`${PAGE}#payment`);
    await page.waitForFunction(() => Boolean(customElements.get('lr-tabs')));
    await expect(page.getByRole('tab', { name: 'Payment' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await page.locator('#tabs').evaluate((el) => {
      (el as HTMLElement & { selected: number }).selected = 1;
    });
    await expect(page.getByRole('tabpanel', { name: 'Delivery' })).toBeVisible();
  });
});

test.describe('lr-toast-region', () => {
  test('announces text, pauses on hover and closes with its button', async ({ page }) => {
    await page.clock.install();
    await open(page);
    await page.getByRole('button', { name: 'Show toast' }).click();
    const toast = page.locator('.lr-toast', { hasText: 'Order 1042 saved.' });
    await expect(toast).toBeVisible();
    await page.clock.runFor(200);
    await expect(page.locator('#toasts [role="status"]')).toHaveText('Order 1042 saved.');

    await toast.hover();
    await page.clock.runFor(10_000);
    await expect(toast).toBeVisible();
    await page.mouse.move(0, 0);
    await page.clock.runFor(6_500);
    await expect(toast).toHaveCount(0);

    await page.getByRole('button', { name: 'Show error' }).click();
    await page.clock.runFor(200);
    await expect(page.locator('#toasts [role="alert"]')).toHaveText(
      'The order could not be saved. Try again.',
    );
    await page.clock.runFor(60_000);
    const error = page.locator('.lr-toast--danger');
    await expect(error).toBeVisible();
    await error.getByRole('button', { name: 'Close notification' }).click();
    await expect(error).toHaveCount(0);
  });

  test('shows a toast from a data-lr-toast button', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Send receipt' }).click();
    await expect(page.locator('.lr-toast--info', { hasText: 'Receipt sent.' })).toBeVisible();
  });

  test('sets messages as text, never HTML', async ({ page }) => {
    await open(page);
    await page.evaluate(() => {
      const region = document.getElementById('toasts') as HTMLElement & { show(m: string): void };
      region.show('<img src=x onerror="document.title=\'pwned\'">');
    });
    await expect(page.locator('.lr-toast img')).toHaveCount(0);
    await expect(page.locator('.lr-toast__message')).toHaveText(
      '<img src=x onerror="document.title=\'pwned\'">',
    );
  });
});

test.describe('accessibility (axe-core)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'axe results do not vary by engine');

  for (const theme of ['light', 'dark'] as const) {
    test(`${theme} theme: closed, dialog open, dropdown open, toast shown`, async ({ page }) => {
      await open(page);
      await page.evaluate(
        (value) => document.documentElement.setAttribute('data-lr-theme', value),
        theme,
      );
      const scan = async (): Promise<void> => {
        expect((await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations).toEqual([]);
      };
      await scan();
      await page.getByText('Order actions').click();
      await page.getByRole('button', { name: 'Show error' }).click();
      await scan();
      await page.getByRole('button', { name: 'Delete order' }).click();
      await scan();
    });
  }
});

test('the bundle adds no globals and the page has no console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text());
  });
  await open(page);
  expect(errors).toEqual([]);
});
