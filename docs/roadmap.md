# Roadmap and implementation checklist

**Reprioritized 2026-12-19:** 231UI is needed in a client project now. The order is: a usable developer preview, then the documentation website, general UI components, Liberia-specific components and launch tooling, leading to a public alpha `v0.1.0-alpha.1`.

Milestones 3 to 7 may overlap when the project owner approves. Release milestones (8 and 9) stay **gated**: each starts only after the previous milestones pass `pnpm check`, `pnpm test:e2e` and `pnpm test:starters`, have tests and documentation, and have no open blocking issues. Dates are targets, not commitments; correctness beats schedule (brief §10).

Legend: ✅ done · 🟡 in progress · ⬜ not started · ⛔ blocked

## Milestone 1: Foundation ✅ (2026-12-18)

- ✅ Architecture review of the brief ([review](architecture/review.md))
- ✅ Architecture decision records 0001–0007 ([ADRs](adr/README.md))
- ✅ Brand guideline **proposal** and logo concepts: first proposal **rejected by the project owner on 2026-12-21**
- ⬜ Brand proposal v4, "Caret" ([brand](brand/guidelines.md)): black, white and blue, drafted 2026-12-22 after "+231 Signal" and the indigo-and-marigold v3 were turned down the same day; applied to the docs site and the default theme; **awaiting written approval**
- ✅ Component API conventions ([conventions](conventions/component-api.md))
- ✅ Dataset sourcing plan ([data](data/sourcing-plan.md))
- ✅ pnpm workspace, TypeScript, ESLint, Prettier, Vitest, GitHub Actions CI, Dependabot
- ✅ `@231ui/data`: numbering plan (LTA/ITU, verified), counties, currencies, with provenance and JSON exports
- ✅ `@231ui/core`: phone parsing, validation and formatting; county lookup; exact money parsing and formatting; browser bundle
- ✅ `@231ui/tokens`: DTCG-style tokens, light/dark themes, generator, contrast tests
- ✅ `@231ui/css`: field, input, textarea, select, button, input group, utilities; optional base
- ✅ Examples: plain HTML (no JS), vanilla JS (browser bundle), Node.js
- ✅ Size budgets enforced in CI
- ✅ Name check: `231ui` and `@231ui/*` show no published npm packages (scope ownership **unverified**)

## Milestone 2: Vertical slice components 🟡

Implemented 2026-12-18; closes after the manual screen reader pass.

- ✅ `@231ui/web` package with a small internal base class (ADR-0001)
- ✅ `<lr-phone-input>`, `<lr-county-select>`, `<lr-currency-input>`
- ✅ Form value contract ([ADR-0008](adr/0008-form-value-contract.md))
- ✅ Browser bundles (ES module and classic script) and per-element entry points; size budgets
- ✅ Playwright: Chromium, Firefox, WebKit; mobile viewport; slow network; no-JS run; 320 px reflow
- ✅ axe-core automated checks in light and dark themes, default and error states
- ⬜ Manual NVDA or TalkBack pass (needed before any element is labelled stable)
- ✅ React 19 example app (Vite) with typed JSX
- ✅ Component docs pages (Markdown) with copyable code

## Milestone 3: Developer preview, client-ready 🟡

Goal: install 231UI in a client project before the npm release. Decision: [ADR-0009](adr/0009-pre-release-distribution.md).

- ✅ Lockstep version `0.1.0-alpha.0` for all five packages (`pnpm version:set`); still `"private": true`
- ✅ Development Node floor raised to 22.23.4 (ADR-0009 amends ADR-0007)
- ✅ `pnpm release:pack`: versioned artifact folder with tarballs, CDN files, JSON data, `SHA256SUMS`, manifest and npm/pnpm override snippets
- ✅ Every `@231ui/*` dependency pinned to local tarballs in consumer projects (protects against scope squatting)
- ✅ Starters: plain HTML, React 19 + Vite, Next.js 16 App Router (`starters/`)
- ✅ `pnpm test:starters`: clean install outside the repository with npm and pnpm, build, Playwright and axe-core smoke tests, hydration check
- ✅ `@231ui/web/react`: types-only JSX declarations
- ✅ [Client integration guide](guides/client-integration.md): install, production, upgrade, rollback
- ✅ CI: starter job; versioned artifacts uploaded on every push to `main`
- ⬜ First artifact cut from a committed, clean tree, handed to the client project

## Milestone 4: Documentation website 🟡

