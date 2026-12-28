# 0002. Repository tooling

- Status: Accepted (docs site amended by 0010; Commander.js dropped by 0013)
- Date: 2026-12-18

## Context

The brief proposes TypeScript, pnpm workspaces, optional Turborepo, Vite, Storybook, Next.js documentation, Vitest, Playwright, Commander.js and GitHub Actions. Every tool adds configuration, upgrades and security surface for a small volunteer team. The question is which tools to adopt **now** and which to defer until they pay for themselves.

## Decision

Adopt now:

| Need                          | Tool                                                      | Why                                                                                                                                  |
| ----------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Workspace and installs        | **pnpm workspaces** (version pinned via `packageManager`) | Strict dependency isolation catches undeclared dependencies; fast; reproducible lockfile.                                            |
| Library compilation           | **`tsc`** per package                                     | Emits readable ESM plus `.d.ts`; no bundler needed for npm consumers, who tree-shake per module.                                     |
| Browser bundles (CDN files)   | **esbuild**                                               | Small, fast, single-purpose. Produces the self-contained `231ui-core.min.js`.                                                        |
| CSS minification and lowering | **lightningcss**                                          | Minifies and lowers syntax to the browser baseline (ADR-0003).                                                                       |
| Tests                         | **Vitest**                                                | TypeScript-native; resolves workspace sources through the `@231ui/source` export condition, so tests never run against stale builds. |
| Lint and format               | **ESLint** (typescript-eslint strict) + **Prettier**      | Conventional, well-understood defaults.                                                                                              |
| CI                            | **GitHub Actions**                                        | Runs format, lint, typecheck, tests, build, size budgets and a Node smoke test on Node 22 and 24.                                    |

Deferred, with the trigger that brings each in:

| Tool                                                                     | Adopt when                                                                                                                                                               |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Playwright**                                                           | Milestone 2: the first custom elements need real-browser tests in Chromium, Firefox and WebKit.                                                                          |
| **Storybook**                                                            | Only if the HTML example pages stop being an adequate playground. With light-DOM components (ADR-0001), a static HTML page already shows every state.                    |
| **Docs site** (Next.js per the brief; Astro and Eleventy also evaluated) | Milestone 4, once there are components worth documenting interactively. Choose the option with the least client JavaScript, in keeping with the low-bandwidth principle. |
| **Turborepo**                                                            | When `pnpm -r` build times exceed about a minute or task caching is clearly needed.                                                                                      |
| **Changesets**                                                           | When packages are first published, for versioning and changelogs.                                                                                                        |
| **Commander.js**                                                         | Milestone 4 (CLI).                                                                                                                                                       |

### Source vs build resolution

Each package's `exports` declares a custom condition `@231ui/source` that points at `src/index.ts`. Type-checking and tests use it, so packages can be checked without building their dependencies first. Builds and consumers ignore the condition and get `dist/`.

### Release safety

Every package is `"private": true` until name ownership, licensing, credentials and maintainer approval are confirmed (brief §11). This makes an accidental `npm publish` impossible.

## Consequences

- Fewer tools to learn and patch now. Adding deferred tools later is cheap because nothing depends on them.
- `pnpm -r run build` builds in dependency order without caching, which is acceptable at four packages.
