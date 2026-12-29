// `231ui add <name…>`: copies components and what they require, never
// overwriting files the person changed, and prints how to load them and which
// packages they import, without installing them.
import type { Config } from '../config.js';
import type { Framework } from '../detect.js';
import { CliError } from '../errors.js';
import { dependencyLines, stepLines, usageLines } from '../output.js';
import { recordAfter } from '../plan.js';
import { resolveEntries, type Registry } from '../registry.js';
import {
  apply,
  assertNoDowngrade,
  configLine,
  dependenciesOf,
  filesFor,
  finish,
  laterVersion,
  loadOrder,
  openProject,
  plan,
  requireConfig,
  withComponents,
  type Io,
  type WriteOptions,
} from './shared.js';

export interface AddOptions extends WriteOptions {
  readonly framework: Framework | undefined;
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
  const config = requireConfig(project, registry);

  const version = registry.manifest.version;
  const entries = resolveEntries(registry.manifest, names);
  assertNoDowngrade(config, entries, version);
  const steps = plan(project, filesFor(registry, entries, config, new Set(names)), config, options);

  stepLines(steps, options.dryRun).forEach((line) => io.stdout(line));
  const next: Config = {
    ...config,
    version: laterVersion(config.version, version),
    components: withComponents(config, entries, version),
    files: recordAfter(config.files, steps),
  };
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
