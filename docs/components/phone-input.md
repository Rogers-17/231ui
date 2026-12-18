# `<lr-phone-input>`

Status: **experimental**. Automated checks (Playwright in Chromium, Firefox and WebKit, axe-core) pass. The manual screen reader pass has not happened yet.

Enhances a native `<input>` with Liberian phone number validation, based on the LTA numbering plan in `@231ui/data`.

## Quick start (no build step)

```html
<link rel="stylesheet" href="/vendor/231ui/231ui.min.css" />
<script defer src="/vendor/231ui/231ui.global.min.js"></script>

<form action="/register" method="post">
  <lr-phone-input class="lr-field" required normalized-name="phone_e164">
    <label class="lr-label" for="phone">Phone number</label>
    <p class="lr-hint" id="phone-hint">For example 0770 123 456.</p>
    <input class="lr-input" id="phone" name="phone" aria-describedby="phone-hint" />
  </lr-phone-input>
  <button class="lr-button" type="submit">Continue</button>
</form>
```

With npm and a bundler: `import '@231ui/web/phone-input';` (this element only) or `import '@231ui/web';` (all elements).

## What it does

- Sets `type="tel"`, `inputmode="tel"` and `autocomplete="tel"` on the input unless you set them.
- Accepts `+231 770 123 456`, `00231…`, `0770 123 456`, `770123456`, with spaces, dots, dashes or brackets.
- Validates against **active** LTA number blocks. Withdrawn and unallocated ranges are rejected unless `allow-unallocated` is set.
- Shows errors on blur and on a submit attempt, never while typing. Clears them on the first valid input.

It does **not** tell you the network, carrier or mobile money provider of a number. Number ranges show who a block was allocated to, not who the subscriber uses today. Validation is syntactic; it does not check that a number is in service.

## Attributes

| Attribute           | Values                                        | Effect                                                                        |
| ------------------- | --------------------------------------------- | ----------------------------------------------------------------------------- |
| `required`          | boolean                                       | Copied to the input. Empty is an error (`EMPTY`).                             |
| `disabled`          | boolean                                       | Copied to the input; also disables the normalized field.                      |
| `format`            | `none` (default), `international`, `national` | On blur, rewrites a valid value as `+231 770 123 456` or `0770 123 456`.      |
| `normalized-name`   | field name                                    | Adds `<input type="hidden" name="…">` with the E.164 value (`+231770123456`). |
| `allow-unallocated` | boolean                                       | Accepts any 9-digit national number. Length and characters are still checked. |
| `data-msg-<code>`   | text                                          | Overrides the message for one error code, e.g. `data-msg-too-short`.          |

## Properties and methods

| Member             | Type                  | Notes                                                    |
| ------------------ | --------------------- | -------------------------------------------------------- |
| `value`            | `string`              | The input's value. Setting it re-validates.              |
| `phone`            | `PhoneNumber \| null` | Parsed number when valid. Store `phone.e164`.            |
| `errorCode`        | `string \| null`      | Current error code.                                      |
| `messages`         | `{ [code]: string }`  | Per-instance messages; wins over `data-msg-*`.           |
| `checkValidity()`  | `boolean`             | Without showing anything.                                |
| `reportValidity()` | `boolean`             | Shows the inline error and focuses the input if invalid. |

## Events

- `input` and `change` from the native input, unchanged.
- `lr-validate` (bubbles) when the validity state changes: `event.detail` is `{ valid: boolean, code: string | null }`.

## Error codes and default messages

| Code                 | Default message                                                      |
| -------------------- | -------------------------------------------------------------------- |
| `EMPTY`              | Enter a phone number.                                                |
| `INVALID_CHARACTERS` | Use digits only, for example 0770 123 456.                           |
| `NOT_LIBERIAN`       | Enter a Liberian number, starting with +231 or 0.                    |
| `TOO_SHORT`          | This number is too short. Liberian numbers have 9 digits after +231. |
| `TOO_LONG`           | This number is too long. Liberian numbers have 9 digits after +231.  |
| `UNALLOCATED_RANGE`  | Check the number. It does not start like a Liberian phone number.    |

## What the server receives

| Field        | Without JavaScript | With JavaScript                                      |
| ------------ | ------------------ | ---------------------------------------------------- |
| `phone`      | As typed           | As typed (or reformatted, if `format` is set)        |
| `phone_e164` | Not sent           | `+231770123456` when valid (needs `normalized-name`) |

Always re-validate on the server with `normalizePhone()` from `@231ui/core` or the JSON numbering plan.

## Accessibility

- Keep a visible `<label for>`. The element warns in the console if the input has no accessible name.
- The error is linked through `aria-describedby` while visible, and `aria-invalid="true"` is set.
- On a blocked submit, focus moves to the first invalid control in the form.
