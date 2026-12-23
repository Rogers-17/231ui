// Registers <lr-dialog> on import (side effect). Safe to import more than once.
import { defineElement } from '../internal/dom-guards.js';
import { LrDialog, DIALOG_TAG } from '../dialog.js';

defineElement(DIALOG_TAG, LrDialog);

export { LrDialog, DIALOG_TAG };
