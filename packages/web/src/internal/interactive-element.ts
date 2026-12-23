import { BaseHTMLElement } from './dom-guards.js';

interface Registration {
  readonly target: EventTarget;
  readonly type: string;
  readonly handler: EventListener;
}

/**
 * Shared behaviour for 231UI interactive elements (ADR-0011): enhances author
 * markup in light DOM once its children are parsed, tracks listeners so they
 * are removed on disconnect, and warns once (never throws) when the expected
 * markup is missing.
 */
export abstract class LrInteractiveElement extends BaseHTMLElement {
  private registrations: Registration[] = [];
  private warnings = new Set<string>();
  private ready = false;
  private waiting = false;

  /** Enhances the markup. Returns false, changing nothing, if it is missing. */
  protected abstract setup(): boolean;
  /** Describes the expected markup for the console warning. */
  protected abstract expectedMarkup(): string;
  /** Undoes what setup() changed in the markup (listeners are removed for you). */
  protected teardown(): void {}

  /** True once the element has enhanced its markup. */
  protected get isReady(): boolean {
    return this.ready;
  }

  connectedCallback(): void {
    this.upgrade();
  }

  disconnectedCallback(): void {
    for (const { target, type, handler } of this.registrations) {
      target.removeEventListener(type, handler);
    }
    this.registrations = [];
    if (this.ready) this.teardown();
    this.ready = false;
    this.waiting = false;
  }

  protected listen<K extends keyof HTMLElementEventMap>(
    target: EventTarget,
    type: K,
    handler: (event: HTMLElementEventMap[K]) => void,
  ): void;
  protected listen(target: EventTarget, type: string, handler: (event: Event) => void): void;
  protected listen(target: EventTarget, type: string, handler: (event: Event) => void): void {
    const listener = handler as EventListener;
    target.addEventListener(type, listener);
    this.registrations.push({ target, type, handler: listener });
  }

  /** Dispatches a bubbling `lr-*` event. */
  protected emit<T>(type: string, detail: T): void {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, detail }));
  }

  protected warnOnce(key: string, message: string): void {
    if (this.warnings.has(key)) return;
    this.warnings.add(key);
    console.warn(`231UI: ${message}`);
  }

  private upgrade(): void {
    if (this.ready) return;
    if (this.setup()) {
      this.ready = true;
      return;
    }
    // Children may not be parsed yet when the script runs in <head>.
    if (document.readyState === 'loading') {
      if (!this.waiting) {
        this.waiting = true;
        this.listen(document, 'DOMContentLoaded', () => this.upgrade());
      }
      return;
    }
    this.warnOnce('markup', `<${this.localName}> expects ${this.expectedMarkup()}.`);
  }
}
