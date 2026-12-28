import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { CliError } from '../src/errors.js';
import { loadRegistry, resolveEntries, type Registry } from '../src/registry.js';
import { at, fixtureManifest, tempDir, writeRegistry } from './fixture.js';

const cardFile = (registry: Registry): Registry['manifest']['entries'][number]['files'][number] =>
  at(
    at(
      registry.manifest.entries.filter((entry) => entry.name === 'card'),
      0,
    ).files,
    0,
  );

const names = (list: readonly { name: string }[]): string[] => list.map((entry) => entry.name);

describe('resolveEntries', () => {
  const manifest = fixtureManifest();

  it('puts tokens and requirements first, each once', () => {
    expect(names(resolveEntries(manifest, ['dialog']))).toEqual(['tokens', 'button', 'dialog']);
    expect(names(resolveEntries(manifest, ['card', 'dialog', 'button']))).toEqual([
      'tokens',
      'card',
      'button',
      'dialog',
    ]);
  });

  it('names every unknown component', () => {
    expect(() => resolveEntries(manifest, ['card', 'carousel', 'map'])).toThrow(
      'unknown components: carousel, map',
    );
  });

  it('reports a cycle instead of looping', () => {
    const cyclic = {
      ...manifest,
      entries: manifest.entries.map((entry) =>
        entry.name === 'button' ? { ...entry, requires: ['dialog'] } : entry,
      ),
    };
    expect(() => resolveEntries(cyclic, ['dialog'])).toThrow(/cycle: dialog → button → dialog/);
  });
});

describe('loadRegistry', () => {
  let dir: ReturnType<typeof tempDir> | undefined;
  afterEach(() => dir?.remove());

  it('loads a valid registry and reads files', () => {
    dir = tempDir('registry');
    writeRegistry(dir.path);
    const registry = loadRegistry(dir.path);
    expect(registry.read(cardFile(registry)).toString('utf8')).toContain('.lr-card');
  });

  it('refuses a file that does not match its checksum', () => {
    dir = tempDir('registry');
    writeRegistry(dir.path);
    writeFileSync(join(dir.path, 'files', 'css', 'card.css'), '.lr-card { content: "changed"; }\n');
    const registry = loadRegistry(dir.path);
    expect(() => registry.read(cardFile(registry))).toThrow('does not match its checksum');
  });

  it('refuses an invalid or missing manifest', () => {
    const created = tempDir('registry');
    dir = created;
    writeRegistry(created.path, { ...fixtureManifest(), run: 'node evil.js' });
    expect(() => loadRegistry(created.path)).toThrow(CliError);
    expect(() => loadRegistry(join(created.path, 'missing'))).toThrow('cannot read the registry');
  });
});
