// Source-level checks for the documentation site (ADR-0010). Checks of the
// built output (inline scripts, links, axe) live in tests/docs (Playwright).
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { counties } from '@231ui/data';
import { highlightToHtml } from '../src/lib/highlight.mjs';
import { DOCS_NAV } from '../src/lib/nav';
import { REPO_PAGES, routeForRepoPath } from '../src/lib/routes.mjs';

const APP = fileURLToPath(new URL('..', import.meta.url));
const ROOT = join(APP, '..', '..');
const CONTENT = join(APP, 'src', 'content', 'docs');
const EXAMPLES = join(APP, 'src', 'examples');

function filesUnder(dir: string, extension: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return filesUnder(path, extension);
    return entry.name.endsWith(extension) ? [path] : [];
  });
}

const read = (path: string): string => readFileSync(path, 'utf8');

/** Names exported by a TypeScript entry point (`export { a, b }` and `export type { … }`). */
function exportedNames(source: string): string[] {
  const names: string[] = [];
  for (const match of source.matchAll(/export\s+(?:type\s+)?\{([^}]+)\}/g)) {
    for (const part of (match[1] ?? '').split(',')) {
      const name = part
        .trim()
        .split(/\s+as\s+/)
        .pop()
        ?.trim();
      if (name) names.push(name);
    }
  }
  for (const match of source.matchAll(/export\s+(?:function|const|class)\s+([A-Za-z0-9_]+)/g)) {
    if (match[1]) names.push(match[1]);
  }
  return names;
}

describe('API reference', () => {
  const reference = [...filesUnder(join(CONTENT, 'core'), '.mdx'), join(CONTENT, 'data.mdx')]
    .map(read)
    .join('\n');

  it.each(exportedNames(read(join(ROOT, 'packages/core/src/index.ts'))))(
    '@231ui/core export %s is documented',
    (name) => {
      expect(reference).toMatch(new RegExp(`(?:\`|^#+ )${name}\\b`, 'm'));
    },
  );

  it.each(exportedNames(read(join(ROOT, 'packages/web/src/classes.ts'))))(
    '@231ui/web export %s is documented',
    (name) => {
      expect(reference).toMatch(new RegExp(`(?:\`|^#+ )${name}\\b`, 'm'));
    },
  );
});

describe('component pages', () => {
  it('exist for every CSS component in the build list', () => {
    const build = read(join(ROOT, 'packages/css/build/build.mjs'));
    const list = /COMPONENTS = \[([^\]]+)\]/.exec(build)?.[1] ?? '';
    const components = [...list.matchAll(/'([a-z-]+)'/g)].map((m) => m[1] ?? '');
    expect(components.length).toBeGreaterThan(0);
    // `input` is documented with fields; `utilities` on the theming page.
    const PAGE: Record<string, string> = { input: 'components/field', utilities: 'theming' };
    for (const component of components) {
      const page = PAGE[component] ?? `components/${component}`;
      expect(() => read(join(CONTENT, `${page}.mdx`)), component).not.toThrow();
    }
  });

  it('exist for every custom element', () => {
    for (const page of [
      'phone-input',
      'county-select',
      'currency-input',
      'dialog',
      'dropdown',
      'tabs',
    ]) {
      expect(read(join(CONTENT, 'components', `${page}.mdx`))).toContain(`<lr-${page}>`);
    }
    expect(read(join(CONTENT, 'components', 'toast.mdx'))).toContain('<lr-toast-region>');
  });

  it('label every component experimental until a manual screen reader pass', () => {
    for (const file of filesUnder(join(CONTENT, 'components'), '.mdx')) {
      expect(read(file), file).toMatch(/^status: experimental$/m);
    }
  });

  it('mark framework guides tested only where a starter test exists', () => {
    const expected: Record<string, string> = {
      html: 'tested',
      react: 'tested',
      nextjs: 'tested',
      vue: 'untested',
      angular: 'untested',
      svelte: 'untested',
    };
    for (const [name, status] of Object.entries(expected)) {
      expect(read(join(CONTENT, 'frameworks', `${name}.mdx`)), name).toMatch(
        new RegExp(`^status: ${status}$`, 'm'),
      );
    }
  });
});

describe('CLI page', () => {
  const page = read(join(CONTENT, 'cli.mdx'));
  const cliSource = read(join(ROOT, 'packages', 'cli', 'src', 'cli.ts'));

  it('documents every command and option', () => {
    const block = /const OPTIONS = \{([\s\S]*?)\} as const;/.exec(cliSource)?.[1] ?? '';
    const options = [...block.matchAll(/^\s*'?([a-z-]+)'?:/gm)].map((match) => `--${match[1]}`);
    expect(options).toContain('--dry-run');
    expect(options.filter((option) => !page.includes(`\`${option}`))).toEqual([]);
    const allowed = /const ALLOWED[^=]*= \{([\s\S]*?)\};/.exec(cliSource)?.[1] ?? '';
    const commands = [...allowed.matchAll(/^\s*([a-z]+):/gm)].map((match) => match[1]);
    expect(commands).toEqual(expect.arrayContaining(['init', 'add', 'list', 'diff', 'update']));
    expect(commands.filter((command) => !page.includes(`\n## ${command}\n`))).toEqual([]);
  });

  it('lists every registry entry', () => {
    const { entries } = JSON.parse(
      read(join(ROOT, 'packages', 'cli', 'build', 'entries.json')),
    ) as {
      entries: { name: string }[];
    };
    expect(entries.filter((entry) => !page.includes(`| \`${entry.name}\``))).toEqual([]);
  });
});

