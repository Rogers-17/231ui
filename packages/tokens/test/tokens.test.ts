import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
// @ts-expect-error: plain ESM build helper without type declarations
import { THEMES, buildCss, flatten, loadSources, resolve } from '../build/lib.mjs';

type TokenMap = Map<string, { value: unknown }>;
interface Sources {
  base: TokenMap;
  themes: Record<'light' | 'dark', TokenMap>;
}

const sources: Sources = loadSources(fileURLToPath(new URL('../src', import.meta.url)));

function hexToRgb(hex: string): [number, number, number] {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match?.[1]) throw new Error(`Expected #RRGGBB colour, got ${hex}`);
  const n = Number.parseInt(match[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// WCAG 2.2 relative luminance and contrast ratio.
function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT = 4.5; // WCAG 1.4.3 normal text
const NON_TEXT = 3; // WCAG 1.4.11 UI component boundaries and focus indicators

// [foreground, background, minimum ratio]
const PAIRS: [string, string, number][] = [
  ['fg', 'bg', 7],
  ['fg', 'bg-subtle', 7],
  ['fg', 'surface', 7],
  ['fg', 'bg-muted', TEXT],
  ['fg-muted', 'bg', TEXT],
  ['fg-muted', 'bg-subtle', TEXT],
  ['fg-muted', 'surface', TEXT],
  ['on-primary', 'primary', TEXT],
  ['on-primary', 'primary-hover', TEXT],
  ['on-primary', 'primary-active', TEXT],
  ['primary', 'bg', TEXT],
  ['primary', 'surface', TEXT],
  ['on-accent', 'accent', TEXT],
  ['accent', 'bg', TEXT],
  ['on-danger', 'danger', TEXT],
  ['on-danger', 'danger-hover', TEXT],
  ['danger', 'surface', TEXT],
  ['danger', 'danger-bg', TEXT],
  ['success', 'surface', TEXT],
  ['success', 'success-bg', TEXT],
  ['warning', 'surface', TEXT],
  ['warning', 'warning-bg', TEXT],
  ['info', 'surface', TEXT],
  ['info', 'info-bg', TEXT],
  ['fg', 'danger-bg', TEXT],
  ['fg', 'success-bg', TEXT],
  ['fg', 'warning-bg', TEXT],
  ['fg', 'info-bg', TEXT],
  // Milestone 5: neutral badge, sidebar current link, striped table rows.
  ['fg', 'bg-muted', TEXT],
  ['fg', 'bg-subtle', TEXT],
  ['primary', 'bg-subtle', TEXT],
  ['fg-muted', 'bg-muted', TEXT],
  ['border-strong', 'bg', NON_TEXT],
  ['border-strong', 'surface', NON_TEXT],
  ['danger', 'bg', NON_TEXT],
  ['focus', 'bg', NON_TEXT],
  ['focus', 'surface', NON_TEXT],
];

describe.each(THEMES as readonly ('light' | 'dark')[])(
  '%s theme contrast (WCAG 2.2 AA)',
  (theme) => {
    const scopes = [sources.themes[theme], sources.base];
    const color = (name: string): string => resolve(`{color.${name}}`, scopes) as string;

    it.each(PAIRS)('%s on %s ≥ %s:1', (fg, bg, min) => {
      const ratio = contrast(color(fg), color(bg));
      expect(
        ratio,
        `${fg} ${color(fg)} on ${bg} ${color(bg)} = ${ratio.toFixed(2)}:1`,
      ).toBeGreaterThanOrEqual(min);
    });
  },
);

describe('token pipeline', () => {
  it('resolves every reference in both themes', () => {
    for (const theme of THEMES as readonly ('light' | 'dark')[]) {
      for (const token of sources.themes[theme].values()) {
        expect(resolve(token.value, [sources.themes[theme], sources.base])).toMatch(
          /^#[0-9A-F]{6}$/,
        );
      }
    }
  });

  it('rejects unknown and circular references', () => {
    const scope = flatten({
      a: { $value: '{b}' },
      b: { $value: '{a}' },
      c: { $value: '{missing}' },
    });
    expect(() => resolve('{a}', [scope])).toThrow(/Circular/);
    expect(() => resolve('{c}', [scope])).toThrow(/Unknown/);
  });

  it('rejects invalid token names', () => {
    expect(() => flatten({ Bad_Name: { $value: 1 } })).toThrow(/Invalid token name/);
  });

  it('generates CSS with live var() references and every theme selector', () => {
    const css: string = buildCss(sources, '/* test */');
    expect(css).toContain('--lr-color-primary: var(--lr-color-gray-950);');
    expect(css).toContain('--lr-space-4: 1rem;');
    expect(css).toContain('[data-lr-theme="dark"]');
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toMatch(/--lr-font-family-sans: system-ui, -apple-system, "Segoe UI"/);
    // Automatic dark mode is opt-in: :root alone must never switch theme.
    expect(css).not.toMatch(/prefers-color-scheme: dark\)\s*{\s*:root/);
  });
});
