// The registry manifest schema (ADR-0013, schema 2 from ADR-0014) and its validator. The manifest is
// data only: no field can hold code or a command, and unknown fields are
// rejected, so a manifest can never make the CLI run anything.

import { compareVersions, isVersion } from './semver.js';

export type EntryKind = 'css' | 'element';
export type FileTarget = 'css' | 'web';

export interface RegistryFile {
  /** Path inside the target directory, e.g. `dialog.css` or `internal/ids.js`. */
  readonly path: string;
  readonly target: FileTarget;
  readonly sha256: string;
}

/** An upgrade note: what changed in this entry in `version`. Plain text. */
export interface ChangeNote {
  readonly version: string;
  readonly note: string;
}

export interface RegistryEntry {
  readonly name: string;
  readonly kind: EntryKind;
  readonly title: string;
  readonly description: string;
  /** Docs site path, e.g. `/docs/components/dialog/`. */
  readonly docs: string;
  /** Other entries this one needs, by name. */
  readonly requires: readonly string[];
  /** Packages the copied files import, with exact versions. Printed, never installed. */
  readonly dependencies: Readonly<Record<string, string>>;
  /** Whether the entry needs the design tokens (`tokens.css`). */
  readonly tokens: boolean;
  readonly files: readonly RegistryFile[];
  /** Upgrade notes, oldest first. */
  readonly changes: readonly ChangeNote[];
}

export const MANIFEST_SCHEMA = 2;

export interface Manifest {
  readonly schema: 2;
  readonly version: string;
  readonly entries: readonly RegistryEntry[];
}

const NAME = /^[a-z][a-z0-9-]{0,63}$/;
const DOCS = /^\/docs\/[a-z0-9/-]*$/;
const SHA256 = /^[0-9a-f]{64}$/;
const PACKAGE_NAME = /^(@[a-z0-9-]+\/)?[a-z0-9][a-z0-9.-]*$/;
const VERSION = /^[0-9A-Za-z.+-]{1,64}$/;
const SAFE_PATH = /^[a-z0-9_.\-/]{1,200}$/;

/**
 * True for a relative POSIX path made of `[a-z0-9_.-/]` with no empty, `.` or
 * `..` segment. Rules out absolute paths, drive letters and backslashes.
 */
export function isSafeRelativePath(path: string): boolean {
  if (!SAFE_PATH.test(path)) return false;
  return path.split('/').every((segment) => segment !== '' && segment !== '.' && segment !== '..');
}

type Problems = string[];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function checkKeys(value: Record<string, unknown>, keys: readonly string[], at: string): Problems {
  const problems: Problems = [];
  for (const key of Object.keys(value)) {
    if (!keys.includes(key)) problems.push(`${at}: unknown field "${key}"`);
  }
  for (const key of keys) {
    if (!(key in value)) problems.push(`${at}: missing field "${key}"`);
  }
  return problems;
}

// Control characters (including ESC) could move the cursor or recolour the
// terminal when printed, so text fields may not contain them.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;

function text(value: unknown, at: string, max = 300): Problems {
  return typeof value === 'string' &&
    value.length > 0 &&
    value.length <= max &&
    !CONTROL.test(value)
    ? []
    : [
        `${at}: must be a non-empty string of at most ${max} characters, without control characters`,
      ];
}

function matches(value: unknown, pattern: RegExp, at: string): Problems {
  return typeof value === 'string' && pattern.test(value) ? [] : [`${at}: invalid value`];
}

function checkFile(value: unknown, at: string): Problems {
  if (!isRecord(value)) return [`${at}: must be an object`];
  const problems = checkKeys(value, ['path', 'target', 'sha256'], at);
  if (typeof value['path'] !== 'string' || !isSafeRelativePath(value['path'])) {
    problems.push(`${at}.path: must be a safe relative path`);
  }
  if (value['target'] !== 'css' && value['target'] !== 'web') {
    problems.push(`${at}.target: must be "css" or "web"`);
  }
  problems.push(...matches(value['sha256'], SHA256, `${at}.sha256`));
  return problems;
}

function checkDependencies(value: unknown, at: string): Problems {
  if (!isRecord(value)) return [`${at}: must be an object`];
  return Object.entries(value).flatMap(([name, version]) => [
    ...matches(name, PACKAGE_NAME, `${at} name "${name}"`),
    ...matches(version, VERSION, `${at}["${name}"]`),
  ]);
}

