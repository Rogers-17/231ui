# @231ui/cli

Copies 231UI components into your project as files you can edit: CSS components, the custom elements and the design tokens. Like copying from the docs, but checked and repeatable.

Status: **experimental, unpublished** (`"private": true`). Until 231UI is on npm, install the CLI from the release tarball (see the client integration guide).

```bash
npm install -D ./vendor/231ui/0.1.0-alpha.0/npm/231ui-cli-0.1.0-alpha.0.tgz
npx 231ui init                 # 231ui.json + tokens.css
npx 231ui add card dialog      # copies the files and what they need
npx 231ui list                 # every component
npx 231ui diff                 # how your copies differ from this version
npx 231ui update               # update the copies you did not change
```

## Commands

| Command                  | What it does                                                                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `231ui init`             | Writes `231ui.json` and copies `tokens.css` (and `base.css` with `--base`).                                                                                               |
| `231ui add <name...>`    | Copies components and the components they require, then prints the `<link>`, `<script>` or `import` lines to load them and any packages they import.                      |
| `231ui list`             | Lists every component, what it also copies and which packages it imports.                                                                                                 |
| `231ui diff [name...]`   | Shows each copied file's state (`same`, `missing`, `outdated`, `customised`, `conflict`, `untracked`) and a unified diff against this version. Writes nothing.            |
| `231ui update [name...]` | Updates files you did not change, creates files a component now needs, keeps files you changed, lists unused files and prints upgrade notes. Never deletes or downgrades. |

| Option                               | Meaning                                                                                                                                                           |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--dry-run`                          | Show what would change; write nothing.                                                                                                                            |
| `--overwrite`                        | Replace files you changed. Without it they are skipped.                                                                                                           |
| `--strict`                           | Exit with code 1 if a file of a component you named was skipped; for `diff`, if a file is missing, outdated or in conflict; for `update`, on a conflict (for CI). |
| `--resolved`                         | `update` only, with names: record conflicting files you merged by hand against this version.                                                                      |
| `--cwd <dir>`                        | Project folder (default: the current folder).                                                                                                                     |
| `--css-dir <dir>`, `--web-dir <dir>` | `init` only: where CSS and element files go. Default `src/231ui/css` and `src/231ui/web` when the project has `src/`, else `231ui/css` and `231ui/web`.           |
| `--base`                             | `init` only: also copy the optional base styles.                                                                                                                  |
| `--framework <name>`                 | `none`, `react`, `next`, `vue`, `svelte` or `angular`. Detected from `package.json`; changes only the printed usage notes.                                        |
| `-h`, `--help`; `-v`, `--version`    | Help and version.                                                                                                                                                 |

## Safety

- **Offline.** The registry ships inside this package (`dist/registry/`), at the same version. The CLI makes no network calls.
- **Never installs packages.** Elements that validate input import `@231ui/core`; `add` prints how to install it from the tarballs with overrides, because before publishing `npm install @231ui/core` would ask the public registry for a scope 231UI does not own yet.
- **Never overwrites your changes silently.** `231ui.json` records a SHA-256 of every file the CLI wrote. A file you changed, or a file the CLI did not write, is skipped unless you pass `--overwrite`.
- **Never deletes files, and never writes outside the project**, including through symlinks.
- **Runs nothing from the registry.** The manifest is data only; unknown fields are rejected.

Decision records: ADR-0013 and ADR-0014 in the 231UI repository.
