import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';

export const DIST = fileURLToPath(new URL('../../apps/docs/dist/', import.meta.url));
export const EXAMPLES = fileURLToPath(new URL('../../apps/docs/src/examples/', import.meta.url));

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'pagefind' ? [] : htmlFiles(path);
    return name.endsWith('.html') ? [path] : [];
  });
}

/** Every built page as a URL path, e.g. "/docs/components/phone-input/". */
export const PAGES: readonly string[] = htmlFiles(DIST)
  .map((file) => `/${relative(DIST, file).split(sep).join('/')}`.replace(/index\.html$/, ''))
  .sort();

/** Pages with live examples, from the built HTML. */
export const EXAMPLE_PAGES: readonly string[] = PAGES.filter((path) =>
  readFileSync(join(DIST, path.endsWith('/') ? `${path}index.html` : path), 'utf8').includes(
    'data-example=',
  ),
);

export const THEMES = ['light', 'dark'] as const;

/** Sets the docs theme preference before any page script runs (like a returning visitor). */
export async function useTheme(page: Page, theme: (typeof THEMES)[number]): Promise<void> {
  await page.addInitScript((value) => {
    try {
      window.localStorage.setItem('231ui-docs-theme', value);
    } catch {
      // Sandboxed frames (the playground preview) have no storage.
    }
  }, theme);
}

/** Resolves once the 231UI elements are defined on pages that load them. */
export async function waitForElements(page: Page): Promise<void> {
  await page.waitForFunction(() => Boolean(customElements.get('lr-phone-input')));
}