describe('navigation', () => {
  const STATIC_PAGES = new Set(['/docs/components/']);
  const repoRoutes = new Set(
    (REPO_PAGES as readonly string[])
      .flatMap((pattern) => {
        if (!pattern.includes('*')) return [pattern];
        const dir = pattern.slice(0, pattern.lastIndexOf('/'));
        return readdirSync(join(ROOT, dir))
          .filter((name) => /^0\d{3}-.*\.md$/.test(name))
          .map((name) => `${dir}/${name}`);
      })
      .map((path) => routeForRepoPath(path) as string),
  );

  it.each(DOCS_NAV.flatMap((section) => section.items.map((item) => item.href)))(
    '%s has a page',
    (href) => {
      if (STATIC_PAGES.has(href) || repoRoutes.has(href)) return;
      const id = href.replace(/^\/docs\//, '').replace(/\/$/, '');
      expect(() => read(join(CONTENT, `${id}.mdx`))).not.toThrow();
    },
  );
});

describe('examples', () => {
  const files = [...filesUnder(EXAMPLES, '.html'), ...filesUnder(EXAMPLES, '.tsx')];

  it.each(files.filter((file) => file.endsWith('.html')))(
    '%s highlights to exactly its own text (what you see is what you copy)',
    async (file) => {
      const source = read(file);
      const html: string = await highlightToHtml(source, 'html');
      const text = html
        .replace(/<[^>]+>/g, '')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&');
      expect(text).toBe(source);
    },
  );

  it('use ids that are unique across all examples', () => {
    const seen = new Map<string, string>();
    for (const file of files.filter((f) => f.endsWith('.html'))) {
      for (const match of read(file).matchAll(/\bid="([^"]+)"/g)) {
        const id = match[1] ?? '';
        expect(seen.get(id), `${id} in ${file}`).toBeUndefined();
        seen.set(id, file);
      }
    }
  });

  it('list exactly the 15 counties with ISO codes, matching @231ui/data', () => {
    const expected = counties.map((c) => `<option value="${c.code}">${c.name}</option>`);
    const withCounties = files.filter((file) => read(file).includes('value="LR-'));
    expect(withCounties.length).toBeGreaterThan(0);
    for (const file of withCounties) {
      const options = [...read(file).matchAll(/<option value="LR-[A-Z]{2}">[^<]+<\/option>/g)].map(
        (m) => m[0],
      );
      expect(options, file).toEqual(expected);
    }
  });

  it('use illustrative phone numbers only', () => {
    for (const file of files) {
      for (const match of read(file).matchAll(/\b0?(\d{3})\s?(\d{3})\s?(\d{3})\b/g)) {
        expect(`${match[2]} ${match[3]}`, file).toBe('123 456');
      }
    }
  });
});

describe('site styles', () => {
  const css = read(join(APP, 'src/styles/site.css')).replace(/\/\*[\s\S]*?\*\//g, '');
  const tokens = JSON.parse(read(join(ROOT, 'packages/tokens/dist/tokens.json'))) as Record<
    'base' | 'light' | 'dark',
    Record<string, string>
  >;

  it('follow the distributed CSS rules (ADR-0003)', () => {
    expect(css).not.toMatch(/@layer|:where\(|:is\(|:has\(|&/);
  });

  it('use semantic colour tokens only, never palette tokens or literal colours', () => {
    expect(css).not.toMatch(/--lr-color-(?:blue|red|green|amber|neutral)-/);
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/);
    for (const match of css.matchAll(/var\((--lr-[a-z0-9-]+)/g)) {
      const name = (match[1] ?? '').slice('--lr-'.length);
      expect(name in tokens.base || name in tokens.light, match[1]).toBe(true);
    }
  });

  // WCAG 2.x relative luminance and contrast ratio.
  function luminance(hex: string): number {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrast(a: string, b: string): number {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
  }

  it('give syntax colours at least 4.5:1 on the code background in both themes', () => {
    const rules = [
      ...css.matchAll(/((?:\.tok-[a-z-]+,?\s*)+)\{\s*color:\s*var\(--lr-([a-z-]+)\)/g),
    ];
    expect(rules.length).toBeGreaterThan(4);
    for (const theme of ['light', 'dark'] as const) {
      const background = tokens[theme]['color-surface'] ?? '';
      for (const rule of rules) {
        const color = tokens[theme][rule[2] ?? ''] ?? '';
        expect(
          contrast(color, background),
          `${rule[1]?.trim()} in ${theme}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
