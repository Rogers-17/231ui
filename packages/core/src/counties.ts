import { counties, type County } from '@231ui/data';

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
