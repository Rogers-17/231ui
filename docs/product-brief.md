# 231UI

> Built for Liberia. Designed for everyone.

**Status:** Planning / pre-MVP · **License:** MIT (proposed)

231UI is an open-source, framework-agnostic design system, UI component library and localization toolkit for Liberian digital products. Its mission is to help developers build accessible, mobile-first, low-bandwidth applications without repeatedly implementing Liberia-specific functionality. It is part of Mohammed N. Rogers's broader ambition to impact one million people by 2036.

This README is the initial product and engineering brief for Claude Code. Names, APIs, stack and schedules are proposals, not finalized commitments. Do not claim that 231UI is Liberia's first UI library until independently verified.

## 1. Product principles

- The web comes first: plain HTML and CSS must work without npm, a bundler, Tailwind or React.
- Interactive components may require JavaScript; provide native HTML fallbacks where practical.
- Share localization and validation logic across frameworks and backend applications.
- Solve local problems before duplicating generic UI libraries.
- Keep the core free, open-source, customizable, accessible and independently deployable.
- Optimize for mobile devices, slow connections, small bundles and selective imports.
- Use authoritative, versioned datasets and transparent update policies.
- Extract reusable solutions from real applications, not speculative abstractions.

## 2. Target users and compatibility

Students, independent developers, agencies, businesses, schools, fintech teams and public-service developers in Liberia; eventually West Africa.

| Platform | Integration strategy | Priority |
|---|---|---|
| HTML/CSS | Standalone stylesheet and semantic markup | MVP |
| Vanilla JS/TS | ES modules, native custom elements, CDN | MVP |
| Node.js | Framework-independent core utilities | MVP |
| React / Next.js | Custom elements plus optional idiomatic wrappers and source registry | Early |
| Vue / Nuxt | Custom elements plus optional wrappers | Early |
| Angular, Svelte, Astro | Standards-based elements, documented compatibility | Later |
| Laravel / PHP / other server-rendered sites | HTML/CSS and browser modules | Early examples |
| React Native | Separate native UI sharing core and compatible tokens | Later |

Do not promise official support until compatibility is tested. Web Components are not native mobile components.

## 3. Architecture

```mermaid
flowchart TD
  D[Versioned datasets] --> C[Framework-independent core]
  T[Design tokens] --> S[Standalone CSS]
  C --> W[Web Components]
  S --> W
  W --> H[HTML and vanilla JS]
  W --> F[Framework integrations]
  C --> N[Node.js consumers]
  C --> R[Future React Native UI]
  T --> R
  W --> G[Component registry and CLI]
  S --> G
  G --> P[Starter projects and 231Cloud]
```

### Proposed stack

TypeScript, native CSS and CSS custom properties, standards-based Web Components (evaluate Lit against native custom elements), Vite, pnpm workspaces, optional Turborepo, Next.js documentation, Storybook, Vitest, Playwright, Commander.js, npm, GitHub Actions and MIT licensing. Tailwind CSS v4, Radix UI and Lucide are optional integration tools, not universal runtime requirements. Evaluate icon licensing and bundle cost.

### Proposed repository

```text
231ui/
  apps/
    docs/                 # Next.js documentation
    storybook/            # Component development
    playground/           # Integration experiments
  packages/
    core/                 # Pure TS validation, formatting, helpers
    data/                 # Versioned datasets and provenance
    tokens/               # CSS variables and portable tokens
    css/                  # Standalone styles
    web/                  # Web Components
    cli/                  # Commander-based installer
    registry/             # Component manifests and source
    react/                # Optional adapter
    vue/                  # Optional adapter
  examples/
    html/
    vanilla-js/
    react/
    vue/
  tests/
  .github/workflows/
  README.md
  CONTRIBUTING.md
  CODE_OF_CONDUCT.md
  SECURITY.md
  LICENSE
  CHANGELOG.md
```

