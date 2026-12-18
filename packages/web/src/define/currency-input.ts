// Registers <lr-currency-input> on import (side effect). Safe to import more than once.
import { defineElement } from '../internal/dom-guards.js';
import { LrCurrencyInput, CURRENCY_INPUT_TAG } from '../currency-input.js';

defineElement(CURRENCY_INPUT_TAG, LrCurrencyInput);

export { LrCurrencyInput, CURRENCY_INPUT_TAG };
