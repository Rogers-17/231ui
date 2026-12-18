# Roadmap and implementation checklist

Milestones are **gated**: a milestone starts only after the previous one passes `pnpm check`, has tests and documentation, and has no open blocking issues. Dates are targets, not commitments; correctness beats schedule (brief §10).

Legend: ✅ done · 🟡 in progress · ⬜ not started · ⛔ blocked

## Milestone 1: Foundation ✅ (2026-12-18)

Maps to brief week 1 plus the non-component half of week 2.

- ✅ Architecture review of the brief ([review](architecture/review.md))
- ✅ Architecture decision records 0001–0007 ([ADRs](adr/README.md))
- ✅ Brand guideline **proposal** and logo concepts ([brand](brand/guidelines.md)), awaiting approval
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

## Milestone 2: Vertical slice components ⬜

- ⬜ `@231ui/web` package with a small internal base class (ADR-0001)
- ⬜ `<lr-phone-input>`: enhance mode, blur formatting, `lr-validate`, Constraint Validation API
- ⬜ `<lr-county-select>`: enhance mode; render mode generates the 15 options
- ⬜ `<lr-currency-input>`: currency select + amount, exact parsing, `money` getter
- ⬜ Resolve the form value contract (normalized hidden field), recorded as an ADR
- ⬜ CDN bundle `231ui.js` and per-component entry points; size budgets
- ⬜ Playwright: Chromium, Firefox, WebKit; mobile viewport; throttled network; no-JS run
- ⬜ axe-core automated checks; manual NVDA/TalkBack pass
- ⬜ React 19 example app (Vite) consuming the custom elements; typed JSX declarations
- ⬜ Component docs pages (Markdown) with copyable code

## Milestone 3: Localization and finance components ⬜

- ⛔ DistrictSelect: blocked on a licensed district dataset ([plan](data/sourcing-plan.md#districts-blocking-districtselect))
- ⬜ AddressInput (community, street, junction, landmark; all optional except as configured)
- ⬜ CurrencyDisplay
- ⬜ MobileMoneySelect, MobileMoneyInput (phone-number accounts; no provider inference)
- ⬜ PaymentStatus (pending / successful / failed / cancelled; application-supplied)
- ⬜ Receipt: printable, dual-currency, explicit amounts, optional supplied FX metadata; print CSS tests

## Milestone 4: Connectivity, sharing, distribution ⬜

- ⬜ OfflineBanner (hints only; accessible live-region announcements)
- ⬜ WhatsAppButton (`wa.me` link, encoded message; no default payload)
- ⬜ Registry manifest schema and validation (no scripts, path-safe)
- ⬜ CLI: `init`, `add`, `list`, `--dry-run`, overwrite protection
- ⬜ Documentation site (low-JS static generator; see ADR-0002)
- ⬜ Vue example; Laravel/PHP server-rendered example using the JSON datasets

## Milestone 5: Hardening ⬜

- ⬜ Full accessibility audit; browser matrix incl. low-end Android device testing
- ⬜ Performance review on throttled 3G
- ⬜ Pilot integrations, **only with explicit authorization** from each project owner

## Milestone 6: v0.1.0 release ⬜

Release gates (brief §11), all required:

- ⬜ Project owner approves name, brand, license holder and scope
- ⬜ npm scope `@231ui` and package names secured by the project owner
- ⬜ Dataset licenses confirmed
- ⬜ Trusted publishing with provenance configured; Changesets adopted
- ⬜ `"private": true` removed from packages approved for release
- ⬜ Versioned docs and CDN URLs (jsDelivr/unpkg serve npm releases; no infrastructure needed)

## Decisions needed from the project owner

1. Copyright holder line in `LICENSE` (currently "231UI contributors").
2. GitHub organization and repository URL (not yet referenced anywhere, deliberately).
3. Security and Code of Conduct contact addresses.
4. Brand proposal approval.
5. Whether maintainers may contact LTA, LISGIS and CBL on the project's behalf for data confirmation.
