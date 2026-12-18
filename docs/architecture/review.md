# Architecture review of the 231UI product brief

**Date:** 2026-12-18 · **Reviewed document:** [product-brief.md](../product-brief.md) · **Status:** accepted as the basis for Milestone 1

This review evaluates the architecture proposed in the product brief, identifies gaps, and records the adjustments adopted. Detailed reasoning for each adjustment lives in the [architecture decision records](../adr/README.md).

## Verdict

The proposed layering is sound and is kept: versioned data → framework-independent core → tokens and standalone CSS → Web Components → optional framework adapters. The brief's instincts on provenance, money precision, payment-UI boundaries and privacy are correct and are adopted as written.

Most of the changes below make the existing principles concrete enough to build on. A few reduce early tooling cost.

## What the brief gets right

- **Web first, frameworks optional.** HTML and CSS work alone, and JavaScript only enhances. This is the correct foundation for low-bandwidth, mixed-device audiences.
- **Shared core.** One validation implementation serves browsers, Node backends and future native apps, which prevents frontend and backend from disagreeing about what a valid phone number is.
- **Data provenance as a first-class concern.** Liberian reference data is scattered, and much of what circulates online is wrong. Treating provenance as a product feature is a differentiator.
- **Explicit money units and no implicit currency conversion.** This prevents the most common class of financial UI bugs.
- **Clear trust boundaries.** Payment UI is not payment processing, and connectivity hints are not sync guarantees.

## Gaps, risks and adopted recommendations

| #   | Gap or risk in the brief                                                                                                                    | Recommendation (adopted)                                                                                                                                                                                                                   | Record                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| 1   | Web Component strategy left open (Lit vs native; shadow DOM; ElementInternals; SSR).                                                        | Native custom elements in **light DOM** that **enhance real native form controls**. Forms submit, autofill and label association work without JavaScript and in every browser; SSR is plain HTML. No Lit runtime.                          | [ADR-0001](../adr/0001-web-components-light-dom.md)              |
| 2   | No browser support matrix. Old Android WebViews and proxy browsers (e.g. Opera Mini) are common on low-cost devices.                        | Defined baseline (Chrome/Edge 80, Firefox 78, Safari 14, Samsung Internet 13). Below it, pages degrade to working native HTML. CSS avoids features whose absence drops whole rule blocks (`@layer`, `:where()`, nesting).                  | [ADR-0003](../adr/0003-css-architecture-and-browser-baseline.md) |
| 3   | Example uses generic `ui-` classes, which collide easily with host sites.                                                                   | Single `lr-` namespace for classes, custom elements, custom properties and events. Class names cannot start with a digit, so `231-` is impossible.                                                                                         | [ADR-0003](../adr/0003-css-architecture-and-browser-baseline.md) |
| 4   | Dark mode unspecified. Automatic dark mode in a drop-in stylesheet would turn label text light on a host site's white page.                 | Light by default. Dark and OS-following modes are **opt-in** via `data-lr-theme`.                                                                                                                                                          | [ADR-0003](../adr/0003-css-architecture-and-browser-baseline.md) |
| 5   | Token format and pipeline unspecified.                                                                                                      | DTCG-style JSON source; small in-repo generator; CSS, JSON and JS outputs; WCAG contrast enforced by tests.                                                                                                                                | [ADR-0004](../adr/0004-design-tokens.md)                         |
| 6   | `formatCurrency(1500, 'LRD')` in the brief is ambiguous: dollars or cents?                                                                  | `bigint` minor units internally, decimal strings at boundaries, plain numbers rejected. Explicit `L$` / `US$` symbols because both currencies use `$`.                                                                                     | [ADR-0005](../adr/0005-money-representation.md)                  |
| 7   | "Verified numbering rules" without a validation-strictness policy or data-update policy.                                                    | Validate against the LTA's published allocations (ITU, 2023–2025). Strict by default, with an opt-out. Allocation is never presented as the subscriber's network. Semver rules for data updates.                                           | [ADR-0006](../adr/0006-datasets-and-validation.md)               |
| 8   | Early toolchain is heavy: Turborepo, Storybook, Next.js docs and Vite from day one.                                                         | pnpm workspaces + `tsc` + esbuild + lightningcss + Vitest now. Turborepo, Storybook and the docs site wait until there is enough to justify them. Example HTML pages serve as the playground.                                              | [ADR-0002](../adr/0002-repository-tooling.md)                    |
| 9   | Module format and Node support unspecified.                                                                                                 | ESM only, ES2020 target. CommonJS consumers on Node ≥ 20.19 / 22.12 can `require()` ESM.                                                                                                                                                   | [ADR-0007](../adr/0007-esm-only.md)                              |
| 10  | DistrictSelect is in the MVP, but no authoritative, licensed district dataset is identified. Administrative and electoral districts differ. | DistrictSelect is **blocked on data**, not code. Do not ship it with placeholder districts. See the [data sourcing plan](../data/sourcing-plan.md).                                                                                        | —                                                                |
| 11  | MobileMoneyInput "provider-aware validation" assumes per-provider account formats that are not publicly specified.                          | Mobile money accounts are validated as Liberian phone numbers. Provider choice is a user selection, never inferred from the prefix. Any provider-specific rule needs documented evidence.                                                  | [Sourcing plan](../data/sourcing-plan.md)                        |
| 12  | Error messages and localization strategy undefined.                                                                                         | Validators return **stable error codes** plus English developer messages. UI copy is supplied or overridden by the application.                                                                                                            | [Component API conventions](../conventions/component-api.md)     |
| 13  | Form value contract undefined (what does `<lr-phone-input>` submit?).                                                                       | Open decision for Milestone 2: raw text without JS; normalized E.164 with JS. Servers always re-validate with `@231ui/core`.                                                                                                               | [Component API conventions](../conventions/component-api.md)     |
| 14  | CDN host is a placeholder.                                                                                                                  | No infrastructure is needed. Once published, npm packages are served by public npm CDNs (jsDelivr, unpkg) at pinned versions. Self-hosting means copying `dist/` files.                                                                    | [Roadmap](../roadmap.md)                                         |
| 15  | Name and package availability unverified.                                                                                                   | On 2026-12-18 no npm package was published as `231ui` or `@231ui/{core,data,tokens,css,web}`. Ownership of the `@231ui` npm scope, domains and trademarks is **not** verified. All packages stay `"private": true` until release approval. | [Roadmap](../roadmap.md)                                         |

