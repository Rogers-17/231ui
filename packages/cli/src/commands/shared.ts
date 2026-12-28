// File system work shared by init and add. Everything that decides what to do
// is in plan.ts; this module only reads hashes and writes the planned files.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { CONFIG_FILE, serializeConfig, type Config } from '../config.js';
import { detectPackageManager, type PackageManager } from '../detect.js';
import { CliError } from '../errors.js';
import type { RegistryEntry } from '../manifest.js';
import { assertWritable, resolveInside } from '../paths.js';
import { planWrites, writes, type PlannedFile, type Step } from '../plan.js';
import { sha256, type Registry } from '../registry.js';

export interface Io {
  readonly cwd: string;
  readonly stdout: (line: string) => void;
  readonly stderr: (line: string) => void;
  readonly registryDir?: string;
}

export interface WriteOptions {
  readonly dryRun: boolean;
  readonly overwrite: boolean;
  readonly strict: boolean;
}

export interface Project {
  readonly root: string;
  readonly packageJson: unknown;
  readonly packageManager: PackageManager;
}

export function openProject(cwd: string): Project {
  const root = resolve(cwd);
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    throw new CliError(`the project folder does not exist: ${root}`);
  }
  let packageJson: unknown = null;
  const manifest = join(root, 'package.json');
  if (existsSync(manifest)) {
    try {
      packageJson = JSON.parse(readFileSync(manifest, 'utf8'));
    } catch {
      throw new CliError('package.json is not valid JSON');
    }
  }
  return {
    root,
    packageJson,
    packageManager: detectPackageManager((f) => existsSync(join(root, f))),
  };
}

/** The files of the given entries, placed in the configured folders. */
export function filesFor(
  registry: Registry,
  entries: readonly RegistryEntry[],
  config: Config,
  requested: ReadonlySet<string>,
): PlannedFile[] {
  return entries.flatMap((entry) =>
    entry.files.map((file) => {
      const bytes = registry.read(file);
      return {
        path: `${config.paths[file.target]}/${file.path}`,
        bytes,
        sha256: file.sha256,
        requested: requested.has(entry.name),
      };
    }),
  );
}

/** Plans the files after checking every target is safe to write. */
export function plan(
  project: Project,
  files: readonly PlannedFile[],
  config: Config,
  options: WriteOptions,
): Step[] {
  for (const file of files)
    assertWritable(project.root, resolveInside(project.root, file.path), file.path);
  return planWrites({
    files,
    recorded: config.files,
    overwrite: options.overwrite,
    current: (path) => {
      const target = resolveInside(project.root, path);
      return existsSync(target) ? sha256(readFileSync(target)) : null;
    },
  });
}

/** Writes the planned files and then 231ui.json. Never deletes. */
export function apply(project: Project, steps: readonly Step[], config: Config): void {
  for (const step of steps.filter(writes)) {
    const target = resolveInside(project.root, step.path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, step.bytes);
  }
  const configPath = join(project.root, CONFIG_FILE);
  assertWritable(project.root, configPath, CONFIG_FILE);
  writeFileSync(configPath, serializeConfig(config));
}

/** CSS files to link and define modules to import, in dependency order. */
export function loadOrder(steps: readonly Step[]): { css: string[]; scripts: string[] } {
  const css = steps.filter((s) => s.path.endsWith('.css')).map((s) => s.path);
  const scripts = steps.filter((s) => /\/define\/[a-z0-9-]+\.js$/.test(s.path)).map((s) => s.path);
  return { css, scripts };
}

/** Exit code after a write, and the message for --strict. */
export function finish(io: Io, steps: readonly Step[], options: WriteOptions): number {
  const skipped = steps.filter((s) => s.action === 'skip' && s.requested).length;
  if (options.strict && skipped > 0) {
    io.stderr(
      `error: ${skipped} customised file${skipped > 1 ? 's were' : ' was'} not updated (--strict).`,
    );
    return 1;
  }
  return 0;
}

export const configLine = (dryRun: boolean): string =>
  `  ${(dryRun ? 'would write' : 'write').padEnd(18)} ${CONFIG_FILE}`;
