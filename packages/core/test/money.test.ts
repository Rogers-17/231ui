import { describe, expect, it } from 'vitest';
import {
  createMoney,
  formatCurrency,
  formatMoney,
  getCurrency,
  isCurrencyCode,
  parseMoney,
  toDecimalString,
  type CurrencyCode,
} from '../src/index.js';

describe('parseMoney', () => {
  it.each([
    ['0', 0n],
    ['1500', 150000n],
    ['1,500', 150000n],
    ['1,500.5', 150050n],
    ['1,500.50', 150050n],
    ['1234567.89', 123456789n],
    ['12,345,678.90', 1234567890n],
    ['.75', 75n],
    ['5.', 500n],
    ['  25.00  ', 2500n],
    ['0.01', 1n],
  ])('%j → %s minor units', (input, minor) => {
    expect(parseMoney(input, 'LRD')).toEqual({ ok: true, value: { currency: 'LRD', minor } });
  });

  it('is exact where binary floating point is not', () => {
    const a = parseMoney('0.10', 'USD');
    const b = parseMoney('0.20', 'USD');
    if (!a.ok || !b.ok) throw new Error('fixtures should parse');
    expect(a.value.minor + b.value.minor).toBe(30n);
    expect(0.1 + 0.2).not.toBe(0.3);
  });

  it('handles amounts beyond Number.MAX_SAFE_INTEGER exactly', () => {
    const result = parseMoney('90071992547409.93', 'LRD');
    expect(result.ok && result.value.minor).toBe(9007199254740993n);
  });

  it.each([
    ['', 'EMPTY'],
    ['   ', 'EMPTY'],
    ['abc', 'INVALID_FORMAT'],
    ['.', 'INVALID_FORMAT'],
    ['1,50', 'INVALID_FORMAT'],
    ['1,5000', 'INVALID_FORMAT'],
    ['1.500,00', 'INVALID_FORMAT'],
    ['1 500', 'INVALID_FORMAT'],
    ['1e3', 'INVALID_FORMAT'],
    ['L$1500', 'INVALID_FORMAT'],
    ['--5', 'INVALID_FORMAT'],
    ['9'.repeat(41), 'INVALID_FORMAT'],
    ['1.005', 'TOO_MANY_DECIMALS'],
    ['-5', 'NEGATIVE_NOT_ALLOWED'],
  ])('%j → %s', (input, code) => {
    const result = parseMoney(input, 'USD');
    expect(result.ok ? 'ok' : result.error.code).toBe(code);
  });

  it('accepts negatives only when allowed, and treats -0 as zero', () => {
    expect(parseMoney('-5.25', 'USD', { allowNegative: true })).toEqual({
      ok: true,
      value: { currency: 'USD', minor: -525n },
    });
    expect(parseMoney('-0', 'USD')).toEqual({ ok: true, value: { currency: 'USD', minor: 0n } });
  });

  it('rejects unsupported currencies from untyped callers', () => {
    const result = parseMoney('1', 'EUR' as CurrencyCode);
    expect(result.ok ? 'ok' : result.error.code).toBe('UNSUPPORTED_CURRENCY');
  });

  it('throws when given a number (programmer error)', () => {
    expect(() => parseMoney(1500 as unknown as string, 'LRD')).toThrow(TypeError);
  });
});

describe('createMoney', () => {
  it('accepts bigint and safe integers', () => {
    expect(createMoney(150000n, 'LRD')).toEqual({ currency: 'LRD', minor: 150000n });
    expect(createMoney(2500, 'USD')).toEqual({ currency: 'USD', minor: 2500n });
  });

  it('rejects fractional, unsafe and non-numeric minor units', () => {
    expect(() => createMoney(10.5, 'USD')).toThrow(RangeError);
    expect(() => createMoney(Number.MAX_SAFE_INTEGER + 1, 'USD')).toThrow(RangeError);
    expect(() => createMoney('100' as unknown as bigint, 'USD')).toThrow(TypeError);
    expect(() => createMoney(1n, 'EUR' as CurrencyCode)).toThrow(RangeError);
  });
});

describe('formatting', () => {
  it.each([
    [150000n, 'LRD', 'L$1,500.00'],
    [2500n, 'USD', 'US$25.00'],
    [5n, 'USD', 'US$0.05'],
    [0n, 'LRD', 'L$0.00'],
    [-350n, 'LRD', '-L$3.50'],
    [123456789012345678n, 'LRD', 'L$1,234,567,890,123,456.78'],
  ] as const)('%s %s → %s', (minor, currency, expected) => {
    expect(formatMoney({ minor, currency })).toBe(expected);
  });

  it('supports ISO code display', () => {
    expect(formatMoney({ minor: 150000n, currency: 'LRD' }, { display: 'code' })).toBe(
      'LRD 1,500.00',
    );
  });

  it('can omit the currency marker for form fields', () => {
    expect(formatMoney({ minor: 150050n, currency: 'LRD' }, { display: 'none' })).toBe('1,500.50');
    expect(formatMoney({ minor: -5n, currency: 'USD' }, { display: 'none' })).toBe('-0.05');
  });

  it('uses locale grouping and decimal separators', () => {
    const formatted = formatMoney({ minor: 150050n, currency: 'USD' }, { locale: 'de-DE' });
    expect(formatted).toBe('US$1.500,50');
  });

  it('converts to plain decimal strings', () => {
    expect(toDecimalString({ minor: 150050n, currency: 'LRD' })).toBe('1500.50');
    expect(toDecimalString({ minor: -7n, currency: 'USD' })).toBe('-0.07');
  });

  it('formatCurrency formats decimal strings and Money values', () => {
    expect(formatCurrency('1500', 'LRD')).toBe('L$1,500.00');
    expect(formatCurrency('-20.5', 'USD')).toBe('-US$20.50');
    expect(formatCurrency({ minor: 100n, currency: 'USD' })).toBe('US$1.00');
  });

  it('formatCurrency refuses ambiguous numbers and invalid strings', () => {
    expect(() => formatCurrency(1500 as unknown as string, 'LRD')).toThrow(TypeError);
    expect(() => formatCurrency('1.234', 'LRD')).toThrow(RangeError);
    expect(() => formatCurrency('10')).toThrow(TypeError);
  });
});

describe('currency lookup', () => {
  it('finds supported currencies', () => {
    expect(getCurrency('LRD')?.symbol).toBe('L$');
    expect(getCurrency('EUR')).toBeUndefined();
    expect(isCurrencyCode('USD')).toBe(true);
    expect(isCurrencyCode('usd')).toBe(false);
  });
});
