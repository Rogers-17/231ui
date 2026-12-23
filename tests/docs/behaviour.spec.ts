import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { EXAMPLE_PAGES, EXAMPLES, PAGES, waitForElements } from './site';

const isMobile = (page: Page): boolean => (page.viewportSize()?.width ?? 1280) < 768;

test.describe('examples', () => {
  test('show exactly the code of their source file', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'text comparison does not vary by engine');
    // One page load per example page: allow for all of them.
    test.setTimeout(EXAMPLE_PAGES.length * 10_000);
    for (const path of EXAMPLE_PAGES) {
      await page.goto(path);
      const figures = page.locator('[data-example]');
      for (let index = 0; index < (await figures.count()); index += 1) {
        const figure = figures.nth(index);
        const id = await figure.getAttribute('data-example');
        const source = readFileSync(join(EXAMPLES, `${id}.html`), 'utf8');
        expect(await figure.locator('.site-code code').first().textContent(), `${path} ${id}`).toBe(
          source,
        );
      }
    }
  });

  test('validate live and show what the server would receive', async ({ page }) => {
    await page.goto('/docs/components/phone-input/');
    await waitForElements(page);
    const input = page.locator('#phone-basic');
    const error = page.locator('[data-example="phone-input/basic"] [data-lr-error]');
    await input.fill('0770 12');
    await input.blur();
    await expect(error).toBeVisible();
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await input.fill('0770 123 456');
    await expect(error).toBeHidden();
    await page.locator('[data-example="phone-input/basic"] button[type="submit"]').click();
    const output = page.locator('[data-example="phone-input/basic"] [data-site-output]');
    await expect(output).toBeVisible();
    await expect(output).toContainText('phone_e164');
    await expect(output).toContainText('+231770123456');
  });

  test('copy their code to the clipboard', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-only in Playwright');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/docs/components/phone-input/');
    const button = page.locator('[data-example="phone-input/basic"] [data-copy]').first();
    await expect(button).toBeVisible();
    await button.click();
    await expect(button).toHaveText('Copied');
    await expect(page.locator('#site-status')).toHaveText('Copied to clipboard');
    // The Windows clipboard turns \n into \r\n; the site copies \n.
    const copied = (await page.evaluate(() => navigator.clipboard.readText())).replace(
      /\r\n/g,
      '\n',
    );
    expect(copied).toBe(readFileSync(join(EXAMPLES, 'phone-input/basic.html'), 'utf8'));
  });
});

/** The hamburger button: a <summary> whose name is visually hidden text. */
const menuButton = (page: Page): Locator => page.locator('summary.site-menu__summary');

