import { describe, expect, it } from 'vitest';
import { getCounties, getCounty, isCountyCode, parseCountyCode } from '../src/index.js';

describe('parseCountyCode', () => {
  it('accepts every exact ISO code', () => {
    for (const county of getCounties()) {
      expect(parseCountyCode(county.code)).toEqual({ ok: true, value: county });
    }
  });

  it.each([
    ['', 'EMPTY'],
    ['  ', 'EMPTY'],
    ['lr-mo', 'UNKNOWN_COUNTY'],
    ['Montserrado', 'UNKNOWN_COUNTY'],
    ['LR-XX', 'UNKNOWN_COUNTY'],
  ])('%j → %s', (value, code) => {
    const result = parseCountyCode(value);
    expect(result.ok ? 'ok' : result.error.code).toBe(code);
  });

  it('throws on non-string input (programmer error)', () => {
    expect(() => parseCountyCode(undefined as unknown as string)).toThrow(TypeError);
  });
});

describe('counties', () => {
  it('returns all 15 counties in alphabetical order', () => {
    const names = getCounties().map((c) => c.name);
    expect(names).toHaveLength(15);
    expect([...names].sort((a, b) => a.localeCompare(b, 'en'))).toEqual(names);
  });

  it.each([
    ['LR-MO'],
    ['lr-mo'],
    ['montserrado'],
    ['Montserrado'],
    ['MONTSERRADO COUNTY'],
    ['  montserrado  '],
  ])('getCounty(%j) finds Montserrado', (query) => {
    expect(getCounty(query)?.code).toBe('LR-MO');
  });

  it('resolves multi-word names, ids and aliases', () => {
    expect(getCounty('grand-cape-mount')?.code).toBe('LR-CM');
    expect(getCounty('Grand  Cape Mount')?.code).toBe('LR-CM');
    expect(getCounty('Rivercess')?.code).toBe('LR-RI');
    expect(getCounty('River Cess County')?.code).toBe('LR-RI');
  });

  it('returns undefined for unknown or non-string queries', () => {
    expect(getCounty('Monrovia')).toBeUndefined();
    expect(getCounty('')).toBeUndefined();
    expect(getCounty(42 as unknown as string)).toBeUndefined();
  });

  it('isCountyCode only accepts exact ISO codes', () => {
    expect(isCountyCode('LR-NI')).toBe(true);
    expect(isCountyCode('lr-ni')).toBe(false);
    expect(isCountyCode('Nimba')).toBe(false);
    expect(isCountyCode(undefined)).toBe(false);
  });
});