Proposed npm packages: `231ui`, `@231ui/core`, `@231ui/data`, `@231ui/tokens`, `@231ui/css`, `@231ui/web`, `@231ui/react`, `@231ui/vue`; later Angular, Svelte and native adapters. Verify npm scope, names, domains and trademarks before publishing.

## 4. MVP: twelve components

| Component | Requirements |
|---|---|
| PhoneInput | +231 formatting, normalization and validation based on verified numbering rules |
| CountySelect | All 15 counties; stable identifiers and accessible native fallback |
| DistrictSelect | County-dependent districts; clearly document district classification and dataset coverage |
| AddressInput | Community, street, junction, landmark; flexible optional fields |
| CurrencyInput | USD/LRD selection, decimal-safe input and validation |
| CurrencyDisplay | Explicit currency formatting; no implicit conversion |
| MobileMoneySelect | Orange Money, MTN Mobile Money and configurable providers |
| MobileMoneyInput | Account number input and provider-aware validation only where verified |
| PaymentStatus | Pending, successful, failed, cancelled; status supplied by application |
| OfflineBanner | Connectivity hints, accessible announcements; no false sync guarantees |
| WhatsAppButton | Configurable contact and encoded message; no sensitive default payload |
| Receipt | Printable, customizable dual-currency receipt with explicit amounts and optional supplied FX metadata |

First vertical slice: PhoneInput, CountySelect and CurrencyInput across HTML, JS and React examples. Expand to remaining nine after the shared architecture is proven.

## 5. Developer experience (illustrative APIs)

All examples below are proposed, not published APIs. CDN host is a placeholder.

### Plain HTML/CSS — no build step

```html
<link rel="stylesheet" href="https://cdn.example.com/231ui/0.1.0/231ui.css">
<label for="name">Full name</label>
<input id="name" class="ui-input" name="name">
<button class="ui-button" type="submit">Register</button>
```

### Interactive HTML

```html
<script type="module" src="https://cdn.example.com/231ui/0.1.0/231ui.js"></script>
<lr-phone-input name="phone"></lr-phone-input>
<lr-county-select name="county"></lr-county-select>
<lr-currency-input name="amount" currency="LRD"></lr-currency-input>
```

Define labels, value properties, change/input events, disabled/required states, form submission, reset and validation contracts. Evaluate ElementInternals, progressive enhancement, SSR/hydration, shadow DOM styling and browser support. Use version-pinned CDN assets and provide self-hosted alternatives.

### React source installation

```bash
npx 231ui@latest init
npx 231ui@latest add phone-input
npx 231ui@latest add county-select
npx 231ui@latest add currency-input
npx 231ui@latest add mobile-money-select
npx 231ui@latest add receipt
```

```tsx
import { PhoneInput } from '@/components/231ui/phone-input';
import { CountySelect } from '@/components/231ui/county-select';
export default function Registration() {
  return <><PhoneInput /><CountySelect /></>;
}
```

### Vue package integration

```vue
<script setup>
import { PhoneInput } from '@231ui/vue';
</script>
<template><PhoneInput /></template>
```

### Backend utilities

```ts
import { validatePhone, formatCurrency, getCounties } from '@231ui/core';
validatePhone('+231770123456'); // illustrative input, not a verified subscriber
formatCurrency(1500, 'LRD');
getCounties();
```

Define money units explicitly in the API; use integer minor units or decimal strings for financial arithmetic, not binary floating-point calculations.

### CLI and registry

Support init, add, list and diff/update in stages. Detect framework and package manager, allow explicit overrides, show file changes, never overwrite customized files silently, validate registry manifests and paths, and install only declared dependencies. Registry entries should contain version, framework, files, dependencies, tokens and documentation metadata. Do not execute arbitrary registry scripts. Keep source installation optional alongside package and CDN distribution.

## 6. Data, security and accessibility