test.describe('theme', () => {
  test('starts dark, persists the chosen theme and returns to dark', async ({ page }) => {
    await page.goto('/docs/theming/');
    const group = page.getByRole('group', { name: 'Theme', exact: true });
    // On narrow screens the theme icons live in the hamburger menu.
    const reveal = async (): Promise<void> => {
      if (isMobile(page)) await menuButton(page).click();
      await expect(group).toBeVisible();
    };
    await reveal();
    await expect(page.locator('html')).toHaveAttribute('data-lr-theme', 'dark');
    await expect(group.getByRole('radio', { name: 'Dark' })).toBeChecked();
    await group.getByRole('radio', { name: 'Light' }).check();
    await expect(page.locator('html')).toHaveAttribute('data-lr-theme', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-lr-theme', 'light');
    await reveal();
    await expect(group.getByRole('radio', { name: 'Light' })).toBeChecked();
    await group.getByRole('radio', { name: 'System' }).check();
    await expect(page.locator('html')).toHaveAttribute('data-lr-theme', 'auto');
    await group.getByRole('radio', { name: 'Dark' }).check();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-lr-theme', 'dark');
    expect(await page.evaluate(() => localStorage.getItem('231ui-docs-theme'))).toBeNull();
  });
});

test.describe('navigation', () => {
  test('skip link moves focus to the main content', async ({ page, browserName }) => {
    test.skip(
      isMobile(page) || browserName === 'webkit',
      'Safari does not Tab to links by default',
    );
    await page.goto('/docs/components/county-select/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
  });

  test('marks the current page in the sidebar', async ({ page }) => {
    await page.goto('/docs/core/money/');
    const nav = isMobile(page)
      ? page.getByRole('navigation', { name: 'Documentation menu' })
      : page.getByRole('navigation', { name: 'Documentation', exact: true });
    if (isMobile(page)) await page.getByText('Docs menu').click();
    await expect(nav.getByRole('link', { name: 'Money' })).toHaveAttribute('aria-current', 'page');
  });

  test('mobile menus open and close', async ({ page }) => {
    test.skip(!isMobile(page), 'mobile layout only');
    await page.goto('/docs/getting-started/');
    await expect(page.getByRole('navigation', { name: 'Main', exact: true })).toBeHidden();
    await expect(menuButton(page)).toHaveAccessibleName('Menu');
    await menuButton(page).click();
    const menu = page.getByRole('navigation', { name: 'Main menu' });
    await expect(menu.getByRole('link', { name: 'Playground' })).toBeVisible();
    await menuButton(page).click();
    await expect(menu).toBeHidden();
    await menuButton(page).click();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await menuButton(page).click();
    // A click outside the sheet (the page margin, bottom left) closes it.
    await page.mouse.click(4, (page.viewportSize()?.height ?? 600) - 4);
    await expect(menu).toBeHidden();
    await page.getByText('Docs menu').click();
    await expect(
      page
        .getByRole('navigation', { name: 'Documentation menu' })
        .getByRole('link', { name: 'Phone input' }),
    ).toBeVisible();
  });

  test('"/" and Ctrl+K open the search dialog; Escape closes it', async ({ page }) => {
    test.skip(isMobile(page), 'keyboard shortcut');
    await page.goto('/docs/getting-started/');
    const dialog = page.getByRole('dialog', { name: 'Search the documentation' });
    await page.locator('body').press('/');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Search the documentation')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await page.locator('body').press('Control+k');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    // On the /search/ page, "/" focuses the page's own field.
    await page.goto('/search/');
    await page.locator('body').press('/');
    await expect(page.locator('#site-search-page-input')).toBeFocused();
  });

  test('missing pages return the 404 page', async ({ page }) => {
    const response = await page.goto('/docs/no-such-page/');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  });
});

test.describe('search', () => {
  test('the header search button opens a dialog that finds pages', async ({ page }) => {
    await page.goto('/docs/getting-started/');
    const button = page.locator('a.site-header__search');
    await button.click();
    const dialog = page.getByRole('dialog', { name: 'Search the documentation' });
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/\/docs\/getting-started\/$/);
    await expect(dialog.getByRole('link', { name: /Getting started/ })).toBeVisible();
    await dialog.getByLabel('Search the documentation').fill('county');
    // The first search loads Pagefind's WebAssembly: slow on a busy machine.
    await expect(dialog.getByRole('status')).toHaveText(/^\d+ results? for “county”$/, {
      timeout: 15_000,
    });
    const result = dialog.locator(
      '[data-site-search-results] a[href="/docs/components/county-select/"]',
    );
    await expect(result).toBeVisible();
    // Results are prose: code examples are not indexed.
    await expect(dialog.locator('[data-site-search-results]')).not.toContainText('class=');
    if (!isMobile(page)) {
      await page.keyboard.press('ArrowDown');
      await expect(
        dialog.locator('[data-site-search-results] .site-search__result').first(),
      ).toBeFocused();
    }
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
  });

  test('the search page finds components and announces the result count', async ({ page }) => {
    await page.goto('/search/');
    await page.locator('#site-search-page-input').fill('county');
    await expect(page.locator('main [data-site-search-status]')).toHaveText(
      /^\d+ results? for “county”$/,
      { timeout: 15_000 },
    );
    await expect(
      page.locator('main [data-site-search-results] a[href="/docs/components/county-select/"]'),
    ).toBeVisible();
  });
});

test.describe('playground', () => {
  test('previews markup with working 231UI elements, without running typed scripts', async ({
    page,
  }) => {
    await page.goto('/playground/');
    const code = page.getByLabel('HTML', { exact: true });
    await expect(code).toBeVisible();
    await page.getByLabel('Start from an example').selectOption('phone-input/basic');
    const frame = page.frameLocator('iframe[title="Playground preview"]');
    const input = frame.locator('#phone-basic');
    await expect(input).toBeVisible();
    // The element upgraded inside the sandbox: blur shows its error.
    await input.fill('0770 12');
    await input.blur();
    await expect(frame.locator('[data-lr-error]')).toBeVisible();

    await code.fill(
      '<p id="probe">markup</p>\n<script>document.getElementById("probe").textContent = "ran";</script>',
    );
    await expect(frame.locator('#probe')).toHaveText('markup');
  });

  test('restores code from a share link fragment', async ({ page }) => {
    const markup = '<button class="lr-button" type="button">Shared</button>';
    await page.goto(`/playground/#code=${encodeURIComponent(markup)}`);
    await expect(page.getByLabel('HTML', { exact: true })).toHaveValue(markup);
    await expect(
      page
        .frameLocator('iframe[title="Playground preview"]')
        .getByRole('button', { name: 'Shared' }),
    ).toBeVisible();
  });
});

test.describe('layout', () => {
  test('no page scrolls horizontally at 320 px', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'layout width checked once');
    // Visits every page: allow three times the default timeout under parallel load.
    test.slow();
    await page.setViewportSize({ width: 320, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width, path).toBeLessThanOrEqual(320);
    }
  });

  test('mirrors in right-to-left', async ({ page }) => {
    test.skip(isMobile(page), 'three-column layout');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/docs/components/phone-input/');
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    const sidebar = await page.locator('.site-docs__sidebar').boundingBox();
    const main = await page.locator('#main').boundingBox();
    expect(sidebar && main && sidebar.x > main.x).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      1440,
    );
  });

  test('pages load without console errors or CSP violations', async ({ page }) => {
    // Waits for network idle on five pages: allow three times the default timeout.
    test.slow();
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    for (const path of [
      '/',
      '/docs/components/currency-input/',
      '/docs/theming/',
      '/playground/',
      '/search/?q=money',
    ]) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
    }
    expect(errors).toEqual([]);
  });
});

