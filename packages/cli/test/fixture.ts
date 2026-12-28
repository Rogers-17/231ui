// A small registry on disk for tests, so they never need the built packages.
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { Io } from '../src/cli.js';
import type { Manifest, RegistryEntry } from '../src/manifest.js';

export const VERSION = '9.9.9-test.0';

const FILES: Record<string, string> = {
  'css/tokens.css': ':root { --lr-color-fg: #000; }\n',
  'css/button.css': '.lr-button { color: var(--lr-color-fg); }\n',
  'css/card.css': '.lr-card { border: 1px solid; }\n',
  'css/dialog.css': '.lr-dialog { padding: 1rem; }\n',
  'web/dialog.js': "import './internal/base.js';\nexport class LrDialog {}\n",
  'web/internal/base.js': 'export const base = 1;\n',
  'web/define/dialog.js': "import { LrDialog } from '../dialog.js';\nexport { LrDialog };\n",
  'web/phone.js': "import { parsePhone } from '@231ui/core';\nexport { parsePhone };\n",
  'web/define/phone.js': "import '../phone.js';\n",
};

const sha = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

function file(key: string): RegistryEntry['files'][number] {
  const [target, ...rest] = key.split('/');
  return { path: rest.join('/'), target: target as 'css' | 'web', sha256: sha(FILES[key] ?? '') };
}

function entry(
  name: string,
  kind: 'css' | 'element',
  files: string[],
  extra: Partial<RegistryEntry> = {},
): RegistryEntry {
  return {
    name,
    kind,
    title: name,
    description: `The ${name} entry.`,
    docs: `/docs/components/${name}/`,
    requires: [],
    dependencies: {},
    tokens: name !== 'tokens',
    files: files.map(file),
    ...extra,
  };
}

export function fixtureManifest(): Manifest {
  return {
    schema: 1,
    version: VERSION,
    entries: [
      entry('tokens', 'css', ['css/tokens.css']),
      entry('button', 'css', ['css/button.css']),
      entry('card', 'css', ['css/card.css']),
      entry(
        'dialog',
        'element',
        ['css/dialog.css', 'web/dialog.js', 'web/internal/base.js', 'web/define/dialog.js'],
        {
          requires: ['button'],
        },
      ),
      entry('phone', 'element', ['web/phone.js', 'web/define/phone.js'], {
        dependencies: { '@231ui/core': VERSION },
      }),
    ],
  };
}

export function tempDir(prefix: string): { path: string; remove: () => void } {
  const path = mkdtempSync(join(tmpdir(), `231ui-cli-${prefix}-`));
  return { path, remove: () => rmSync(path, { recursive: true, force: true }) };
}

/** Writes the fixture registry (or a changed manifest) into `dir`. */
export function writeRegistry(dir: string, manifest: unknown = fixtureManifest()): void {
  for (const [key, content] of Object.entries(FILES)) {
    const path = join(dir, 'files', ...key.split('/'));
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  writeFileSync(join(dir, 'registry.json'), JSON.stringify(manifest));
}

export interface Captured extends Io {
  readonly out: string[];
  readonly err: string[];
  text(): string;
}

export function captureIo(cwd: string, registryDir: string): Captured {
  const out: string[] = [];
  const err: string[] = [];
  return {
    cwd,
    registryDir,
    out,
    err,
    stdout: (line) => out.push(line),
    stderr: (line) => err.push(line),
    text: () => [...out, ...err].join('\n'),
  };
}

/** `list[index]`, failing the test when it is missing (no non-null assertions). */
export function at<T>(list: readonly T[], index: number): T {
  const item = list[index];
  if (item === undefined) throw new Error(`no item at ${index}`);
  return item;
}
