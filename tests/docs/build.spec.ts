import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { DIST, PAGES } from './site';

// Checks of the built files (no browser needed). Chromium project only.
const fileFor = (path: string): string =>
  join(DIST, path.endsWith('/') ? `${path}index.html` : path);
const html = new Map(PAGES.map((path) => [path, readFileSync(fileFor(path), 'utf8')]));

test.describe('built site', () => {
  test('has the pages of the information architecture', () => {
    for (const path of [
      '/',
      '/docs/getting-started/',
      '/docs/installation/',
      '/docs/frameworks/html/',
      '/docs/frameworks/react/',
      '/docs/frameworks/nextjs/',
      '/docs/frameworks/vue/',
      '/docs/frameworks/angular/',
      '/docs/frameworks/svelte/',
      '/docs/components/',
      '/docs/components/phone-input/',
      '/docs/components/county-select/',
      '/docs/components/currency-input/',
      '/docs/components/button/',
      '/docs/components/field/',
      '/docs/components/select/',
      '/docs/components/input-group/',
      '/docs/core/phone/',
      '/docs/core/counties/',
      '/docs/core/money/',
      '/docs/data/',
      '/docs/theming/',
      '/docs/accessibility/',
      '/docs/guides/client-integration/',
      '/docs/decisions/',
      '/roadmap/',
      '/changelog/',
      '/contributing/',
      '/playground/',
      '/search/',
      '/404.html',
    ]) {
      expect(PAGES, path).toContain(path);
    }
  });

  test('contains no inline scripts, inline styles or style attributes (strict CSP)', () => {
    for (const [path, original] of html) {
      // Attribute values may contain text such as "<script>" (a meta description); ignore them.
      const source = original.replace(/="[^"]*"/g, '=""');
      for (const match of source.matchAll(/<script\b([^>]*)>/g)) {
        expect(match[1], `${path}: inline script`).toMatch(/\bsrc=/);
      }
      expect(source, `${path}: <style>`).not.toMatch(/<style\b/);
      expect(source, `${path}: style attribute`).not.toMatch(/\sstyle=/);
      expect(source, `${path}: event handler attribute`).not.toMatch(/\son[a-z]+="/);
    }
  });

  test('ships a strict Content Security Policy in the Vercel config', () => {
    interface HeaderRule {
      source: string;
      headers: { key: string; value: string }[];
    }
    const config = JSON.parse(readFileSync(join(DIST, '..', 'vercel.json'), 'utf8')) as {
      outputDirectory: string;
      trailingSlash: boolean;
      headers: HeaderRule[];
    };
    const valueOf = (source: string, key: string): string =>
      config.headers.find((rule) => rule.source === source)?.headers.find((h) => h.key === key)
        ?.value ?? '';

    // The config lives beside the app, not in the deployed output.
    expect(existsSync(join(DIST, '_headers'))).toBe(false);
    expect(existsSync(join(DIST, 'vercel.json'))).toBe(false);
    expect(config.outputDirectory).toBe('dist');
    expect(config.trailingSlash, "matches Astro's trailingSlash: 'always'").toBe(true);
    const csp = valueOf('/(.*)', 'Content-Security-Policy');
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).not.toMatch(/'unsafe-eval'/);
    for (const source of ['/_astro/(.*)', '/assets/231ui/(.*)'])
      expect(valueOf(source, 'Cache-Control'), source).toBe('public, max-age=31536000, immutable');
  });

  test('gives every page one h1, a title, a description and a canonical URL', () => {
    const titles = new Set<string>();
    for (const [path, source] of html) {
      expect(source.match(/<h1\b/g)?.length, `${path}: h1 count`).toBe(1);
      const title = /<title>([^<]+)<\/title>/.exec(source)?.[1] ?? '';
      expect(title, path).toMatch(/231UI/);
      if (path !== '/404.html') {
        expect(titles.has(title), `${path}: duplicate title ${title}`).toBe(false);
        titles.add(title);
      }
      expect(source, path).toMatch(/<meta name="description" content="[^"]{20,}"/);
      expect(source, path).toMatch(/<link rel="canonical" href="[^"]+"/);
      expect(source, path).toMatch(/<html lang="en"/);
    }
  });

  test('marks local builds noindex', () => {
    test.skip(Boolean(process.env.DOCS_SITE_URL), 'public build');
    expect(readFileSync(join(DIST, 'robots.txt'), 'utf8')).toContain('Disallow: /');
    for (const [path, source] of html) {
      expect(source, path).toContain('<meta name="robots" content="noindex">');
    }
  });

  test('has no broken internal links or fragments', () => {
    const external = new Set<string>();
    for (const [path, source] of html) {
      for (const match of source.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
        const url = (match[1] ?? '').replace(/&amp;/g, '&');
        if (/^(?:https?:)?\/\//.test(url)) {
          if (!/^https?:\/\/localhost:4321\//.test(url)) external.add(url);
          continue;
        }
        if (url.startsWith('mailto:')) continue;
        const [target = '', fragment] = url.startsWith('#') ? [path, url.slice(1)] : url.split('#');
        if (!target.startsWith('/')) throw new Error(`${path}: relative link ${url}`);
        const file = fileFor(target.split('?')[0] ?? '');
        expect(existsSync(file), `${path} → ${url}`).toBe(true);
        if (fragment && file.endsWith('.html')) {
          const targetHtml = readFileSync(file, 'utf8');
          expect(
            targetHtml.includes(`id="${decodeURIComponent(fragment)}"`),
            `${path} → ${url}`,
          ).toBe(true);
        }
      }
    }
    // External links are listed for review, never fetched.
    test
      .info()
      .annotations.push({ type: 'external links', description: [...external].sort().join('\n') });
  });

  test('states its page weight in every footer', () => {
    for (const [path, source] of html) {
      expect(source, path).toMatch(/data-page-weight>\d+\.\d KB</);
    }
  });
});
