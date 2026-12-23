// The landing page decoder (components/Decoder.astro). Everything it shows comes
// from @231ui/core; this file only draws it. Nothing typed is stored or sent.
import {
  createMoney,
  formatMoney,
  getCounty,
  parseMoney,
  parsePhone,
  toDecimalString,
} from '@231ui/core';
import type { CurrencyCode } from '@231ui/core';

const SAMPLE = '0770 123 456';
const ANNOUNCE_DELAY = 500;

function byData<T extends HTMLElement>(root: ParentNode, name: string): T | null {
  return root.querySelector<T>(`[data-${name}]`);
}

/** Keeps role="status" quiet while someone types: announce once they pause. */
function statusWriter(element: HTMLElement): (text: string, tone: '' | 'ok' | 'bad') => void {
  let timer = 0;
  return (text, tone) => {
    element.classList.toggle('site-decoder__status--ok', tone === 'ok');
    element.classList.toggle('site-decoder__status--bad', tone === 'bad');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (element.textContent?.trim() !== text) element.textContent = text;
    }, ANNOUNCE_DELAY);
  };
}

/** The 9 digits after +231, as far as they can be read from partial input. */
function nationalDigits(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00231')) digits = digits.slice(5);
  else if (digits.startsWith('231') && digits.length > 9) digits = digits.slice(3);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 9);
}

function fillSlots(container: HTMLElement, digits: string, count: number, popAt: number): void {
  const slots: HTMLElement[] = [];
  for (let index = 0; index < count; index += 1) {
    const slot = document.createElement('span');
    const digit = digits[index];
    slot.className = 'site-slot';
    if (digit) {
      slot.classList.add('site-slot--filled');
      if (index === popAt) slot.classList.add('site-slot--pop');
      slot.textContent = digit;
    }
    slots.push(slot);
  }
  container.replaceChildren(...slots);
}

function setupPhone(root: HTMLElement): { type: (text: string) => void; stop: () => void } | null {
  const input = root.querySelector<HTMLInputElement>('#decoder-phone-input');
  const readout = byData(root, 'decoder-readout');
  const lead = byData(root, 'decoder-lead');
  const rest = byData(root, 'decoder-rest');
  const leadBracket = byData(root, 'decoder-lead-bracket');
  const leadLabel = byData(root, 'decoder-lead-label');
  const e164 = byData(root, 'decoder-e164');
  const status = root.querySelector<HTMLElement>('#decoder-phone-status');
  if (!input || !readout || !lead || !rest || !leadBracket || !leadLabel || !e164 || !status) {
    return null;
  }
  const say = statusWriter(status);
  let previous = 0;

  const render = (): void => {
    const raw = input.value;
    const digits = nationalDigits(raw);
    const result = raw.trim() ? parsePhone(raw) : null;
    const valid = result?.ok === true;
    const complete = digits.length === 9;
    const error = result && !result.ok ? result.error : null;
    const invalid =
      error !== null &&
      (complete ||
        error.code === 'INVALID_CHARACTERS' ||
        error.code === 'NOT_LIBERIAN' ||
        error.code === 'TOO_LONG');
    const popAt = digits.length > previous ? digits.length - 1 : -1;
    previous = digits.length;

    readout.classList.toggle('site-readout--ok', valid);
    readout.classList.toggle('site-readout--bad', invalid);
    fillSlots(lead, digits.slice(0, 3), 3, popAt);
    fillSlots(rest, digits.slice(3), 6, popAt - 3);

    const blockWrong = invalid && complete;
    leadBracket.classList.toggle('site-readout__bracket--on', blockWrong);
    leadLabel.classList.toggle('site-readout__label--on', blockWrong);
    const title = document.createElement('b');
    const block = result?.ok ? result.value.block : null;
    if (block) {
      title.textContent = `LTA block ${block.leadingDigits}`;
      leadLabel.replaceChildren(title, `${block.usage}, active`);
    } else {
      title.textContent = 'No active block';
      leadLabel.replaceChildren(title, `starts ${digits.slice(0, 3)}`);
    }

    e164.textContent = `phone=${result?.ok ? result.value.e164 : '…'}`;
    if (!raw.trim()) say('Waiting for 9 digits', '');
    else if (result?.ok) say('Valid Liberian number', 'ok');
    else if (invalid && error) say(error.message, 'bad');
    else {
      const left = 9 - digits.length;
      say(`${left} digit${left === 1 ? '' : 's'} to go`, '');
    }
  };

  let timer = 0;
  const stop = (): void => {
    window.clearTimeout(timer);
    timer = 0;
  };
  const type = (text: string): void => {
    let index = 0;
    const step = (): void => {
      index += 1;
      input.value = text.slice(0, index);
      render();
      if (index < text.length) timer = window.setTimeout(step, text[index] === ' ' ? 40 : 95);
      else timer = 0;
    };
    input.value = '';
    render();
    timer = window.setTimeout(step, 600);
  };

  input.addEventListener('input', () => {
    stop();
    render();
  });
  input.addEventListener('focus', () => {
    if (timer) {
      stop();
      input.value = SAMPLE;
      render();
    }
  });
  input.value = SAMPLE;
  render();
  return { type, stop };
}

