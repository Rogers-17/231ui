import type { DatasetProvenance } from './provenance.js';

/**
 * Liberia national numbering plan (country code +231), as published by the
 * ITU on behalf of the Liberia Telecommunications Authority (LTA).
 *
 * Liberia uses a CLOSED numbering plan. Every block listed in the LTA
 * communications has a national significant number (NSN) of exactly 9 digits.
 *
 * IMPORTANT: `allocatedTo` records who the block was ALLOCATED to according to
 * the LTA. It is not proof of the current network of a specific subscriber, and
 * it says nothing about whether a number is in service or who owns it.
 */

export const LIBERIA_COUNTRY_CODE = '231';
export const LIBERIA_NSN_LENGTH = 9;

/** Usage as stated in the LTA communication. */
export type NumberUsage = 'mobile' | 'fixed' | 'kiosk-services';

export interface NumberBlock {
  /** Leading digits of the 9-digit national significant number that identify the block. */
  readonly leadingDigits: string;
  readonly usage: NumberUsage;
  /** Allocation holder named in the LTA communication. */
  readonly allocatedTo: string;
  /** `withdrawn` blocks are kept for history but never validate. */
  readonly status: 'active' | 'withdrawn';
  /** Date (YYYY-MM-DD) of the LTA communication that lists or changes this block. */
  readonly communication: string;
}

const LONESTAR = 'Lonestar Cell MTN';
const ORANGE = 'Orange Liberia, Inc.';

export const numberBlocks: readonly NumberBlock[] = [
  // Communication of 8 Feb 2023: full plan as updated on that date.
  {
    leadingDigits: '555',
    usage: 'mobile',
    allocatedTo: LONESTAR,
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '880',
    usage: 'mobile',
    allocatedTo: LONESTAR,
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '881',
    usage: 'mobile',
    allocatedTo: LONESTAR,
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '886',
    usage: 'mobile',
    allocatedTo: LONESTAR,
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '887',
    usage: 'mobile',
    allocatedTo: LONESTAR,
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '888',
    usage: 'mobile',
    allocatedTo: LONESTAR,
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '770',
    usage: 'mobile',
    allocatedTo: ORANGE,
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '772',
    usage: 'mobile',
    allocatedTo: ORANGE,
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '775',
    usage: 'mobile',
    allocatedTo: ORANGE,
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '776',
    usage: 'mobile',
    allocatedTo: ORANGE,
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '777',
    usage: 'mobile',
    allocatedTo: ORANGE,
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '778',
    usage: 'mobile',
    allocatedTo: ORANGE,
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '779',
    usage: 'mobile',
    allocatedTo: ORANGE,
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '220',
    usage: 'mobile',
    allocatedTo: 'Liberia Telecommunications Corporation',
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '33202',
    usage: 'kiosk-services',
    allocatedTo: 'Atlantic Reality & Investment Corporation',
    status: 'active',
    communication: '2023-02-08',
  },
  {
    leadingDigits: '33333',
    usage: 'mobile',
    allocatedTo: 'K3 Telecoms Liberia',
    status: 'withdrawn',
    communication: '2023-02-08',
  },
  // Communication of 7 Nov 2023: non-geographic fixed telephony.
  {
    leadingDigits: '42400',
    usage: 'fixed',
    allocatedTo: 'Connect Liberia',
    status: 'active',
    communication: '2023-11-07',
  },
  {
    leadingDigits: '42401',
    usage: 'fixed',
    allocatedTo: 'Connect Liberia',
    status: 'active',
    communication: '2023-11-07',
  },
  {
    leadingDigits: '42402',
    usage: 'fixed',
    allocatedTo: 'Connect Liberia',
    status: 'active',
    communication: '2023-11-07',
  },
  {
    leadingDigits: '42403',
    usage: 'fixed',
    allocatedTo: 'Connect Liberia',
    status: 'active',
    communication: '2023-11-07',
  },
  {
    leadingDigits: '42404',
    usage: 'fixed',
    allocatedTo: 'Connect Liberia',
    status: 'active',
    communication: '2023-11-07',
  },
  // Communication of 31 May 2024.
  {
    leadingDigits: '773',
    usage: 'mobile',
    allocatedTo: ORANGE,
    status: 'active',
    communication: '2024-05-31',
  },
  {
    leadingDigits: '774',
    usage: 'mobile',
    allocatedTo: ORANGE,
    status: 'active',
    communication: '2024-05-31',
  },
  // Communication of 6 Mar 2025.
  {
    leadingDigits: '760',
    usage: 'mobile',
    allocatedTo: ORANGE,
    status: 'active',
    communication: '2025-03-06',
  },
  {
    leadingDigits: '761',
    usage: 'mobile',
    allocatedTo: ORANGE,
    status: 'active',
    communication: '2025-03-06',
  },
  // Communication of 22 May 2025.
  {
    leadingDigits: '889',
    usage: 'mobile',
    allocatedTo: LONESTAR,
    status: 'active',
    communication: '2025-05-22',
  },
];

export const phoneNumberingProvenance: DatasetProvenance = {
  id: 'phone-numbering',
  version: '2025.05.22',
  status: 'verified-primary',
  sources: [
    {
      title:
        'Liberia (country code +231): national numbering plan communications of 8.II.2023, 7.XI.2023, 31.V.2024, 6.III.2025 and 22.V.2025',
      publisher: 'ITU-T, on behalf of the Liberia Telecommunications Authority (LTA)',
      url: 'https://www.itu.int/oth/T0202000079',
      retrieved: '2026-12-18',
      kind: 'primary',
    },
  ],
  license:
    'Number-range facts taken from a public ITU national numbering plan notice. No source text is reproduced.',
  knownGaps: [
    'Reviewed from the French-language edition of the ITU document (T02020000790012PDFF). The English edition (T02020000790012PDFE) should be cross-checked.',
    'Not yet confirmed directly with the LTA. Communications after 22 May 2025, if any, are not included.',
    'Block allocation is not subscriber ownership, network, or in-service status. Mobile number portability status in Liberia has not been verified.',
    'Use of a domestic trunk prefix "0" is common in written numbers but is not stated in the ITU communications; 231UI accepts it on input only.',
    'Short codes and emergency numbers are out of scope.',
  ],
};
