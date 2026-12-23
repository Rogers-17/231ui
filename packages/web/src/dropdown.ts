import { LrInteractiveElement } from './internal/interactive-element.js';

export const DROPDOWN_TAG = 'lr-dropdown';

/** `detail` of the `lr-toggle` event. */
export interface DropdownToggleDetail {
  readonly open: boolean;
}

const open = new Set<LrDropdown>();

/**
 * `<lr-dropdown>` improves a native `<details>` disclosure holding a list of
 * links or buttons (ADR-0011). It is not an ARIA menu. Without JavaScript the
 * `<details>` opens and closes as usual. When enhanced: Escape closes it and
 * returns focus to the `<summary>`; a click outside, focus moving away or
 * choosing an item closes it; opening one dropdown closes the others.
 */
export class LrDropdown extends LrInteractiveElement {
  private details: HTMLDetailsElement | null = null;

  /** Whether the dropdown is open. */
  get open(): boolean {
    return this.details?.open ?? false;
  }

  set open(value: boolean) {
    if (this.details) this.details.open = value;
  }

  protected expectedMarkup(): string {
    return 'a <details> child with a <summary>';
  }

  protected setup(): boolean {
    const details = this.querySelector('details');
    const summary = details?.querySelector('summary');
    if (!details || !summary) return false;
    this.details = details;

    this.listen(details, 'toggle', () => {
      if (details.open) {
        for (const other of open) if (other !== this) other.open = false;
        open.add(this);
      } else {
        open.delete(this);
      }
      this.emit<DropdownToggleDetail>('lr-toggle', { open: details.open });
    });
    this.listen(this, 'keydown', (event) => {
      if (event.key !== 'Escape' || !details.open) return;
      event.preventDefault();
      details.open = false;
      summary.focus();
    });
    this.listen(this, 'click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const item = target?.closest('a[href], button');
      if (item && details.contains(item) && !summary.contains(item)) details.open = false;
    });
    this.listen(document, 'click', (event) => {
      if (details.open && event.target instanceof Node && !this.contains(event.target)) {
        details.open = false;
      }
    });
    this.listen(this, 'focusout', (event) => {
      const next = event.relatedTarget;
      if (details.open && next instanceof Node && !this.contains(next)) details.open = false;
    });
    return true;
  }

  protected override teardown(): void {
    open.delete(this);
    this.details = null;
  }
}
