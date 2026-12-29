// Path safety (ADR-0013): every file the CLI writes stays inside the project,
// never through a symlink that leads out of it.
import { existsSync, lstatSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { CliError } from './errors.js';

/** True when `child` is `parent` or inside it (both absolute). */
export function isInside(parent: string, child: string): boolean {
  const rel = relative(parent, child);
  return rel === '' || (!isAbsolute(rel) && rel.split(sep)[0] !== '..');
}

/**
 * True for a directory as stored in `231ui.json`: a relative POSIX path with
 * no empty, `.` or `..` segment, no backslash and no drive letter.
 */
export function isSafeProjectDir(dir: string): boolean {
  if (dir.length === 0 || dir.length > 200) return false;
  if (dir.startsWith('/') || dir.includes('\\') || dir.includes(':')) return false;
  return dir.split('/').every((segment) => segment !== '' && segment !== '.' && segment !== '..');
}

/** Turns a `--css-dir`/`--web-dir` value into a project-relative POSIX path, or throws. */
export function toProjectDir(root: string, input: string, option: string): string {
  const absolute = resolve(root, input);
  if (!isInside(root, absolute)) {
    throw new CliError(`${option} must be inside the project (${root}), got ${input}`);
  }
  const dir = relative(root, absolute).split(sep).join('/');
  if (!isSafeProjectDir(dir)) {
    throw new CliError(`${option} must be a folder inside the project, not the project root`);
  }
  return dir;
}

/** The absolute path of a project-relative POSIX path, checked to stay inside `root`. */
export function resolveInside(root: string, path: string): string {
  const absolute = resolve(root, ...path.split('/'));
  if (!isInside(root, absolute) || absolute === resolve(root)) {
    throw new CliError(`refusing to use a path outside the project: ${path}`);
  }
  return absolute;
}

/**
 * Throws if reading or writing `target` could leave the project: the file
 * itself is a symlink or a directory, or its nearest existing folder resolves
 * (through symlinks) outside the project.
 */
export function assertInProject(
  root: string,
  target: string,
  display: string,
  verb: 'read' | 'write',
): void {
  if (existsSync(target)) {
    const stat = lstatSync(target);
    if (stat.isSymbolicLink())
      throw new CliError(`refusing to ${verb} through a symlink: ${display}`);
    if (!stat.isFile()) throw new CliError(`${display} exists and is not a file`);
  }
  let folder = dirname(target);
  while (!existsSync(folder) && isInside(root, dirname(folder)) && folder !== dirname(folder)) {
    folder = dirname(folder);
  }
  if (!isInside(realpathSync(root), realpathSync(folder))) {
    throw new CliError(`refusing to ${verb} ${display}: its folder links outside the project`);
  }
}

/** {@link assertInProject} before a write. */
export function assertWritable(root: string, target: string, display: string): void {
  assertInProject(root, target, display, 'write');
}
