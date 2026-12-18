import { formatPhone, parsePhone, type PhoneNumber } from '@231ui/core';
import { enumAttribute, setDefaultAttribute } from './internal/attributes.js';
import { LrFormElement } from './internal/base-element.js';
import { PHONE_MESSAGES } from './messages/en.js';

export const PHONE_INPUT_TAG = 'lr-phone-input';

const FORMATS = ['none', 'international', 'national'] as const;

/**
 * `<lr-phone-input>`: enhances a native `<input>` with Liberian phone number
 * validation (LTA numbering plan), optional display formatting and an optional
 * hidden E.164 field.
 *
 * Attributes: `allow-unallocated`, `format` (none | international | national),
 * `normalized-name`, `required`, `disabled`, `data-msg-<code>`.
 */
export class LrPhoneInput extends LrFormElement<HTMLInputElement> {
  static override get observedAttributes(): string[] {
    return [...LrFormElement.observedAttributes, 'allow-unallocated', 'format'];
  }

  protected readonly defaultMessages = PHONE_MESSAGES;
  private parsed: PhoneNumber | null = null;

  /** The parsed number when valid, otherwise `null`. Store `phone.e164`. */
  get phone(): PhoneNumber | null {
    return this.parsed;
  }

  protected findControl(): HTMLInputElement | null {
    return this.querySelector<HTMLInputElement>('input:not([type="hidden"])');
  }

  protected expectedMarkup(): string {
    return 'a child <input>, e.g. <lr-phone-input><label for="phone">Phone</label><input id="phone" name="phone"></lr-phone-input>';
  }

  protected override prepareControl(control: HTMLInputElement): void {
    setDefaultAttribute(control, 'type', 'tel');
    setDefaultAttribute(control, 'inputmode', 'tel');
    setDefaultAttribute(control, 'autocomplete', 'tel');
  }

  protected parseValue(value: string): string | null {
    this.parsed = null;
    if (value.trim() === '') return this.emptyCode();
    const result = parsePhone(value, { allowUnallocated: this.hasAttribute('allow-unallocated') });
    if (!result.ok) return result.error.code;
    this.parsed = result.value;
    return null;
  }

  protected override formatValue(): string | null {
    const style = enumAttribute(this.getAttribute('format'), FORMATS, 'none');
    return style === 'none' || !this.parsed ? null : formatPhone(this.parsed, style);
  }

  protected override normalizedValue(): string {
    return this.parsed?.e164 ?? '';
  }
}
