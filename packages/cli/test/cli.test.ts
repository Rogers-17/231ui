import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HELP, cliVersion, run } from '../src/cli.js';
import { VERSION, captureIo, tempDir, writeRegistry, type Captured } from './fixture.js';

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
const read = (path: string): string => readFileSync(join(project.path, path), 'utf8');
const config = (): {
  files: Record<string, string>;
  paths: Record<string, string>;
  framework: string;
} => JSON.parse(read('231ui.json'));

describe('231ui --help and --version', () => {
  it('prints help and the package version', () => {
    expect(cli('--help').io.out.join('\n')).toBe(HELP);
    expect(cli('-v').io.out).toEqual([cliVersion()]);
    expect(cliVersion()).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('documents every option in the help', () => {
    for (const option of [
      '--dry-run',
      '--overwrite',
      '--strict',
      '--resolved',
      '--cwd',
      '--css-dir',
      '--web-dir',
      '--base',
      '--framework',
    ]) {
      expect(HELP).toContain(option);
    }
    for (const command of ['init', 'add <name...>', 'list', 'diff [name...]', 'update [name...]']) {
      expect(HELP).toContain(`  ${command} `);
    }
  });

  it('exits 1 without a command, or with an unknown command or option', () => {
    expect(cli().code).toBe(1);
    expect(cli('deploy').io.err[0]).toContain('unknown command "deploy"');
    expect(cli('add', '--force', 'card').io.err[0]).toContain("Unknown option '--force'");
    expect(cli('list', '--base').io.err[0]).toContain('--base does not apply to list');
    expect(cli('list', 'card').io.err[0]).toContain('list takes no names');
    expect(cli('diff', '--dry-run').io.err[0]).toContain('--dry-run does not apply to diff');
    expect(cli('add', '--css-dir', 'x', 'card').code).toBe(1);
    expect(cli('init', '--framework', 'jquery').io.err[0]).toContain('--framework must be one of');
  });
});

describe('231ui list', () => {
  it('lists every entry', () => {
    const { code, io } = cli('list');
    expect(code).toBe(0);
    for (const name of ['tokens', 'button', 'card', 'dialog', 'phone']) {
      expect(io.out.some((line) => line.trimStart().startsWith(`${name} `))).toBe(true);
    }
    expect(io.text()).toContain('(also copies button)');
    expect(io.text()).toContain('(imports @231ui/core)');
  });
});

describe('231ui init', () => {
  it('writes nothing with --dry-run', () => {
    const { code, io } = cli('init', '--dry-run');
    expect(code).toBe(0);
    expect(io.text()).toContain('Dry run: nothing was written');
    expect(readdirSync(project.path)).toEqual([]);
  });

  it('copies the tokens and records them', () => {
    expect(cli('init').code).toBe(0);
    expect(read('231ui/css/tokens.css')).toContain('--lr-color-fg');
    expect(config()).toMatchObject({
      framework: 'none',
      paths: { css: '231ui/css', web: '231ui/web' },
    });
    expect(Object.keys(config().files)).toEqual(['231ui/css/tokens.css']);
  });

  it('uses src/ and detects the framework', () => {
    mkdirSync(join(project.path, 'src'));
    writeFileSync(
      join(project.path, 'package.json'),
      JSON.stringify({ dependencies: { react: '19' } }),
    );
    const { io } = cli('init');
    expect(config()).toMatchObject({ framework: 'react', paths: { css: 'src/231ui/css' } });
    expect(io.text()).toContain("import './src/231ui/css/tokens.css';");
  });

  it('accepts folder overrides inside the project only', () => {
    expect(cli('init', '--css-dir', 'public/ui', '--web-dir', 'lib/ui').code).toBe(0);
    expect(config().paths).toEqual({ css: 'public/ui', web: 'lib/ui' });
    expect(existsSync(join(project.path, 'public/ui/tokens.css'))).toBe(true);
    expect(cli('init', '--css-dir', 'elsewhere').io.err[0]).toContain(
      'already puts css files in public/ui',
    );
  });

  it('refuses folders outside the project', () => {
    const { code, io } = cli('init', '--css-dir', '../outside');
    expect(code).toBe(1);
    expect(io.err[0]).toContain('must be inside the project');
    expect(readdirSync(project.path)).toEqual([]);
  });

  it('works on another folder with --cwd', () => {
    mkdirSync(join(project.path, 'site'));
    const io = captureIo(project.path, registry.path);
    expect(run(['init', '--cwd', 'site'], io)).toBe(0);
    expect(existsSync(join(project.path, 'site', '231ui.json'))).toBe(true);
  });
});

describe('231ui add', () => {
  it('needs init and at least one name', () => {
    expect(cli('add', 'card').io.err[0]).toContain('Run 231ui init first');
    cli('init');
    expect(cli('add').io.err[0]).toContain('name at least one component');
    expect(cli('add', 'carousel').io.err[0]).toContain('unknown component: carousel');
  });

  it('copies an element with its requirements and prints how to load it', () => {
    cli('init');
    const { code, io } = cli('add', 'dialog');
    expect(code).toBe(0);
    for (const path of [
      '231ui/css/button.css',
      '231ui/css/dialog.css',
      '231ui/web/dialog.js',
      '231ui/web/internal/base.js',
      '231ui/web/define/dialog.js',
    ]) {
      expect(io.text()).toContain(`create             ${path}`);
      expect(existsSync(join(project.path, path))).toBe(true);
    }
    expect(io.text()).toContain('unchanged          231ui/css/tokens.css');
    expect(io.text()).toContain('<link rel="stylesheet" href="231ui/css/button.css" />');
    expect(io.text()).toContain('<script type="module" src="231ui/web/define/dialog.js"></script>');
    expect(io.text()).toContain('Docs for dialog: /docs/components/dialog/');
    expect(Object.keys(config().files)).toHaveLength(6);
  });

  it('prints package steps and never installs them', () => {
    cli('init');
    const { io } = cli('add', 'phone');
    expect(io.text()).toContain(`phone imports @231ui/core ${VERSION}.`);
    expect(io.text()).toContain('The CLI does not install packages.');
    expect(io.text()).toContain('"importmap"');
    expect(existsSync(join(project.path, 'node_modules'))).toBe(false);
    expect(existsSync(join(project.path, 'package.json'))).toBe(false);
  });

  it('notes packages that are already declared', () => {
    writeFileSync(
      join(project.path, 'package.json'),
      JSON.stringify({ dependencies: { '@231ui/core': VERSION } }),
    );
    cli('init');
    expect(cli('add', 'phone').io.text()).toContain(
      `@231ui/core is already in package.json: keep it at ${VERSION}.`,
    );
  });

  it('updates files nobody changed, skips customised ones and overwrites only on request', () => {
    cli('init');
    cli('add', 'card', 'dialog');
    writeFileSync(join(project.path, '231ui/css/card.css'), '.lr-card { border: 3px dashed; }\n');
    const recorded = config().files['231ui/css/card.css'];

    const again = cli('add', 'card');
    expect(again.code).toBe(0);
    expect(again.io.text()).toContain('skip (customised)  231ui/css/card.css');
    expect(again.io.text()).toContain('1 file was changed in your project and left as it is.');
    expect(read('231ui/css/card.css')).toContain('dashed');
    expect(config().files['231ui/css/card.css']).toBe(recorded);

    const strict = cli('add', 'card', '--strict');
    expect(strict.code).toBe(1);
    expect(strict.io.err[0]).toContain('1 customised file was not updated (--strict)');

    const forced = cli('add', 'card', '--overwrite');
    expect(forced.io.text()).toContain('overwrite          231ui/css/card.css');
    expect(read('231ui/css/card.css')).toContain('1px solid');
  });

  it('keeps customised requirements without failing --strict', () => {
    cli('init');
    cli('add', 'button');
    writeFileSync(join(project.path, '231ui/css/button.css'), '.lr-button { color: red; }\n');
    const { code, io } = cli('add', 'dialog', '--strict');
    expect(code).toBe(0);
    expect(io.text()).toContain('keep (customised)  231ui/css/button.css');
    expect(read('231ui/css/button.css')).toContain('red');
  });

  it('never overwrites an existing file the CLI did not write', () => {
    mkdirSync(join(project.path, '231ui/css'), { recursive: true });
    writeFileSync(join(project.path, '231ui/css/card.css'), '/* my own card */\n');
    cli('init');
    expect(cli('add', 'card').io.text()).toContain('skip (customised)  231ui/css/card.css');
    expect(read('231ui/css/card.css')).toBe('/* my own card */\n');
  });

  it('never deletes files', () => {
    cli('init');
    cli('add', 'dialog');
    writeFileSync(join(project.path, '231ui/web/mine.js'), 'export {};\n');
    const before = readdirSync(join(project.path, '231ui'), {
      recursive: true,
      encoding: 'utf8',
    }).sort();
    cli('add', 'card', '--overwrite');
    const after = readdirSync(join(project.path, '231ui'), {
      recursive: true,
      encoding: 'utf8',
    }).sort();
    expect(after).toEqual(expect.arrayContaining(before));
    expect(read('231ui/web/mine.js')).toBe('export {};\n');
  });

  it('writes nothing with --dry-run', () => {
    cli('init');
    const before = read('231ui.json');
    const { io } = cli('add', 'dialog', '--dry-run');
    expect(io.text()).toContain('create             231ui/web/dialog.js');
    expect(io.text()).toContain('would write        231ui.json');
    expect(existsSync(join(project.path, '231ui/web'))).toBe(false);
    expect(read('231ui.json')).toBe(before);
  });

  it('refuses a 231ui.json that points outside the project', () => {
    cli('init');
    const tampered = { ...config(), paths: { css: '../escape', web: '231ui/web' } };
    writeFileSync(join(project.path, '231ui.json'), JSON.stringify(tampered));
    const { code, io } = cli('add', 'card');
    expect(code).toBe(1);
    expect(io.err[0]).toContain('"paths.css" must be a relative folder inside the project');
  });
});
