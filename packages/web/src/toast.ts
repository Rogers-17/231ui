import { LrInteractiveElement } from './internal/interactive-element.js';
import { resolveMessage, type MessageOverrides } from './internal/messages.js';
import { TOAST_MESSAGES } from './messages/en.js';

export const TOAST_REGION_TAG = 'lr-toast-region';

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

export interface ToastOptions {
  /** Colour and urgency. `danger` is announced assertively. Default `info`. */
  readonly variant?: ToastVariant;
  /** Milliseconds before it closes; paused on hover and focus. `0` keeps it open. Default 6000. */
  readonly timeout?: number;
}

/** A shown toast. */
export interface ToastHandle {
  close(): void;
}

const DEFAULT_TIMEOUT = 6000;
const VARIANTS: readonly ToastVariant[] = ['info', 'success', 'warning', 'danger'];

/**
 * `<lr-toast-region>` shows short, temporary messages (ADR-0011). Place one
 * per page, empty. Show a toast with `region.show()`, `toast()`, or a
 * `[data-lr-toast="message"]` button (`data-lr-toast-variant`,
 * `data-lr-toast-timeout`). Messages are text only and are announced through hidden
 * live regions (polite, or assertive for `danger`). Each toast has a close
 * button and pauses its timer while hovered or focused. Toasts never take
 * focus. Without JavaScript nothing is shown: use an alert for messages
 * rendered by the server.
 */
export class LrToastRegion extends LrInteractiveElement {
  private stack: HTMLElement | null = null;
  private polite: HTMLElement | null = null;
  private assertive: HTMLElement | null = null;
  private overrides: MessageOverrides | undefined = undefined;

  /** Message overrides, e.g. `{ CLOSE: 'Close message' }`. */
  get messages(): MessageOverrides | undefined {
    return this.overrides;
  }

  set messages(value: MessageOverrides | undefined) {
    this.overrides = value;
  }

  /** Shows a toast. `message` is set as text, never as HTML. */
  show(message: string, options: ToastOptions = {}): ToastHandle {
    const variant = VARIANTS.includes(options.variant ?? 'info')
      ? (options.variant ?? 'info')
      : 'info';
    const stack = this.stack;
    if (!stack) return { close: () => undefined };

    const toast = document.createElement('div');
    toast.className = `lr-toast lr-toast--${variant}`;
    const text = document.createElement('p');
    text.className = 'lr-toast__message';
    text.textContent = message;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'lr-toast__close';
    button.setAttribute(
      'aria-label',
      resolveMessage('CLOSE', this.overrides, (name) => this.getAttribute(name), TOAST_MESSAGES),
    );
    button.textContent = '×';
    toast.append(text, button);

    let timer = 0;
    let remaining = options.timeout ?? DEFAULT_TIMEOUT;
    let started = 0;
    const close = (): void => {
      window.clearTimeout(timer);
      toast.remove();
    };
    const start = (): void => {
      if (remaining <= 0) return;
      started = Date.now();
      timer = window.setTimeout(close, remaining);
    };
    const pause = (): void => {
      if (!timer) return;
      window.clearTimeout(timer);
      timer = 0;
      remaining = Math.max(remaining - (Date.now() - started), 1000);
    };
    const keepOpen = (): boolean =>
      toast.matches(':hover') || toast.contains(document.activeElement);
    button.addEventListener('click', close);
    toast.addEventListener('mouseenter', pause);
    toast.addEventListener('focusin', pause);
    toast.addEventListener('mouseleave', () => {
      if (!keepOpen()) start();
    });
    toast.addEventListener('focusout', (event) => {
      if (!(event.relatedTarget instanceof Node && toast.contains(event.relatedTarget))) start();
    });

    stack.append(toast);
    this.announce(variant === 'danger' ? this.assertive : this.polite, message);
    start();
    return { close };
  }

  protected expectedMarkup(): string {
    return 'to be placed in the document';
  }

  protected setup(): boolean {
    this.classList.add('lr-toast-region');
    const stack = document.createElement('div');
    stack.className = 'lr-toast-region__stack';
    const polite = liveRegion('status');
    const assertive = liveRegion('alert');
    this.append(stack, polite, assertive);
    this.stack = stack;
    this.polite = polite;
    this.assertive = assertive;
    // Declarative trigger: <button data-lr-toast="Saved." data-lr-toast-variant="success">.
    this.listen(document, 'click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const trigger = target?.closest('[data-lr-toast]');
      if (!trigger || document.querySelector(TOAST_REGION_TAG) !== this) return;
      const variant = trigger.getAttribute('data-lr-toast-variant') as ToastVariant | null;
      const timeout = Number.parseInt(trigger.getAttribute('data-lr-toast-timeout') ?? '', 10);
      this.show(trigger.getAttribute('data-lr-toast') ?? '', {
        ...(variant ? { variant } : {}),
        ...(Number.isNaN(timeout) ? {} : { timeout }),
      });
    });
    return true;
  }

  protected override teardown(): void {
    this.stack?.remove();
    this.polite?.remove();
    this.assertive?.remove();
    this.stack = null;
    this.polite = null;
    this.assertive = null;
  }

  private announce(region: HTMLElement | null, message: string): void {
    if (!region) return;
    // Clear, then set on the next frame, so a repeated message is announced again.
    region.textContent = '';
    window.setTimeout(() => {
      region.textContent = message;
    }, 100);
  }
}

function liveRegion(role: 'status' | 'alert'): HTMLElement {
  const region = document.createElement('div');
  region.className = 'lr-visually-hidden';
  region.setAttribute('role', role);
  return region;
}

/**
 * Shows a toast in the page's first `<lr-toast-region>`, adding one to
 * `<body>` if there is none. Requires the element to be defined.
 */
export function toast(message: string, options: ToastOptions = {}): ToastHandle {
  let region = document.querySelector<LrToastRegion>(TOAST_REGION_TAG);
  if (!region) {
    region = document.createElement(TOAST_REGION_TAG) as LrToastRegion;
    document.body.append(region);
  }
  // Not defined yet (e.g. imported from '@231ui/web/classes' without defining).
  if (typeof region.show !== 'function') return { close: () => undefined };
  return region.show(message, options);
}
