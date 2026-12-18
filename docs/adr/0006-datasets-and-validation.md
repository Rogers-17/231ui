# 0006. Datasets, provenance and validation strictness

- Status: Accepted
- Date: 2026-12-18

## Context

231UI's value depends on Liberian reference data being correct. Much of what circulates online is not. For phone numbers, third-party "validation" sites contradict each other about which operator owns which prefix. The brief requires recorded sources, licenses, retrieval dates, versions and known gaps, and forbids invented data.

## Decisions

### Provenance is part of the API

Every dataset in `@231ui/data` exports a `DatasetProvenance` object with:

- `id` and `version` (the effective date of the newest source change, `YYYY.MM.DD`);
- `status`: `verified-primary`, `verified-secondary`, or `fixture` (never for production);
- `sources` (title, publisher, URL, retrieval date, primary or secondary);
- `license`;
- `knownGaps`, shown verbatim in documentation.

Provenance ships in the JSON exports too, so non-JS consumers see the same caveats.

### Phone numbers: validate against LTA allocations, strictly by default

Source: ITU national numbering plan communications from the Liberia Telecommunications Authority dated 8 Feb 2023, 7 Nov 2023, 31 May 2024, 6 Mar 2025 and 22 May 2025 ([ITU page](https://www.itu.int/oth/T0202000079)). Liberia uses a closed plan, and every listed block has a 9-digit national significant number.

- `parsePhone()` accepts common written forms (`+231…`, `00231…`, `231…`, `0…`, bare 9 digits, with spaces, dots, dashes or parentheses) and rejects numbers outside allocated, active blocks with `UNALLOCATED_RANGE`.
- `allowUnallocated: true` accepts any well-formed 9-digit number. It is for consumers who cannot update promptly and prefer accepting a few invalid numbers over rejecting newly allocated ones.
- **Allocation is not identity.** The block's `allocatedTo` is who the LTA allocated it to. 231UI never labels it the subscriber's "network" or "carrier", never claims a number is in service, and does not assume number portability is absent; that status is unverified.
- The domestic trunk prefix `0` is accepted on input because it is in common written use, but it is not stated in the ITU communications. The `national` display style (`0770 123 456`) is documented as a convention.

### Data versioning (semver)

| Change                                                          | Release type                                                                                   |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| New allocation, county alias, typo fix that accepts more input  | minor                                                                                          |
| Withdrawal or correction that rejects previously accepted input | minor, with a **Data** entry in the changelog flagged as potentially breaking. Major once 1.0. |
| Change of an identifier (e.g. a county `id` or `code`)          | major                                                                                          |

Each data change cites its source in the pull request using the data-correction issue template.

### Review cadence

Maintainers check the ITU Liberia numbering page and the dataset sources **quarterly** and record the check in the changelog, even when nothing changed.

## Consequences

- Strict validation can reject a genuinely new number until a release ships. This risk is accepted, mitigated by the cadence above and the opt-out.
- Provenance strings (sources, known gaps) are a noticeable share of the 4.3 KB gzip browser bundle. This is accepted for transparency; they could later move to a separate entry point if budgets tighten.