- ✅ ADR-0010: Astro 7 static site in `apps/docs`, no UI framework islands, Pagefind search, Vercel hosting (amended 2026-12-21; was Cloudflare Pages)
- ✅ Landing page, getting started, installation (HTML/CDN, npm, preview tarballs)
- ✅ Framework guides marked **tested** or **untested**: HTML, React, Next.js (tested by starters); Vue, Angular, Svelte (untested until a starter test exists)
- ✅ Component pages with live previews and copyable code from one source per example; API references
- ✅ Localization utilities, data provenance, design tokens and theme customization
- ✅ Light, dark and auto themes; mobile navigation; component search
- ✅ Interactive playground (sandboxed, local bundles, nothing stored or sent)
- ✅ Changelog and contribution pages generated from the repository files
- ✅ SEO (titles, descriptions, sitemap, canonical URLs) and accessibility (axe-core on every page template)
- ✅ Deployment configuration for Vercel's Git integration (`apps/docs/vercel.json`, Root Directory `apps/docs`; pushes to `main` deploy to production)
- ⬜ First deploy to `231ui.mohammednrogers.online`: needs the "Caret" brand proposal approved in writing, approved landing copy, and the Vercel project, its `DOCS_SITE_URL` variable and the DNS record set up by the owner

## Milestone 5: General UI components ✅ (2026-12-23)

CSS first, on native elements; JavaScript only where an accessible pattern requires it. Decision: [ADR-0011](adr/0011-interactive-components.md). Every component is **experimental** until the manual screen reader pass.

- ✅ CSS audit: `[hidden]` restored on every class that sets `display` (button, field, label, error, input, textarea, select, input group and all new components), enforced by a CSS test
- ✅ CSS only: Checkbox and Radio (native controls, `.lr-choice`), Textarea (audited), Card, Badge, Alert, Navbar, Sidebar, Table, Skeleton, Pagination
- ✅ Interactive: `<lr-dialog>`, `<lr-dropdown>`, `<lr-tabs>`, `<lr-toast-region>` and `toast()` (light DOM; no-JavaScript and below-baseline behaviour tested)
- ✅ Size budget review: CSS 5.9 KB of 6 KB, web bundles 8.5 KB of 10 KB; no budget raised, no bundle split (see [performance](architecture/performance.md))
- ✅ Docs page, live examples and browser tests for every component

## Milestone 5b: CLI and source registry ✅ (2026-12-28)

Moved ahead of the Liberia components by the project owner on 2026-12-23 (taken out of Milestone 7). Decision: [ADR-0013](adr/0013-cli-and-registry.md).

- ✅ `@231ui/cli` (`231ui` command): `init`, `add`, `list`, with `--dry-run`, `--overwrite`, `--strict` and directory overrides; no prompts, no network, no package manager runs
- ✅ Offline registry inside the CLI package, generated from the built CSS and web output; every component has an entry (test-enforced)
- ✅ Overwrite protection (`231ui.json` file hashes) and path safety (no writes outside the project, no symlink escapes, never deletes)
- ✅ CLI tarball in `pnpm release:pack`; clean-project install check in `pnpm test:starters`
- ✅ CLI docs page; installation guide updated

## Milestone 5c: CLI diff and update ✅ (2026-12-29)

Decision: [ADR-0014](adr/0014-cli-diff-and-update.md).

- ✅ `231ui diff [name…]`: a state per file (`same`, `missing`, `outdated`, `customised`, `conflict`, `untracked`) and a unified diff against the registry version; `--strict` for CI
- ✅ `231ui update [name…]`: updates files the person has not changed, creates new requirements, keeps customised and conflicting files, never deletes, never downgrades; `--resolved` after a manual merge
- ✅ Upgrade notes per component in the registry (`changes`), printed by `update`
- ✅ `231ui.json` schema 2 with per-component versions; schema 1 files migrate on the next write
- ⬜ Three-way merging of conflicting files: needs a history of past file versions (future ADR)

## Milestone 5d: React and Vue adapters ⬜

Thin wrappers only (AGENTS §5): no duplicated validation or behaviour, the custom elements stay the source of truth.

- ⬜ ADR for the adapter API (props, events, refs, SSR)
- ⬜ `@231ui/react`: components such as `<Dialog>`, `<Tabs>`, `<PhoneInput>` wrapping the elements; React 19 and Next.js App Router tested by starters
- ⬜ `@231ui/vue` after the React adapter, with a starter test
- ⬜ Adapters installable with `231ui add --framework react` (copied source) as well as from the package

