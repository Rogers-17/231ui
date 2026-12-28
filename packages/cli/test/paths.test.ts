import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  assertWritable,
  isInside,
  isSafeProjectDir,
  resolveInside,
  toProjectDir,
} from '../src/paths.js';
import { tempDir } from './fixture.js';

const root = resolve('/projects/app');

describe('isInside', () => {
  it('accepts the folder and its children only', () => {
    expect(isInside(root, root)).toBe(true);
    expect(isInside(root, join(root, 'src', 'x.css'))).toBe(true);
    expect(isInside(root, join(root, '..dots'))).toBe(true);
    expect(isInside(root, resolve('/projects/app-other'))).toBe(false);
    expect(isInside(root, resolve('/projects'))).toBe(false);
  });
});

describe('isSafeProjectDir', () => {
  it('accepts relative folders', () => {
    expect(isSafeProjectDir('231ui/css')).toBe(true);
    expect(isSafeProjectDir('public/vendor/231UI')).toBe(true);
  });

  it.each(['', '../css', 'a/../../b', './css', '/abs', 'C:/x', 'a\\b', 'a//b'])(
    'rejects %j',
    (dir) => {
      expect(isSafeProjectDir(dir)).toBe(false);
    },
  );
});

describe('toProjectDir and resolveInside', () => {
  it('normalises folders inside the project', () => {
    expect(toProjectDir(root, 'public/231ui/', '--css-dir')).toBe('public/231ui');
    expect(toProjectDir(root, join(root, 'styles'), '--css-dir')).toBe('styles');
    expect(toProjectDir(root, './a/../b', '--css-dir')).toBe('b');
  });

  it('refuses folders outside the project and the root itself', () => {
    expect(() => toProjectDir(root, '../elsewhere', '--css-dir')).toThrow(
      'must be inside the project',
    );
    expect(() => toProjectDir(root, resolve('/tmp'), '--web-dir')).toThrow(
      'must be inside the project',
    );
    expect(() => toProjectDir(root, '.', '--css-dir')).toThrow('not the project root');
  });

  it('refuses targets that leave the project', () => {
    expect(resolveInside(root, '231ui/css/card.css')).toBe(join(root, '231ui', 'css', 'card.css'));
    expect(() => resolveInside(root, '../outside.css')).toThrow('outside the project');
  });
});

describe('assertWritable', () => {
  let dirs: ReturnType<typeof tempDir>[] = [];
  afterEach(() => {
    dirs.forEach((dir) => dir.remove());
    dirs = [];
  });
  const temp = (name: string): string => {
    const dir = tempDir(name);
    dirs.push(dir);
    return dir.path;
  };

  it('allows new files in new folders inside the project', () => {
    const project = temp('project');
    expect(() =>
      assertWritable(project, join(project, 'a', 'b', 'c.css'), 'a/b/c.css'),
    ).not.toThrow();
  });

  it('refuses a folder that links outside the project', () => {
    const project = temp('project');
    const outside = temp('outside');
    // A junction needs no special rights on Windows; elsewhere it is a symlink.
    symlinkSync(outside, join(project, 'linked'), 'junction');
    expect(() =>
      assertWritable(project, join(project, 'linked', 'css', 'x.css'), 'linked/css/x.css'),
    ).toThrow('links outside the project');
  });

  it('allows a folder that links to another folder inside the project', () => {
    const project = temp('project');
    mkdirSync(join(project, 'real'));
    symlinkSync(join(project, 'real'), join(project, 'alias'), 'junction');
    expect(() =>
      assertWritable(project, join(project, 'alias', 'x.css'), 'alias/x.css'),
    ).not.toThrow();
  });

  it('refuses to write through a file symlink, or over a folder', () => {
    const project = temp('project');
    const outside = temp('outside');
    writeFileSync(join(outside, 'secret.txt'), 'keep');
    mkdirSync(join(project, 'css', 'card.css'), { recursive: true });
    expect(() => assertWritable(project, join(project, 'css', 'card.css'), 'css/card.css')).toThrow(
      'is not a file',
    );
    try {
      symlinkSync(join(outside, 'secret.txt'), join(project, 'link.css'), 'file');
    } catch {
      return; // file symlinks need extra rights on some Windows set-ups
    }
    expect(() => assertWritable(project, join(project, 'link.css'), 'link.css')).toThrow(
      'through a symlink',
    );
  });
});
