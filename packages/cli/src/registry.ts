// Loads the offline registry that ships inside the CLI package and resolves
// entry names to files. Reads only the registry directory; no network.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CliError } from './errors.js';
import {
  validateManifest,
  type Manifest,
  type RegistryEntry,
  type RegistryFile,
} from './manifest.js';

/** `dist/registry/` next to the compiled CLI. */
export const DEFAULT_REGISTRY_DIR = fileURLToPath(new URL('./registry/', import.meta.url));

export interface Registry {
  readonly manifest: Manifest;
  /** Reads a file's bytes and checks them against the manifest's sha256. */
  read(file: RegistryFile): Buffer;
}

export const sha256 = (bytes: Uint8Array): string =>
  createHash('sha256').update(bytes).digest('hex');

export function loadRegistry(dir: string = DEFAULT_REGISTRY_DIR): Registry {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(join(dir, 'registry.json'), 'utf8'));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new CliError(`cannot read the registry in ${dir}: ${reason}`);
  }
  const problems = validateManifest(parsed);
  if (problems.length > 0) {
    throw new CliError(`the registry is invalid:\n  ${problems.slice(0, 10).join('\n  ')}`);
  }
  const manifest = parsed as Manifest;
  return {
    manifest,
    read(file: RegistryFile): Buffer {
      const bytes = readFileSync(join(dir, 'files', file.target, ...file.path.split('/')));
      if (sha256(bytes) !== file.sha256) {
        throw new CliError(`registry file ${file.target}/${file.path} does not match its checksum`);
      }
      return bytes;
    },
  };
}

/**
 * Resolves names to entries with everything they require, dependencies first,
 * each once. `tokens` comes first when any resolved entry needs it.
 */
export function resolveEntries(manifest: Manifest, names: readonly string[]): RegistryEntry[] {
  const byName = new Map(manifest.entries.map((entry) => [entry.name, entry]));
  const unknown = names.filter((name) => !byName.has(name));
  if (unknown.length > 0) {
    throw new CliError(
      `unknown component${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}. Run 231ui list to see them.`,
    );
  }
  const ordered: RegistryEntry[] = [];
  const done = new Set<string>();
  const visiting = new Set<string>();
  const visit = (name: string, path: readonly string[]): void => {
    if (done.has(name)) return;
    if (visiting.has(name))
      throw new CliError(`the registry has a cycle: ${[...path, name].join(' → ')}`);
    const entry = byName.get(name);
    if (entry === undefined) throw new CliError(`unknown component: ${name}`);
    visiting.add(name);
    if (entry.tokens) visit('tokens', [...path, name]);
    for (const required of entry.requires) visit(required, [...path, name]);
    visiting.delete(name);
    done.add(name);
    ordered.push(entry);
  };
  for (const name of names) visit(name, []);
  return ordered;
}
