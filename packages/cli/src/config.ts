// `231ui.json`: where copied files go, which components were copied from which
// registry version, and the sha256 of every file the CLI wrote, so customised
// files are never overwritten silently (ADR-0013, ADR-0014).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isFramework, type Framework } from './detect.js';
import { CliError } from './errors.js';
import type { Manifest } from './manifest.js';
import { isSafeProjectDir } from './paths.js';
import { isVersion } from './semver.js';

export const CONFIG_FILE = '231ui.json';
export const CONFIG_SCHEMA = 2;

export interface Config {
  readonly schema: 2;
  /** Registry version of the last init, add or update. */
  readonly version: string;
  readonly framework: Framework;
  readonly paths: { readonly css: string; readonly web: string };
  /** Component name → registry version its files were last copied from. */
  readonly components: Readonly<Record<string, string>>;
  /** Project-relative path → sha256 of the bytes the CLI last wrote there. */
  readonly files: Readonly<Record<string, string>>;
}

/** Schema 1, written by 0.1.0-alpha.0: no `components`. */
export interface ConfigV1 extends Omit<Config, 'schema' | 'components'> {
  readonly schema: 1;
}

const SHA256 = /^[0-9a-f]{64}$/;
const NAME = /^[a-z][a-z0-9-]{0,63}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function checkPaths(paths: unknown): string[] {
  if (!isRecord(paths)) return ['"paths" must be an object with "css" and "web"'];
  const problems: string[] = [];
  for (const key of ['css', 'web']) {
    const dir = paths[key];
    if (typeof dir !== 'string' || !isSafeProjectDir(dir)) {
      problems.push(`"paths.${key}" must be a relative folder inside the project, without ".."`);
    }
  }
  for (const key of Object.keys(paths)) {
    if (key !== 'css' && key !== 'web') problems.push(`unknown field "paths.${key}"`);
  }
  return problems;
}

function checkFiles(files: unknown): string[] {
  if (!isRecord(files)) return ['"files" must be an object'];
  const problems: string[] = [];
  for (const [path, hash] of Object.entries(files)) {
    if (!isSafeProjectDir(path)) problems.push(`"files" has an unsafe path: ${path}`);
    if (typeof hash !== 'string' || !SHA256.test(hash))
      problems.push(`"files" has a bad hash for ${path}`);
  }
  return problems;
}

function checkComponents(components: unknown): string[] {
  if (!isRecord(components)) return ['"components" must be an object'];
  const problems: string[] = [];
  for (const [name, version] of Object.entries(components)) {
    if (!NAME.test(name)) problems.push(`"components" has a bad name: ${name}`);
    if (typeof version !== 'string' || !isVersion(version))
      problems.push(`"components" has a bad version for ${name}`);
  }
  return problems;
}

/**
 * Returns the problems with a parsed `231ui.json` (schema 1 or 2); an empty
 * list means it is valid.
 */
export function validateConfig(value: unknown): string[] {
  if (!isRecord(value)) return ['must be a JSON object'];
  const schema = value['schema'];
  if (typeof schema === 'number' && schema > CONFIG_SCHEMA) {
    return [
      `was written by a newer 231UI CLI (schema ${schema}). Install the CLI version that matches your copied files.`,
    ];
  }
  if (schema !== 1 && schema !== 2) return ['"schema" must be 1 or 2'];
  const problems: string[] = [];
  const keys = ['schema', 'version', 'framework', 'paths', 'files'];
  if (schema === 2) keys.push('components');
  for (const key of Object.keys(value)) {
    if (!keys.includes(key)) problems.push(`unknown field "${key}"`);
  }
  if (typeof value['version'] !== 'string') problems.push('"version" must be a string');
  if (typeof value['framework'] !== 'string' || !isFramework(value['framework'])) {
    problems.push('"framework" must be none, react, next, vue, svelte or angular');
  }
  problems.push(...checkPaths(value['paths']));
  if (schema === 2) problems.push(...checkComponents(value['components']));
  problems.push(...checkFiles(value['files']));
  return problems;
}

/**
 * Schema 1 → 2. An entry counts as copied when a file that belongs to it
 * alone is recorded (a shared file such as `internal/dom-guards.js` says
 * nothing about which entry copied it), or, for an entry with only shared
 * files, when all of them are. Each gets the schema 1 `version`.
 */
export function migrateConfig(config: ConfigV1, manifest: Manifest): Config {
  const target = (file: Manifest['entries'][number]['files'][number]): string =>
    `${config.paths[file.target]}/${file.path}`;
  const owners = new Map<string, number>();
  for (const entry of manifest.entries) {
    for (const path of new Set(entry.files.map(target)))
      owners.set(path, (owners.get(path) ?? 0) + 1);
  }
  const components: Record<string, string> = {};
  for (const entry of manifest.entries) {
    const paths = entry.files.map(target);
    const own = paths.filter((path) => owners.get(path) === 1);
    const copied =
      own.length > 0
        ? own.some((path) => path in config.files)
        : paths.every((path) => path in config.files);
    if (copied) components[entry.name] = config.version;
  }
  return { ...config, schema: 2, components };
}

/**
 * Reads `231ui.json` from the project root, migrating schema 1; `null` when
 * there is none. Never rewrites the file itself.
 */
export function readConfig(root: string, manifest: Manifest): Config | null {
  const file = join(root, CONFIG_FILE);
  if (!existsSync(file)) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new CliError(`${CONFIG_FILE} is not valid JSON: ${reason}`);
  }
  const problems = validateConfig(parsed);
  if (problems.length > 0) throw new CliError(`${CONFIG_FILE}: ${problems.join('; ')}`);
  const config = parsed as Config | ConfigV1;
  return config.schema === 1 ? migrateConfig(config, manifest) : config;
}

const sorted = (record: Readonly<Record<string, string>>): Record<string, string> =>
  Object.fromEntries(Object.entries(record).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/** Stable JSON: fixed field order, sorted names and paths, two-space indent, trailing newline. */
export function serializeConfig(config: Config): string {
  const ordered: Config = {
    schema: config.schema,
    version: config.version,
    framework: config.framework,
    paths: { css: config.paths.css, web: config.paths.web },
    components: sorted(config.components),
    files: sorted(config.files),
  };
  return `${JSON.stringify(ordered, null, 2)}\n`;
}
