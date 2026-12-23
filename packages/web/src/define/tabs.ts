// Registers <lr-tabs> on import (side effect). Safe to import more than once.
import { defineElement } from '../internal/dom-guards.js';
import { LrTabs, TABS_TAG } from '../tabs.js';

defineElement(TABS_TAG, LrTabs);

export { LrTabs, TABS_TAG };
