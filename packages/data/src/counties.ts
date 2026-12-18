import type { DatasetProvenance } from './provenance.js';

/**
 * The 15 counties of Liberia (first-level administrative divisions).
 *
 * `code` is the ISO 3166-2 subdivision code. It is the recommended value to
 * store and submit in forms because it is standardized and stable across
 * spelling variations.
 */
export interface County {
  /** ISO 3166-2 code, e.g. `LR-MO`. */
  readonly code: string;
  /** URL-safe stable identifier, e.g. `montserrado`. */
  readonly id: string;
  /** English display name as used in ISO 3166-2. */
  readonly name: string;
  /** Alternative spellings accepted when looking a county up by name. */
  readonly aliases: readonly string[];
}

export const counties: readonly County[] = [
  { code: 'LR-BM', id: 'bomi', name: 'Bomi', aliases: [] },
  { code: 'LR-BG', id: 'bong', name: 'Bong', aliases: [] },
  { code: 'LR-GP', id: 'gbarpolu', name: 'Gbarpolu', aliases: [] },
  { code: 'LR-GB', id: 'grand-bassa', name: 'Grand Bassa', aliases: [] },
  { code: 'LR-CM', id: 'grand-cape-mount', name: 'Grand Cape Mount', aliases: ['Cape Mount'] },
  { code: 'LR-GG', id: 'grand-gedeh', name: 'Grand Gedeh', aliases: [] },
  { code: 'LR-GK', id: 'grand-kru', name: 'Grand Kru', aliases: [] },
  { code: 'LR-LO', id: 'lofa', name: 'Lofa', aliases: [] },
  { code: 'LR-MG', id: 'margibi', name: 'Margibi', aliases: [] },
  { code: 'LR-MY', id: 'maryland', name: 'Maryland', aliases: [] },
  { code: 'LR-MO', id: 'montserrado', name: 'Montserrado', aliases: [] },
  { code: 'LR-NI', id: 'nimba', name: 'Nimba', aliases: [] },
  { code: 'LR-RI', id: 'river-cess', name: 'River Cess', aliases: ['Rivercess'] },
  { code: 'LR-RG', id: 'river-gee', name: 'River Gee', aliases: [] },
  { code: 'LR-SI', id: 'sinoe', name: 'Sinoe', aliases: [] },
];

export const countiesProvenance: DatasetProvenance = {
  id: 'counties',
  version: '2026.12.18',
  status: 'verified-secondary',
  sources: [
    {
      title: 'ISO 3166-2:LR (as summarized by Wikipedia)',
      publisher: 'Wikipedia contributors, restating ISO',
      url: 'https://en.wikipedia.org/wiki/ISO_3166-2:LR',
      retrieved: '2026-12-18',
      kind: 'secondary',
    },
    {
      title: 'Administrative divisions of Liberia',
      publisher: 'GeoNames',
      url: 'https://www.geonames.org/LR/administrative-division-liberia.html',
      retrieved: '2026-12-18',
      kind: 'secondary',
    },
  ],
  license: 'Names and codes are factual identifiers. ISO 3166 code lists are published by ISO.',
  knownGaps: [
    'Not yet confirmed against the ISO Online Browsing Platform (https://www.iso.org/obp/ui/#iso:code:3166:LR) or LISGIS.',
    'Gbarpolu (LR-GP) and River Gee (LR-RG) were added to ISO 3166-2 in its 2007 second edition; the dataset version is the review date until an effective date is confirmed.',
    'County capitals, districts and local-language names are not included yet.',
  ],
};
