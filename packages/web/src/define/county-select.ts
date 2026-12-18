// Registers <lr-county-select> on import (side effect). Safe to import more than once.
import { defineElement } from '../internal/dom-guards.js';
import { LrCountySelect, COUNTY_SELECT_TAG } from '../county-select.js';

defineElement(COUNTY_SELECT_TAG, LrCountySelect);

export { LrCountySelect, COUNTY_SELECT_TAG };
