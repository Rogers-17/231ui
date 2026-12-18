export { fail, ok } from './result.js';
export type { Result, ValidationError } from './result.js';

export { findNumberBlock, formatPhone, isValidPhone, normalizePhone, parsePhone } from './phone.js';
export type {
  PhoneError,
  PhoneErrorCode,
  PhoneFormatStyle,
  PhoneNumber,
  PhoneParseOptions,
} from './phone.js';

export { getCounties, getCounty, isCountyCode, parseCountyCode } from './counties.js';
export type { CountyError, CountyErrorCode } from './counties.js';

export {
  createMoney,
  formatCurrency,
  formatMoney,
  getCurrencies,
  getCurrency,
  isCurrencyCode,
  parseMoney,
  toDecimalString,
} from './money.js';
export type {
  FormatMoneyOptions,
  Money,
  MoneyError,
  MoneyErrorCode,
  ParseMoneyOptions,
} from './money.js';

// Re-export dataset types and provenance so consumers need only one import.
export { countiesProvenance, currenciesProvenance, phoneNumberingProvenance } from '@231ui/data';
export type {
  County,
  Currency,
  CurrencyCode,
  DatasetProvenance,
  NumberBlock,
  NumberUsage,
} from '@231ui/data';
