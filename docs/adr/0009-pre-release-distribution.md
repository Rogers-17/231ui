# 0009. Pre-release distribution through versioned artifact folders

- Status: Accepted
- Date: 2026-12-19
- Amends: [0007](0007-esm-only.md) (development Node floor)

## Context

231UI is needed in a client project before the first npm release. Publishing is gated (roadmap, Milestone 8): the `@231ui` npm scope is not yet owned, the brand is not approved, and no package may drop `"private": true` without the project owner's approval.

A client project needs something it can install reproducibly, verify, upgrade and roll back. Two facts shape the solution:

1. `pnpm pack` rewrites `workspace:*` dependencies to exact versions. The packed `@231ui/core` depends on `@231ui/data@<version>`, and `@231ui/web` on `@231ui/core@<version>`. A clean project resolves those names from the **public registry**. Today that fails. If anyone registers the unclaimed scope, it would install their code instead (scope squatting).
2. The documentation site toolchain planned next (Astro 7) requires Node ≥ 22.23.4, above the repository's previous floor of 22.12.

## Options considered

| Option                                            | Verdict                                                                                     |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Publish prereleases to npm under a temporary name | Rejected: publishing needs approval and an owned scope; a temporary name becomes permanent. |
| Private registry (GitHub Packages, Verdaccio)     | Rejected for now: needs accounts, credentials and hosting.                                  |
| Git dependency on the repository                  | Rejected: needs a build on install, and the workspace layout is not installable as-is.      |
| **Versioned folder with tarballs and CDN files**  | **Chosen**: no services, works offline, verifiable, committed with the client project.      |

## Decision

### Versions

- The five packages (`data`, `core`, `tokens`, `css`, `web`) share one version (lockstep), set with `pnpm version:set <semver>`, which also updates the paths in `starters/`.
- The developer preview is `0.1.0-alpha.0`. Further preview cuts use `0.1.0-alpha.0.1`, `0.1.0-alpha.0.2`, …, which sort **before** the planned public alpha `0.1.0-alpha.1`.
- Packages stay `"private": true`. Packing works; publishing stays impossible.
- Changesets replaces `version:set` when publishing starts (ADR-0002 trigger).

### Artifact folder

`pnpm release:pack` (after `pnpm build`) writes `artifacts/<version>/`:

| Path                     | Contents                                                              |
| ------------------------ | --------------------------------------------------------------------- |
| `npm/`                   | One tarball per package                                               |
| `cdn/css/`, `cdn/js/`    | Stylesheets and browser bundles for pages without a build step        |
| `cdn/data/`              | JSON datasets for servers in other languages                          |
| `package-overrides.json` | npm and pnpm `package.json` snippets for this version                 |
| `manifest.json`          | Version, git commit, `dirty` flag, every file with size and gzip size |
| `SHA256SUMS`             | SHA-256 of every file, `sha256sum -c` format                          |
| `INSTALL.md`             | Copy of `docs/guides/client-integration.md`                           |

The script refuses to overwrite an existing version, refuses a stale build (banner version differs), checks every tarball against a file allowlist and checks that `@231ui/*` dependencies point at the same version. It records `dirty: true` when the working tree has uncommitted changes. Two runs on the same build produce identical checksums. CI uploads the folder as a workflow artifact on every push to `main`; that is storage, not publication.

### Consumer installation

- The client project vendors the folder (recommended path `vendor/231ui/<version>/`) and commits it.
- **Every `@231ui/*` name is overridden** to its local tarball (`overrides` for npm, `pnpm.overrides` for pnpm), including transitive ones. This is a security control, not a convenience. It stays mandatory until the scope is owned and the packages are published.
- `pnpm test:starters` proves this in a temporary directory outside the repository. It installs the HTML, React (Vite, npm and pnpm) and Next.js starters from the tarballs, asserts every installed `@231ui/*` entry in the lockfile is a `file:` tarball with an integrity hash, builds each starter and runs a Playwright smoke test with axe-core.
- Starters live in `starters/`, outside the pnpm workspace and the root lockfile, because they are templates copied into other projects.

### React typings

JSX typings for the elements ship as a types-only entry `@231ui/web/react`, with `@types/react >=19` as an optional peer dependency. It adds no runtime code and no React dependency.

### Development Node floor

Repository development requires Node ≥ 22.23.4 (was 22.12). This affects contributors only; it does not change what package consumers need.

## Consequences

- The owner can use 231UI in client work now, with installs that are reproducible (lockfile integrity hashes), verifiable (`SHA256SUMS`) and reversible (keep the previous folder).
- Upgrading means adding a folder and changing paths, which is more manual than `npm update`. That is acceptable for a preview and ends with the npm release.
- If a client project drops the overrides, installs fail or, once someone else owns the scope, install the wrong code. The integration guide states this prominently.
- Contributors on Node 22.12 to 22.23.3 must upgrade; `engine-strict=true` makes the failure explicit.
