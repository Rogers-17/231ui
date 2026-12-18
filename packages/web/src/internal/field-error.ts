import { addToken, removeToken, uniqueId } from './ids.js';

const ERROR_SELECTOR = '[data-lr-error]';

/**
 * The visible error message for one control. Uses an author-provided
 * `[data-lr-error]` element when present (recommended with frameworks),
 * otherwise appends `<p class="lr-error" data-lr-error hidden>` to the host.
 */
export class FieldError {
  private element: HTMLElement | null;

  constructor(
    private readonly host: HTMLElement,
    private readonly control: HTMLElement,
  ) {
    this.element = host.querySelector<HTMLElement>(ERROR_SELECTOR);
  }

  get visible(): boolean {
    return this.element !== null && !this.element.hidden;
  }

  show(message: string): void {
    const element = this.ensure();
    // textContent, never innerHTML: messages may come from attributes.
    element.textContent = message;
    element.hidden = false;
    addToken(this.control, 'aria-describedby', element.id);
  }

  clear(): void {
    const element = this.element;
    if (!element) return;
    element.hidden = true;
    element.textContent = '';
    removeToken(this.control, 'aria-describedby', element.id);
  }

  private ensure(): HTMLElement {
    if (this.element) {
      if (!this.element.id) this.element.id = uniqueId(`${this.control.id}-error`);
      return this.element;
    }
    const element = document.createElement('p');
    element.className = 'lr-error';
    element.setAttribute('data-lr-error', '');
    element.hidden = true;
    element.id = uniqueId(`${this.control.id}-error`);
    this.host.appendChild(element);
    this.element = element;
    return element;
  }
}
