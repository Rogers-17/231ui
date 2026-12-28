// `231ui add <name…>`: copies components and what they require, never
// overwriting files the person changed, and prints how to load them and which
// packages they import, without installing them.
import { CONFIG_FILE, readConfig, type Config } from '../config.js';
import type { Framework } from '../detect.js';
import { CliError } from '../errors.js';
import type { RegistryEntry } from '../manifest.js';
import { dependencyLines, stepLines, usageLines, type Dependency } from '../output.js';
import { recordAfter } from '../plan.js';
import { resolveEntries, type Registry } from '../registry.js';
import {
  apply,
  configLine,
  filesFor,
  finish,
  loadOrder,
  openProject,
  plan,
  type Io,
  type Project,
  type WriteOptions,
} from './shared.js';

export interface AddOptions extends WriteOptions {
  readonly framework: Framework | undefined;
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

function dependenciesOf(entries: readonly RegistryEntry[], project: Project): Dependency[] {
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

export function add(
  io: Io,
  registry: Registry,
  names: readonly string[],
  options: AddOptions,
): number {
  if (names.length === 0)
    throw new CliError('name at least one component, e.g. 231ui add card dialog');
  const project = openProject(io.cwd);
  const config = readConfig(project.root);
  if (config === null)
    throw new CliError(`${CONFIG_FILE} not found in ${project.root}. Run 231ui init first.`);

  const version = registry.manifest.version;
  const entries = resolveEntries(registry.manifest, names);
  const steps = plan(project, filesFor(registry, entries, config, new Set(names)), config, options);

  stepLines(steps, options.dryRun).forEach((line) => io.stdout(line));
  const next: Config = { ...config, version, files: recordAfter(config.files, steps) };
  if (!options.dryRun) apply(project, steps, next);
  io.stdout(configLine(options.dryRun));

  const framework = options.framework ?? config.framework;
  const { css, scripts } = loadOrder(steps);
  usageLines(framework, css, scripts).forEach((line) => io.stdout(line));
  dependencyLines(dependenciesOf(entries, project), project.packageManager, framework).forEach(
    (line) => io.stdout(line),
  );
  const docs = entries.filter((entry) => names.includes(entry.name));
  io.stdout('');
  docs.forEach((entry) =>
    io.stdout(`Docs for ${entry.name}: ${entry.docs} on the 231UI docs site`),
  );
  return finish(io, steps, options);
}
