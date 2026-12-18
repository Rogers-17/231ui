import { getCounties, isCountyCode, parseCountyCode, type County } from '@231ui/core';
import { setDefaultAttribute } from './internal/attributes.js';
import { LrFormElement } from './internal/base-element.js';
import { ensureId } from './internal/ids.js';
import { COUNTY_MESSAGES } from './messages/en.js';

export const COUNTY_SELECT_TAG = 'lr-county-select';

/**
 * `<lr-county-select>`: a select of Liberia's 15 counties that submits ISO
 * 3166-2 codes (`LR-MO`).
 *
 * - Enhance mode: wraps the author's `<select>`. If it has no county options,
 *   they are added (server-rendered options are better: they work without JS).
 * - Render mode: with no child `<select>`, renders a labelled select using the
 *   `label`, `name` and `placeholder` attributes.
 */
export class LrCountySelect extends LrFormElement<HTMLSelectElement> {
  protected readonly defaultMessages = COUNTY_MESSAGES;
  private parsed: County | null = null;

  /** The selected county when valid, otherwise `null`. Store `county.code`. */
  get county(): County | null {
    return this.parsed;
  }

  protected findControl(): HTMLSelectElement | null {
    return this.querySelector('select');
  }

  protected expectedMarkup(): string {
    return 'a child <select>, or no children (render mode)';
  }

  protected override createControl(): HTMLSelectElement {
    const select = document.createElement('select');
    select.className = 'lr-select';
    ensureId(select, this.localName);
    const name = this.getAttribute('name');
    if (name) select.name = name;
    select.setAttribute('autocomplete', 'address-level1');

    const label = document.createElement('label');
    label.className = 'lr-label';
    label.htmlFor = select.id;
    label.textContent = this.getAttribute('label') || 'County';

    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = this.getAttribute('placeholder') || 'Select a county';
    select.appendChild(placeholder);
    appendCountyOptions(select);

    this.appendChild(label);
    this.appendChild(select);
    return select;
  }

  protected override prepareControl(select: HTMLSelectElement): void {
    setDefaultAttribute(select, 'autocomplete', 'address-level1');
    const hasCounties = Array.from(select.options).some((option) => isCountyCode(option.value));
    if (!hasCounties) appendCountyOptions(select);
  }

  protected parseValue(value: string): string | null {
    this.parsed = null;
    if (value === '') return this.emptyCode();
    const result = parseCountyCode(value);
    if (!result.ok) return result.error.code;
    this.parsed = result.value;
    return null;
  }
}

function appendCountyOptions(select: HTMLSelectElement): void {
  for (const county of getCounties()) {
    const option = document.createElement('option');
    option.value = county.code;
    option.textContent = county.name;
    select.appendChild(option);
  }
}
