// Registers <lr-dropdown> on import (side effect). Safe to import more than once.
import { defineElement } from '../internal/dom-guards.js';
import { LrDropdown, DROPDOWN_TAG } from '../dropdown.js';

defineElement(DROPDOWN_TAG, LrDropdown);

export { LrDropdown, DROPDOWN_TAG };
