// `231ui diff [name…]`: how the copied files differ from this CLI's registry,
// as a status line per file and a unified diff for each changed file
// (ADR-0014). Reads only; writes nothing.
import { onlyLineEndingsDiffer, unifiedDiff } from '../diff.js';
import { sha256, type Registry } from '../registry.js';
import { fileState, FILE_STATES, type FileState } from '../status.js';
import {
  filesFor,
  openProject,
  readProjectFile,
  requireConfig,
  selectComponents,
  selectionLines,
  type Io,
} from './shared.js';

export interface DiffOptions {
  readonly strict: boolean;
}

interface Checked {
  readonly path: string;
  readonly state: FileState;
  readonly mine: Buffer | null;
  readonly theirs: Uint8Array;
}

const SHOWN: ReadonlySet<FileState> = new Set(['outdated', 'customised', 'conflict', 'untracked']);
const FAILS_STRICT: ReadonlySet<FileState> = new Set(['missing', 'outdated', 'conflict']);

/** `N same, N outdated, …` in state order, without zero counts. */
export function summary(counts: ReadonlyMap<string, number>, order: readonly string[]): string {
  return order
    .filter((key) => (counts.get(key) ?? 0) > 0)
    .map((key) => `${counts.get(key) ?? 0} ${key}`)
    .join(', ');
}

function diffLines(file: Checked, version: string): string[] {
  const mine = (file.mine ?? Buffer.alloc(0)).toString('utf8');
  const theirs = Buffer.from(file.theirs).toString('utf8');
  if (onlyLineEndingsDiffer(mine, theirs)) {
    return [`  ${file.path}: only the line endings differ (CRLF and LF); the content is the same.`];
  }
  const lines = unifiedDiff(mine, theirs, {
    oldLabel: `${file.path} (your copy)`,
    newLabel: `${file.path} (231UI ${version})`,
  });
  if (lines === null) {
    return [
      `  ${file.path}: too large or too different to show here. Compare it with your own diff tool.`,
    ];
  }
  return lines;
}

export function diff(
  io: Io,
  registry: Registry,
  names: readonly string[],
  options: DiffOptions,
): number {
  const project = openProject(io.cwd);
  const config = requireConfig(project, registry);
  const version = registry.manifest.version;
  const selection = selectComponents(config, registry, names);
  selectionLines(selection, version).forEach((line) => io.stdout(line));
  if (selection.entries.length === 0) {
    io.stdout(
      'Nothing to compare: 231ui.json lists no components. Copy one with 231ui add <name>.',
    );
    return 0;
  }

  const seen = new Set<string>();
  const checked: Checked[] = [];
  for (const file of filesFor(registry, selection.entries, config, new Set())) {
    if (seen.has(file.path)) continue;
    seen.add(file.path);
    const mine = readProjectFile(project, file.path);
    const state = fileState(
      mine === null ? null : sha256(mine),
      config.files[file.path],
      file.sha256,
    );
    checked.push({ path: file.path, state, mine, theirs: file.bytes });
  }

  io.stdout(`231UI ${version} compared with your copies:`);
  checked.forEach((file) => io.stdout(`  ${file.state.padEnd(11)} ${file.path}`));
  const changed = checked.filter((file) => SHOWN.has(file.state));
  if (changed.length > 0) {
    io.stdout('');
    io.stdout('Lines starting with - are in your copy; lines starting with + are in 231UI.');
    for (const file of changed) {
      io.stdout('');
      diffLines(file, version).forEach((line) => io.stdout(line));
    }
  }

  const counts = new Map<string, number>();
  checked.forEach((file) => counts.set(file.state, (counts.get(file.state) ?? 0) + 1));
  io.stdout('');
  io.stdout(`Summary: ${summary(counts, FILE_STATES)}.`);
  const named = names.length > 0 ? ` ${names.join(' ')}` : '';
  if ((counts.get('outdated') ?? 0) + (counts.get('missing') ?? 0) > 0) {
    io.stdout(`Next: run 231ui update${named} to copy the outdated and missing files.`);
  }
  if ((counts.get('conflict') ?? 0) > 0) {
    io.stdout(
      'conflict means you changed the file and 231UI changed it too. Merge the + lines you want by hand, then run 231ui update <name> --resolved.',
    );
  }

  const failing = checked.filter((file) => FAILS_STRICT.has(file.state)).length;
  if (options.strict && failing > 0) {
    io.stderr(
      `error: ${failing} file${failing > 1 ? 's are' : ' is'} missing, outdated or in conflict (--strict).`,
    );
    return 1;
  }
  return 0;
}
