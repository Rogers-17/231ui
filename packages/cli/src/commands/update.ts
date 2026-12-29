// `231ui update [name…]`: brings copied components up to this CLI's registry
// version (ADR-0014). Updates files nobody changed, creates files a component
// now needs, keeps every file the person changed, deletes nothing, never
// downgrades, and prints the upgrade notes in between.
import { existsSync } from 'node:fs';
import type { Config } from '../config.js';
import type { Framework } from '../detect.js';
import { CliError } from '../errors.js';
import type { ChangeNote, RegistryEntry } from '../manifest.js';
import { dependencyLines, usageLines } from '../output.js';
import { resolveInside } from '../paths.js';
import { recordAfter, type Action, type PlannedFile, type Step } from '../plan.js';
import { sha256, type Registry } from '../registry.js';
import { compareVersions } from '../semver.js';
import { fileState, type FileState } from '../status.js';
import { summary } from './diff.js';
import {
  apply,
  configLine,
  dependenciesOf,
  filesFor,
  laterVersion,
  loadOrder,
  openProject,
  readProjectFile,
  requireConfig,
  selectComponents,
  selectionLines,
  type Io,
  type Selection,
} from './shared.js';

export interface UpdateOptions {
  readonly dryRun: boolean;
  readonly strict: boolean;
  /** Record conflicting files of the named components as merged. */
  readonly resolved: boolean;
  readonly framework: Framework | undefined;
}

export interface UpdateStep extends Step {
  readonly state: FileState;
  /** A conflict the person marked as merged with --resolved. */
  readonly resolved: boolean;
}

const ACTIONS: Record<FileState, Action> = {
  same: 'unchanged',
  missing: 'create',
  outdated: 'update',
  customised: 'skip',
  conflict: 'skip',
  untracked: 'skip',
};

const LABELS: Record<FileState, string> = {
  same: 'unchanged',
  missing: 'create',
  outdated: 'update',
  customised: 'keep (customised)',
  conflict: 'conflict',
  untracked: 'keep (untracked)',
};

/** What update does with a file, from its state. Pure. */
export function updateStep(file: PlannedFile, state: FileState, resolve: boolean): UpdateStep {
  const resolved = resolve && (state === 'conflict' || state === 'untracked');
  // A resolved file is kept as it is and recorded against the new version.
  const action: Action = resolved ? 'unchanged' : ACTIONS[state];
  return { ...file, action, state, resolved };
}

/** Upgrade notes newer than `from` (when known), oldest first. Pure. */
export function notesSince(entry: RegistryEntry, from: string | undefined): ChangeNote[] {
  if (from === undefined) return [];
  return entry.changes.filter((change) => compareVersions(change.version, from) > 0);
}

/**
 * Components after the update: each entry moves to `version` unless one of
 * its files is still in conflict, so its notes are shown again next time.
 */
export function componentsAfter(
  config: Config,
  entries: readonly RegistryEntry[],
  steps: readonly UpdateStep[],
  version: string,
): Record<string, string> {
  const conflicts = new Set(
    steps.filter((s) => s.state === 'conflict' && !s.resolved).map((s) => s.path),
  );
  const components: Record<string, string> = { ...config.components };
  for (const entry of entries) {
    const paths = entry.files.map((file) => `${config.paths[file.target]}/${file.path}`);
    const previous = components[entry.name];
    if (previous !== undefined && paths.some((path) => conflicts.has(path))) continue;
    components[entry.name] = version;
  }
  return components;
}

/** Recorded paths that no copied component uses any more. */
function unusedPaths(
  config: Config,
  registry: Registry,
  components: Record<string, string>,
): string[] {
  const used = new Set(
    registry.manifest.entries
      .filter((entry) => entry.name in components)
      .flatMap((entry) => entry.files.map((file) => `${config.paths[file.target]}/${file.path}`)),
  );
  return Object.keys(config.files).filter((path) => !used.has(path));
}

function stepLabel(step: UpdateStep): string {
  return step.resolved ? 'resolved' : LABELS[step.state];
}

function plan(
  project: ReturnType<typeof openProject>,
  registry: Registry,
  config: Config,
  selection: Selection,
  options: UpdateOptions,
): UpdateStep[] {
  const steps: UpdateStep[] = [];
  const seen = new Set<string>();
  for (const file of filesFor(registry, selection.entries, config, new Set())) {
    if (seen.has(file.path)) continue;
    seen.add(file.path);
    const mine = readProjectFile(project, file.path);
    const state = fileState(
      mine === null ? null : sha256(mine),
      config.files[file.path],
      file.sha256,
    );
    steps.push(updateStep(file, state, options.resolved));
  }
  return steps;
}

