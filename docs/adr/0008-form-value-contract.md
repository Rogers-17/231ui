# 0008. Form value contract for web components

- Status: Accepted
- Date: 2026-12-18

## Context

ADR-0001 makes `@231ui/web` elements enhance native controls in light DOM. We still need to decide what a form submits, when values are rewritten, and how validation errors are shown, so that:

- forms work without JavaScript and before scripts load;
- servers receive values they can rely on;
- frameworks that own input values (React, Vue) are not fought;
- users are not interrupted while typing.

## Decision

### Submitted values

| Component             | Without JavaScript                                   | With JavaScript                                                                                                                                            |
| --------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<lr-phone-input>`    | The raw text under the input's `name`.               | Same. Optional `normalized-name="phone_e164"` adds a hidden input carrying the E.164 value (`+231770123456`), or `""` while the value is invalid or empty. |
| `<lr-county-select>`  | The selected option's value (ISO code, `LR-MO`).     | Same. No extra field.                                                                                                                                      |
| `<lr-currency-input>` | The raw amount text and the currency select's value. | Same. Optional `normalized-name="amount_decimal"` adds a hidden input with the exact decimal string (`1500.50`), or `""` while invalid or empty.           |

- Hidden fields live inside the element, are marked `data-lr-normalized`, and stay in sync on input, blur, currency change and form reset. They are disabled whenever the visible control is disabled, so they are never submitted without it.
- **Servers must always re-validate** with `@231ui/core` or the JSON datasets. Client validation is a convenience.

### Reformatting is opt-in

Components never rewrite what the user typed unless asked:

- `<lr-phone-input format="international">` → `+231 770 123 456` on blur (also `national` → `0770 123 456`);
- `<lr-currency-input format="grouped">` → `1,500.50` on blur.

Reformatting happens only when the value is valid, and does not dispatch `input` or `change` events. Leaving it off by default avoids conflicts with framework-controlled inputs.

### Validation and errors

- `setCustomValidity()` on the inner control is updated on every input, so `form.checkValidity()`, `:invalid` and `reportValidity()` always agree with 231UI.
- Errors are **shown** on blur, or when the control fires `invalid` (a submit attempt, `checkValidity()` or `reportValidity()`), never while the user is first typing.
- A visible error clears on the first input that makes the value valid. If the value is still invalid, the message stays until the next blur.
- On `invalid`, components call `preventDefault()` to suppress the browser's tooltip (the inline error replaces it). They then focus the first invalid control in the form, in DOM order, after the browser's own validation step has finished.
- An empty value is valid unless the control is `required`.
- Errors are not announced through a live region; they are read through `aria-describedby` when the control has focus.

### Error element

An author-provided `[data-lr-error]` element inside the component is used if present; frameworks should render one. Otherwise the component appends `<p class="lr-error" data-lr-error hidden>` as its last child. The error id is in the control's `aria-describedby` only while an error is visible.

## Consequences

- No-JS and slow-loading pages behave like plain HTML forms.
- Applications that want normalized values opt in to hidden fields; others parse on the server, as they must anyway.
- Calling `form.checkValidity()` displays inline errors and moves focus, because it fires the same `invalid` events as a submit attempt. This is documented.
