# Changelog

All notable changes to this project are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project will follow [Semantic Versioning](https://semver.org/) from its first release. Dataset changes are listed under **Data**.

## [Unreleased]

### Added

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

### Data

- Phone numbering plan `2025.05.22`, from LTA communications published by the ITU (8 Feb 2023 – 22 May 2025). Status: verified-primary (French edition reviewed).
- Counties `2026.12.18`. Status: verified-secondary; ISO OBP and LISGIS confirmation pending.
- Currencies `2026.12.18`. Status: verified-secondary.
