// A small registry on disk for tests, so they never need the built packages.
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { Io } from '../src/cli.js';
import type { Manifest, RegistryEntry } from '../src/manifest.js';

export const VERSION = '9.9.9-test.0';
/** The version of the upgraded fixture registry. */
export const NEXT_VERSION = '9.9.9-test.1';

type Files = Readonly<Record<string, string>>;

const FILES: Files = {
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

/**
 * The next version: button.css and dialog.css change, dialog.js no longer
 * needs internal/base.js, and dialog now also requires a new icon entry.
 */
const NEXT_FILES: Files = {
  ...Object.fromEntries(Object.entries(FILES).filter(([key]) => key !== 'web/internal/base.js')),
  'css/button.css': '.lr-button { color: var(--lr-color-fg); padding: 0 1rem; }\n',
  'css/dialog.css': '.lr-dialog { padding: 1.5rem; }\n',
  'css/icon.css': '.lr-icon { width: 1em; }\n',
  'web/dialog.js': 'export class LrDialog {}\n',
};

const sha = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

function file(files: Files, key: string): RegistryEntry['files'][number] {
  const [target, ...rest] = key.split('/');
  return { path: rest.join('/'), target: target as 'css' | 'web', sha256: sha(files[key] ?? '') };
}

function entry(
  files: Files,
  name: string,
  kind: 'css' | 'element',
  keys: string[],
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
    files: keys.map((key) => file(files, key)),
    changes: [],
    ...extra,
  };
}

const entryIn =
  (files: Files) =>
  (
    name: string,
    kind: 'css' | 'element',
    keys: string[],
    extra: Partial<RegistryEntry> = {},
  ): RegistryEntry =>
    entry(files, name, kind, keys, extra);

export function fixtureManifest(): Manifest {
  const e = entryIn(FILES);
  return {
    schema: 2,
    version: VERSION,
    entries: [
      e('tokens', 'css', ['css/tokens.css']),
      e('button', 'css', ['css/button.css']),
      e('card', 'css', ['css/card.css']),
      e(
        'dialog',
        'element',
        ['css/dialog.css', 'web/dialog.js', 'web/internal/base.js', 'web/define/dialog.js'],
        {
          requires: ['button'],
          changes: [{ version: VERSION, note: 'The first version.' }],
        },
      ),
      e('phone', 'element', ['web/phone.js', 'web/define/phone.js'], {
        dependencies: { '@231ui/core': VERSION },
      }),
    ],
  };
}

/** The upgraded registry (see NEXT_FILES), with upgrade notes. */
export function nextManifest(): Manifest {
  const e = entryIn(NEXT_FILES);
  return {
    schema: 2,
    version: NEXT_VERSION,
    entries: [
      e('tokens', 'css', ['css/tokens.css']),
      e('button', 'css', ['css/button.css'], {
        changes: [{ version: NEXT_VERSION, note: 'Buttons have side padding.' }],
      }),
      e('card', 'css', ['css/card.css']),
      e('icon', 'css', ['css/icon.css']),
      e('dialog', 'element', ['css/dialog.css', 'web/dialog.js', 'web/define/dialog.js'], {
        requires: ['button', 'icon'],
        changes: [
          { version: VERSION, note: 'The first version.' },
          { version: NEXT_VERSION, note: 'Dialog padding changed.' },
        ],
      }),
      e('phone', 'element', ['web/phone.js', 'web/define/phone.js'], {
        dependencies: { '@231ui/core': NEXT_VERSION },
      }),
    ],
  };
}

/** Writes the upgraded registry into `dir`. */
export function writeNextRegistry(dir: string): void {
  writeRegistry(dir, nextManifest(), NEXT_FILES);
}

export function tempDir(prefix: string): { path: string; remove: () => void } {
  const path = mkdtempSync(join(tmpdir(), `231ui-cli-${prefix}-`));
  return { path, remove: () => rmSync(path, { recursive: true, force: true }) };
}

/** Writes the fixture registry (or a changed manifest) into `dir`. */
export function writeRegistry(
  dir: string,
  manifest: unknown = fixtureManifest(),
  files: Files = FILES,
): void {
  rmSync(join(dir, 'files'), { recursive: true, force: true });
  for (const [key, content] of Object.entries(files)) {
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
