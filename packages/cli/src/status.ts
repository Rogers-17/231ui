// The state of one copied file (ADR-0014), from the sha256 of the file on
// disk, the sha256 recorded in 231ui.json when the CLI last wrote it, and the
// sha256 of the registry version. Pure; used by `diff` and `update`.

export type FileState = 'same' | 'missing' | 'outdated' | 'customised' | 'conflict' | 'untracked';

export const FILE_STATES: readonly FileState[] = [
  'same',
  'missing',
  'outdated',
  'customised',
  'conflict',
  'untracked',
];

/**
 * - `same`: the file matches the registry
 * - `missing`: there is no file
 * - `outdated`: nobody changed it, and the registry has a newer version
 * - `customised`: changed in the project; the registry version is the one copied
 * - `conflict`: changed in the project, and the registry changed too
 * - `untracked`: not written by the CLI and different from the registry
 */
export function fileState(
  current: string | null,
  recorded: string | undefined,
  registry: string,
): FileState {
  if (current === null) return 'missing';
  if (current === registry) return 'same';
  if (recorded === undefined) return 'untracked';
  if (current === recorded) return 'outdated';
  return recorded === registry ? 'customised' : 'conflict';
}
