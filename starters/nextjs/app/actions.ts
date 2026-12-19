'use server';

import {
  formatMoney,
  formatPhone,
  isCurrencyCode,
  parseCountyCode,
  parseMoney,
  parsePhone,
  toDecimalString,
} from '@231ui/core';

export type RegisterState =
  { status: 'idle' } | { status: 'invalid'; errors: string[] } | { status: 'ok'; lines: string[] };

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Server-side validation. Never trust the browser: 231UI's client checks are a
 * convenience, and the form also works without JavaScript. This action stores
 * nothing; replace the success branch with your own persistence.
 */
export async function register(
  _previous: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const errors: string[] = [];

  const name = text(formData, 'name');
  if (!name) errors.push('Enter your full name.');

  const phone = parsePhone(text(formData, 'phone'));
  if (!phone.ok) errors.push(`Phone number: ${phone.error.message}`);

  const county = parseCountyCode(text(formData, 'county'));
  if (!county.ok) errors.push(`County: ${county.error.message}`);

  const currency = text(formData, 'currency');
  const amount = isCurrencyCode(currency) ? parseMoney(text(formData, 'amount'), currency) : null;
  if (!amount) errors.push('Choose LRD or USD.');
  else if (!amount.ok) errors.push(`Amount: ${amount.error.message}`);

  if (errors.length > 0 || !phone.ok || !county.ok || !amount?.ok) {
    return { status: 'invalid', errors };
  }

  return {
    status: 'ok',
    lines: [
      `name = ${name}`,
      `phone = ${phone.value.e164} (${formatPhone(phone.value)})`,
      `county = ${county.value.code} (${county.value.name})`,
      `amount = ${toDecimalString(amount.value)} ${amount.value.currency} (${formatMoney(amount.value)})`,
    ],
  };
}
