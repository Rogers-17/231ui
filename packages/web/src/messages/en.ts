import type { CountyErrorCode, MoneyErrorCode, PhoneErrorCode } from '@231ui/core';

// Default English, user-facing copy. Each message says what to do (brand voice).
// Applications may override any message per element; see docs/components/.

export const PHONE_MESSAGES: Readonly<Record<PhoneErrorCode, string>> = {
  EMPTY: 'Enter a phone number.',
  INVALID_CHARACTERS: 'Use digits only, for example 0770 123 456.',
  NOT_LIBERIAN: 'Enter a Liberian number, starting with +231 or 0.',
  TOO_SHORT: 'This number is too short. Liberian numbers have 9 digits after +231.',
  TOO_LONG: 'This number is too long. Liberian numbers have 9 digits after +231.',
  UNALLOCATED_RANGE: 'Check the number. It does not start like a Liberian phone number.',
};

export const COUNTY_MESSAGES: Readonly<Record<CountyErrorCode, string>> = {
  EMPTY: 'Select a county.',
  UNKNOWN_COUNTY: 'Select a county from the list.',
};

export const MONEY_MESSAGES: Readonly<Record<MoneyErrorCode, string>> = {
  EMPTY: 'Enter an amount.',
  INVALID_FORMAT: 'Enter an amount using digits, for example 1,500.00.',
  TOO_MANY_DECIMALS: 'Use at most two decimal places.',
  NEGATIVE_NOT_ALLOWED: 'Enter an amount of zero or more.',
  UNSUPPORTED_CURRENCY: 'Choose LRD or USD.',
};

/** Labels of controls the interactive elements create. */
export const TOAST_MESSAGES: Readonly<Record<'CLOSE', string>> = {
  CLOSE: 'Close notification',
};