function checkEntry(value: unknown, at: string): Problems {
  if (!isRecord(value)) return [`${at}: must be an object`];
  const keys = [
    'name',
    'kind',
    'title',
    'description',
    'docs',
    'requires',
    'dependencies',
    'tokens',
    'files',
    'changes',
  ] as const;
  const problems = checkKeys(value, keys, at);
  problems.push(...matches(value['name'], NAME, `${at}.name`));
  if (value['kind'] !== 'css' && value['kind'] !== 'element') {
    problems.push(`${at}.kind: must be "css" or "element"`);
  }
  problems.push(...text(value['title'], `${at}.title`, 80));
  problems.push(...text(value['description'], `${at}.description`));
  problems.push(...matches(value['docs'], DOCS, `${at}.docs`));
  const requires = value['requires'];
  if (!Array.isArray(requires)) problems.push(`${at}.requires: must be an array`);
  else requires.forEach((name, i) => problems.push(...matches(name, NAME, `${at}.requires[${i}]`)));
  problems.push(...checkDependencies(value['dependencies'], `${at}.dependencies`));
  if (typeof value['tokens'] !== 'boolean') problems.push(`${at}.tokens: must be a boolean`);
  const files = value['files'];
  if (!Array.isArray(files) || files.length === 0) {
    problems.push(`${at}.files: must be a non-empty array`);
  } else {
    files.forEach((file, i) => problems.push(...checkFile(file, `${at}.files[${i}]`)));
  }
  problems.push(...checkChanges(value['changes'], `${at}.changes`));
  return problems;
}

function checkChanges(value: unknown, at: string): Problems {
  if (!Array.isArray(value)) return [`${at}: must be an array`];
  const problems: Problems = [];
  value.forEach((change: unknown, i) => {
    const here = `${at}[${i}]`;
    if (!isRecord(change)) {
      problems.push(`${here}: must be an object`);
      return;
    }
    problems.push(...checkKeys(change, ['version', 'note'], here));
    const version = change['version'];
    if (typeof version !== 'string' || !isVersion(version))
      problems.push(`${here}.version: must be a SemVer version`);
    problems.push(...text(change['note'], `${here}.note`));
  });
  return problems;
}

function checkChangeOrder(manifest: Manifest): Problems {
  const problems: Problems = [];
  for (const entry of manifest.entries) {
    entry.changes.forEach((change, i) => {
      if (compareVersions(change.version, manifest.version) > 0)
        problems.push(`${entry.name}: note ${change.version} is newer than the registry`);
      const previous = entry.changes[i - 1];
      if (previous !== undefined && compareVersions(previous.version, change.version) > 0)
        problems.push(`${entry.name}: notes must be oldest first`);
    });
  }
  return problems;
}

function checkReferences(entries: readonly RegistryEntry[]): Problems {
  const problems: Problems = [];
  const names = new Set<string>();
  for (const entry of entries) {
    if (names.has(entry.name)) problems.push(`entry "${entry.name}" is listed twice`);
    names.add(entry.name);
  }
  for (const entry of entries) {
    for (const required of entry.requires) {
      if (!names.has(required)) problems.push(`${entry.name} requires unknown entry "${required}"`);
    }
    if (entry.tokens && !names.has('tokens')) problems.push(`${entry.name} needs a "tokens" entry`);
  }
  return problems;
}

/** Returns the problems with a parsed `registry.json`; an empty list means it is valid. */
export function validateManifest(value: unknown): Problems {
  if (!isRecord(value)) return ['manifest: must be an object'];
  const problems = checkKeys(value, ['schema', 'version', 'entries'], 'manifest');
  if (value['schema'] !== MANIFEST_SCHEMA)
    problems.push(`manifest.schema: this CLI reads schema ${MANIFEST_SCHEMA} only`);
  const version = value['version'];
  if (typeof version !== 'string' || !isVersion(version))
    problems.push('manifest.version: must be a SemVer version');
  const entries = value['entries'];
  if (!Array.isArray(entries)) return [...problems, 'manifest.entries: must be an array'];
  entries.forEach((entry, i) => problems.push(...checkEntry(entry, `entries[${i}]`)));
  if (problems.length === 0) {
    problems.push(...checkReferences(entries as RegistryEntry[]));
    problems.push(...checkChangeOrder(value as unknown as Manifest));
  }
  return problems;
}

/** Narrowing wrapper around {@link validateManifest}. */
export function isManifest(value: unknown): value is Manifest {
  return validateManifest(value).length === 0;
}