test.describe('landing decoder', () => {
  test('reads a phone number, an amount and a county with @231ui/core', async ({ page }) => {
    // Many steps, each waiting for the status line to settle after typing pauses.
    test.slow();
    await page.goto('/');
    const phone = page.getByLabel('Type a Liberian phone number');
    const phoneStatus = page.locator('#decoder-phone-status');
    await expect(phoneStatus).toHaveText('Valid Liberian number');

    await phone.fill('0110 123 456');
    await expect(phoneStatus).toHaveText(/./);
    await expect(phoneStatus).not.toHaveText('Valid Liberian number');
    await expect(page.locator('[data-decoder-e164]')).toHaveText('phone=…');

    await phone.fill('0770 12');
    await expect(phoneStatus).toHaveText('4 digits to go');

    await phone.fill('+231 770 123 456');
    await expect(phoneStatus).toHaveText('Valid Liberian number');
    await expect(page.locator('[data-decoder-e164]')).toHaveText('phone=+231770123456');
    await expect(page.locator('[data-decoder-readout]')).not.toContainText(/Orange|Lonestar|MTN/);

    const tabs = page.getByRole('tablist', { name: 'Demo' });
    await tabs.getByRole('tab', { name: 'Amount' }).click();
    const money = page.getByLabel('Type an amount');
    await money.fill('1,250.5');
    await expect(page.locator('#decoder-money-status')).toHaveText('Parsed exactly: L$1,250.50');
    await expect(page.locator('[data-decoder-facts]')).toContainText('125050n');
    await money.fill('12.345');
    await expect(page.locator('#decoder-money-status')).not.toHaveText(/Parsed exactly/);
    await expect(page.locator('[data-decoder-amount]')).not.toHaveText(/12\.35/);

    await tabs.getByRole('tab', { name: 'County' }).click();
    const county = page.getByLabel('Type a county');
    await county.fill('gr');
    await expect(page.locator('#decoder-county-status')).toHaveText('4 matches');
    await county.fill('Montserrado');
    await expect(page.locator('[data-decoder-county]')).toHaveText('county=LR-MO');
  });

  test('tabs follow the keyboard pattern', async ({ page }) => {
    await page.goto('/');
    const phoneTab = page.getByRole('tab', { name: 'Phone' });
    await phoneTab.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Amount' })).toBeFocused();
    await expect(page.getByRole('tab', { name: 'Amount' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.locator('#decoder-money')).toBeVisible();
    await expect(page.locator('#decoder-phone')).toBeHidden();
    await page.keyboard.press('End');
    await expect(page.getByRole('tab', { name: 'County' })).toBeFocused();
  });
});
