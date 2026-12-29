# 231UI

> Built for Liberia. Designed for everyone.

231UI is an open-source, framework-independent design system, UI library and localization toolkit for Liberian digital products: accessible, mobile-first and light on data.

**Status: developer preview `0.1.0-alpha.0`.** Nothing is published to npm or a CDN yet; preview builds are versioned artifact folders you can install today. All APIs are experimental. See the [roadmap](docs/roadmap.md).

## What works today

| Package                            | What it does                                                                                                                                                                       | Status       |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| [`@231ui/css`](packages/css)       | Standalone stylesheet: forms, buttons, cards, alerts, tables, navigation and more. Plain HTML, **no JavaScript or build step**. 5.9 KB gzip.                                       | Experimental |
| [`@231ui/tokens`](packages/tokens) | Design tokens as CSS variables, JSON and JS; light and dark themes; WCAG-checked contrast.                                                                                         | Experimental |
| [`@231ui/core`](packages/core)     | Liberian phone validation and formatting, county lookup, exact LRD/USD money handling, for browsers and Node.                                                                      | Experimental |
| [`@231ui/data`](packages/data)     | Versioned datasets with provenance: LTA numbering plan, 15 counties, currencies. JSON for any language.                                                                            | Experimental |
| [`@231ui/web`](packages/web)       | Custom elements: `<lr-phone-input>`, `<lr-county-select>`, `<lr-currency-input>`, plus `<lr-dialog>`, `<lr-dropdown>`, `<lr-tabs>`, `<lr-toast-region>`. One script, ~8.5 KB gzip. | Experimental |
| [`@231ui/cli`](packages/cli)       | `npx 231ui add card dialog`: copies components into your project as files you can edit; `diff` and `update` after an upgrade. Offline; never overwrites your changes.              | Experimental |

## Quick look

### Plain HTML, no build step

```html
<link rel="stylesheet" href="231ui.min.css" />

<div class="lr-field">
  <label class="lr-label" for="phone">Phone number</label>
  <div class="lr-input-group">
    <span class="lr-input-group__addon" aria-hidden="true">+231</span>
    <input class="lr-input" id="phone" name="phone" type="tel" autocomplete="tel-national" />
  </div>
</div>
<button class="lr-button" type="submit">Register</button>
```

Until the first release, build the file locally (`pnpm build`) and copy `packages/css/dist/231ui.min.css`.

### Validated form fields, still no build step

```html
<link rel="stylesheet" href="231ui.min.css" />
<script defer src="231ui.global.min.js"></script>

<lr-phone-input class="lr-field" required normalized-name="phone_e164">
  <label class="lr-label" for="phone">Phone number</label>
  <input class="lr-input" id="phone" name="phone" />
</lr-phone-input>
```

The form still submits `phone` without JavaScript. With it, errors appear on blur and submit, and a hidden `phone_e164` field carries `+231770123456`. Works in React 19 and other frameworks without a wrapper. See the [component docs](docs/components/phone-input.md).

### Validation in the browser or on the server

```js
import { parsePhone, getCounty, parseMoney, formatMoney } from '@231ui/core';

parsePhone('0770 123 456');
// → { ok: true, value: { e164: '+231770123456', nationalNumber: '770123456', block: {…} } }

parsePhone('+233 24 123 4567');
// → { ok: false, error: { code: 'NOT_LIBERIAN', message: 'Only Liberian numbers (+231) are supported.' } }

getCounty('Rivercess')?.code; // → 'LR-RI'

const fee = parseMoney('1,500.50', 'LRD');
if (fee.ok) formatMoney(fee.value); // → 'L$1,500.50' (exact: bigint minor units)
```

Phone numbers are validated against the Liberia Telecommunications Authority's published allocations (via the ITU). Validation is syntactic: it cannot tell whether a number is in service or who owns it.

## Use it before the npm release

Build a versioned, checksummed folder with npm tarballs and CDN files:

```bash
corepack enable
pnpm install
pnpm build
pnpm release:pack        # → artifacts/0.1.0-alpha.0/
```

Copy that folder into your project at `vendor/231ui/0.1.0-alpha.0/`, then either link the CSS and script files directly, or install the tarballs with npm or pnpm. The [client integration guide](docs/guides/client-integration.md) covers verification, the required `@231ui/*` overrides, React, Next.js, production builds, upgrades and rollback. Ready-made templates are in [starters/](starters): [plain HTML](starters/html), [React + Vite](starters/react-vite), [Next.js](starters/nextjs) and [components copied with the CLI](starters/cli), each tested by `pnpm test:starters` from the packed tarballs in a clean project.

To edit components like your own code, copy them in with the CLI instead (see [`packages/cli`](packages/cli)):

```bash
npm install -D ./vendor/231ui/0.1.0-alpha.0/npm/231ui-cli-0.1.0-alpha.0.tgz
npx 231ui init
npx 231ui add card dialog phone-input
npx 231ui update        # after installing a newer CLI: updates the copies you did not change
```

## Try the examples

```bash
corepack enable          # provides the pinned pnpm version
pnpm install
pnpm build
```

- [examples/html](examples/html/index.html): open the file directly in a browser. No JavaScript.
- [examples/vanilla-js](examples/vanilla-js/index.html): run `npx serve .` from the repository root and open `/examples/vanilla-js/` (browsers block ES modules on `file://`).
- [examples/web-components](examples/web-components/index.html): open the file directly in a browser. Uses the classic script bundle of `@231ui/web`.
- [examples/react](examples/react/src/App.tsx): `pnpm --filter @231ui-examples/react dev`, or open `/examples/react/dist/` with `npx serve .` after `pnpm build`.
- [examples/node](examples/node/validate.mjs): `pnpm smoke`.

## Principles

1. **The web comes first.** HTML and CSS work alone; JavaScript enhances.
2. **Frameworks are optional.** React, Vue and others are integrations, never requirements.
3. **Verified data only.** Every dataset names its source, date, license and known gaps.
4. **Exact money.** No floating point, no implicit currency conversion.
5. **Accessible by default.** WCAG 2.2 AA is the target, and contrast is tested in CI.
6. **Light on data.** System fonts, small bundles, budgets enforced in CI.
7. **Privacy.** No telemetry. 231UI never collects or logs phone numbers, addresses or payment data.

## Documentation

- [Client integration guide](docs/guides/client-integration.md): using 231UI before the npm release
- [Product brief](docs/product-brief.md): the original specification
- [Architecture review](docs/architecture/review.md) and [decision records](docs/adr/README.md)
- [Component API conventions](docs/conventions/component-api.md)
- Documentation website: `pnpm --filter @231ui-apps/docs dev`, then open http://localhost:4321 (not deployed yet). Component pages live in [apps/docs/src/content/docs/components](apps/docs/src/content/docs/components/)
- [Brand guidelines (proposal)](docs/brand/guidelines.md)
- [Dataset sourcing plan](docs/data/sourcing-plan.md)
- [Performance budgets](docs/architecture/performance.md)
- [Roadmap](docs/roadmap.md)

## Contributing

Contributions are welcome, especially from Liberian developers and anyone who can help verify data. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Report security issues as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). Third-party dataset licenses are recorded per dataset in `@231ui/data`.
