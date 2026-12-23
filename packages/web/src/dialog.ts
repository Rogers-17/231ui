import { LrInteractiveElement } from './internal/interactive-element.js';

export const DIALOG_TAG = 'lr-dialog';

/** `detail` of the `lr-close` event. */
export interface DialogCloseDetail {
  /** The `value` of the button that closed the dialog, or `''`. */
  readonly returnValue: string;
}

/**
 * `<lr-dialog>` makes an author `<dialog open>` a modal dialog (ADR-0011).
 *
 * Without JavaScript, or in browsers without `HTMLDialogElement.showModal`,
 * the dialog stays open as a normal section of the page and its openers stay
 * hidden. When enhanced, the element closes the dialog, shows every
 * `[data-lr-dialog-open="<dialog id>"]` opener, opens a modal on click and
 * returns focus to the opener on close. `[data-lr-dialog-close]` buttons
 * close it with their `value`. Escape closes it (native). With the
 * `light-dismiss` attribute, a click on the backdrop closes it too.
 */
export class LrDialog extends LrInteractiveElement {
  private dialog: HTMLDialogElement | null = null;
  private opener: HTMLElement | null = null;
  private shownOpeners: HTMLElement[] = [];

  /** Closes the dialog when its backdrop is clicked. Reflects `light-dismiss`. */
  get lightDismiss(): boolean {
    return this.hasAttribute('light-dismiss');
  }

  set lightDismiss(value: boolean) {
    this.toggleAttribute('light-dismiss', value);
  }

  /** Whether the dialog is open. */
  get open(): boolean {
    return this.dialog?.open ?? false;
  }

  /** Opens the dialog as a modal. Does nothing before the element is enhanced. */
  show(): void {
    const dialog = this.dialog;
    if (!dialog || dialog.open || !this.isReady) return;
    if (!this.opener && document.activeElement instanceof HTMLElement) {
      this.opener = document.activeElement;
    }
    dialog.showModal();
    this.emit('lr-open', null);
  }

  /** Closes the dialog. */
  close(returnValue = ''): void {
    if (this.dialog?.open) this.dialog.close(returnValue);
  }

  protected expectedMarkup(): string {
    return 'a <dialog open> child with an id';
  }

  protected setup(): boolean {
    const dialog = this.querySelector('dialog');
    if (!dialog || !dialog.id) return false;
    // Below the baseline: leave the open dialog as a section of the page.
    if (typeof dialog.showModal !== 'function') return true;

    this.dialog = dialog;
    dialog.setAttribute('data-lr-modal', '');
    if (dialog.open) dialog.close();
    const selector = `[data-lr-dialog-open="${CSS.escape(dialog.id)}"]`;
    this.shownOpeners = [...document.querySelectorAll<HTMLElement>(selector)];
    for (const opener of this.shownOpeners) opener.hidden = false;

    this.listen(document, 'click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const opener = target?.closest<HTMLElement>(selector);
      if (!opener) return;
      event.preventDefault();
      this.opener = opener;
      this.show();
    });
    this.listen(dialog, 'click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const closer = target?.closest<HTMLButtonElement>('[data-lr-dialog-close]');
      if (closer) {
        this.close(closer.value);
      } else if (target === dialog && this.lightDismiss && outside(dialog, event)) {
        this.close();
      }
    });
    this.listen(dialog, 'close', () => {
      const opener = this.opener;
      this.opener = null;
      if (opener && opener.isConnected) opener.focus();
      this.emit<DialogCloseDetail>('lr-close', { returnValue: dialog.returnValue });
    });
    return true;
  }

  protected override teardown(): void {
    for (const opener of this.shownOpeners) opener.hidden = true;
    this.shownOpeners = [];
    if (this.dialog) {
      if (this.dialog.open) this.dialog.close();
      this.dialog.removeAttribute('data-lr-modal');
      this.dialog.setAttribute('open', '');
    }
    this.dialog = null;
    this.opener = null;
  }
}

/** True when a click on the <dialog> element itself landed on its backdrop. */
function outside(dialog: HTMLDialogElement, event: MouseEvent): boolean {
  const box = dialog.getBoundingClientRect();
  return (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  );
}
