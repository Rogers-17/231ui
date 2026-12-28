// Decides what to do with each file, without touching the disk (ADR-0013):
//   missing                              → create
//   same bytes as the registry           → unchanged
//   unchanged since the CLI wrote it     → update
//   changed by the person, or unknown    → skip (or overwrite with --overwrite)
// Nothing is ever deleted.

export type Action = 'create' | 'update' | 'unchanged' | 'skip' | 'overwrite';

export interface PlannedFile {
  /** Project-relative POSIX path. */
  readonly path: string;
  readonly bytes: Uint8Array;
  readonly sha256: string;
  /** True when the file belongs to a component the person named. */
  readonly requested: boolean;
}

export interface Step extends PlannedFile {
  readonly action: Action;
}

export interface PlanInput {
  readonly files: readonly PlannedFile[];
  /** sha256 of the file now on disk, or `null` when it does not exist. */
  readonly current: (path: string) => string | null;
  readonly recorded: Readonly<Record<string, string>>;
  readonly overwrite: boolean;
}

function decide(
  file: PlannedFile,
  current: string | null,
  recorded: string | undefined,
  overwrite: boolean,
): Action {
  if (current === null) return 'create';
  if (current === file.sha256) return 'unchanged';
  if (recorded !== undefined && current === recorded) return 'update';
  return overwrite ? 'overwrite' : 'skip';
}

/** One step per distinct path, in first-seen order. */
export function planWrites(input: PlanInput): Step[] {
  const byPath = new Map<string, PlannedFile>();
  for (const file of input.files) {
    const seen = byPath.get(file.path);
    if (seen === undefined) byPath.set(file.path, file);
    else if (file.requested && !seen.requested) byPath.set(file.path, { ...seen, requested: true });
  }
  return [...byPath.values()].map((file) => ({
    ...file,
    action: decide(file, input.current(file.path), input.recorded[file.path], input.overwrite),
  }));
}

/** True when the step writes to disk. */
export const writes = (step: Step): boolean =>
  step.action === 'create' || step.action === 'update' || step.action === 'overwrite';

/** The recorded hashes after the steps: skipped files keep their old record. */
export function recordAfter(
  recorded: Readonly<Record<string, string>>,
  steps: readonly Step[],
): Record<string, string> {
  const next: Record<string, string> = { ...recorded };
  for (const step of steps) {
    if (step.action !== 'skip') next[step.path] = step.sha256;
  }
  return next;
}
