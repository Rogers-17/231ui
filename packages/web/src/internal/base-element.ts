import { BaseHTMLElement } from './dom-guards.js';
import { FieldError } from './field-error.js';
import { focusFirstInvalidSoon } from './form-coordinator.js';
import { ensureId } from './ids.js';
import { resolveMessage, type MessageOverrides } from './messages.js';
import { NormalizedField } from './normalized-field.js';

/** `detail` of the `lr-validate` event. */
export interface ValidateEventDetail {
  readonly valid: boolean;
  /** Stable error code from @231ui/core, or `null` when valid. */
  readonly code: string | null;
}

type Control = HTMLInputElement | HTMLSelectElement;
type DisplayMode = 'silent' | 'show' | 'clear-if-valid';

interface Registration {
  readonly target: EventTarget;
  readonly type: string;
  readonly handler: EventListener;
}

/** Attributes copied from the custom element to its native control. */
const FORWARDED = ['disabled', 'required'] as const;

/**
 * Shared behaviour for 231UI form elements (ADR-0001, ADR-0008): finds and
 * enhances a native control in light DOM, keeps its custom validity in sync,
 * shows errors on blur and submit attempts, and maintains the optional hidden
 * normalized field. Never throws during upgrade.
 */
export abstract class LrFormElement<C extends Control> extends BaseHTMLElement {
  static get observedAttributes(): string[] {
    return [...FORWARDED, 'normalized-name'];
  }

  protected control: C | null = null;
  protected abstract readonly defaultMessages: Readonly<Record<string, string>>;

  private registrations: Registration[] = [];
  private fieldError: FieldError | null = null;
  private normalized: NormalizedField | null = null;
  private overrides: MessageOverrides | undefined = undefined;
  private lastState: ValidateEventDetail | null = null;
  private currentCode: string | null = null;
  private forwarded = new Set<string>();
  private warnings = new Set<string>();
  private waitingForDom = false;

  /** Locates the author's native control inside the element. */
  protected abstract findControl(): C | null;
  /** Validates the control value; returns an error code or `null`. */
  protected abstract parseValue(value: string): string | null;
  /** Explains the markup the element expects (used in the console warning). */
  protected abstract expectedMarkup(): string;

  /** Called when no control exists after parsing. Render mode overrides this. */
  protected createControl(): C | null {
    this.warnOnce('missing-control', `<${this.localName}> expects ${this.expectedMarkup()}.`);
    return null;
  }

  /** One-time adjustments to the control (default attributes, options). */
  protected prepareControl(control: C): void {
    void control;
  }

  /** Extra listeners beyond the control's own (e.g. a currency select). */
  protected attachExtraListeners(): void {}

  /** Formatted display value for a valid control, or `null` to leave it as typed. */
  protected formatValue(): string | null {
    return null;
  }

  /** Value for the hidden normalized field when valid. */
  protected normalizedValue(): string {
    return '';
  }

  connectedCallback(): void {
    this.upgrade();
  }

  disconnectedCallback(): void {
    for (const { target, type, handler } of this.registrations) {
      target.removeEventListener(type, handler);
    }
    this.registrations = [];
    this.control = null;
    this.fieldError = null;
    this.normalized = null;
    this.lastState = null;
    this.waitingForDom = false;
  }

  attributeChangedCallback(name: string): void {
    if (!this.control) return;
    if ((FORWARDED as readonly string[]).includes(name)) this.forward(name);
    this.revalidate();
  }

  /** The native control's value. */
  get value(): string {
    return this.control?.value ?? '';
  }

  set value(value: string) {
    if (!this.control) return;
    this.control.value = value;
    this.revalidate();
  }

  /** Per-instance messages keyed by error code. Overrides data-msg-* attributes. */
  get messages(): MessageOverrides {
    return this.overrides ?? {};
  }

  set messages(messages: MessageOverrides | null | undefined) {
    this.overrides = messages ?? undefined;
    this.revalidate();
  }

  /** The current error code, or `null` when valid. */
  get errorCode(): string | null {
    return this.currentCode;
  }

  checkValidity(): boolean {
    return this.control ? this.control.checkValidity() : true;
  }

  /** Shows the inline error (if any) and focuses the control when invalid. */
  reportValidity(): boolean {
    return this.control ? this.control.reportValidity() : true;
  }

  protected listen(target: EventTarget, type: string, handler: (event: Event) => void): void {
    const listener: EventListener = (event) => handler(event);
    target.addEventListener(type, listener);
    this.registrations.push({ target, type, handler: listener });
  }

  protected warnOnce(key: string, message: string): void {
    if (this.warnings.has(key)) return;
    this.warnings.add(key);
    console.warn(`231UI: ${message}`);
  }

