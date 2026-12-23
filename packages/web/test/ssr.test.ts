// Importing @231ui/web on a server (no DOM) must not throw, so frameworks can
// server-render pages that import it.
import { describe, expect, it } from 'vitest';

describe('server-side import', () => {
  it('has no DOM globals in this environment', () => {
    expect(typeof HTMLElement).toBe('undefined');
    expect(typeof customElements).toBe('undefined');
  });

  it('imports every entry point without throwing', async () => {
    const index = await import('@231ui/web');
    await import('@231ui/web/phone-input');
    await import('@231ui/web/county-select');
    await import('@231ui/web/currency-input');
    await import('@231ui/web/dialog');
    await import('@231ui/web/dropdown');
    await import('@231ui/web/tabs');
    const toast = await import('@231ui/web/toast');
    expect(toast.TOAST_REGION_TAG).toBe('lr-toast-region');
    expect(typeof toast.toast).toBe('function');
    const classes = await import('@231ui/web/classes');

    expect(index.PHONE_INPUT_TAG).toBe('lr-phone-input');
    expect(classes.COUNTY_SELECT_TAG).toBe('lr-county-select');
    expect(classes.CURRENCY_INPUT_TAG).toBe('lr-currency-input');
    expect(typeof classes.LrPhoneInput).toBe('function');
    expect(() => classes.defineElements()).not.toThrow();
  });
});
