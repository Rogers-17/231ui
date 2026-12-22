// Playground (ADR-0010 D7): edit markup, preview it in a sandboxed iframe.
// The preview has an opaque origin (no allow-same-origin) and inherits this
// page's Content Security Policy, so typed scripts do not run. Code is kept in
// the URL fragment only; nothing is stored or sent.

interface Preset {
  id: string;
  source: string;
}

const root = document.querySelector<HTMLElement>('[data-playground]');
const code = root?.querySelector<HTMLTextAreaElement>('[data-playground-code]');
const frame = root?.querySelector<HTMLIFrameElement>('[data-playground-frame]');
const preset = root?.querySelector<HTMLSelectElement>('[data-playground-preset]');

function announce(message: string): void {
  const status = document.getElementById('site-status');
  if (status) status.textContent = message;
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function documentFor(markup: string, assets: string): string {
  const theme = document.documentElement.getAttribute('data-lr-theme') ?? 'auto';
  return [
    '<!doctype html>',
    `<html lang="en" data-lr-theme="${escapeAttribute(theme)}">`,
    '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">',
    `<link rel="stylesheet" href="${assets}/231ui.min.css">`,
    `<link rel="stylesheet" href="${assets}/base.min.css">`,
    `<script defer src="${assets}/231ui.global.min.js"></script>`,
    '<script defer src="/playground-preview.js"></script>',
    '</head><body class="lr-playground"><main>',
    markup,
    '</main></body></html>',
  ].join('\n');
}

function readFragment(): string | null {
  const match = /^#code=(.*)$/.exec(window.location.hash);
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

async function start(): Promise<void> {
  if (!root || !code || !frame || !preset) return;
  const assets = root.dataset.assets ?? '';
  const response = await fetch('/playground/presets.json');
  const presets = (await response.json()) as Preset[];
  const sourceOf = (id: string): string => presets.find((entry) => entry.id === id)?.source ?? '';

  let timer: number | undefined;
  const update = (): void => {
    frame.srcdoc = documentFor(code.value, assets);
  };
  const schedule = (): void => {
    window.clearTimeout(timer);
    timer = window.setTimeout(update, 300);
  };

  const shared = readFragment();
  if (shared !== null) {
    code.value = shared;
  } else {
    preset.value = presets.some((entry) => entry.id === 'currency-input/select')
      ? 'currency-input/select'
      : (presets[0]?.id ?? '');
    code.value = sourceOf(preset.value);
  }
  root.hidden = false;
  for (const note of document.querySelectorAll<HTMLElement>('[data-site-no-js]'))
    note.hidden = true;
  update();

  code.addEventListener('input', schedule);
  preset.addEventListener('change', () => {
    code.value = sourceOf(preset.value);
    update();
  });
  root.querySelector('[data-playground-reset]')?.addEventListener('click', () => {
    code.value = sourceOf(preset.value);
    update();
    announce('Code reset to the example.');
  });

  const copy = (text: string, message: string): void => {
    if (!navigator.clipboard) {
      announce('Copying is not available in this browser.');
      return;
    }
    navigator.clipboard.writeText(text).then(
      () => announce(message),
      () => announce('Copy failed.'),
    );
  };
  root.querySelector('[data-playground-copy]')?.addEventListener('click', () => {
    copy(code.value, 'Code copied to clipboard.');
  });
  root.querySelector('[data-playground-share]')?.addEventListener('click', () => {
    const url = `${window.location.origin}${window.location.pathname}#code=${encodeURIComponent(code.value)}`;
    copy(url, 'Share link copied to clipboard.');
  });

  // Follow the site theme.
  new MutationObserver(update).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-lr-theme'],
  });

  window.addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow) return;
    const data = event.data as { type?: string; entries?: [string, string][] };
    if (data.type !== '231ui-playground-submit' || !Array.isArray(data.entries)) return;
    const summary = data.entries
      .map(([name, value]) => `${name} = ${value === '' ? '(empty)' : value}`)
      .join(', ');
    announce(`Form submitted. The server would receive: ${summary || 'no fields'}.`);
    const output = root.querySelector<HTMLOutputElement>('[data-playground-output]');
    if (output) {
      output.textContent = `The server would receive: ${summary || 'no fields'}`;
      output.hidden = false;
    }
  });
}

void start().catch(() => {
  announce('The playground could not start.');
});

export {};
