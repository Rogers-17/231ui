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

## 5. Custom elements (`@231ui/web`), Milestone 2 proposal

Per [ADR-0001](../adr/0001-web-components-light-dom.md), elements live in light DOM and enhance native controls.

### Markup

```html
<!-- Enhance mode (recommended): works without JavaScript and with any server. -->
<lr-phone-input>
  <label for="phone">Phone number</label>
  <input id="phone" name="phone" type="tel" autocomplete="tel" />
</lr-phone-input>
```

If the expected native control is missing, the element logs a console warning naming the required markup and does nothing else. It never throws during upgrade.

### Form value contract (decision pending)

| Situation       | Submitted value                                                                                                                                                                           |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No JavaScript   | Raw text typed by the user, under the input's `name`.                                                                                                                                     |
| With JavaScript | Proposed: the visible input keeps its `name` and is reformatted on blur (e.g. `+231 770 123 456`). An opt-in `normalized-name="phone_e164"` adds a hidden input carrying the E.164 value. |

**Servers must always re-validate** with `@231ui/core` (Node) or the JSON datasets (other languages). Client-side validation is a convenience, not a guarantee.

### Properties, attributes and events

- `value` (string) mirrors the native control. Typed getters expose parsed data, e.g. `phoneInput.phone → PhoneNumber | null`, `currencyInput.money → Money | null`.
- Standard attributes are forwarded to the native control when set on the element: `required`, `disabled`, `readonly`, `placeholder`.
- Native `input` and `change` events bubble from the inner control unchanged. 231UI adds `lr-validate` with `detail: { valid, code }` after each validation pass.
- Validity uses the **Constraint Validation API** (`setCustomValidity`) on the inner control, so `form.checkValidity()`, `:invalid` and `reportValidity()` work.

### Localization

- `messages` property: `{ [code]: string }` overrides per instance; `data-msg-<code>` attributes provide the same in HTML. English defaults ship in the component.
- Numbers and money format with an explicit `locale` attribute; the default is `en`.

## 6. Stability labels

Every public API is labelled in docs and JSDoc:

- **Stable:** semver-protected.
- **Experimental:** may change in minor releases; feedback wanted.
- **Planned:** documented intent only; not implemented.

Milestone 1 status: all APIs are **experimental** until v0.1.0.
