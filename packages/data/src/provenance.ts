/**
 * Provenance metadata attached to every 231UI dataset.
 *
 * Every dataset must say where it came from, when it was retrieved, how far it
 * has been verified, and what it is known NOT to cover. Consumers can surface
 * this metadata in their own UIs and audit trails.
 */

/**
 * - `verified-primary`: checked line-by-line against an authoritative primary source.
 * - `verified-secondary`: checked against reputable secondary sources only; primary confirmation pending.
 * - `fixture`: placeholder data for development and tests. Never use in production.
 */
export type VerificationStatus = 'verified-primary' | 'verified-secondary' | 'fixture';

export interface DatasetSource {
  /** Human-readable title of the source document or registry. */
  readonly title: string;
  /** Organization that published the source. */
  readonly publisher: string;
  readonly url: string;
  /** ISO 8601 date (YYYY-MM-DD) on which a maintainer last consulted the source. */
  readonly retrieved: string;
  /** Primary sources are issued by the responsible authority; secondary sources restate them. */
  readonly kind: 'primary' | 'secondary';
}

export interface DatasetProvenance {
  /** Stable identifier of the dataset, e.g. `phone-numbering`. */
  readonly id: string;
  /**
   * Dataset version. Uses the effective date of the newest source change
   * included (YYYY.MM.DD), not the package version.
   */
  readonly version: string;
  readonly status: VerificationStatus;
  readonly sources: readonly DatasetSource[];
  /** How the facts may be used. Facts are not copyrightable; source text is not reproduced. */
  readonly license: string;
  /** Known gaps and caveats. Shown in documentation verbatim. */
  readonly knownGaps: readonly string[];
}
