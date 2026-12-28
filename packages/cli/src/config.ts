// `231ui.json`: where copied files go and the sha256 of every file the CLI
// wrote, so customised files are never overwritten silently (ADR-0013).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isFramework, type Framework } from './detect.js';
import { CliError } from './errors.js';
import { isSafeProjectDir } from './paths.js';

export const CONFIG_FILE = '231ui.json';

export interface Config {
  readonly schema: 1;
  /** Registry version of the last init or add. */
  readonly version: string;
  readonly framework: Framework;
  readonly paths: { readonly css: string; readonly web: string };
  /** Project-relative path → sha256 of the bytes the CLI last wrote there. */
  readonly files: Readonly<Record<string, string>>;
}

const SHA256 = /^[0-9a-f]{64}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Returns the problems with a parsed `231ui.json`; an empty list means it is valid. */
export function validateConfig(value: unknown): string[] {
  if (!isRecord(value)) return ['must be a JSON object'];
  const problems: string[] = [];
  const keys = ['schema', 'version', 'framework', 'paths', 'files'];
  for (const key of Object.keys(value)) {
    if (!keys.includes(key)) problems.push(`unknown field "${key}"`);
  }
  if (value['schema'] !== 1) problems.push('"schema" must be 1');
  if (typeof value['version'] !== 'string') problems.push('"version" must be a string');
  if (typeof value['framework'] !== 'string' || !isFramework(value['framework'])) {
    problems.push('"framework" must be none, react, next, vue, svelte or angular');
  }
  const paths = value['paths'];
  if (!isRecord(paths)) {
    problems.push('"paths" must be an object with "css" and "web"');
  } else {
    for (const key of ['css', 'web']) {
      const dir = paths[key];
      if (typeof dir !== 'string' || !isSafeProjectDir(dir)) {
        problems.push(`"paths.${key}" must be a relative folder inside the project, without ".."`);
      }
    }
    for (const key of Object.keys(paths)) {
      if (key !== 'css' && key !== 'web') problems.push(`unknown field "paths.${key}"`);
    }
  }
  const files = value['files'];
  if (!isRecord(files)) {
    problems.push('"files" must be an object');
  } else {
    for (const [path, hash] of Object.entries(files)) {
      if (!isSafeProjectDir(path)) problems.push(`"files" has an unsafe path: ${path}`);
      if (typeof hash !== 'string' || !SHA256.test(hash))
        problems.push(`"files" has a bad hash for ${path}`);
    }
  }
  return problems;
}

/** Reads `231ui.json` from the project root; `null` when there is none. */
export function readConfig(root: string): Config | null {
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
  return parsed as Config;
}

/** Stable JSON: sorted file list, two-space indent, trailing newline. */
export function serializeConfig(config: Config): string {
  const files = Object.fromEntries(
    Object.entries(config.files).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
  const ordered: Config = { ...config, files };
  return `${JSON.stringify(ordered, null, 2)}\n`;
}
