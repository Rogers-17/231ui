// Site behaviour (ADR-0010): theme icons, menu, copy buttons, the search
// dialog and its shortcuts, and the output of example forms. No dependencies; everything is an
// enhancement of HTML that already works.

import { loadSearch, setupSearchPanel } from './search-ui';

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

type Theme = 'dark' | 'light' | 'auto';

function toTheme(value: string | null): Theme {
  return value === 'light' || value === 'auto' ? value : 'dark';
}

function setupTheme(): void {
  // Two radio groups: one in the header bar (wide screens), one in the menu
  // sheet (narrow screens). They always show the same choice.
  const groups = [...document.querySelectorAll<HTMLElement>('[data-site-theme]')];
  const radios = groups.flatMap((group) => [
    ...group.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
  ]);
  if (radios.length === 0) return;
  const show = (theme: Theme): void => {
    for (const radio of radios) radio.checked = radio.value === theme;
  };
  show(toTheme(document.documentElement.getAttribute('data-lr-theme')));
  for (const group of groups) group.hidden = false;
  for (const radio of radios) {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      const theme = toTheme(radio.value);
      show(theme);
      document.documentElement.setAttribute('data-lr-theme', theme);
      try {
        // Dark is the site default, so it is not stored.
        if (theme === 'dark') localStorage.removeItem(THEME_KEY);
        else localStorage.setItem(THEME_KEY, theme);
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

/**
 * The search dialog. Opens from [data-site-search-open] links, "/" and
 * Ctrl/Cmd+K. Without <dialog> support the links keep going to /search/.
 */
function setupSearch(): void {
  for (const panel of document.querySelectorAll<HTMLElement>('[data-site-search]')) {
    setupSearchPanel(panel);
  }
  const dialog = document.querySelector<HTMLDialogElement>('[data-site-search-dialog]');
  const canOpen = Boolean(dialog && typeof dialog.showModal === 'function');
  const pageInput = document.querySelector<HTMLInputElement>(
    '[data-site-search="page"] [data-site-search-input]',
  );
  let opener: HTMLElement | null = null;

  const open = (): void => {
    if (!dialog || dialog.open) return;
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const menu = document.querySelector<HTMLDetailsElement>('[data-site-menu]');
    if (menu) menu.open = false;
    void loadSearch().catch(() => undefined);
    document.documentElement.classList.add('site-scroll-lock');
    dialog.showModal();
    dialog.querySelector<HTMLInputElement>('[data-site-search-input]')?.select();
  };

  if (dialog && canOpen) {
    for (const trigger of document.querySelectorAll<HTMLElement>('[data-site-search-open]')) {
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        open();
      });
      // Warm the index while the pointer or focus is on the button.
      const warm = (): void => void loadSearch().catch(() => undefined);
      trigger.addEventListener('pointerenter', warm, { once: true });
      trigger.addEventListener('focus', warm, { once: true });
    }
    dialog.querySelector('[data-site-search-close]')?.addEventListener('click', () => {
      dialog.close();
    });
    // A click on the backdrop lands on the <dialog> itself (its content fills it).
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('site-scroll-lock');
      opener?.focus();
      opener = null;
    });
  }

  document.addEventListener('keydown', (event) => {
    const slash = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey;
    const commandK = event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey);
    if (!commandK && (!slash || isTyping(event.target))) return;
    if (dialog?.open) return;
    event.preventDefault();
    if (pageInput) pageInput.focus();
    else if (canOpen) open();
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
setupSearch();
setupExampleForms();

export {};
