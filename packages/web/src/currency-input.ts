import {
  formatMoney,
  isCurrencyCode,
  parseMoney,
  toDecimalString,
  type CurrencyCode,
  type Money,
} from '@231ui/core';
import { enumAttribute, setDefaultAttribute } from './internal/attributes.js';
import { LrFormElement } from './internal/base-element.js';
import { MONEY_MESSAGES } from './messages/en.js';

export const CURRENCY_INPUT_TAG = 'lr-currency-input';

const FORMATS = ['none', 'grouped'] as const;

/**
 * `<lr-currency-input>`: enhances an amount `<input>` (and optional currency
 * `<select>`) with exact LRD/USD parsing. No floating point, no conversion.
 *
 * Attributes: `currency` (LRD | USD, when there is no currency select),
 * `allow-negative`, `format` (none | grouped), `normalized-name`, `required`,
 * `disabled`, `data-msg-<code>`.
 */
export class LrCurrencyInput extends LrFormElement<HTMLInputElement> {
  static override get observedAttributes(): string[] {
    return [...LrFormElement.observedAttributes, 'currency', 'allow-negative', 'format'];
  }

  protected readonly defaultMessages = MONEY_MESSAGES;
  private parsed: Money | null = null;
  private currencySelect: HTMLSelectElement | null = null;

  /** The exact amount when valid, otherwise `null`. Serialize with `toDecimalString`. */
  get money(): Money | null {
    return this.parsed;
  }

  /**
   * The selected currency, from the currency select or the `currency` attribute.
   * Setting it reflects to the attribute (frameworks such as React 19 assign
   * properties on custom elements, so every attribute-like property needs a setter).
   */
  get currency(): CurrencyCode | null {
    const value = this.currencySelect ? this.currencySelect.value : this.getAttribute('currency');
    return isCurrencyCode(value) ? value : null;
  }

  set currency(value: CurrencyCode | null) {
    if (value === null) this.removeAttribute('currency');
    else this.setAttribute('currency', value);
  }

  protected findControl(): HTMLInputElement | null {
    return this.querySelector<HTMLInputElement>('input:not([type="hidden"])');
  }

  protected expectedMarkup(): string {
    return 'a child amount <input>, plus a currency <select> or a currency="LRD|USD" attribute';
  }

  protected override prepareControl(control: HTMLInputElement): void {
    this.currencySelect = this.querySelector('select');
    setDefaultAttribute(control, 'inputmode', 'decimal');
    setDefaultAttribute(control, 'autocomplete', 'off');
    if (!this.currency) {
      this.warnOnce(
        'currency',
        `<${this.localName}> needs a currency <select> or currency="LRD" / currency="USD".`,
      );
    }
  }

  protected override attachExtraListeners(): void {
    if (this.currencySelect) this.listen(this.currencySelect, 'change', () => this.revalidate());
  }

  protected parseValue(value: string): string | null {
    this.parsed = null;
    if (value.trim() === '') return this.emptyCode();
    const currency = this.currency;
    if (!currency) return 'UNSUPPORTED_CURRENCY';
    const result = parseMoney(value, currency, {
      allowNegative: this.hasAttribute('allow-negative'),
    });
    if (!result.ok) return result.error.code;
    this.parsed = result.value;
    return null;
  }

  protected override formatValue(): string | null {
    const style = enumAttribute(this.getAttribute('format'), FORMATS, 'none');
    // Always 'en' so the result can be parsed again ("," grouping, "." decimal).
    return style === 'grouped' && this.parsed
      ? formatMoney(this.parsed, { display: 'none', locale: 'en' })
      : null;
  }

  protected override normalizedValue(): string {
    return this.parsed ? toDecimalString(this.parsed) : '';
  }
}
