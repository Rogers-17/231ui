# Contributing to 231UI

Thank you for helping build 231UI. This guide covers setup, workflow and the standards every change must meet.

## Ways to help

- **Verify data.** If you can confirm or correct a dataset against an official source (LTA, LISGIS, CBL, ISO), that is the most valuable contribution right now. Use the **Data correction** issue template.
- **Test on real devices.** Low-cost Android phones, older browsers, slow networks.
- **Accessibility review** with screen readers (NVDA, TalkBack, VoiceOver).
- **Code and docs.** See issues labelled `good first issue`.

## Setup

Requirements: Node.js 22.23.4 or newer (22.x or 24.x LTS), and Git.

```bash
corepack enable      # installs the pnpm version pinned in package.json
pnpm install
pnpm check           # format, lint, typecheck, test, build, size, smoke: what CI runs
```

Useful scripts:

| Command                              | Does                                                            |
| ------------------------------------ | --------------------------------------------------------------- |
| `pnpm test` / `pnpm test:watch`      | Unit tests (Vitest) against TypeScript sources                  |
| `pnpm typecheck`                     | TypeScript in every package                                     |
| `pnpm lint` / `pnpm format`          | ESLint / Prettier (write)                                       |
| `pnpm build`                         | Build all packages in dependency order                          |
| `pnpm size`                          | Check gzip size budgets (after build)                           |
| `pnpm smoke`                         | Run the Node example against built output                       |
| `pnpm test:e2e:install`              | Download Playwright browsers (once)                             |
| `pnpm test:e2e`                      | Browser tests and axe-core checks (after build)                 |
| `pnpm release:pack`                  | Versioned artifact folder (after build)                         |
| `pnpm test:starters`                 | Install the tarballs into the starters and test (needs network) |
| `pnpm --filter @231ui-apps/docs dev` | Docs site with live reload at http://localhost:4321             |
| `pnpm test:docs`                     | Docs site browser and axe-core tests (after build)              |

## Repository layout

```text
packages/
  data/     datasets + provenance (TS source, JSON output)
  core/     validation and formatting (depends on data)
  tokens/   design tokens (JSON source → CSS/JSON/JS)
  css/      standalone stylesheet (depends on tokens)
  web/      custom elements (depends on core)
  cli/      231ui init/add/list and the offline source registry (ADR-0013)
apps/docs/  documentation website (Astro, private; ADR-0010)
examples/   html (no JS), vanilla-js, web-components, react, node
starters/   templates for client projects (outside the workspace; tested by test:starters)
tests/      Playwright end-to-end and starter smoke tests
docs/       architecture review, ADRs, brand, conventions, data plan, guides, roadmap
scripts/    repo tooling (clean, size budgets, versioning, release:pack, test:starters)
```

## Standards

### Every pull request

- Passes `pnpm check`.
- Adds or updates tests for behaviour changes.
- Updates docs and `CHANGELOG.md` (under **Unreleased**) for user-visible changes.
- For a new or changed component: updates its page in `apps/docs/src/content/docs/components/`, with at least one example in `apps/docs/src/examples/<component>/` (the same file is the live preview and the copyable code), and adds it to `apps/docs/src/lib/nav.ts`. `pnpm test` fails if a public export or CSS component has no page.
- For a new component: adds a registry entry in `packages/cli/build/entries.json`, so `231ui add` can copy it. `pnpm test` and `pnpm build` fail if a CSS component or element has no entry.
- For a change to a component's CSS or element output: adds an upgrade note to the entry's `changes` in `packages/cli/build/entries.json`, `{ "version": "<next release>", "note": "What changed and what to do." }`, oldest first, plain text, at most 300 characters. `231ui update` prints it to people who copied the component (ADR-0014).
- Keeps scope focused: one concern per pull request.
- Follows [Conventional Commits](https://www.conventionalcommits.org/) for commit messages, e.g. `feat(core): add formatPhone national style`, `fix(css): restore select arrow in RTL`, `data(phone): add 889 block (LTA 2025-05-22)`.

### Code

- TypeScript strict mode; no `any`. Explicit return types on exported functions.
- Core functions are pure: no I/O, globals or import side effects.
- Untrusted input returns a `Result`; programmer errors throw (see [conventions](docs/conventions/component-api.md)).
- Money uses `bigint` minor units or decimal strings, never floating point.
- CSS: single `lr-` class selectors; no `@layer`, `:where()`, `:has()` or nesting ([ADR-0003](docs/adr/0003-css-architecture-and-browser-baseline.md)). Only semantic colour tokens in components.

### Data changes

- Cite a **primary** source (regulator, statistics office, ISO). Secondary sources are supporting evidence only.
- Update the dataset's provenance (`version`, `sources`, `knownGaps`) in the same change.
- Never invent entries. Never use real people's phone numbers in tests or docs.
- See the [data sourcing plan](docs/data/sourcing-plan.md) and [ADR-0006](docs/adr/0006-datasets-and-validation.md).

### Accessibility

Follow the checklist in the [component conventions](docs/conventions/component-api.md#4-accessibility-requirements-every-component). Colour token changes must keep the contrast tests passing.

### Architecture decisions

Significant or hard-to-reverse choices need an ADR in `docs/adr/`. Propose it in the pull request; maintainers accept or request changes.

## Review and merging

- At least one maintainer review is required.
- Maintainers may ask to split large pull requests.
- Be patient and kind; see the [Code of Conduct](CODE_OF_CONDUCT.md).

## Releases

Nothing is published yet. Release gates are listed in the [roadmap](docs/roadmap.md#milestone-8-public-alpha-v010-alpha1-). All packages are `"private": true` until the project owner approves publishing.

Until then, preview builds are versioned artifact folders ([ADR-0009](docs/adr/0009-pre-release-distribution.md)):

```bash
pnpm version:set 0.1.0-alpha.0.1   # every package (including the CLI), plus paths in starters/
pnpm build
pnpm release:pack                  # artifacts/<version>/ (refuses to overwrite)
pnpm test:starters                 # clean install of the tarballs, outside the repository
```

Pack only from a committed, clean tree: `manifest.json` records `dirty: true` otherwise. How projects consume these folders: [client integration guide](docs/guides/client-integration.md).
