// The registry must list every CSS component and element (ADR-0013). Checked
// here against the sources; build/registry.mjs checks the built output too.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface SourceEntry {
  name: string;
  kind: string;
  requires: string[];
  css: string[];
  module?: string;
  changes: { version: string; note: string }[];
}

const { entries } = JSON.parse(
  readFileSync(new URL('../build/entries.json', import.meta.url), 'utf8'),
) as {
  entries: SourceEntry[];
};

describe('registry entries', () => {
  it('cover every CSS component in the build list', () => {
    const buildScript = readFileSync(new URL('../../css/build/build.mjs', import.meta.url), 'utf8');
    const list = /COMPONENTS = \[([^\]]+)\]/.exec(buildScript)?.[1] ?? '';
    const components = [...list.matchAll(/'([a-z-]+)'/g)].map((match) => match[1]);
    expect(components.length).toBeGreaterThan(10);
    const covered = new Set(entries.flatMap((entry) => entry.css));
    expect(components.filter((name) => !covered.has(`components/${name}.css`))).toEqual([]);
  });

  it('cover every element entry point', () => {
    const defines = readdirSync(new URL('../../web/src/define/', import.meta.url))
      .filter((name) => name.endsWith('.ts'))
      .map((name) => name.slice(0, -3));
    const modules = new Set(entries.map((entry) => entry.module));
    expect(defines.filter((name) => !modules.has(name))).toEqual([]);
  });

  it('have unique names and known requirements', () => {
    const names = entries.map((entry) => entry.name);
    expect(new Set(names).size).toBe(names.length);
    const unknown = entries.flatMap((entry) =>
      entry.requires.filter((name) => !names.includes(name)),
    );
    expect(unknown).toEqual([]);
    expect(names).toContain('tokens');
  });

  it('each have a list of upgrade notes', () => {
    expect(entries.filter((entry) => !Array.isArray(entry.changes))).toEqual([]);
  });

  it('give elements a module and CSS entries none', () => {
    for (const entry of entries) {
      expect(entry.kind === 'element').toBe(typeof entry.module === 'string');
    }
  });
});
