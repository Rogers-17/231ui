# Dataset sourcing plan

How 231UI finds, verifies, licenses and maintains Liberian reference data. Rules for provenance and versioning are in [ADR-0006](../adr/0006-datasets-and-validation.md).

**Golden rule:** no dataset ships without a named source, a retrieval date, a known license and a list of known gaps. If we cannot source it, we do not ship it. Placeholder data is marked `fixture` and never reaches production builds.

## Status overview (2026-12-18)

| Dataset                | Used by                                 | Status                                     | Next action                                                             |
| ---------------------- | --------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------- |
| Phone numbering plan   | PhoneInput, MobileMoneyInput            | **Shipped**, `verified-primary`            | Cross-check the English ITU edition; confirm with LTA; quarterly review |
| Counties (15)          | CountySelect, AddressInput              | **Shipped**, `verified-secondary`          | Confirm against ISO OBP and LISGIS                                      |
| Currencies (LRD, USD)  | CurrencyInput, CurrencyDisplay, Receipt | **Shipped**, `verified-secondary`          | Re-check ISO 4217 List One; confirm `L$` usage with CBL                 |
| Districts              | DistrictSelect                          | **Blocked: no licensed source identified** | Contact LISGIS; evaluate census publications                            |
| Communities            | CommunitySelect (future)                | Not started                                | Out of scope until districts are done                                   |
| Mobile money providers | MobileMoneySelect                       | Not started                                | Obtain the CBL list of licensed providers                               |
| Public holidays        | HolidayCalendar (future)                | Not started                                | Identify the official proclamation source                               |

## Phone numbering

- **Authority:** Liberia Telecommunications Authority (LTA), via ITU-T national numbering plan notices.
- **Source used:** ITU "Liberia (country code +231)" document set ([itu.int/oth/T0202000079](https://www.itu.int/oth/T0202000079)), with communications of 8 Feb 2023, 7 Nov 2023, 31 May 2024, 6 Mar 2025 and 22 May 2025. Reviewed from the French edition (`T02020000790012PDFF.pdf`).
- **Facts captured:** closed numbering plan; 9-digit NSN for every listed block; block leading digits, usage (mobile, fixed, kiosk services), allocation holder, status, and the date of the communication.
- **Deliberately not captured:** subscriber, in-service status and current network. Allocation is not identity.
- **Open items:**
  1. Cross-check against the English edition (`T02020000790012PDFE.pdf`).
  2. Ask the LTA whether a consolidated current plan exists, and whether mobile number portability is in effect.
  3. Confirm the domestic trunk prefix `0`, which is in common use but not stated in the ITU notices.
- **Do not use** commercial "phone validation" websites as sources; they contradict the ITU notices.

## Counties

- **Authority:** the Government of Liberia, with LISGIS (Liberia Institute of Statistics and Geo-Information Services) for statistical geography. ISO 3166-2:LR provides standard codes.
- **Sources used:** secondary restatements of ISO 3166-2:LR (Wikipedia, GeoNames).
- **Open items:** confirm all 15 codes and names on the [ISO Online Browsing Platform](https://www.iso.org/obp/ui/#iso:code:3166:LR); compare spellings with LISGIS (e.g. "River Cess" vs "Rivercess").

## Districts (blocking DistrictSelect)

District data is the hardest dataset in the MVP:

- **Classifications differ:** administrative districts, statistical districts (used by LISGIS for census enumeration) and electoral districts (National Elections Commission) are different lists with different boundaries. A component must say which one it uses.
- **Lists change between censuses** (e.g. the 2008 and 2022 censuses).
- **Licensing is unknown** for LISGIS and NEC publications.

Plan:

1. Request the current administrative district list and its terms of use from LISGIS.
2. If unavailable, evaluate published census reports as a cited source and record their edition.
3. Model the dataset with an explicit `classification` field and per-county coverage, so partial data is honest.
4. Ship DistrictSelect only after steps 1–3. Do not ship placeholder districts, even marked as fixtures, in a release.

## Currencies

- **Authority:** ISO 4217 Maintenance Agency (SIX) for codes; Central Bank of Liberia (CBL) for local conventions.
- **Facts captured:** LRD (430, 2 minor units) and USD (840, 2 minor units).
- **Open items:** verify against the current List One file; confirm with CBL publications how the Liberian dollar is written (`L$`, `LD$`, `LRD`) and whether coins below L$1 are in practical use, which affects whether to accept cents in LRD input by default.
- **Never shipped:** exchange rates. See [ADR-0005](../adr/0005-money-representation.md).

## Mobile money

- **Providers** (to verify): Orange Money (Orange Liberia) and MTN Mobile Money (Lonestar Cell MTN), plus any others licensed by the CBL. Source: the CBL's list of licensed mobile money and payment service providers.
- **Account validation:** no public specification of account formats was found. MobileMoneyInput will validate accounts as Liberian phone numbers and will **not** infer the provider from the prefix (portability status is unverified, and allocation is not identity). Any provider-specific rule needs documented provider or regulator evidence.
- **Never:** request PINs, OTPs or other secrets; process or verify payments.

## How to contribute a data correction

1. Open a **Data correction** issue (template in `.github/ISSUE_TEMPLATE`).
2. Link the primary source (regulator, statistics office or ISO). Secondary sources are accepted as supporting evidence only.
3. Maintainers update the dataset, its provenance (`version`, `sources`, `knownGaps`) and the changelog in the same pull request.

## Review cadence

Quarterly, a maintainer re-checks every source listed above and records the result in `CHANGELOG.md` under **Data**, even when nothing changed.