export function update(
  io: Io,
  registry: Registry,
  names: readonly string[],
  options: UpdateOptions,
): number {
  if (options.resolved && names.length === 0) {
    throw new CliError(
      '--resolved needs the names of the components you merged, e.g. 231ui update dialog --resolved',
    );
  }
  const project = openProject(io.cwd);
  const config = requireConfig(project, registry);
  const version = registry.manifest.version;
  const selection = selectComponents(config, registry, names);
  const before = selectionLines(selection, version);
  if (selection.entries.length === 0) {
    before.forEach((line) => io.stdout(line));
    io.stdout('Nothing to update: 231ui.json lists no components. Copy one with 231ui add <name>.');
    return 0;
  }

  const steps = plan(project, registry, config, selection, options);
  const components = componentsAfter(config, selection.entries, steps, version);
  const unused = unusedPaths(config, registry, components);
  // Unused files that are gone from disk are dropped from the record.
  const leftOver = unused.filter((path) => existsSync(resolveInside(project.root, path)));
  const gone = new Set(unused.filter((path) => !leftOver.includes(path)));
  const files = Object.fromEntries(
    Object.entries(recordAfter(config.files, steps)).filter(([path]) => !gone.has(path)),
  );
  const next: Config = {
    ...config,
    version: laterVersion(config.version, version),
    components,
    files,
  };

  if (options.dryRun) io.stdout('Dry run: nothing was written. These changes would be made:');
  io.stdout(`231UI ${version}:`);
  before.forEach((line) => io.stdout(line));
  steps.forEach((step) => io.stdout(`  ${stepLabel(step).padEnd(18)} ${step.path}`));
  if (!options.dryRun) apply(project, steps, next);
  io.stdout(configLine(options.dryRun));

  const notes = selection.entries.flatMap((entry) =>
    notesSince(entry, config.components[entry.name]).map(
      (change) => `  ${entry.name} ${change.version}: ${change.note}`,
    ),
  );
  if (notes.length > 0) {
    io.stdout('');
    io.stdout('Upgrade notes:');
    notes.forEach((line) => io.stdout(line));
  }

  const framework = options.framework ?? config.framework;
  const created = steps.filter((step) => step.action === 'create');
  const { css, scripts } = loadOrder(created);
  usageLines(framework, css, scripts).forEach((line) => io.stdout(line));
  // Copied files import packages at the registry version: say so when a component moves on.
  const changedEntries = selection.entries.filter(
    (entry) => components[entry.name] !== config.components[entry.name],
  );
  dependencyLines(
    dependenciesOf(changedEntries, project),
    project.packageManager,
    framework,
  ).forEach((line) => io.stdout(line));

  if (leftOver.length > 0) {
    io.stdout('');
    leftOver.forEach((path) =>
      io.stdout(`  ${'unused'.padEnd(18)} ${path} (delete it if nothing imports it)`),
    );
  }

  const conflicts = steps.filter((step) => step.state === 'conflict' && !step.resolved);
  if (conflicts.length > 0) {
    const owners = selection.entries
      .filter((entry) =>
        entry.files.some((file) =>
          conflicts.some((step) => step.path === `${config.paths[file.target]}/${file.path}`),
        ),
      )
      .map((entry) => entry.name)
      .join(' ');
    io.stdout('');
    io.stdout(
      `conflict means you changed the file and 231UI changed it too. Your file was kept. Run 231ui diff ${owners} to see both versions, merge by hand, then run 231ui update ${owners} --resolved.`,
    );
  }

  const counts = new Map<string, number>();
  for (const step of steps) {
    const key = step.resolved ? 'resolved' : COUNT_KEYS[step.state];
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  io.stdout('');
  io.stdout(`Summary: ${summary(counts, COUNT_ORDER)}.`);

  if (options.strict && conflicts.length > 0) {
    io.stderr(
      `error: ${conflicts.length} file${conflicts.length > 1 ? 's are' : ' is'} in conflict (--strict).`,
    );
    return 1;
  }
  return 0;
}

const COUNT_KEYS: Record<FileState, string> = {
  same: 'unchanged',
  missing: 'created',
  outdated: 'updated',
  customised: 'kept (customised)',
  conflict: 'conflict',
  untracked: 'kept (untracked)',
};

const COUNT_ORDER = [
  'updated',
  'created',
  'unchanged',
  'kept (customised)',
  'kept (untracked)',
  'resolved',
  'conflict',
];
