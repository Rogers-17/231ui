// Element classes without registering them. Use this entry to subclass,
// to choose your own tag names, or to control when definition happens.
import { COUNTY_SELECT_TAG, LrCountySelect } from './county-select.js';
import { CURRENCY_INPUT_TAG, LrCurrencyInput } from './currency-input.js';
import type { ValidateEventDetail } from './internal/base-element.js';
import { defineElement } from './internal/dom-guards.js';
import { LrPhoneInput, PHONE_INPUT_TAG } from './phone-input.js';

export { LrFormElement } from './internal/base-element.js';
export type { ValidateEventDetail } from './internal/base-element.js';
export type { MessageOverrides } from './internal/messages.js';
export { COUNTY_MESSAGES, MONEY_MESSAGES, PHONE_MESSAGES } from './messages/en.js';
export {
  COUNTY_SELECT_TAG,
  CURRENCY_INPUT_TAG,
  LrCountySelect,
  LrCurrencyInput,
  LrPhoneInput,
  PHONE_INPUT_TAG,
};

/** Registers all three elements under their default tag names (idempotent). */
export function defineElements(): void {
  defineElement(PHONE_INPUT_TAG, LrPhoneInput);
  defineElement(COUNTY_SELECT_TAG, LrCountySelect);
  defineElement(CURRENCY_INPUT_TAG, LrCurrencyInput);
}

declare global {
  interface HTMLElementTagNameMap {
    'lr-phone-input': LrPhoneInput;
    'lr-county-select': LrCountySelect;
    'lr-currency-input': LrCurrencyInput;
  }
  interface HTMLElementEventMap {
    'lr-validate': CustomEvent<ValidateEventDetail>;
  }
}