- Investigate Liberia Telecommunications Authority and ITU numbering resources; distinguish syntax validation from subscriber ownership or active status. Do not infer current carrier from prefix without evidence.
- Investigate LISGIS and other official geographic sources; distinguish administrative, electoral and other district types. Record source URL, license, retrieval date, dataset version and known gaps. Do not invent communities or districts.
- Verify currency conventions with authoritative sources; never hardcode exchange rates. If conversion is supported, accept a rate, source and timestamp supplied by the consumer.
- Payment UI is not payment processing. Do not request PINs, OTPs or payment secrets. Server-side payment verification belongs to the integrating application.
- Connectivity indicators are hints; browser online status does not guarantee internet access. Do not claim offline synchronization unless implemented.
- Avoid collecting or logging phone numbers, addresses or payment data. No default telemetry.
- Target WCAG 2.2 AA; test keyboard navigation, focus, labels, errors, contrast, screen readers, reduced motion and zoom.
- Provide light/dark themes, semantic tokens, CSS customization and RTL readiness where practical.
- Publish ESM with explicit exports, tree-shaking, per-component imports and measured bundle budgets. Avoid global CSS collisions; document optional reset and class prefixes.
- Use dependency audits, reproducible lockfiles, CI checks and documented vulnerability reporting.

## 7. Documentation and branding

Claude Code should propose a brand guideline: logo/wordmark concepts, color palette, typography, spacing, radius, icons, light/dark tokens, voice and usage rules. Do not treat proposed branding as approved. Avoid requiring heavy fonts or imagery.

Docs must include quickstarts for HTML/CDN, npm and framework integrations; interactive previews; copyable code; component APIs; accessibility notes; dataset provenance; real-world examples; search; contribution guide; changelog; migration guide; and self-hosting instructions. Clearly distinguish stable, experimental and planned features.

## 8. Future roadmap

- Localization: CommunitySelect, ExchangeRate, LiberianFlag, HolidayCalendar, GPSLocationPicker, NationalIDInput, phone/geographic utilities.
- Finance and commerce: TransactionCard, Invoice, PriceTag, Checkout, DeliveryAddress, WalletCard, PaymentConfirmation, TransactionHistory, DataBundleCard.
- Education: SchoolSelect, UniversitySelect, GradeSelect, CGPACalculator, StudentIDCard, AttendanceTable, TuitionBreakdown, AcademicCalendar, ResultsTable.
- Government: GovernmentHeader, MinistrySelect, PublicNotice, ApplicationTracker, DocumentUpload, ServiceCard, CitizenRegistration.
- Connectivity: NetworkStatus, SyncStatus, LowDataImage, DataSaverToggle, RetryButton, OfflineForm, SMSButton, ConnectionAwareLoader.
- General UI: Button, Input, Card, Modal, Sidebar, Navbar, DataTable, Dropdown, Tabs, Accordion, Avatar, Badge, Tooltip, Toast, Skeleton, Pagination, Checkbox, Radio, DatePicker, FileUpload, CommandMenu, Drawer, Carousel, Progress. Prefer existing accessible primitives where appropriate.
- Application blocks: mobile money checkout, wallet dashboard, student registration, attendance, results, tuition, POS, e-commerce, inventory, invoices, citizen registration and public-service portals.

## 9. Real-world adoption and ecosystem

| Project | Integration opportunity |
|---|---|
| 231Cloud | Registration, payments, currencies, starter templates |
| Rogers Tunnel | Developer UI, preview and sharing workflows |
| Libstore | Checkout, addresses, delivery |
| KeepTrack | Education and student components |
| A-1 Technical Institute | Registration, attendance, academics |
| Crowdsourcing platform | Geography and payments |
| Hotel POS | Receipts, invoices, transactions |

**231UI — Build. Rogers Tunnel — Test. 231Cloud — Deploy.**

