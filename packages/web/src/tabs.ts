import { ensureId } from './internal/ids.js';
import { LrInteractiveElement } from './internal/interactive-element.js';

export const TABS_TAG = 'lr-tabs';

/** `detail` of the `lr-change` event. */
export interface TabsChangeDetail {
  readonly index: number;
  /** The id of the selected panel. */
  readonly id: string;
}

interface Tab {
  readonly tab: HTMLButtonElement;
  readonly panel: HTMLElement;
  readonly heading: HTMLElement;
}

const HIDDEN_HEADING = 'lr-visually-hidden';

/**
 * `<lr-tabs>` turns stacked sections into tabs (ADR-0011). Each direct child
 * `.lr-tabs__panel` needs a heading (`.lr-tabs__heading`, or its first h2–h6),
 * which names its tab. Without JavaScript the sections read in order.
 *
 * Follows the ARIA tabs pattern with automatic activation: arrow keys (mirrored
 * in right-to-left text), Home and End move between tabs; Tab moves into the
 * panel. A panel whose id is in the URL fragment is selected first.
 * `selected` (index) reflects to the `selected` attribute.
 */
export class LrTabs extends LrInteractiveElement {
  static get observedAttributes(): string[] {
    return ['selected'];
  }

  private tabs: Tab[] = [];
  private list: HTMLElement | null = null;

  /** Index of the selected tab. Reflects `selected`. */
  get selected(): number {
    const value = Number.parseInt(this.getAttribute('selected') ?? '0', 10);
    return Number.isNaN(value) ? 0 : value;
  }

  set selected(value: number) {
    this.setAttribute('selected', String(value));
  }

  attributeChangedCallback(): void {
    if (this.isReady) this.select(this.selected, false);
  }

  protected expectedMarkup(): string {
    return 'child elements with class lr-tabs__panel, each with a heading';
  }

  protected setup(): boolean {
    const panels = [...this.children].filter(
      (child): child is HTMLElement =>
        child instanceof HTMLElement && child.classList.contains('lr-tabs__panel'),
    );
    const found = panels.map((panel) => ({
      panel,
      heading: panel.querySelector<HTMLElement>('.lr-tabs__heading, h2, h3, h4, h5, h6'),
    }));
    if (found.length === 0 || found.some(({ heading }) => !heading)) return false;

    const list = document.createElement('div');
    list.className = 'lr-tabs__list';
    list.setAttribute('role', 'tablist');
    const label = this.getAttribute('label');
    if (label) list.setAttribute('aria-label', label);

    this.tabs = found.map(({ panel, heading }) => {
      const header = heading as HTMLElement;
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'lr-tabs__tab';
      tab.setAttribute('role', 'tab');
      tab.textContent = header.textContent?.trim() ?? '';
      const panelId = ensureId(panel, 'lr-tabpanel');
      tab.id = `${panelId}-tab`;
      tab.setAttribute('aria-controls', panelId);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;
      header.classList.add(HIDDEN_HEADING);
      list.append(tab);
      return { tab, panel, heading: header };
    });
    this.prepend(list);
    this.list = list;

    this.listen(list, 'click', (event) => {
      const index = this.indexOf(event.target);
      if (index >= 0) this.select(index, true);
    });
    this.listen(list, 'keydown', (event) => this.onKey(event));

    const hash = decodeURIComponent(window.location.hash.slice(1));
    const fromHash = this.tabs.findIndex(({ panel }) => hash !== '' && panel.id === hash);
    this.select(fromHash >= 0 ? fromHash : this.selected, false);
    return true;
  }

  protected override teardown(): void {
    this.list?.remove();
    this.list = null;
    for (const { panel, heading } of this.tabs) {
      panel.removeAttribute('role');
      panel.removeAttribute('aria-labelledby');
      panel.removeAttribute('tabindex');
      panel.hidden = false;
      heading.classList.remove(HIDDEN_HEADING);
    }
    this.tabs = [];
  }

  private indexOf(target: EventTarget | null): number {
    const tab = target instanceof Element ? target.closest('[role="tab"]') : null;
    return this.tabs.findIndex((entry) => entry.tab === tab);
  }

  private onKey(event: KeyboardEvent): void {
    const current = this.indexOf(event.target);
    if (current < 0) return;
    const last = this.tabs.length - 1;
    const rtl = getComputedStyle(this).direction === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    let next: number;
    if (event.key === forward) next = current === last ? 0 : current + 1;
    else if (event.key === back) next = current === 0 ? last : current - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else return;
    event.preventDefault();
    this.select(next, true);
    this.tabs[next]?.tab.focus();
  }

  private select(index: number, fromUser: boolean): void {
    const chosen = Math.min(Math.max(index, 0), this.tabs.length - 1);
    this.tabs.forEach(({ tab, panel }, i) => {
      const on = i === chosen;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
    });
    if (this.selected !== chosen) this.selected = chosen;
    const panel = this.tabs[chosen]?.panel;
    if (fromUser && panel)
      this.emit<TabsChangeDetail>('lr-change', { index: chosen, id: panel.id });
  }
}
