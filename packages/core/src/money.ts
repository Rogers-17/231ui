import { currencies, type Currency, type CurrencyCode } from '@231ui/data';
import { fail, ok, type Result, type ValidationError } from './result.js';

/**
 * An exact amount of money. `minor` is an integer count of the currency's
 * minor unit (cents): `{ currency: 'LRD', minor: 150000n }` is L$1,500.00.
 *
 * 231UI never uses binary floating point for money and never converts between
 * currencies implicitly.
 */
export interface Money {
  readonly currency: CurrencyCode;
  readonly minor: bigint;
}

export type MoneyErrorCode =
  | 'EMPTY'
  | 'INVALID_FORMAT'
  | 'TOO_MANY_DECIMALS'
  | 'NEGATIVE_NOT_ALLOWED'
  | 'UNSUPPORTED_CURRENCY';

export type MoneyError = ValidationError<MoneyErrorCode>;

export interface ParseMoneyOptions {
  /** Accept a leading minus sign. Default `false`. */
  readonly allowNegative?: boolean;
}

export interface FormatMoneyOptions {
  /** BCP 47 locale used for digit grouping. Default `en`. */
  readonly locale?: string;
  /**
   * `symbol` → `L$1,500.00` (default); `code` → `LRD 1,500.00`;
   * `none` → `1,500.00` (for form fields that show the currency separately).
   */
  readonly display?: 'symbol' | 'code' | 'none';
}

// Optional sign; integer part either plain digits or correctly grouped with
// commas; optional fraction. Spaces between digits are not accepted.
const DECIMAL_INPUT = /^(-)?(\d{1,3}(?:,\d{3})+|\d*)(?:\.(\d*))?$/;
const MAX_INPUT_LENGTH = 40;

const currencyByCode = new Map<string, Currency>(currencies.map((c) => [c.code, c]));

export function getCurrencies(): readonly Currency[] {
  return currencies;
}

export function getCurrency(code: string): Currency | undefined {
  return currencyByCode.get(code);
}

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && currencyByCode.has(value);
}

function requireCurrency(code: string): Currency {
  const currency = currencyByCode.get(code);
  if (!currency) throw new RangeError(`Unsupported currency: ${String(code)}`);
  return currency;
}

/**
 * Creates a `Money` value from an integer number of minor units.
 * Throws on unsupported currencies, non-integers and unsafe integers.
 */
export function createMoney(minor: bigint | number, currency: CurrencyCode): Money {
  requireCurrency(currency);
  if (typeof minor === 'number') {
    if (!Number.isSafeInteger(minor)) {
      throw new RangeError('Minor units must be a safe integer. Use a bigint or a decimal string.');
    }
    return { currency, minor: BigInt(minor) };
  }
  if (typeof minor !== 'bigint') {
    throw new TypeError(`createMoney expects a bigint or integer number, received ${typeof minor}`);
  }
  return { currency, minor };
}

/**
 * Parses a decimal string typed by a user or received from an API, e.g.
 * `"1500"`, `"1,500.50"`, `"0.75"`. The decimal separator is always `.`.
 * Extra decimal places are rejected, never rounded.
 */
export function parseMoney(
  input: string,
  currency: CurrencyCode,
  options: ParseMoneyOptions = {},
): Result<Money, MoneyError> {
  if (typeof input !== 'string') {
    throw new TypeError(
      `parseMoney expects a decimal string, received ${typeof input}. Use createMoney for minor units.`,
    );
  }
  const info = currencyByCode.get(currency);
  if (!info) return fail('UNSUPPORTED_CURRENCY', `Unsupported currency: ${String(currency)}.`);

  const text = input.trim();
  if (text === '') return fail('EMPTY', 'Enter an amount.');

  const match = text.length <= MAX_INPUT_LENGTH ? DECIMAL_INPUT.exec(text) : null;
  const [, sign = '', intRaw = '', fraction = ''] = match ?? [];
  if (!match || (intRaw === '' && fraction === '')) {
    return fail('INVALID_FORMAT', 'Enter an amount using digits, for example 1,500.00.');
  }
  if (fraction.length > info.minorUnits) {
    return fail(
      'TOO_MANY_DECIMALS',
      `${info.code} amounts can have at most ${info.minorUnits} decimal places.`,
    );
  }

  const intDigits = intRaw.replace(/,/g, '') || '0';
  const scale = 10n ** BigInt(info.minorUnits);
  const fractionMinor = BigInt(fraction.padEnd(info.minorUnits, '0') || '0');
  const magnitude = BigInt(intDigits) * scale + fractionMinor;

  if (sign === '-' && magnitude !== 0n && options.allowNegative !== true) {
    return fail('NEGATIVE_NOT_ALLOWED', 'Enter an amount of zero or more.');
  }
  return ok({ currency: info.code, minor: sign === '-' ? -magnitude : magnitude });
}

