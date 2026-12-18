import { describe, expect, it } from 'vitest';
import {
  LIBERIA_NSN_LENGTH,
  counties,
  countiesProvenance,
  currencies,
  currenciesProvenance,
  numberBlocks,
  phoneNumberingProvenance,
  type DatasetProvenance,
} from '../src/index.js';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function expectValidProvenance(p: DatasetProvenance): void {
  expect(p.id).toMatch(/^[a-z][a-z-]*$/);
  expect(p.version).toMatch(/^\d{4}\.\d{2}\.\d{2}$/);
  expect(p.sources.length).toBeGreaterThan(0);
  for (const source of p.sources) {
    expect(source.url).toMatch(/^https:\/\//);
    expect(source.retrieved).toMatch(ISO_DATE);
    expect(Number.isNaN(Date.parse(source.retrieved))).toBe(false);
  }
  expect(p.license.length).toBeGreaterThan(0);
}

describe('provenance', () => {
  it.each([phoneNumberingProvenance, countiesProvenance, currenciesProvenance])(
    '$id has complete provenance',
    (p) => expectValidProvenance(p),
  );

  it('uses unique dataset ids', () => {
    const ids = [phoneNumberingProvenance, countiesProvenance, currenciesProvenance].map(
      (p) => p.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('counties', () => {
  it('contains exactly the 15 counties', () => {
    expect(counties).toHaveLength(15);
  });

  it('uses unique, well-formed codes and ids', () => {
    expect(new Set(counties.map((c) => c.code)).size).toBe(15);
    expect(new Set(counties.map((c) => c.id)).size).toBe(15);
    for (const county of counties) {
      expect(county.code).toMatch(/^LR-[A-Z]{2}$/);
      expect(county.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    }
  });

  it('has no alias that collides with another county name', () => {
    const names = new Set(counties.map((c) => c.name.toLowerCase()));
    for (const county of counties) {
      for (const alias of county.aliases) {
        expect(names.has(alias.toLowerCase())).toBe(false);
      }
    }
  });
});

describe('phone numbering plan', () => {
  it('only contains digit prefixes shorter than the NSN length', () => {
    for (const block of numberBlocks) {
      expect(block.leadingDigits).toMatch(/^\d+$/);
      expect(block.leadingDigits.length).toBeLessThan(LIBERIA_NSN_LENGTH);
      expect(block.communication).toMatch(ISO_DATE);
    }
  });

  it('has no duplicate or overlapping blocks', () => {
    const prefixes = numberBlocks.map((b) => b.leadingDigits);
    expect(new Set(prefixes).size).toBe(prefixes.length);
    for (const a of prefixes) {
      for (const b of prefixes) {
        if (a !== b) expect(b.startsWith(a), `${b} overlaps ${a}`).toBe(false);
      }
    }
  });

  it('never cites a communication newer than the dataset version', () => {
    const version = phoneNumberingProvenance.version.replace(/\./g, '-');
    for (const block of numberBlocks) {
      expect(block.communication <= version).toBe(true);
    }
  });
});

describe('currencies', () => {
  it('includes LRD and USD with ISO 4217 values', () => {
    expect(currencies.map((c) => [c.code, c.numeric, c.minorUnits])).toEqual([
      ['LRD', '430', 2],
      ['USD', '840', 2],
    ]);
  });

  it('uses distinct, qualified symbols', () => {
    const symbols = currencies.map((c) => c.symbol);
    expect(new Set(symbols).size).toBe(symbols.length);
    expect(symbols).not.toContain('$');
  });
});
