# Changelog

All notable changes to this project are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project will follow [Semantic Versioning](https://semver.org/) from its first release. Dataset changes are listed under **Data**.

## [Unreleased]

### Added

- `@231ui/cli` (ADR-0013): the `231ui` command copies components into a project as editable files. `init` writes `231ui.json` and copies the tokens; `add <name…>` copies components with everything they require and prints the `<link>`, `<script>` or `import` lines to load them; `list` shows all 24 entries. Works offline from a registry inside the package, never installs packages (it prints how to install `@231ui/core` from the tarballs, or an import map), never deletes files, never writes outside the project, and skips files you changed unless `--overwrite`. Options: `--dry-run`, `--strict`, `--cwd`, `--css-dir`, `--web-dir`, `--base`, `--framework`. No runtime dependencies.
- `@231ui/cli` `diff` and `update` (ADR-0014): `231ui diff [name…]` shows the state of each copied file (`same`, `missing`, `outdated`, `customised`, `conflict`, `untracked`) and a unified diff against the installed version, with `--strict` for CI; `231ui update [name…]` updates files you did not change, creates files a component now needs, keeps files you changed, lists files no longer used, never deletes and never downgrades, and prints each component's upgrade notes. `--resolved` records a conflict you merged by hand. `231ui.json` schema 2 records each copied component's version; schema 1 files are migrated. Registry schema 2 adds upgrade notes (`changes`) per entry.
- `pnpm release:pack` packs `231ui-cli-<version>.tgz`; `pnpm test:starters cli` installs it from the tarball in a clean project, copies components, checks that a customised file is kept and tests the page in Playwright with axe-core. New `starters/cli`.
- Docs: CLI page; installation and getting started link to it.
- Roadmap: Milestones 5b (CLI and source registry), 5c (CLI `diff` and `update`) and 5d (React and Vue adapters), before the Liberia components.
- `@231ui/css` general components: checkbox and radio (`lr-choice`, `lr-checkbox`, `lr-radio`), card, badge, alert, table, skeleton, navbar, sidebar and pagination, plus styles for the dialog, dropdown, tabs and toast elements. Navbar and sidebar menus use native `<details>` and need no JavaScript.
- `@231ui/web` interactive elements (ADR-0011): `<lr-dialog>` (native modal `<dialog>`, readable inline without JavaScript or below the baseline), `<lr-dropdown>` (disclosure on `<details>`), `<lr-tabs>` (ARIA tabs built from stacked sections) and `<lr-toast-region>` with `toast()` and `data-lr-toast` buttons. New entry points `@231ui/web/dialog`, `/dropdown`, `/tabs`, `/toast`; React typings for the new elements.
- Docs pages, live examples and Playwright and axe-core tests for every new component; `examples/html/components.html`.
- Documentation website (`apps/docs`, ADR-0010): Astro 7 static site built with 231UI itself; landing page, getting started, installation, framework guides marked tested or untested, component pages with live examples and copyable code, API reference, tokens and theming, data provenance, accessibility, Pagefind search, sandboxed playground, light/dark/auto themes, mobile navigation; repository Markdown (changelog, ADRs, roadmap, contributing) rendered from source. Strict CSP with no inline scripts or styles; every page under its page-weight budget.
- Testing: `pnpm test:docs` runs Playwright and axe-core on every docs page in both themes, in Chromium, Firefox, WebKit, mobile and without JavaScript; content tests check that every public export and CSS component is documented.
- Developer preview distribution (ADR-0009): all packages versioned `0.1.0-alpha.0` in lockstep (`pnpm version:set`); `pnpm release:pack` builds a versioned artifact folder with package tarballs, CDN files, JSON datasets, `SHA256SUMS`, a manifest and npm/pnpm override snippets.
- Starters for client projects: plain HTML, React 19 + Vite, Next.js 16 App Router (`starters/`), with `pnpm test:starters` installing the packed tarballs in a clean project outside the repository (npm and pnpm) and running Playwright and axe-core smoke tests, including a hydration check.
- `@231ui/web/react`: types-only JSX declarations for React 19 and Next.js; `@types/react` is an optional peer dependency.
- Client integration guide: installation, verification, React, Next.js, production checklist, upgrade and rollback.
- CI: starter job; versioned artifacts uploaded on every push to `main` and on manual runs.
- Monorepo foundation: pnpm workspaces, TypeScript (strict), ESLint, Prettier, Vitest, GitHub Actions CI, Dependabot.
- `@231ui/data`: Liberia numbering plan, 15 counties (ISO 3166-2:LR), LRD and USD currencies, each with provenance metadata; JSON exports for non-JavaScript consumers.
- `@231ui/core`: `parsePhone`, `isValidPhone`, `normalizePhone`, `formatPhone`, `findNumberBlock`; `getCounties`, `getCounty`, `isCountyCode`; `parseMoney`, `createMoney`, `formatMoney`, `formatCurrency`, `toDecimalString`, `getCurrency`, `getCurrencies`, `isCurrencyCode`; self-contained browser bundle.
- `@231ui/tokens`: DTCG-style design tokens with light and dark themes, generated CSS, JSON and typed JS; WCAG 2.2 contrast tests.
- `@231ui/css`: field, label, hint, error, fieldset, input, textarea, select, button (primary, secondary, ghost, danger; sm, lg, block), input group and visually-hidden styles; optional base stylesheet.
- Examples: plain HTML (no JavaScript), vanilla JavaScript, Node.js.
- `@231ui/web`: `<lr-phone-input>`, `<lr-county-select>` and `<lr-currency-input>` light-DOM custom elements that enhance native controls; per-element entry points; classes-only entry; ES module and classic-script browser bundles; English default messages with per-instance overrides.
- `@231ui/core`: `parseCountyCode()` for strict ISO code validation; `formatMoney()` accepts `display: 'none'` for amounts without a currency marker.
- ADR-0008: form value contract for web components (raw values submitted; opt-in formatting and normalized hidden fields).
- Examples: web components (classic script, works from `file://`) and React 19 with Vite.
- Testing: Playwright end-to-end tests in Chromium, Firefox, WebKit and a mobile viewport, with JavaScript disabled, on a slow network and at 320 px; axe-core checks in light and dark themes.
- Component documentation pages for the three elements.
- Documentation: architecture review, ADRs 0001–0007, brand guideline proposal, component API conventions, dataset sourcing plan, performance budgets, roadmap.

### Changed

- `231ui add` and `init` refuse to replace components copied by a newer CLI; `add` says which version of `@231ui/core` to keep when it is already installed.
- `pnpm test:starters` serves each starter on a free port instead of 4300, so a server from another project is never tested by mistake.
- ADR-0002: Commander.js is no longer planned; the CLI uses `node:util` `parseArgs`.
- Roadmap Milestone 5 complete; owner decision 7 recorded (build all of Milestone 5).
- Default theme: neutral black and white with a blue accent. New `gray` (0–1000) and `sky` palette scales; light: near-black text and primary buttons on white, `sky-600` accent and focus rings; dark: near-white text and primary buttons on true black, `sky-400` accent and focus rings. Status colours are unchanged. All pairs pass the contrast tests. To keep the earlier blue buttons, override `--lr-color-primary`, `--lr-color-primary-hover`, `--lr-color-primary-active` and `--lr-color-focus` (see the docs "Theming" page). The select arrow colour follows (`#7D7D7D`).
- Documentation site redesigned for the "Caret" brand proposal: true-black dark theme by default (Light and Auto remain) with a blue accent, Geist and Geist Mono fonts (self-hosted, OFL 1.1; site only), a live decoder on the landing page that reads a phone number, an amount or a county with `@231ui/core` and labels each part, a fading dot grid and blue glow behind the hero, the caret logo and favicon. A sticky, translucent header with a hamburger menu below 1024 px (the theme select moves into the menu), and a slimmer docs menu bar on phones. Page budgets now count fonts: 90 KB landing, 100 KB other pages (ADR-0010 amended).
- Documentation site: search opens in a dialog on every page ("/" or Ctrl/Cmd+K) with prose excerpts and blue highlights, and the `/search/` page matches it. The theme select is replaced by Dark, Light and System icons. Faster pages: no blur behind the header, pages prefetched on hover, cross-fades between pages, cached fonts, and the landing demo no longer retypes its sample after load.
- Brand guideline proposal v4, "Caret" (black, white and blue), with a new logo set in `docs/brand/logo/` and a logo sheet; awaiting written approval. The earlier logo concepts file is removed.
- Component reference pages moved from `docs/components/` to the documentation site; the old files point to the new pages.
- `pnpm version:set` also updates artifact paths in the docs site.
- Documentation site hosting moved from Cloudflare Pages to Vercel (ADR-0010 amended): deployed through Vercel's Git integration (pushes to `main` go to production). `apps/docs/vercel.json` holds the build settings and response headers. The manual deploy workflow is removed.
- `scripts/serve.mjs` takes an optional config argument and applies the `headers` rules of a `vercel.json` (exact paths and `/prefix/(.*)` only; other patterns fail), serving the root's `404.html` for missing pages. It no longer crashes when files change while it runs.
- Brand guideline proposal marked as rejected by the project owner; a new direction is pending.
- Roadmap reprioritized around a client-ready developer preview, a documentation website and a public alpha `v0.1.0-alpha.1`; outstanding blockers listed.
- Repository development now requires Node.js 22.23.4 or newer (was 22.12), for the planned documentation site toolchain. Package consumers are unaffected.
- `examples/react` uses the `@231ui/web/react` typings instead of a local declaration file.
- `scripts/serve.mjs` accepts an optional root directory.

### Fixed

- Docs site: the header logo link's accessible name now matches its visible text (WCAG 2.5.3).
- Docs site: long API names in headings no longer cause horizontal scrolling at 320 px.
- Docs site: the playground preview frame loads the base stylesheet, so dark theme text has enough contrast.
- Docs site: the search and playground "needs JavaScript" notes also show when the script fails to load, and hide once it runs.
- Docs site: Markdown task-list checkboxes are named after their item text.
- Docs tests: theme selector lookup is exact, and the copy-button test tolerates the Windows clipboard's line endings.

### Data

- Phone numbering plan `2025.05.22`, from LTA communications published by the ITU (8 Feb 2023 – 22 May 2025). Status: verified-primary (French edition reviewed).
- Counties `2026.12.18`. Status: verified-secondary; ISO OBP and LISGIS confirmation pending.
- Currencies `2026.12.18`. Status: verified-secondary.