  /** Code for an empty value: an error only when the control is required. */
  protected emptyCode(): string | null {
    return this.control?.required ? 'EMPTY' : null;
  }

  /** Re-runs validation, updating a visible error but never revealing a new one. */
  protected revalidate(): void {
    this.validate(this.fieldError?.visible ? 'show' : 'silent');
  }

  private upgrade(): void {
    if (this.control) return;
    let control = this.findControl();
    if (!control) {
      // Script ran before the children were parsed (e.g. in <head> without defer).
      if (document.readyState === 'loading') {
        if (!this.waitingForDom) {
          this.waitingForDom = true;
          this.listen(document, 'DOMContentLoaded', () => this.upgrade());
        }
        return;
      }
      control = this.createControl();
      if (!control) return;
    }
    this.control = control;
    ensureId(control, this.localName);
    this.prepareControl(control);
    for (const name of FORWARDED) this.forward(name);
    this.fieldError = new FieldError(this, control);
    this.normalized = new NormalizedField(this);

    this.listen(control, 'input', () =>
      this.validate(this.fieldError?.visible ? 'clear-if-valid' : 'silent'),
    );
    this.listen(control, 'change', () =>
      this.validate(this.fieldError?.visible ? 'clear-if-valid' : 'silent'),
    );
    this.listen(control, 'blur', () => this.onBlur());
    this.listen(control, 'invalid', (event) => this.onInvalid(event));
    if (control.form) this.listen(control.form, 'reset', () => this.onReset());
    this.attachExtraListeners();
    this.checkAccessibleName(control);
    this.validate('silent');
  }

  private onBlur(): void {
    const control = this.control;
    if (!control) return;
    if (this.currentCode === null) {
      const formatted = this.formatValue();
      if (formatted !== null && formatted !== control.value) control.value = formatted;
    }
    // Do not flag an untouched empty field just because focus passed through it.
    const show = control.value.trim() !== '' || this.fieldError?.visible === true;
    this.validate(show ? 'show' : 'silent');
  }

  private onInvalid(event: Event): void {
    const control = this.control;
    if (!control) return;
    event.preventDefault(); // the inline error replaces the browser's tooltip
    this.validate('show');
    if (this.currentCode === null && !control.validity.valid) {
      // Invalid because of a native constraint the author added (e.g. pattern).
      this.showMessage(control.validationMessage);
    }
    focusFirstInvalidSoon(control);
  }

  private onReset(): void {
    // Values are restored after the reset event, so wait a task.
    setTimeout(() => {
      this.hideError();
      this.validate('silent');
    }, 0);
  }

  private validate(mode: DisplayMode): void {
    const control = this.control;
    if (!control) return;
    const code = this.parseValue(control.value);
    this.currentCode = code;
    control.setCustomValidity(code ? this.message(code) : '');
    this.normalized?.sync(
      this.getAttribute('normalized-name'),
      code ? '' : this.normalizedValue(),
      control.disabled,
    );
    if (mode === 'show') {
      if (code) this.showMessage(this.message(code));
      else this.hideError();
    } else if (mode === 'clear-if-valid' && !code) {
      this.hideError();
    }
    this.emit(code);
  }

  private message(code: string): string {
    return resolveMessage(code, this.overrides, (n) => this.getAttribute(n), this.defaultMessages);
  }

  private showMessage(message: string): void {
    if (!this.control || !this.fieldError) return;
    this.fieldError.show(message);
    this.control.setAttribute('aria-invalid', 'true');
  }

  private hideError(): void {
    this.fieldError?.clear();
    this.control?.removeAttribute('aria-invalid');
  }

  private emit(code: string | null): void {
    const state: ValidateEventDetail = { valid: code === null, code };
    const previous = this.lastState;
    this.lastState = state;
    if (!previous || (previous.valid === state.valid && previous.code === state.code)) return;
    this.dispatchEvent(
      new CustomEvent<ValidateEventDetail>('lr-validate', { bubbles: true, detail: state }),
    );
  }

  /** Copies disabled/required from the element to the control without undoing author markup. */
  private forward(name: string): void {
    const control = this.control;
    if (!control) return;
    if (this.hasAttribute(name)) {
      if (!control.hasAttribute(name)) {
        control.setAttribute(name, '');
        this.forwarded.add(name);
      }
    } else if (this.forwarded.has(name)) {
      control.removeAttribute(name);
      this.forwarded.delete(name);
    }
  }

  private checkAccessibleName(control: C): void {
    const named =
      (control.labels !== null && control.labels.length > 0) ||
      control.hasAttribute('aria-label') ||
      control.hasAttribute('aria-labelledby');
    if (!named) {
      this.warnOnce(
        'label',
        `<${this.localName}>: the control has no accessible name. Add <label for="${control.id}">.`,
      );
    }
  }
}
