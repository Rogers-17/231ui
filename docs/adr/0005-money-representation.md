# 0005. Money representation

- Status: Accepted
- Date: 2026-12-18

## Context

Liberia uses two currencies in daily life: the Liberian dollar (LRD) and the US dollar (USD). Both are commonly written with `$`. Financial UIs need exact arithmetic, unambiguous display, and no silent conversion. The brief requires integer minor units or decimal strings, never binary floating point.

## Decision

1. **Internal value:** `Money = { currency: 'LRD' | 'USD', minor: bigint }`. `minor` counts the ISO 4217 minor unit (cents). `bigint` is exact for any amount and is available across the browser baseline (ADR-0003).
2. **Boundaries use decimal strings:** `parseMoney('1,500.50', 'LRD')` and `toDecimalString(money) → "1500.50"`. Decimal strings serialize safely to JSON and databases (`NUMERIC`), unlike `bigint`.
3. **Plain JavaScript numbers are rejected** by `parseMoney` and `formatCurrency`, because `1500` is ambiguous (dollars or cents?) and floats are imprecise. `createMoney(minor, currency)` accepts a safe integer count of minor units explicitly.
4. **Input rules:** `.` is the decimal separator; commas must be valid thousands grouping; more decimals than the currency allows are **rejected, never rounded**; negatives are opt-in.
5. **Display:** `L$1,500.00` and `US$25.00`. Both symbols are always qualified. `display: 'code'` gives `LRD 1,500.00`. Locale affects only grouping and decimal characters. Formatting is exact for any size of amount.
6. **No exchange rates.** 231UI ships none and never converts implicitly. If conversion is added later, it must take a consumer-supplied rate, source and timestamp, and display all three.

## Consequences

- `bigint` cannot be `JSON.stringify`-ed directly. Use `toDecimalString()` at API boundaries (documented).
- The `L$` / `US$` symbols are a 231UI convention pending confirmation of local usage with the Central Bank of Liberia ([data sourcing plan](../data/sourcing-plan.md)).
