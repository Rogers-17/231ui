import type { ConsoleMessage, Locator, Page } from '@playwright/test';

/** The inline error element of a 231UI element (author-provided or generated). */
export function errorOf(host: Locator): Locator {
  return host.locator('[data-lr-error]');
}

/** Collects console warnings from page load onwards. Call before `page.goto`. */
export function collectWarnings(page: Page): string[] {
  const warnings: string[] = [];
  page.on('console', (message: ConsoleMessage) => {
    if (message.type() === 'warning') warnings.push(message.text());
  });
  return warnings;
}

/** Resolves once all three elements are defined (module scripts run after parsing). */
export async function waitForElements(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    Boolean(
      customElements.get('lr-phone-input') &&
      customElements.get('lr-county-select') &&
      customElements.get('lr-currency-input'),
    ),
  );
}

/** Query parameters of the page the form submitted to. */
export function submittedParams(page: Page): URLSearchParams {
  return new URL(page.url()).searchParams;
}
