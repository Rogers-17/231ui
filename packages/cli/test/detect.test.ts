import { describe, expect, it } from 'vitest';
import { validateConfig, serializeConfig, type Config } from '../src/config.js';
import { defaultDirs, detectFramework, detectPackageManager } from '../src/detect.js';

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
    schema: 1,
    version: '1.0.0',
    framework: 'none',
    paths: { css: '231ui/css', web: '231ui/web' },
    files: { '231ui/css/z.css': 'a'.repeat(64), '231ui/css/a.css': 'b'.repeat(64) },
  };

  it('accepts a valid file and serialises it with sorted paths', () => {
    expect(validateConfig(config)).toEqual([]);
    const text = serializeConfig(config);
    expect(text.indexOf('a.css')).toBeLessThan(text.indexOf('z.css'));
    expect(text.endsWith('}\n')).toBe(true);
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
