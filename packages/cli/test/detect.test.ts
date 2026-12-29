import { describe, expect, it } from 'vitest';
import {
  migrateConfig,
  serializeConfig,
  validateConfig,
  type Config,
  type ConfigV1,
} from '../src/config.js';
import { defaultDirs, detectFramework, detectPackageManager } from '../src/detect.js';
import type { Manifest } from '../src/manifest.js';
import { VERSION, fixtureManifest } from './fixture.js';

describe('detectFramework', () => {
  it.each([
    [{ dependencies: { next: '16', react: '19' } }, 'next'],
    [{ dependencies: { react: '19' } }, 'react'],
    [{ devDependencies: { vue: '3' } }, 'vue'],
    [{ devDependencies: { '@sveltejs/kit': '2' } }, 'svelte'],
    [{ dependencies: { '@angular/core': '20' } }, 'angular'],
    [{ dependencies: { express: '5' } }, 'none'],
    [null, 'none'],
  ])('%j → %s', (packageJson, framework) => {
    expect(detectFramework(packageJson)).toBe(framework);
  });
});

describe('detectPackageManager', () => {
  const having =
    (...files: string[]) =>
    (file: string) =>
      files.includes(file);
  it('reads lockfiles', () => {
    expect(detectPackageManager(having('package.json', 'pnpm-lock.yaml'))).toBe('pnpm');
    expect(detectPackageManager(having('yarn.lock'))).toBe('yarn');
    expect(detectPackageManager(having('bun.lock'))).toBe('bun');
    expect(detectPackageManager(having('package.json'))).toBe('npm');
    expect(detectPackageManager(having())).toBe('none');
  });
});

describe('defaultDirs', () => {
  it('uses src/ when the project has one', () => {
    expect(defaultDirs(true)).toEqual({ css: 'src/231ui/css', web: 'src/231ui/web' });
    expect(defaultDirs(false)).toEqual({ css: '231ui/css', web: '231ui/web' });
  });
});

describe('231ui.json', () => {
  const config: Config = {
    schema: 2,
    version: '1.0.0',
    framework: 'none',
    paths: { css: '231ui/css', web: '231ui/web' },
    components: { card: '1.0.0', alert: '1.0.0' },
    files: { '231ui/css/z.css': 'a'.repeat(64), '231ui/css/a.css': 'b'.repeat(64) },
  };

  it('accepts a valid file and serialises it with sorted names and paths', () => {
    expect(validateConfig(config)).toEqual([]);
    const text = serializeConfig(config);
    expect(text.indexOf('a.css')).toBeLessThan(text.indexOf('z.css'));
    expect(text.indexOf('alert')).toBeLessThan(text.indexOf('card'));
    expect(text.indexOf('"components"')).toBeLessThan(text.indexOf('"files"'));
    expect(text.endsWith('}\n')).toBe(true);
  });

  it('reads schema 1 and refuses newer schemas and bad components', () => {
    const rest: Record<string, unknown> = { ...config };
    delete rest['components'];
    expect(validateConfig({ ...rest, schema: 1 })).toEqual([]);
    expect(validateConfig({ ...config, schema: 1 })).toContain('unknown field "components"');
    expect(validateConfig(rest)).toContain('"components" must be an object');
    expect(validateConfig({ ...config, schema: 3 })[0]).toContain('written by a newer 231UI CLI');
    expect(validateConfig({ ...config, components: { Card: 'latest' } })).toEqual([
      '"components" has a bad name: Card',
      '"components" has a bad version for Card',
    ]);
  });

  it('rejects folders and file paths outside the project', () => {
    const problems = validateConfig({
      ...config,
      paths: { css: '../outside', web: 'C:/Windows' },
      files: { '../../etc/passwd': 'a'.repeat(64) },
    });
    expect(problems).toContain(
      '"paths.css" must be a relative folder inside the project, without ".."',
    );
    expect(problems).toContain(
      '"paths.web" must be a relative folder inside the project, without ".."',
    );
    expect(problems).toContain('"files" has an unsafe path: ../../etc/passwd');
  });

  it('rejects unknown fields and frameworks', () => {
    expect(validateConfig({ ...config, hooks: {} })).toContain('unknown field "hooks"');
    expect(validateConfig({ ...config, framework: 'jquery' })).toHaveLength(1);
  });
});

describe('migrateConfig', () => {
  const manifest: Manifest = fixtureManifest();
  const v1 = (files: string[]): ConfigV1 => ({
    schema: 1,
    version: VERSION,
    framework: 'none',
    paths: { css: '231ui/css', web: '231ui/web' },
    files: Object.fromEntries(files.map((path) => [path, 'c'.repeat(64)])),
  });

  it('infers the copied components from recorded files', () => {
    const migrated = migrateConfig(
      v1([
        '231ui/css/tokens.css',
        '231ui/css/button.css',
        '231ui/css/dialog.css',
        '231ui/web/dialog.js',
        '231ui/web/internal/base.js',
        '231ui/web/define/dialog.js',
      ]),
      manifest,
    );
    expect(migrated.schema).toBe(2);
    expect(migrated.components).toEqual({ tokens: VERSION, button: VERSION, dialog: VERSION });
  });

  it('does not count a shared file as a copy of every entry that has it', () => {
    const shared: Manifest = {
      ...manifest,
      entries: manifest.entries.map((entry) =>
        entry.name === 'phone'
          ? { ...entry, files: [...entry.files, ...(manifest.entries[3]?.files.slice(2, 3) ?? [])] }
          : entry,
      ),
    };
    const migrated = migrateConfig(
      v1(['231ui/css/tokens.css', '231ui/web/internal/base.js']),
      shared,
    );
    expect(migrated.components).toEqual({ tokens: VERSION });
  });

  it('counts a component when a newer version added a file it has not copied yet', () => {
    const migrated = migrateConfig(v1(['231ui/css/dialog.css']), manifest);
    expect(Object.keys(migrated.components)).toEqual(['dialog']);
  });
});