## Milestone 6: Liberia-specific components ⬜

- ⬜ AddressInput (community, street, junction, landmark: free text; county from CountySelect)
- ⬜ CurrencyDisplay
- ⬜ MobileMoneyInput (phone-number accounts via `parsePhone`; no provider inference)
- ⬜ MobileMoneySelect (providers supplied by the application until a verified CBL list exists)
- ⬜ PaymentStatus (pending / successful / failed / cancelled; supplied by the application)
- ⬜ Receipt: printable, dual-currency, explicit amounts, optional supplied FX metadata; print CSS tests
- ⬜ OfflineBanner (hints only; accessible announcements)
- ⬜ WhatsAppButton (`wa.me` link, encoded message; no default payload)
- ⛔ DistrictSelect: blocked on a licensed district dataset ([plan](data/sourcing-plan.md#districts-blocking-districtselect))

## Milestone 7: Launch preparation ⬜

Prepared only. Nothing is published or deployed in this milestone.

- ⬜ ADR-0012: Changesets (fixed group, `alpha` pre mode); npm trusted publishing with provenance; manual approval gates
- ⬜ Publish workflow (`workflow_dispatch`, protected environment, dry run by default)
- ⬜ Automated documentation deployment (protected environment)
- ⬜ Versioned CDN: docs-hosted `/cdn/<version>/` before npm; jsDelivr/unpkg after
- ⬜ Release checklist (`docs/release-checklist.md`)

## Milestone 8: Public alpha `v0.1.0-alpha.1` ⬜

All required:

- ⬜ Project owner approves name, brand, license holder, scope and public claims, in writing
- ⬜ npm scope `@231ui` and package names secured by the project owner
- ⬜ `pnpm check`, `pnpm test:e2e`, `pnpm test:starters` green on the release commit
- ⬜ APIs documented as experimental; known gaps listed
- ⬜ `"private": true` removed only from packages approved for release
- ⬜ Publish and deploy, only with explicit approval at that time

## Milestone 9: Hardening and `v0.1.0` ⬜

- ⬜ Manual screen reader pass; full accessibility audit
- ⬜ Low-end Android device testing; performance review on throttled 3G
- ⬜ Dataset licenses confirmed; counties and currencies confirmed against primary sources
- ⬜ Pilot integrations, **only with explicit authorization** from each project owner
- ⬜ Vue and server-rendered (Laravel/PHP) examples

## Outstanding blockers

| Blocker                                                                    | Blocks                                                             | Needed from               |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------- |
| Manual NVDA/TalkBack pass not done                                         | Labelling any component **stable** (the alpha ships experimental)  | Owner or a tester         |
| `@231ui` npm scope ownership unverified                                    | npm publishing; also why consumer overrides are mandatory          | Owner: create the npm org |
| Brand proposal v4 ("Caret") drafted 2026-12-22, not yet approved           | Public launch of the docs site                                     | Owner                     |
| Copyright holder, GitHub org/repo URL, security and conduct contacts       | `LICENSE`, package `repository` fields, docs footer, `SECURITY.md` | Owner                     |
| Dataset licenses unconfirmed; counties and currencies `verified-secondary` | `v0.1.0`                                                           | Owner or data volunteers  |
| Mobile money provider list not sourced from the CBL                        | A built-in provider list in MobileMoneySelect                      | Data volunteers           |
| No licensed district dataset                                               | DistrictSelect                                                     | Data volunteers           |

## Decisions needed from the project owner

1. Copyright holder line in `LICENSE` (currently "231UI contributors").
2. GitHub organization and repository URL (not yet referenced anywhere, deliberately).
3. Security and Code of Conduct contact addresses.
4. Approve, in writing, the "Caret" brand proposal v4 (2026-12-22) or ask for changes. The first proposal was rejected on 2026-12-21, and "+231 Signal" and the indigo-and-marigold v3 on 2026-12-22.
5. Whether maintainers may contact LTA, LISGIS and CBL on the project's behalf for data confirmation.
6. Decided 2026-12-21: the docs site is hosted on Vercel at `231ui.mohammednrogers.online`. Still open: confirm that the Vercel plan and its terms fit 231UI's use, then import the GitHub repository in Vercel (Root Directory `apps/docs`) and add the DNS record.
7. Decided 2026-12-23: build all of Milestone 5, in the roadmap's order (the client project does not set the order).
8. Decided 2026-12-23: build the CLI (Milestone 5b), then `diff`/`update` (5c) and the React and Vue adapters (5d), before the Liberia components.
