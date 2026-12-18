# `<lr-currency-input>`

Status: **experimental**. Automated checks pass. The manual screen reader pass has not happened yet.

Enhances an amount `<input>` with exact Liberian dollar (LRD) and US dollar (USD) parsing. Amounts are held as integer minor units (`bigint`), never floating point. There is no currency conversion.

## With a currency select

```html
<lr-currency-input class="lr-field" required normalized-name="amount_decimal">
  <label class="lr-label" for="amount">Amount</label>
  <label class="lr-visually-hidden" for="currency">Currency</label>
  <div class="lr-input-group">
    <select class="lr-select" id="currency" name="currency">
      <option value="LRD">LRD</option>
      <option value="USD">USD</option>
    </select>
    <input class="lr-input lr-input--numeric" id="amount" name="amount" />
  </div>
</lr-currency-input>
```

## With a fixed currency

```html
<lr-currency-input class="lr-field" currency="USD" format="grouped">
  <label class="lr-label" for="price">Price (USD)</label>
  <input class="lr-input lr-input--numeric" id="price" name="price" />
</lr-currency-input>
```

## Input rules

- `.` is the decimal separator; `,` groups thousands in threes (`1,500.50`). Leading and trailing spaces are ignored; spaces inside the number are not allowed.
- More than two decimals is an error. Amounts are **never rounded**.
- Negative amounts are rejected unless `allow-negative` is set.
- Changing the currency select re-validates the amount.

## Attributes

| Attribute         | Values                      | Effect                                                         |
| ----------------- | --------------------------- | -------------------------------------------------------------- |
| `currency`        | `LRD`, `USD`                | Used when there is no currency `<select>` inside the element.  |
| `required`        | boolean                     | Copied to the input. Empty is an error (`EMPTY`).              |
| `disabled`        | boolean                     | Copied to the input.                                           |
| `allow-negative`  | boolean                     | Accepts `-5.00`.                                               |
| `format`          | `none` (default), `grouped` | On blur, rewrites a valid amount as `1,500.00`.                |
| `normalized-name` | field name                  | Adds a hidden input with the plain decimal string (`1500.00`). |
| `data-msg-<code>` | text                        | Overrides one error message.                                   |

The input gets `inputmode="decimal"` and `autocomplete="off"` unless you set them. Without a currency, the element warns in the console and reports `UNSUPPORTED_CURRENCY`.

## Properties and events

- `value`, `errorCode`, `messages`, `checkValidity()`, `reportValidity()`: as for [`<lr-phone-input>`](phone-input.md).
- `money` → `Money | null`: `{ currency, minor }` with `minor` as a `bigint`. Serialize with `toDecimalString()` from `@231ui/core`, never `JSON.stringify`.
- `currency` → `'LRD' | 'USD' | null`. Setting it sets the `currency` attribute.
- `lr-validate` (bubbles) with `{ valid, code }` when the validity state changes.

## Error codes

| Code                   | Default message                                     |
| ---------------------- | --------------------------------------------------- |
| `EMPTY`                | Enter an amount.                                    |
| `INVALID_FORMAT`       | Enter an amount using digits, for example 1,500.00. |
| `TOO_MANY_DECIMALS`    | Use at most two decimal places.                     |
| `NEGATIVE_NOT_ALLOWED` | Enter an amount of zero or more.                    |
| `UNSUPPORTED_CURRENCY` | Choose LRD or USD.                                  |

## What the server receives

`amount` as typed (or grouped, with `format="grouped"`), `currency` from the select, and `amount_decimal` (for example `1500.00`) when `normalized-name` is set and the amount is valid. Re-validate on the server with `parseMoney()`.
