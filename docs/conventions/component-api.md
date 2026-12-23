# Component API conventions

**Status:** accepted for core utilities and CSS (Milestone 1). The sections marked **Milestone 2** are the proposed contract for `@231ui/web` custom elements, to be confirmed while building the first three components.

## 1. Naming

| Thing               | Convention                     | Example                                           |
| ------------------- | ------------------------------ | ------------------------------------------------- |
| Custom element      | `lr-` + kebab-case noun        | `<lr-phone-input>`                                |
| CSS class           | `lr-` + BEM                    | `.lr-input-group__addon`, `.lr-button--secondary` |
| CSS custom property | `--lr-` + token path           | `--lr-color-primary`                              |
| Attribute           | kebab-case; boolean = presence | `allow-unallocated`, `required`                   |
| JS property         | camelCase, mirrors attribute   | `allowUnallocated`                                |
| Custom event        | `lr-` + kebab-case verb        | `lr-validate`                                     |
| Error code          | SCREAMING_SNAKE_CASE, stable   | `UNALLOCATED_RANGE`                               |
| Core function       | verb + noun                    | `parsePhone`, `formatMoney`, `getCounty`          |

## 2. Core utilities (`@231ui/core`)

- **Untrusted input → `Result`, never throws.** `parse*` functions return `{ ok: true, value }` or `{ ok: false, error: { code, message } }`.
- **Programmer errors throw.** Wrong argument types, unknown options and unsupported currencies passed to `createMoney` throw `TypeError` or `RangeError` with a descriptive message.
- **Convenience wrappers return `null` or `boolean`.** `normalizePhone()` returns `null` and `isValidPhone()` returns `false` on invalid input.
- **Error codes are API.** Renaming or removing a code is a breaking change. Adding a code is minor, and consumers should handle unknown codes with a generic message.
- **Messages are for developers.** Each error has an English `message`. Applications show their own, translatable copy keyed by `code` (see [examples/vanilla-js](../../examples/vanilla-js/index.html)).
- **No I/O, no globals, no side effects on import**, so the same code runs in browsers, Node, workers and React Native.
- **Pure data in, pure data out.** Return plain, serializable objects (`bigint` aside; see [ADR-0005](../adr/0005-money-representation.md)).

## 3. CSS (`@231ui/css`)

- Components are styled through **classes on native elements**: `<input class="lr-input">`.
- States come from native attributes, not extra classes: `:disabled`, `[readonly]`, `[aria-invalid="true"]`, `[aria-disabled="true"]`.
- Modifiers are additive classes: `lr-button lr-button--secondary lr-button--sm`.
- Every component works with **only** `231ui.css` loaded; `base.css` is optional.
- `.lr-input-group` children must be the joined controls and addons only. Put hidden labels **before** the group, because the first and last children get the rounded corners.

## 4. Accessibility requirements (every component)

- A visible `<label>` associated with `for`/`id`. Placeholder text is never the label.
- Hints and errors linked through `aria-describedby`. Errors set `aria-invalid="true"` on the control.
- Errors are shown on **blur** or **submit**, not while typing. They clear as soon as the value becomes valid.
- On submit with errors, focus moves to the first invalid control.
- Fully keyboard-operable; visible focus meeting 3:1 contrast.
- Works at 200% zoom and 320 px viewport width; respects reduced motion and forced colours.
- Tested with axe-core (automated) and manually with a screen reader (NVDA or TalkBack) before a component is marked **stable**.

## 5. Custom elements (`@231ui/web`)

Per [ADR-0001](../adr/0001-web-components-light-dom.md), elements live in light DOM and enhance native controls. The form value contract is [ADR-0008](../adr/0008-form-value-contract.md). Component pages: [phone input](../components/phone-input.md), [county select](../components/county-select.md), [currency input](../components/currency-input.md).

### Markup

