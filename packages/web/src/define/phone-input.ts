// Registers <lr-phone-input> on import (side effect). Safe to import more than once.
import { defineElement } from '../internal/dom-guards.js';
import { LrPhoneInput, PHONE_INPUT_TAG } from '../phone-input.js';

defineElement(PHONE_INPUT_TAG, LrPhoneInput);

export { LrPhoneInput, PHONE_INPUT_TAG };