231Cloud may offer optional preconfigured HTML/JS, React, Next.js, Vue and other starter templates, CDN assets, playgrounds, one-click deployment and a future template marketplace. 231UI must never require a 231Cloud account or hosting subscription. Integrations should be independently versioned and optional. Do not modify existing projects without explicit authorization.

## 10. Development milestones

Initial target: four to six weeks for a useful MVP, subject to available time and data verification. Do not sacrifice correctness for the schedule.

- [ ] Week 1: validate naming/competition, propose branding, initialize workspace, tokens, docs and CI; investigate data sources.
- [ ] Week 2: implement core/data/CSS/Web Component vertical slice (phone, county, currency); test HTML and React consumption; expand district/address.
- [ ] Week 3: financial components, payment status and printable receipt.
- [ ] Week 4: offline banner, WhatsApp button, registry, CLI and documentation.
- [ ] Week 5: accessibility, browser/framework tests, performance and authorized real-project pilots.
- [ ] Week 6: fix issues, prepare release, contribution guidelines and community launch.

Release strategy: v0.1 universal foundation; v0.2 framework integrations and registry experience; v0.3 ecosystem integrations; v1.0 stable APIs and documented compatibility. Exact version scope may change; use semantic versioning and prereleases.

## 11. Testing and release gates

Unit tests for normalization, validation, currency precision, dataset integrity and edge cases. Component tests for events, forms, keyboard, states and theme overrides. Playwright tests for plain HTML and supported framework examples across Chromium, Firefox and WebKit; include mobile and throttled network scenarios. Test SSR/hydration where claimed, CDN and npm installation, CLI dry runs and overwrite protection. Test print layouts. Combine automated accessibility scans with manual checks.

CI should run formatting, lint, typecheck, unit/integration tests, build, package smoke tests and accessibility checks. Measure bundle sizes and document budgets. Publish only after package name ownership, dataset licensing, release credentials and approval are confirmed. Prefer trusted publishing with provenance where supported. Tag releases, generate changelogs and publish versioned docs/assets.

## 12. Community and sustainability

Core remains free and MIT-licensed (verify third-party dataset and asset licenses separately). Establish contribution guidelines, issue templates, good-first-issue labels, code review, maintainer responsibilities, release cadence, deprecation policy and security reporting. Recruit Liberian developers and collaborate with universities and developer communities. Prioritize production adoption and reliability over stars or component count.

Potential future revenue: premium templates, enterprise support, custom design systems, institutional partnerships, sponsorships, developer training and optional 231Cloud integration. No monetization dependency for the core.

Track npm downloads, contributors, stars, documentation traffic, verified production integrations, Liberian developer adoption, accessibility/performance and time saved. Collect metrics in a privacy-preserving manner.

## 13. Instructions for Claude Code

1. Inspect the current repository and existing files before making changes; if empty, propose the initial scaffold.
2. Produce an architecture decision record comparing native Web Components and Lit, including form participation, SSR, styling, bundle size and accessibility. Keep React optional.
3. Propose brand guidelines, package boundaries, component API conventions, dataset sourcing plan and a prioritized implementation checklist.
4. Implement the smallest working vertical slice first: core utilities, tokens, standalone CSS, PhoneInput, CountySelect and CurrencyInput, with HTML/JS and React examples. Use clearly labeled fixtures until authoritative data is verified.
5. Add tests, docs and CI alongside implementation. Run checks and report actual results, unresolved issues and decisions.
6. Keep scope focused; do not scaffold every future framework adapter or component prematurely. Do not publish packages, purchase domains, deploy paid infrastructure or change external projects without approval.
7. Maintain this README, architecture decisions and changelog as the project evolves. Never present mock integrations, placeholder data or proposed features as production-ready.

**Definition of MVP success:** A developer can use the documented core components in a plain HTML page without a build step, consume shared utilities from JavaScript/TypeScript, integrate with a tested React application, and customize styling without adopting a mandatory framework. The twelve MVP components are documented, tested and backed by verified data where applicable before the full MVP is declared complete.