## Adjusted architecture

```mermaid
flowchart TD
  D["@231ui/data<br/>datasets + provenance<br/>(TS + JSON)"] --> C["@231ui/core<br/>validation · formatting<br/>(ESM, zero deps)"]
  T["@231ui/tokens<br/>DTCG JSON → CSS · JSON · JS"] --> S["@231ui/css<br/>231ui.css (no JS)"]
  C --> W["@231ui/web (Milestone 2)<br/>light-DOM custom elements<br/>enhancing native controls"]
  S --> W
  W --> H[Plain HTML / vanilla JS / server-rendered sites]
  W --> F[React · Vue · others<br/>via standard custom elements]
  C --> N[Node.js backends<br/>same validation as the browser]
  C --> R[Future React Native UI]
  T --> R
  W --> G[Registry + CLI<br/>Milestone 4]
  S --> G
  D -. JSON .-> X[Non-JS backends<br/>PHP · Python · Go]
```

Two refinements to the original diagram:

1. `@231ui/data` also publishes **language-neutral JSON** so PHP, Python and other backends can use the same datasets.
2. Framework integrations consume the same custom elements. Thin wrappers are added only where a framework needs them (e.g. typed props, `v-model`).

## Risks to monitor

- **Numbering plan changes.** The LTA allocated new blocks in 2024 and twice in 2025. Strict validation rejects numbers from blocks we have not shipped yet. Mitigation: a quarterly review of ITU communications, fast patch releases, and the `allowUnallocated` escape hatch.
- **Data licensing.** LISGIS and NEC dataset terms are unknown. Nothing is shipped without a known license.
- **Scope creep.** The roadmap in the brief lists more than 80 components. Milestones are gated: nothing in a milestone starts until the previous one's tests, docs and checks pass.
