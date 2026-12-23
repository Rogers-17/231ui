// Registers <lr-toast-region> on import (side effect). Safe to import more than once.
import { defineElement } from '../internal/dom-guards.js';
import { LrToastRegion, TOAST_REGION_TAG, toast } from '../toast.js';

defineElement(TOAST_REGION_TAG, LrToastRegion);

export { LrToastRegion, TOAST_REGION_TAG, toast };
