import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
// @ts-expect-error: plain ESM build helper without type declarations
import { buildCss, loadSources } from '../../tokens/build/lib.mjs';

const componentsDir = fileURLToPath(new URL('../src/components/', import.meta.url));
const files = readdirSync(componentsDir).filter((f) => f.endsWith('.css'));
const sources = [
  ...files.map((f) => ({ name: f, css: readFileSync(componentsDir + f, 'utf8') })),
  { name: 'base.css', css: readFileSync(new URL('../src/base.css', import.meta.url), 'utf8') },
];

const tokensCss: string = buildCss(
  loadSources(fileURLToPath(new URL('../../tokens/src', import.meta.url))),
  '',
);
const definedVars = new Set([...tokensCss.matchAll(/(--lr-[a-z0-9-]+):/g)].map((m) => m[1]));

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

describe('component stylesheets', () => {
  it('are all included in the bundle build list', () => {
    // Read the build script as text: importing it would run the build.
    const buildScript = readFileSync(new URL('../build/build.mjs', import.meta.url), 'utf8');
    const list = /COMPONENTS = \[([^\]]+)\]/.exec(buildScript)?.[1] ?? '';
    const listed = [...list.matchAll(/'([a-z-]+)'/g)].map((m) => `${m[1]}.css`);
    expect([...listed].sort()).toEqual([...files].sort());
  });

  it.each(sources)('$name only references defined tokens', ({ css }) => {
    const used = [...stripComments(css).matchAll(/var\((--lr-[a-z0-9-]+)/g)].map((m) => m[1]);
    for (const name of used) expect(definedVars.has(name), `${name} is not a token`).toBe(true);
  });

  it.each(sources.filter((s) => s.name !== 'base.css'))(
    '$name scopes every selector to an lr- class',
    ({ css }) => {
      // Drop @media/@supports preludes, keeping their blocks.
      const rules = stripComments(css).replace(/@[^{]+\{/g, '{');
      const selectors = [...rules.matchAll(/([^{};]+)\{/g)]
        .map((m) => (m[1] ?? '').trim())
        .filter((s) => s && !/^(from|to|\d+%)$/.test(s));
      for (const group of selectors) {
        for (const selector of group.split(',')) {
          expect(selector, `global selector "${selector.trim()}"`).toMatch(/\.lr-/);
        }
      }
    },
  );

  it('does not use features outside the browser baseline (cascade layers, :where, :has, nesting)', () => {
    for (const { name, css } of sources) {
      const code = stripComments(css);
      expect(code, name).not.toMatch(/@layer|:where\(|:is\(|:has\(|&/);
    }
  });
});

/** Plain rules as [selector, declarations], with @media/@supports preludes removed. */
function rulesOf(css: string): Array<[string, string]> {
  const flat = stripComments(css)
    .replace(/@keyframes[^{]+\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, '')
    .replace(/@[^{]+\{/g, '');
  return [...flat.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map((m) => [(m[1] ?? '').trim(), m[2] ?? '']);
}

describe('the hidden attribute', () => {
  // Any author `display` value beats the browser's [hidden] { display: none },
  // so every block or element class that sets one must restore it (AGENTS §12).
  // Modifiers (--) are covered by their base class's rule, which is more specific.
  it.each(sources.filter((s) => s.name !== 'base.css'))(
    '$name keeps [hidden] working',
    ({ css }) => {
      const rules = rulesOf(css);
      const restored = new Set<string>();
      for (const [selector, body] of rules) {
        if (!/display:\s*none/.test(body)) continue;
        for (const part of selector.split(',')) {
          const match = /^(\.lr-[a-z0-9_-]+)\[hidden\]$/.exec(part.trim());
          if (match?.[1]) restored.add(match[1]);
        }
      }
      for (const [selector, body] of rules) {
        if (!/display:\s*(?!none)[a-z-]+/.test(body)) continue;
        for (const part of selector.split(',')) {
          const name = part.trim();
          if (!/^\.lr-[a-z0-9_-]+$/.test(name) || name.includes('--')) continue;
          expect(restored.has(name), `${name} sets display but has no ${name}[hidden] rule`).toBe(
            true,
          );
        }
      }
    },
  );
});

describe('textarea', () => {
  it('grows vertically only and keeps the control height and 16 px text', () => {
    const input = rulesOf(readFileSync(componentsDir + 'input.css', 'utf8'));
    const textarea = input.find(([selector]) => selector === '.lr-textarea')?.[1] ?? '';
    expect(textarea).toMatch(/resize:\s*vertical/);
    const shared =
      input.find(
        ([selector]) => selector.includes('.lr-textarea') && selector.includes('.lr-input'),
      )?.[1] ?? '';
    expect(shared).toMatch(/font-size:\s*var\(--lr-font-size-md\)/);
    expect(shared).toMatch(/min-height:\s*var\(--lr-control-height-md\)/);
  });
});

describe('examples', () => {
  it('list exactly the 15 counties with ISO codes, matching @231ui/data', async () => {
    const { counties } = await import('../../data/src/index.js');
    const expected = counties.map((c) => `<option value="${c.code}">${c.name}</option>`);
    for (const example of ['html', 'vanilla-js', 'web-components']) {
      const html = readFileSync(
        new URL(`../../../examples/${example}/index.html`, import.meta.url),
        'utf8',
      );
      const options = [...html.matchAll(/<option value="LR-[A-Z]{2}">[^<]+<\/option>/g)].map(
        (m) => m[0],
      );
      expect(options, example).toEqual(expected);
    }
  });
});
