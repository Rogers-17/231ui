// `231ui diff` and `231ui update`, including an upgrade from the fixture
// registry to the next version (ADR-0014).
import { existsSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { run } from '../src/cli.js';
import {
  NEXT_VERSION,
  VERSION,
  captureIo,
  tempDir,
  writeNextRegistry,
  writeRegistry,
  type Captured,
} from './fixture.js';

let registry: ReturnType<typeof tempDir>;
let project: ReturnType<typeof tempDir>;

beforeEach(() => {
  registry = tempDir('registry');
  project = tempDir('project');
  writeRegistry(registry.path);
});
afterEach(() => {
  registry.remove();
  project.remove();
});

function cli(...argv: string[]): { code: number; io: Captured } {
  const io = captureIo(project.path, registry.path);
  return { code: run(argv, io), io };
}
const path = (file: string): string => join(project.path, file);
const read = (file: string): string => readFileSync(path(file), 'utf8');
const edit = (file: string, text: string): void => writeFileSync(path(file), text);
const config = (): {
  schema: number;
  version: string;
  components: Record<string, string>;
  files: Record<string, string>;
} => JSON.parse(read('231ui.json'));
const line = (io: Captured, label: string, file: string): boolean =>
  io.out.includes(`  ${label.padEnd(18)} ${file}`);
const state = (io: Captured, label: string, file: string): boolean =>
  io.out.includes(`  ${label.padEnd(11)} ${file}`);

describe('components in 231ui.json', () => {
  it('records what init and add copied, with the version', () => {
    cli('init');
    cli('add', 'dialog');
    expect(config().schema).toBe(2);
    expect(config().components).toEqual({ tokens: VERSION, button: VERSION, dialog: VERSION });
  });

  it('migrates a schema 1 file on the next write', () => {
    cli('init');
    cli('add', 'card');
    const rest: Record<string, unknown> = { ...config() };
    delete rest['components'];
    edit('231ui.json', JSON.stringify({ ...rest, schema: 1 }));
    expect(cli('diff').code).toBe(0);
    expect(JSON.parse(read('231ui.json')).schema).toBe(1);
    cli('add', 'button');
    expect(config().schema).toBe(2);
    expect(config().components).toEqual({ tokens: VERSION, card: VERSION, button: VERSION });
  });

  it('refuses a 231ui.json from a newer CLI without rewriting it', () => {
    cli('init');
    edit('231ui.json', JSON.stringify({ ...config(), schema: 3 }));
    const before = read('231ui.json');
    const { code, io } = cli('update');
    expect(code).toBe(1);
    expect(io.err[0]).toContain('written by a newer 231UI CLI');
    expect(read('231ui.json')).toBe(before);
  });
});

describe('231ui diff', () => {
  it('needs init, and names that were copied', () => {
    expect(cli('diff').io.err[0]).toContain('Run 231ui init first');
    cli('init');
    expect(cli('diff', 'card').io.err[0]).toContain('not copied yet: card');
    expect(cli('diff', 'carousel').io.err[0]).toContain('unknown component: carousel');
  });

  it('shows every file as same right after add', () => {
    cli('init');
    cli('add', 'card');
    const { code, io } = cli('diff');
    expect(code).toBe(0);
    expect(state(io, 'same', '231ui/css/card.css')).toBe(true);
    expect(io.out).toContain('Summary: 2 same.');
    expect(io.text()).not.toContain('---');
  });

  it('shows your changes as a unified diff and passes --strict for customised files', () => {
    cli('init');
    cli('add', 'card');
    edit('231ui/css/card.css', '.lr-card { border: 3px dashed; }\n');
    const { code, io } = cli('diff', 'card', '--strict');
    expect(code).toBe(0);
    expect(state(io, 'customised', '231ui/css/card.css')).toBe(true);
    const at = io.out.indexOf('--- 231ui/css/card.css (your copy)');
    expect(io.out.slice(at, at + 5)).toEqual([
      '--- 231ui/css/card.css (your copy)',
      `+++ 231ui/css/card.css (231UI ${VERSION})`,
      '@@ -1 +1 @@',
      '-.lr-card { border: 3px dashed; }',
      '+.lr-card { border: 1px solid; }',
    ]);
  });

  it('reports missing files and fails --strict', () => {
    cli('init');
    cli('add', 'card');
    unlinkSync(path('231ui/css/card.css'));
    const { code, io } = cli('diff', '--strict');
    expect(code).toBe(1);
    expect(state(io, 'missing', '231ui/css/card.css')).toBe(true);
    expect(io.err[0]).toContain('1 file is missing, outdated or in conflict (--strict)');
  });

  it('says when only the line endings differ', () => {
    cli('init');
    cli('add', 'card');
    edit('231ui/css/card.css', '.lr-card { border: 1px solid; }\r\n');
    expect(cli('diff').io.text()).toContain('only the line endings differ (CRLF and LF)');
  });

  it('refuses to read through a folder link out of the project', () => {
    cli('init');
    cli('add', 'card');
    const outside = tempDir('outside');
    try {
      writeFileSync(join(outside.path, 'card.css'), 'secret\n');
      rmSync(path('231ui/css'), { recursive: true });
      // A junction needs no special rights on Windows; elsewhere it is a symlink.
      symlinkSync(outside.path, path('231ui/css'), 'junction');
      const { code, io } = cli('diff');
      expect(code).toBe(1);
      expect(io.err[0]).toContain(
        'refusing to read 231ui/css/tokens.css: its folder links outside',
      );
      expect(io.text()).not.toContain('secret');
    } finally {
      outside.remove();
    }
  });
});

describe('231ui update', () => {
  it('needs init and copied components', () => {
    expect(cli('update').io.err[0]).toContain('Run 231ui init first');
    cli('init');
    expect(cli('update', 'card').io.err[0]).toContain('not copied yet: card');
    expect(cli('update', '--resolved').io.err[0]).toContain('--resolved needs the names');
    expect(cli('update', '--overwrite').io.err[0]).toContain('--overwrite does not apply');
  });

  it('changes nothing when every copy is current', () => {
    cli('init');
    cli('add', 'card');
    const { code, io } = cli('update');
    expect(code).toBe(0);
    expect(line(io, 'unchanged', '231ui/css/card.css')).toBe(true);
    expect(io.out).toContain('Summary: 2 unchanged.');
  });

  it('copies a missing file again', () => {
    cli('init');
    cli('add', 'card');
    unlinkSync(path('231ui/css/card.css'));
    const { io } = cli('update', 'card');
    expect(line(io, 'create', '231ui/css/card.css')).toBe(true);
    expect(read('231ui/css/card.css')).toContain('1px solid');
  });

  describe('to a newer version', () => {
    beforeEach(() => {
      cli('init');
      cli('add', 'card', 'dialog', 'phone');
      // A customised file the new version did not change, and one it did.
      edit('231ui/css/card.css', '.lr-card { border: 3px dashed; }\n');
      edit('231ui/css/button.css', '.lr-button { color: red; }\n');
      writeNextRegistry(registry.path);
    });

    it('shows outdated, customised and conflicting files in diff', () => {
      const { code, io } = cli('diff');
      expect(code).toBe(0);
      expect(state(io, 'same', '231ui/css/tokens.css')).toBe(true);
      expect(state(io, 'customised', '231ui/css/card.css')).toBe(true);
      expect(state(io, 'conflict', '231ui/css/button.css')).toBe(true);
      expect(state(io, 'outdated', '231ui/css/dialog.css')).toBe(true);
      expect(state(io, 'missing', '231ui/css/icon.css')).toBe(true);
      expect(io.out).toContain('-.lr-dialog { padding: 1rem; }');
      expect(io.out).toContain('+.lr-dialog { padding: 1.5rem; }');
      expect(cli('diff', '--strict').code).toBe(1);
    });

    it('updates unchanged copies, keeps changed ones and prints what to do', () => {
      const { code, io } = cli('update');
      expect(code).toBe(0);
      expect(line(io, 'update', '231ui/css/dialog.css')).toBe(true);
      expect(line(io, 'update', '231ui/web/dialog.js')).toBe(true);
      expect(line(io, 'create', '231ui/css/icon.css')).toBe(true);
      expect(line(io, 'keep (customised)', '231ui/css/card.css')).toBe(true);
      expect(line(io, 'conflict', '231ui/css/button.css')).toBe(true);
      expect(read('231ui/css/dialog.css')).toContain('1.5rem');
      expect(read('231ui/css/card.css')).toContain('dashed');
      expect(read('231ui/css/button.css')).toContain('red');

      // Notes newer than the copied version, in order; the older one is not repeated.
      const notes = io.out.indexOf('Upgrade notes:');
      expect(io.out.slice(notes + 1, notes + 3)).toEqual([
        `  button ${NEXT_VERSION}: Buttons have side padding.`,
        `  dialog ${NEXT_VERSION}: Dialog padding changed.`,
      ]);
      expect(io.text()).not.toContain('The first version.');
      // The new requirement's load line; the dropped file is listed, not deleted.
      expect(io.out).toContain('  <link rel="stylesheet" href="231ui/css/icon.css" />');
      expect(
        line(io, 'unused', '231ui/web/internal/base.js (delete it if nothing imports it)'),
      ).toBe(true);
      expect(existsSync(path('231ui/web/internal/base.js'))).toBe(true);
      expect(io.text()).toContain(`phone imports @231ui/core ${NEXT_VERSION}.`);
      expect(io.text()).toContain('Run 231ui diff button to see both versions');
      expect(io.out.at(-1)).toBe(
        'Summary: 2 updated, 1 created, 4 unchanged, 1 kept (customised), 1 conflict.',
      );

      // Versions move on, except for the component with a conflict.
      expect(config().version).toBe(NEXT_VERSION);
      expect(config().components).toEqual({
        tokens: NEXT_VERSION,
        button: VERSION,
        card: NEXT_VERSION,
        dialog: NEXT_VERSION,
        icon: NEXT_VERSION,
        phone: NEXT_VERSION,
      });
    });

    it('fails --strict on a conflict', () => {
      const { code, io } = cli('update', '--strict');
      expect(code).toBe(1);
      expect(io.err[0]).toContain('1 file is in conflict (--strict)');
    });

    it('records a merged file with --resolved, then treats it as customised', () => {
      cli('update');
      const { io } = cli('update', 'button', '--resolved');
      expect(line(io, 'resolved', '231ui/css/button.css')).toBe(true);
      expect(read('231ui/css/button.css')).toContain('red');
      expect(config().components['button']).toBe(NEXT_VERSION);
      expect(state(cli('diff', 'button').io, 'customised', '231ui/css/button.css')).toBe(true);
      expect(cli('diff', '--strict').code).toBe(0);
    });

    it('updates only the named components and what they require', () => {
      const { io } = cli('update', 'card');
      expect(io.out.some((l) => l.includes('dialog'))).toBe(false);
      expect(read('231ui/css/dialog.css')).toContain('1rem;');
    });

    it('writes nothing with --dry-run', () => {
      const before = read('231ui.json');
      const { io } = cli('update', '--dry-run');
      expect(io.out[0]).toBe('Dry run: nothing was written. These changes would be made:');
      expect(line(io, 'create', '231ui/css/icon.css')).toBe(true);
      expect(existsSync(path('231ui/css/icon.css'))).toBe(false);
      expect(read('231ui/css/dialog.css')).toContain('1rem;');
      expect(read('231ui.json')).toBe(before);
    });

    it('never downgrades a component copied from a newer version', () => {
      cli('update');
      writeRegistry(registry.path);
      const { code, io } = cli('update');
      expect(code).toBe(0);
      expect(io.text()).toContain(
        `newer       dialog: copied from 231UI ${NEXT_VERSION}, newer than this CLI (${VERSION})`,
      );
      expect(read('231ui/css/dialog.css')).toContain('1.5rem');
      expect(cli('add', 'dialog').io.err[0]).toContain('copied from a newer 231UI than this CLI');
    });
  });

  it('reports a component the registry no longer has and leaves its files', () => {
    cli('init');
    cli('add', 'card');
    const recorded = config();
    edit(
      '231ui.json',
      JSON.stringify({ ...recorded, components: { ...recorded.components, gone: VERSION } }),
    );
    const { code, io } = cli('update');
    expect(code).toBe(0);
    expect(io.text()).toContain(`removed     gone: no longer in 231UI ${VERSION}`);
  });

  it('drops unused files from the record once they are deleted', () => {
    cli('init');
    cli('add', 'dialog');
    writeNextRegistry(registry.path);
    cli('update');
    expect(config().files['231ui/web/internal/base.js']).toBeDefined();
    unlinkSync(path('231ui/web/internal/base.js'));
    const { io } = cli('update');
    expect(io.text()).not.toContain('unused');
    expect(config().files['231ui/web/internal/base.js']).toBeUndefined();
  });
});
