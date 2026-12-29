# 0014. CLI diff and update: per-component versions, file states, upgrade notes, no merging

- Status: Accepted
- Date: 2026-12-29
- Amends: [ADR-0013](0013-cli-and-registry.md)

## Context

ADR-0013 lets people copy components with `231ui add` and edit them. Copies do not update themselves: after a 231UI upgrade, re-running `add` updates untouched files and skips customised ones, but says nothing about what changed. The product brief asks the CLI to "show file changes, never overwrite customized files silently" (roadmap Milestone 5c).

What the CLI knows about a copied file:

- its bytes on disk,
- the SHA-256 recorded in `231ui.json` when the CLI last wrote it,
- the bytes of the registry version inside the installed CLI.

It does **not** know the bytes of the version that was copied: the registry ships only its own version.

## Options considered

| Question                               | Option                                                                | Verdict                                                                                                                                  |
| -------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Which components to update             | Infer from recorded files                                             | Rejected as the main record: shared files (`internal/dom-guards.js`) make it ambiguous. Kept for migrating old files.                    |
|                                        | **Record `components: { name: version }` in `231ui.json` (schema 2)** | **Chosen**: explicit, and gives each component the version its upgrade notes start from.                                                 |
| Customised files that changed upstream | Three-way merge                                                       | Rejected for now: needs the copied version's bytes. Storing pristine copies doubles the project's files; a remote history needs hosting. |
|                                        | **Keep the file, report a `conflict`, show the diff**                 | **Chosen**. The person merges by hand (or with their Git diff) and records it with `update <name> --resolved`.                           |
| Diff implementation                    | A diff library                                                        | Rejected: the CLI has no runtime dependencies (ADR-0013).                                                                                |
|                                        | **A small Myers line diff with unified output (`src/diff.ts`)**       | **Chosen**: about 150 lines, pure and tested; copied files are a few KB.                                                                 |
| What changed and why                   | Link to the changelog                                                 | Not enough on its own: the changelog is per release, not per component.                                                                  |
|                                        | **Upgrade notes per entry in the registry (`changes`, schema 2)**     | **Chosen**: `update` prints the notes between the copied version and the new one.                                                        |

## Decision

1. **`231ui.json` schema 2** adds `components: { "<name>": "<version>" }`: every entry `init`, `add` or `update` copied, with the registry version it came from. Schema 1 files are still read: an entry counts as copied when a file that belongs to it alone is recorded (or, for an entry with only shared files, all of them), at the schema 1 `version`. The next write saves schema 2. A file with a newer schema is an error and is never rewritten; an older CLI rejects schema 2 with its existing "unknown field" error, so the CLI and the copies are upgraded together.
2. **File states**, from the file on disk, its recorded hash and the registry hash (`src/status.ts`, pure):

   | State        | Condition                            | `update` does        |
   | ------------ | ------------------------------------ | -------------------- |
   | `same`       | disk = registry                      | nothing              |
   | `missing`    | no file on disk                      | creates it           |
   | `outdated`   | disk = recorded ≠ registry           | replaces it          |
   | `customised` | disk ≠ recorded, recorded = registry | keeps it             |
   | `conflict`   | disk ≠ recorded ≠ registry           | keeps it, reports it |
   | `untracked`  | not recorded, exists, ≠ registry     | keeps it             |

3. **`231ui diff [name…]`** prints one state per file and a unified diff (three lines of context; `-` your copy, `+` 231UI) for each file that differs. A file that differs only in CRLF versus LF line endings is reported as such. Files over 5,000 lines, or diffs over 2,000 changed lines, are not shown. It writes nothing. `--strict` exits with code 1 when a file is `missing`, `outdated` or in `conflict`.
4. **`231ui update [name…]`** works on the named components, or every recorded one, with their **current** requirements, so a requirement added in a new version is created and its load line printed. It never overwrites a changed file (`add <name> --overwrite` stays the explicit way), never deletes (files no recorded component uses are listed as `unused`, and dropped from the record once the person deletes them), reports components the registry no longer has, and never downgrades: a component recorded with a newer version than the registry is skipped (SemVer 2.0 precedence, `src/semver.ts`). A component with a `conflict` keeps its old version, so its notes are shown again. `--resolved` (with names) records the named components' conflicting files against the new version once the person has merged them. `--strict` exits with code 1 on a conflict. `add` and `init` also refuse to replace a component copied by a newer CLI.
5. **Registry schema 2** adds `changes: [{ version, note }]` to every entry, oldest first, maintained in `packages/cli/build/entries.json`. Notes are plain text of at most 300 characters without control characters, and no newer than the registry; the generator checks the finished manifest with the CLI's own validator. A release that changes an entry's CSS or element output adds a note (CONTRIBUTING).
6. Everything else in ADR-0013 holds: offline, no prompts, no package manager runs, path checks before every read and write (including symlink and junction escapes on reads), checksums on every registry read, plain-text output where each line starts with a word.

## Consequences

- People can see what an upgrade changes before taking it, and CI can check that copies are current (`diff --strict`).
- Customised files that changed upstream need a manual merge. A later ADR can add a content-addressed history of past file versions to the registry, which would allow three-way merges and "what changed upstream" diffs without the person's copy.
- Every file's header line carries the version, so every copied file is `outdated` after any upgrade, even when its code did not change. That is accurate (the bytes differ) and harmless for untouched files; for customised files it means every upgrade reports a conflict. If that proves noisy, the header can drop the version in a later release.
- Registry and config schemas are versioned; the CLI reads only registry schema 2 (it ships with its own registry) and config schemas 1 and 2.
