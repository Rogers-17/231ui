// Site behaviour (ADR-0010): theme select, menu, copy buttons, the "/" search
// shortcut and the output of example forms. No dependencies; everything is an
// enhancement of HTML that already works.

const THEME_KEY = '231ui-docs-theme';

function announce(message: string): void {
  const status = document.getElementById('site-status');
  if (!status) return;
  status.textContent = '';
  // A separate task makes screen readers announce repeated messages.
  window.setTimeout(() => {
    status.textContent = message;
  }, 50);
}

function setupTheme(): void {
  // One select sits in the header bar (wide screens), one in the menu sheet
  // (narrow screens); they share the same value.
  const wrappers = [...document.querySelectorAll<HTMLElement>('[data-site-theme]')];
  const selects = wrappers.flatMap((wrapper) => {
    const select = wrapper.querySelector('select');
    return select ? [select] : [];
  });
  if (selects.length === 0) return;
  const current = document.documentElement.getAttribute('data-lr-theme');
  const initial = current === 'light' || current === 'auto' ? current : 'dark';
  for (const wrapper of wrappers) wrapper.hidden = false;
  for (const select of selects) {
    select.value = initial;
    select.addEventListener('change', () => {
      const value = select.value === 'light' || select.value === 'auto' ? select.value : 'dark';
      for (const other of selects) other.value = value;
      document.documentElement.setAttribute('data-lr-theme', value);
      try {
        // Dark is the site default, so it is not stored.
        if (value === 'dark') localStorage.removeItem(THEME_KEY);
        else localStorage.setItem(THEME_KEY, value);
      } catch {
        // Storage blocked: the choice lasts for this page only.
      }
    });
  }
}

/** The menu is a native <details>; this adds Escape and click-outside to close it. */
function setupMenu(): void {
  const menu = document.querySelector<HTMLDetailsElement>('[data-site-menu]');
  if (!menu) return;
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !menu.open) return;
    menu.open = false;
    menu.querySelector('summary')?.focus();
  });
  document.addEventListener('click', (event) => {
    if (menu.open && event.target instanceof Node && !menu.contains(event.target)) {
      menu.open = false;
    }
  });
}

function setupCopy(): void {
  if (!navigator.clipboard || !window.isSecureContext) return;
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) {
    button.hidden = false;
    button.addEventListener('click', () => {
      const code = button.closest('[data-code]')?.querySelector('code');
      if (!code) return;
      navigator.clipboard.writeText(code.textContent ?? '').then(
        () => {
          button.textContent = 'Copied';
          announce('Copied to clipboard');
          window.setTimeout(() => {
            button.textContent = 'Copy';
          }, 2000);
        },
        () => announce('Copy failed. Select the code and copy it manually.'),
      );
    });
  }
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || /^(?:INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
}

function setupSearchShortcut(): void {
  document.addEventListener('keydown', (event) => {
    if (
      event.key !== '/' ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      isTyping(event.target)
    )
      return;
    const field = document.querySelector<HTMLInputElement>('[data-site-search-input]');
    event.preventDefault();
    if (field) field.focus();
    else window.location.href = '/search/';
  });
}

/** Example forms: show what the server would receive instead of navigating away. */
function setupExampleForms(): void {
  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const preview = form.closest('[data-site-preview]');
    const output = preview?.parentElement?.querySelector<HTMLOutputElement>('[data-site-output]');
    if (!output) return;
    event.preventDefault();
    const title = document.createElement('p');
    title.className = 'site-example__output-title';
    title.textContent = 'The server would receive:';
    const list = document.createElement('dl');
    list.className = 'site-example__output-list';
    new FormData(form).forEach((value, name) => {
      const term = document.createElement('dt');
      term.textContent = name;
      const detail = document.createElement('dd');
      detail.textContent =
        typeof value === 'string' ? (value === '' ? '(empty)' : value) : value.name;
      list.append(term, detail);
    });
    output.textContent = '';
    output.append(title, list);
    output.hidden = false;
    announce('Form submitted. The submitted values are shown below the example.');
  });
}

setupTheme();
setupMenu();
setupCopy();
setupSearchShortcut();
setupExampleForms();

export {};
