const SELECTOR = 'input[type="hidden"][data-lr-normalized]';

/**
 * Optional hidden input that submits a normalized value (ADR-0008), e.g.
 * `normalized-name="phone_e164"` → `<input type="hidden" name="phone_e164">`.
 */
export class NormalizedField {
  constructor(private readonly host: HTMLElement) {}

  sync(name: string | null, value: string, disabled: boolean): void {
    let input = this.host.querySelector<HTMLInputElement>(SELECTOR);
    if (!name) {
      input?.remove();
      return;
    }
    if (!input) {
      input = document.createElement('input');
      input.type = 'hidden';
      input.setAttribute('data-lr-normalized', '');
      this.host.appendChild(input);
    }
    input.name = name;
    input.value = value;
    // Never submit a normalized value without its visible control.
    input.disabled = disabled;
  }
}
