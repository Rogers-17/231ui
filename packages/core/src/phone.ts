import {
  LIBERIA_COUNTRY_CODE,
  LIBERIA_NSN_LENGTH,
  numberBlocks,
  type NumberBlock,
} from '@231ui/data';
import { fail, ok, type Result, type ValidationError } from './result.js';

export type PhoneErrorCode =
  'EMPTY' | 'INVALID_CHARACTERS' | 'NOT_LIBERIAN' | 'TOO_SHORT' | 'TOO_LONG' | 'UNALLOCATED_RANGE';

export type PhoneError = ValidationError<PhoneErrorCode>;

export interface PhoneNumber {
  /** E.164 form, e.g. `+231770123456`. Store this. */
  readonly e164: string;
  /** The 9-digit national significant number, without trunk prefix. */
  readonly nationalNumber: string;
  /**
   * The LTA-allocated block containing the number, or `null` when parsed with
   * `allowUnallocated: true` and no block matched. Allocation is not subscriber
   * ownership, current network, or in-service status.
   */
  readonly block: NumberBlock | null;
}

export interface PhoneParseOptions {
  /**
   * Accept syntactically valid 9-digit numbers outside the blocks in the
   * bundled numbering plan. Use this only if you cannot keep `@231ui/data` up
   * to date and prefer accepting a few invalid numbers over rejecting newly
   * allocated ones. Default `false`.
   */
  readonly allowUnallocated?: boolean;
}

export type PhoneFormatStyle = 'e164' | 'international' | 'national';

// Spaces (incl. no-break), hyphens and dashes, dots, slashes and parentheses are
// accepted as visual separators.
const SEPARATORS = /[\s\u00A0\u2010-\u2015.\-/()]/g;
const DIGITS = /^\d+$/;
const INTERNATIONAL_CALL_PREFIX = '00';
const TRUNK_PREFIX = '0';

const activeBlocks = numberBlocks.filter((block) => block.status === 'active');

/** Returns the active LTA block that contains a 9-digit national number. */
export function findNumberBlock(nationalNumber: string): NumberBlock | undefined {
  return activeBlocks.find((block) => nationalNumber.startsWith(block.leadingDigits));
}

/**
 * Parses and validates a Liberian phone number written in any common form:
 * `+231 770 123 456`, `00231770123456`, `231770123456`, `0770123456`,
 * `770-123-456`.
 *
 * Validation is SYNTACTIC: it checks the number against the LTA numbering
 * plan. It cannot tell whether a number is in service or who owns it.
 */
export function parsePhone(
  input: string,
  options: PhoneParseOptions = {},
): Result<PhoneNumber, PhoneError> {
  if (typeof input !== 'string') {
    throw new TypeError(`parsePhone expects a string, received ${typeof input}`);
  }
  const compact = input.trim().replace(SEPARATORS, '');
  if (compact === '') return fail('EMPTY', 'Enter a phone number.');

  const hasPlus = compact.startsWith('+');
  const digits = hasPlus ? compact.slice(1) : compact;
  if (!DIGITS.test(digits)) {
    return fail('INVALID_CHARACTERS', 'A phone number may only contain digits, spaces and "+".');
  }

  const national = extractNationalNumber(digits, hasPlus);
  if (national === null) {
    return fail('NOT_LIBERIAN', `Only Liberian numbers (+${LIBERIA_COUNTRY_CODE}) are supported.`);
  }
  if (national.length < LIBERIA_NSN_LENGTH) {
    return fail('TOO_SHORT', `A Liberian number has ${LIBERIA_NSN_LENGTH} digits after +231.`);
  }
  if (national.length > LIBERIA_NSN_LENGTH) {
    return fail('TOO_LONG', `A Liberian number has ${LIBERIA_NSN_LENGTH} digits after +231.`);
  }

  const block = findNumberBlock(national);
  if (!block && options.allowUnallocated !== true) {
    return fail(
      'UNALLOCATED_RANGE',
      'This number is not in a range allocated by the Liberia Telecommunications Authority.',
    );
  }

  return ok({
    e164: `+${LIBERIA_COUNTRY_CODE}${national}`,
    nationalNumber: national,
    block: block ?? null,
  });
}

/**
 * Strips the country code, international prefix or trunk prefix.
 * Returns `null` when the number carries a non-Liberian country code.
 */
function extractNationalNumber(digits: string, hasPlus: boolean): string | null {
  let rest: string;
  if (hasPlus) {
    if (!digits.startsWith(LIBERIA_COUNTRY_CODE)) return null;
    rest = digits.slice(LIBERIA_COUNTRY_CODE.length);
  } else if (digits.startsWith(INTERNATIONAL_CALL_PREFIX)) {
    const afterPrefix = digits.slice(INTERNATIONAL_CALL_PREFIX.length);
    if (!afterPrefix.startsWith(LIBERIA_COUNTRY_CODE)) return null;
    rest = afterPrefix.slice(LIBERIA_COUNTRY_CODE.length);
  } else if (
    digits.startsWith(LIBERIA_COUNTRY_CODE) &&
    digits.length > LIBERIA_NSN_LENGTH + TRUNK_PREFIX.length
  ) {
    // No national number starts with 231, so a long digit string starting with
    // 231 carries the country code without "+".
    rest = digits.slice(LIBERIA_COUNTRY_CODE.length);
  } else {
    rest = digits;
  }
  // Accept a domestic trunk "0", including the common "+231 0770…" mistake.
  if (rest.startsWith(TRUNK_PREFIX) && rest.length === LIBERIA_NSN_LENGTH + 1) {
    rest = rest.slice(TRUNK_PREFIX.length);
  }
  return rest;
}

/** `true` when `input` is a valid Liberian number. See {@link parsePhone}. */
export function isValidPhone(input: string, options: PhoneParseOptions = {}): boolean {
  return parsePhone(input, options).ok;
}

/** Returns the E.164 form (`+231770123456`), or `null` if the input is invalid. */
export function normalizePhone(input: string, options: PhoneParseOptions = {}): string | null {
  const result = parsePhone(input, options);
  return result.ok ? result.value.e164 : null;
}

/**
 * Formats a phone number for display, or returns `null` if it is invalid.
 *
 * - `international`: `+231 770 123 456` (default; safe for any audience)
 * - `national`: `0770 123 456` (common domestic convention)
 * - `e164`: `+231770123456` (storage and `tel:` links)
 */
export function formatPhone(
  input: string | PhoneNumber,
  style: PhoneFormatStyle = 'international',
  options: PhoneParseOptions = {},
): string | null {
  let phone: PhoneNumber;
  if (typeof input === 'string') {
    const result = parsePhone(input, options);
    if (!result.ok) return null;
    phone = result.value;
  } else {
    phone = input;
  }

  const n = phone.nationalNumber;
  const grouped = `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;
  switch (style) {
    case 'e164':
      return phone.e164;
    case 'national':
      return `${TRUNK_PREFIX}${grouped}`;
    case 'international':
      return `+${LIBERIA_COUNTRY_CODE} ${grouped}`;
    default:
      throw new RangeError(`Unknown phone format style: ${String(style)}`);
  }
}
