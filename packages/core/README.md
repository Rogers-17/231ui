# @231ui/core

Framework-independent Liberian validation and formatting utilities. Runs in browsers, Node.js and workers. **Experimental, unreleased.**

```js
import { parsePhone, formatPhone, getCounty, parseMoney, formatMoney } from '@231ui/core';
```

Without a bundler, use the self-contained browser module (no bare imports):

```html
<script type="module">
  import { parsePhone } from './231ui-core.min.js'; // @231ui/core/browser
</script>
```

## Conventions

- Functions that take **user input return a `Result`** and never throw: `{ ok: true, value }` or `{ ok: false, error: { code, message } }`.
- `code` is stable and meant for translation; `message` is English and developer-facing.
- **Programmer errors throw** (`TypeError`, `RangeError`): wrong argument types, unsupported currency in `createMoney`, numbers passed where decimal strings are required.

## Phone numbers

Validated against the Liberia Telecommunications Authority's allocated number blocks (ITU communications 2023–2025, dataset `2025.05.22`). Liberia has a closed plan with 9-digit national numbers.

| Function                                    | Returns                                                                                                         |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `parsePhone(input, { allowUnallocated? })`  | `Result<PhoneNumber, PhoneError>`                                                                               |
| `isValidPhone(input)`                       | `boolean`                                                                                                       |
| `normalizePhone(input)`                     | E.164 string (`+231770123456`) or `null`                                                                        |
| `formatPhone(input \| PhoneNumber, style?)` | `+231 770 123 456` (`international`, default), `0770 123 456` (`national`), `+231770123456` (`e164`), or `null` |
| `findNumberBlock(nationalNumber)`           | The allocated `NumberBlock`, or `undefined`                                                                     |

Accepted input: `+231 770 123 456`, `00231770123456`, `231770123456`, `0770123456`, `770-123-456`, with spaces, dots, dashes or parentheses.

Error codes: `EMPTY`, `INVALID_CHARACTERS`, `NOT_LIBERIAN`, `TOO_SHORT`, `TOO_LONG`, `UNALLOCATED_RANGE`.

> Validation is syntactic. It cannot tell whether a number is in service or who owns it. `block.allocatedTo` is the LTA allocation holder, **not** proof of the subscriber's current network. Store `e164`.

## Counties

| Function              | Returns                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------- |
| `getCounties()`       | All 15 counties, alphabetical: `{ code: 'LR-MO', id: 'montserrado', name: 'Montserrado', aliases: [] }` |
| `getCounty(query)`    | Lookup by ISO code, id, name, `"… County"` or alias, ignoring case and spacing                          |
| `isCountyCode(value)` | `true` for exact ISO 3166-2:LR codes                                                                    |

Store the ISO `code`.

## Money

Amounts are `{ currency: 'LRD' | 'USD', minor: bigint }`: exact integer cents. No floating point, no exchange rates.

| Function                                            | Example                                                                                      |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `parseMoney(text, currency, { allowNegative? })`    | `parseMoney('1,500.50', 'LRD')` → `{ ok: true, value: { currency: 'LRD', minor: 150050n } }` |
| `createMoney(minor, currency)`                      | `createMoney(2500, 'USD')` → US$25.00                                                        |
| `formatMoney(money, { locale?, display? })`         | `L$1,500.50`; `display: 'code'` → `LRD 1,500.50`                                             |
| `formatCurrency(decimalString \| money, currency?)` | `formatCurrency('25', 'USD')` → `US$25.00`. Numbers are rejected as ambiguous.               |
| `toDecimalString(money)`                            | `"1500.50"`, for JSON and databases                                                          |

Error codes: `EMPTY`, `INVALID_FORMAT`, `TOO_MANY_DECIMALS`, `NEGATIVE_NOT_ALLOWED`, `UNSUPPORTED_CURRENCY`. Extra decimals are rejected, never rounded.
