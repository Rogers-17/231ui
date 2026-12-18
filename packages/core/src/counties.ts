import { counties, type County } from '@231ui/data';
import { fail, ok, type Result, type ValidationError } from './result.js';

export type CountyErrorCode = 'EMPTY' | 'UNKNOWN_COUNTY';
export type CountyError = ValidationError<CountyErrorCode>;

const byKey = new Map<string, County>();
for (const county of counties) {
  for (const key of [county.code, county.id, county.name, ...county.aliases]) {
    byKey.set(normalizeKey(key), county);
  }
}

function normalizeKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, ' ')
    .replace(/ county$/, '');
}

/** All 15 counties, in alphabetical order by English name. */
export function getCounties(): readonly County[] {
  return counties;
}

/**
 * Looks up a county by ISO code (`LR-MO`), id (`montserrado`), name
 * (`Montserrado`, `Montserrado County`) or a known alias (`Rivercess`).
 * Case and spacing are ignored.
 */
export function getCounty(query: string): County | undefined {
  if (typeof query !== 'string') return undefined;
  return byKey.get(normalizeKey(query));
}

/** `true` when `value` is exactly one of the 15 ISO 3166-2:LR codes. */
export function isCountyCode(value: unknown): value is string {
  return typeof value === 'string' && counties.some((county) => county.code === value);
}

/**
 * Validates a submitted county value, which must be an exact ISO 3166-2:LR
 * code such as `LR-MO`. Use {@link getCounty} for lenient lookups by name.
 */
export function parseCountyCode(value: string): Result<County, CountyError> {
  if (typeof value !== 'string') {
    throw new TypeError(`parseCountyCode expects a string, received ${typeof value}`);
  }
  if (value.trim() === '') return fail('EMPTY', 'Select a county.');
  const county = counties.find((c) => c.code === value);
  return county ? ok(county) : fail('UNKNOWN_COUNTY', 'Not one of the 15 Liberian county codes.');
}
