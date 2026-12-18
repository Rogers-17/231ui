import type { DatasetProvenance } from './provenance.js';

export type CurrencyCode = 'LRD' | 'USD';

export interface Currency {
  /** ISO 4217 alphabetic code. */
  readonly code: CurrencyCode;
  /** ISO 4217 numeric code. */
  readonly numeric: string;
  /** Number of decimal places in the minor unit (ISO 4217). */
  readonly minorUnits: number;
  readonly name: string;
  /**
   * Unambiguous display symbol. Both currencies use "$", so 231UI always
   * qualifies it. This is a 231UI convention, not an ISO value.
   */
  readonly symbol: string;
}

export const currencies: readonly Currency[] = [
  { code: 'LRD', numeric: '430', minorUnits: 2, name: 'Liberian dollar', symbol: 'L$' },
  { code: 'USD', numeric: '840', minorUnits: 2, name: 'US dollar', symbol: 'US$' },
];

export const currenciesProvenance: DatasetProvenance = {
  id: 'currencies',
  version: '2026.12.18',
  status: 'verified-secondary',
  sources: [
    {
      title: 'ISO 4217 Currency codes',
      publisher: 'International Organization for Standardization (ISO)',
      url: 'https://www.iso.org/iso-4217-currency-codes.html',
      retrieved: '2026-12-18',
      kind: 'primary',
    },
  ],
  license: 'Currency codes are factual identifiers published by the ISO 4217 Maintenance Agency.',
  knownGaps: [
    'Codes, numeric codes and minor units come from maintainer knowledge of ISO 4217. Not yet re-checked line-by-line against the current List One file.',
    'The "L$" and "US$" display symbols are a 231UI convention for clarity. Confirm local usage with the Central Bank of Liberia before declaring them stable.',
    'No exchange rates are included, by design. Conversion requires a consumer-supplied rate, source and timestamp.',
  ],
};