```html
<!-- Enhance mode (recommended): works without JavaScript and with any server. -->
<lr-phone-input class="lr-field">
  <label class="lr-label" for="phone">Phone number</label>
  <input class="lr-input" id="phone" name="phone" />
</lr-phone-input>
```

- If the expected native control is missing, the element logs one console warning naming the required markup and does nothing else. It never throws during upgrade.
- If the control has no accessible name (`<label for>`, `aria-label` or `aria-labelledby`), the element logs a warning.
- Elements upgraded before their children are parsed (a classic script in `<head>`) retry on `DOMContentLoaded`.
- Importing `@231ui/web` on a server (no DOM) does not throw; definitions are skipped.

### Form value contract

| Situation       | Submitted value                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| No JavaScript   | Raw text typed by the user, under the control's `name`.                                                                                     |
| With JavaScript | The same raw value. Opt-in `format` rewrites it on blur when valid. Opt-in `normalized-name` adds a hidden input with the normalized value. |

**Servers must always re-validate** with `@231ui/core` (Node) or the JSON datasets (other languages). Client-side validation is a convenience, not a guarantee.

### Interactive elements

`<lr-dialog>`, `<lr-dropdown>`, `<lr-tabs>` and `<lr-toast-region>` follow [ADR-0011](../adr/0011-interactive-components.md):

- They enhance native HTML (`<dialog>`, `<details>`, stacked sections with headings). Without JavaScript, and below the browser baseline, the content stays readable and usable; openers that only make sense when enhanced carry `hidden` and are shown on upgrade.
- They share `LrInteractiveElement`: upgrade once children are parsed, warn once when markup is missing, remove listeners and undo their markup changes on disconnect.
- Prefer native semantics to ARIA widget roles. Dropdowns are disclosures, not menus. Tabs follow the ARIA tabs pattern because there is no native equivalent.
- Text that a component creates (toast messages, generated tab names) is set with `textContent`, never as HTML.
- Labels of controls a component creates are overridable per instance (`messages` property, `data-msg-*` attributes).

### Properties, attributes and events

- `value` (string) mirrors the native control. Typed getters expose parsed data: `phone → PhoneNumber | null`, `county → County | null`, `money → Money | null`. `errorCode` gives the current code or `null`.
- `checkValidity()` and `reportValidity()` delegate to the native control.
- `disabled` and `required` set on the element are copied to the native control (and removed again when removed from the element). Attributes the author put on the control directly are never removed. Other attributes (`placeholder`, `readonly`, `autocomplete`) go on the native control.
- Every attribute that also exists as a property has a setter that reflects to the attribute, because React 19 assigns properties on custom elements.
- Native `input` and `change` events bubble from the inner control unchanged. 231UI adds a bubbling `lr-validate` event with `detail: { valid, code }` when the validity state changes.
- Validity uses the **Constraint Validation API** (`setCustomValidity`) on the inner control, so `form.checkValidity()`, `:invalid` and `reportValidity()` work. Do not add `novalidate` to the form: the elements show errors and move focus when the browser blocks an invalid submit.

### Errors

- Shown on blur (only if the field has a value) and on a submit attempt; never while typing. Cleared on the first input that makes the value valid.
- The error element is the first `[data-lr-error]` inside the element, or a generated `<p class="lr-error" data-lr-error>`. Render your own in framework templates so the framework owns the markup.
- The error id is in the control's `aria-describedby` only while the error is visible; `aria-invalid="true"` is set at the same time.

### Localization

- `messages` property: `{ [code]: string }` overrides per instance; `data-msg-<code>` attributes (code lowercased, `_` → `-`) provide the same in HTML. Priority: property, attribute, English default.
- Error codes are public API; message wording is not.

## 6. Stability labels

Every public API is labelled in docs and JSDoc:

- **Stable:** semver-protected.
- **Experimental:** may change in minor releases; feedback wanted.
- **Planned:** documented intent only; not implemented.

All APIs, including the Milestone 2 elements, are **experimental** until v0.1.0. No element is labelled stable before a manual screen reader pass.
