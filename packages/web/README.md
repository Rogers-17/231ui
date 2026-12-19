# @231ui/web

Accessible custom elements for Liberian forms: `<lr-phone-input>`, `<lr-county-select>` and `<lr-currency-input>`. They enhance native controls in light DOM, so forms keep working without JavaScript and in every framework.

Status: **experimental, unpublished** (`"private": true`). APIs may change before v0.1.0.

## Use without a build step

After `pnpm build`, copy two files from this repository into your site:

- `packages/css/dist/231ui.min.css`
- `packages/web/dist/browser/231ui.global.min.js` (classic script; works from `file://`)

```html
<link rel="stylesheet" href="/vendor/231ui/231ui.min.css" />
<script defer src="/vendor/231ui/231ui.global.min.js"></script>
```

An ES module build is also available: `dist/browser/231ui.min.js` (`<script type="module">`).

## Use with npm and a bundler

```js
import '@231ui/web'; // all elements
import '@231ui/web/phone-input'; // or one element
import { LrPhoneInput } from '@231ui/web/classes'; // classes only, nothing registered
```

## React and Next.js typings

React 19 renders custom elements without a wrapper. For JSX types, add one file to your project (types only; nothing is added to your bundle, and React is an optional peer dependency):

```ts
// src/231ui.d.ts
import type {} from '@231ui/web/react';
```

See the [client integration guide](../../docs/guides/client-integration.md) for React and Next.js patterns, including server rendering without hydration warnings.

## Documentation

- [`<lr-phone-input>`](../../docs/components/phone-input.md)
- [`<lr-county-select>`](../../docs/components/county-select.md)
- [`<lr-currency-input>`](../../docs/components/currency-input.md)
- [Form value contract (ADR-0008)](../../docs/adr/0008-form-value-contract.md)
- [Element conventions](../../docs/conventions/component-api.md#5-custom-elements-231uiweb)

Validation logic lives in `@231ui/core`; this package only connects it to the DOM. Client-side validation is a convenience: servers must re-validate.