function setupMoney(root: HTMLElement): void {
  const input = root.querySelector<HTMLInputElement>('#decoder-money-input');
  const amount = byData(root, 'decoder-amount');
  const facts = byData(root, 'decoder-facts');
  const status = root.querySelector<HTMLElement>('#decoder-money-status');
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-currency]')];
  if (!input || !amount || !facts || !status) return;
  const say = statusWriter(status);
  let currency: CurrencyCode = 'LRD';

  const fact = (label: string, value: string): HTMLElement => {
    const item = document.createElement('span');
    const strong = document.createElement('b');
    item.className = 'site-decoder__fact';
    strong.textContent = value;
    item.append(`${label} `, strong);
    return item;
  };

  const render = (): void => {
    const raw = input.value.trim();
    amount.classList.remove('site-decoder__amount--bad');
    if (!raw) {
      amount.textContent = formatMoney(createMoney(0n, currency));
      facts.replaceChildren();
      say('Exact to the cent. Extra decimals are rejected, never rounded.', '');
      return;
    }
    const result = parseMoney(raw, currency);
    if (!result.ok) {
      amount.textContent = result.error.message;
      amount.classList.add('site-decoder__amount--bad');
      facts.replaceChildren(fact('code', result.error.code));
      say(result.error.message, 'bad');
      return;
    }
    const text = formatMoney(result.value);
    amount.textContent = text;
    facts.replaceChildren(
      fact('minor units', `${result.value.minor.toString()}n`),
      fact('stored as', `"${toDecimalString(result.value)}"`),
      fact('floats used', '0'),
    );
    say(`Parsed exactly: ${text}`, 'ok');
  };

  for (const button of buttons) {
    button.addEventListener('click', () => {
      currency = button.dataset['currency'] === 'USD' ? 'USD' : 'LRD';
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      render();
    });
  }
  input.addEventListener('input', render);
  render();
}

function setupCounty(root: HTMLElement): void {
  const input = root.querySelector<HTMLInputElement>('#decoder-county-input');
  const output = byData(root, 'decoder-county');
  const status = root.querySelector<HTMLElement>('#decoder-county-status');
  const items = [...root.querySelectorAll<HTMLElement>('.site-county')];
  if (!input || !output || !status) return;
  const say = statusWriter(status);

  input.addEventListener('input', () => {
    const query = input.value.trim().toLowerCase();
    const exact = query ? getCounty(query) : undefined;
    let matches = 0;
    for (const item of items) {
      const hit =
        !query ||
        (item.dataset['name'] ?? '').startsWith(query) ||
        exact?.code === item.dataset['code'];
      item.classList.toggle('site-county--dim', !hit);
      item.classList.toggle('site-county--match', Boolean(query) && hit);
      if (query && hit) matches += 1;
    }
    output.textContent = `county=${exact ? exact.code : '…'}`;
    if (!query) say('15 counties, by ISO 3166-2 code', '');
    else if (exact) say(`${exact.name} County, ${exact.code}`, 'ok');
    else if (matches) say(`${matches} match${matches === 1 ? '' : 'es'}`, '');
    else say('No county by that name', 'bad');
  });
}

function setupTabs(root: HTMLElement, onChange: () => void): void {
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const select = (tab: HTMLButtonElement): void => {
    for (const other of tabs) {
      const on = other === tab;
      other.setAttribute('aria-selected', String(on));
      other.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(other.getAttribute('aria-controls') ?? '');
      if (panel) panel.hidden = !on;
    }
    onChange();
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (event) => {
      const keys: Record<string, number> = {
        ArrowRight: 1,
        ArrowLeft: -1,
        Home: -index,
        End: tabs.length - 1 - index,
      };
      const step = keys[event.key];
      if (step === undefined) return;
      event.preventDefault();
      const next = tabs[(index + step + tabs.length) % tabs.length];
      if (next) {
        select(next);
        next.focus();
      }
    });
  });
}

const root = document.querySelector<HTMLElement>('[data-site-decoder]');
if (root) {
  for (const element of root.querySelectorAll<HTMLElement>('[data-site-js-only]')) {
    element.hidden = false;
  }
  for (const element of root.querySelectorAll<HTMLElement>('[data-site-no-js]')) {
    element.hidden = true;
  }
  const phone = setupPhone(root);
  setupMoney(root);
  setupCounty(root);
  setupTabs(root, () => phone?.stop());
  // The page's one orchestrated moment. Reduced motion keeps the finished sample.
  if (phone && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    phone.type(SAMPLE);
  }
}