/** Plain decimal string with exactly the currency's minor digits: `"1500.50"`. */
export function toDecimalString(money: Money): string {
  const { minorUnits } = requireCurrency(money.currency);
  const negative = money.minor < 0n;
  const abs = negative ? -money.minor : money.minor;
  const scale = 10n ** BigInt(minorUnits);
  const whole = (abs / scale).toString();
  const fraction = minorUnits > 0 ? `.${(abs % scale).toString().padStart(minorUnits, '0')}` : '';
  return `${negative ? '-' : ''}${whole}${fraction}`;
}

interface LocaleFormat {
  readonly grouping: Intl.NumberFormat;
  readonly decimal: string;
}

const localeFormats = new Map<string, LocaleFormat>();

function getLocaleFormat(locale: string): LocaleFormat {
  let cached = localeFormats.get(locale);
  if (!cached) {
    const grouping = new Intl.NumberFormat(locale, { useGrouping: true, maximumFractionDigits: 0 });
    const decimal =
      new Intl.NumberFormat(locale).formatToParts(1.5).find((part) => part.type === 'decimal')
        ?.value ?? '.';
    cached = { grouping, decimal };
    localeFormats.set(locale, cached);
  }
  return cached;
}

/**
 * Formats money for display with an explicit, unambiguous currency marker:
 * `L$1,500.00`, `US$25.00`, `-L$3.50`, or with `display: 'code'`,
 * `LRD 1,500.00`. Exact for any amount (no floating point involved).
 */
export function formatMoney(money: Money, options: FormatMoneyOptions = {}): string {
  const info = requireCurrency(money.currency);
  const { grouping, decimal } = getLocaleFormat(options.locale ?? 'en');

  const negative = money.minor < 0n;
  const abs = negative ? -money.minor : money.minor;
  const scale = 10n ** BigInt(info.minorUnits);
  const whole = grouping.format(abs / scale);
  const fraction =
    info.minorUnits > 0
      ? `${decimal}${(abs % scale).toString().padStart(info.minorUnits, '0')}`
      : '';
  const marker =
    options.display === 'code' ? `${info.code} ` : options.display === 'none' ? '' : info.symbol;
  return `${negative ? '-' : ''}${marker}${whole}${fraction}`;
}

/**
 * Convenience wrapper: formats a decimal string (major units) or a `Money`
 * value. Numbers are rejected on purpose: `1500` is ambiguous (dollars or
 * cents?) and floating point is unsafe for money.
 *
 * @throws RangeError when the string is not a valid amount.
 */
export function formatCurrency(
  amount: string | Money,
  currency?: CurrencyCode,
  options: FormatMoneyOptions & ParseMoneyOptions = {},
): string {
  if (typeof amount === 'object' && amount !== null) return formatMoney(amount, options);
  if (typeof amount !== 'string') {
    throw new TypeError(
      'formatCurrency expects a decimal string such as "1500.00" or a Money value. Numbers are not accepted because they are ambiguous and imprecise.',
    );
  }
  if (!currency) throw new TypeError('formatCurrency requires a currency code for string amounts.');
  const parsed = parseMoney(amount, currency, { allowNegative: options.allowNegative ?? true });
  if (!parsed.ok) throw new RangeError(`${parsed.error.code}: ${parsed.error.message}`);
  return formatMoney(parsed.value, options);
}
