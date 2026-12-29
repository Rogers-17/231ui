// File system work shared by the commands. Everything that decides what to do
// is in plan.ts and status.ts; this module reads hashes and files and writes
// the planned files.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { CONFIG_FILE, readConfig, serializeConfig, type Config } from '../config.js';
import { detectPackageManager, type PackageManager } from '../detect.js';
import { CliError } from '../errors.js';
import type { RegistryEntry } from '../manifest.js';
import type { Dependency } from '../output.js';
import { assertInProject, assertWritable, resolveInside } from '../paths.js';
import { planWrites, writes, type PlannedFile, type Step } from '../plan.js';
import { resolveEntries, sha256, type Registry } from '../registry.js';
import { compareVersions, isVersion } from '../semver.js';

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

/** The project's 231ui.json, or an error that says to run init. */
export function requireConfig(project: Project, registry: Registry): Config {
  const config = readConfig(project.root, registry.manifest);
  if (config === null)
    throw new CliError(`${CONFIG_FILE} not found in ${project.root}. Run 231ui init first.`);
  return config;
}

/** The bytes of a project file, or `null` when it does not exist. Refuses symlinks out. */
export function readProjectFile(project: Project, path: string): Buffer | null {
  const target = resolveInside(project.root, path);
  assertInProject(project.root, target, path, 'read');
  return existsSync(target) ? readFileSync(target) : null;
}

/** True when `version` (a recorded component version) is newer than `registry`. */
export const isNewer = (version: string | undefined, registry: string): boolean =>
  version !== undefined && isVersion(version) && compareVersions(version, registry) > 0;

/** add and init never replace files copied from a newer 231UI with older ones. */
export function assertNoDowngrade(
  config: Config,
  entries: readonly RegistryEntry[],
  version: string,
): void {
  const newer = entries.filter((entry) => isNewer(config.components[entry.name], version));
  if (newer.length === 0) return;
  const list = newer.map((entry) => `${entry.name} (${config.components[entry.name] ?? ''})`);
  throw new CliError(
    `${list.join(', ')} ${newer.length > 1 ? 'were' : 'was'} copied from a newer 231UI than this CLI (${version}). Install the newer CLI.`,
  );
}

/** Records every entry as copied from `version`. */
export function withComponents(
  config: Config,
  entries: readonly RegistryEntry[],
  version: string,
): Record<string, string> {
  const components: Record<string, string> = { ...config.components };
  for (const entry of entries) components[entry.name] = version;
  return components;
}

/** The later of the recorded and the registry version, for the top-level `version`. */
export function laterVersion(recorded: string, version: string): string {
  return isVersion(recorded) && compareVersions(recorded, version) > 0 ? recorded : version;
}

function declared(packageJson: unknown): Set<string> {
  const names = new Set<string>();
  if (typeof packageJson !== 'object' || packageJson === null) return names;
  for (const field of ['dependencies', 'devDependencies']) {
    const deps: unknown = (packageJson as Record<string, unknown>)[field];
    if (typeof deps === 'object' && deps !== null) Object.keys(deps).forEach((n) => names.add(n));
  }
  return names;
}

/** Packages the entries' files import, and whether package.json declares them. */
export function dependenciesOf(entries: readonly RegistryEntry[], project: Project): Dependency[] {
  const installed = declared(project.packageJson);
  const found = new Map<string, { version: string; neededBy: string[] }>();
  for (const entry of entries) {
    for (const [name, version] of Object.entries(entry.dependencies)) {
      const dep = found.get(name) ?? { version, neededBy: [] };
      dep.neededBy.push(entry.name);
      found.set(name, dep);
    }
  }
  return [...found].map(([name, dep]) => ({ name, ...dep, installed: installed.has(name) }));
}

export interface Selection {
  /** Entries to check or update: the named or copied ones, with what they require. */
  readonly entries: readonly RegistryEntry[];
  /** Copied components the registry no longer has. */
  readonly removed: readonly string[];
  /** Components copied from a newer 231UI than this CLI, with that version. */
  readonly newer: readonly (readonly [string, string])[];
}

/**
 * The components `diff` and `update` work on: the named ones, or every one
 * recorded in 231ui.json, each with its current requirements.
 */
export function selectComponents(
  config: Config,
  registry: Registry,
  names: readonly string[],
): Selection {
  const known = new Set(registry.manifest.entries.map((entry) => entry.name));
  const copied = Object.keys(config.components);
  const notCopied = names.filter((name) => known.has(name) && !(name in config.components));
  if (notCopied.length > 0) {
    throw new CliError(
      `not copied yet: ${notCopied.join(', ')}. Copy ${notCopied.length > 1 ? 'them' : 'it'} with 231ui add ${notCopied.join(' ')}.`,
    );
  }
  const base = names.length > 0 ? names : copied;
  const removed = base.filter((name) => !known.has(name) && name in config.components);
  const resolved = resolveEntries(
    registry.manifest,
    base.filter((name) => !removed.includes(name)),
  );
  const version = registry.manifest.version;
  const newer: [string, string][] = [];
  const entries = resolved.filter((entry) => {
    const recorded = config.components[entry.name];
    if (recorded === undefined || !isNewer(recorded, version)) return true;
    newer.push([entry.name, recorded]);
    return false;
  });
  return { entries, removed, newer };
}

/** Lines for removed and newer components, shared by diff and update. */
export function selectionLines(selection: Selection, version: string): string[] {
  return [
    ...selection.removed.map(
      (name) =>
        `  removed     ${name}: no longer in 231UI ${version}; its files were left as they are`,
    ),
    ...selection.newer.map(
      ([name, from]) =>
        `  newer       ${name}: copied from 231UI ${from}, newer than this CLI (${version}); install the newer CLI`,
    ),
  ];
}
