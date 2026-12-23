// Element classes without registering them. Use this entry to subclass,
// to choose your own tag names, or to control when definition happens.
import { COUNTY_SELECT_TAG, LrCountySelect } from './county-select.js';
import { CURRENCY_INPUT_TAG, LrCurrencyInput } from './currency-input.js';
import { DIALOG_TAG, LrDialog, type DialogCloseDetail } from './dialog.js';
import { DROPDOWN_TAG, LrDropdown, type DropdownToggleDetail } from './dropdown.js';
import type { ValidateEventDetail } from './internal/base-element.js';
import { defineElement } from './internal/dom-guards.js';
import { LrPhoneInput, PHONE_INPUT_TAG } from './phone-input.js';
import { LrTabs, TABS_TAG, type TabsChangeDetail } from './tabs.js';
import { LrToastRegion, TOAST_REGION_TAG } from './toast.js';

export { LrFormElement } from './internal/base-element.js';
export { LrInteractiveElement } from './internal/interactive-element.js';
export type { DialogCloseDetail } from './dialog.js';
export type { DropdownToggleDetail } from './dropdown.js';
export type { TabsChangeDetail } from './tabs.js';
export { toast } from './toast.js';
export type { ToastHandle, ToastOptions, ToastVariant } from './toast.js';
export type { ValidateEventDetail } from './internal/base-element.js';
export type { MessageOverrides } from './internal/messages.js';
export { COUNTY_MESSAGES, MONEY_MESSAGES, PHONE_MESSAGES, TOAST_MESSAGES } from './messages/en.js';
export {
  COUNTY_SELECT_TAG,
  CURRENCY_INPUT_TAG,
  DIALOG_TAG,
  DROPDOWN_TAG,
  LrCountySelect,
  LrCurrencyInput,
  LrDialog,
  LrDropdown,
  LrPhoneInput,
  LrTabs,
  LrToastRegion,
  PHONE_INPUT_TAG,
  TABS_TAG,
  TOAST_REGION_TAG,
};

/** Registers every element under its default tag name (idempotent). */
export function defineElements(): void {
  defineElement(PHONE_INPUT_TAG, LrPhoneInput);
  defineElement(COUNTY_SELECT_TAG, LrCountySelect);
  defineElement(CURRENCY_INPUT_TAG, LrCurrencyInput);
  defineElement(DIALOG_TAG, LrDialog);
  defineElement(DROPDOWN_TAG, LrDropdown);
  defineElement(TABS_TAG, LrTabs);
  defineElement(TOAST_REGION_TAG, LrToastRegion);
}

declare global {
  interface HTMLElementTagNameMap {
    'lr-phone-input': LrPhoneInput;
    'lr-county-select': LrCountySelect;
    'lr-currency-input': LrCurrencyInput;
    'lr-dialog': LrDialog;
    'lr-dropdown': LrDropdown;
    'lr-tabs': LrTabs;
    'lr-toast-region': LrToastRegion;
  }
  interface HTMLElementEventMap {
    'lr-validate': CustomEvent<ValidateEventDetail>;
    'lr-open': CustomEvent<null>;
    'lr-close': CustomEvent<DialogCloseDetail>;
    'lr-toggle': CustomEvent<DropdownToggleDetail>;
    'lr-change': CustomEvent<TabsChangeDetail>;
  }
}
