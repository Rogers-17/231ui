import { describe, expect, it } from 'vitest';
import { enumAttribute } from '../src/internal/attributes.js';
import {
  FALLBACK_MESSAGE,
  messageAttributeName,
  resolveMessage,
} from '../src/internal/messages.js';
import { COUNTY_MESSAGES, MONEY_MESSAGES, PHONE_MESSAGES } from '../src/messages/en.js';

describe('messageAttributeName', () => {
  it('maps error codes to data-msg-* attributes', () => {
    expect(messageAttributeName('EMPTY')).toBe('data-msg-empty');
    expect(messageAttributeName('TOO_SHORT')).toBe('data-msg-too-short');
    expect(messageAttributeName('UNALLOCATED_RANGE')).toBe('data-msg-unallocated-range');
  });
});

describe('resolveMessage', () => {
  const defaults = { TOO_SHORT: 'Default.' };
  const attrs =
    (values: Record<string, string>) =>
    (name: string): string | null =>
      values[name] ?? null;

  it('prefers the messages property over attributes and defaults', () => {
    const message = resolveMessage(
      'TOO_SHORT',
      { TOO_SHORT: 'Property.' },
      attrs({ 'data-msg-too-short': 'Attribute.' }),
      defaults,
    );
    expect(message).toBe('Property.');
  });

  it('uses the data-msg-* attribute over defaults', () => {
    const message = resolveMessage(
      'TOO_SHORT',
      undefined,
      attrs({ 'data-msg-too-short': 'Attribute.' }),
      defaults,
    );
    expect(message).toBe('Attribute.');
  });

  it('ignores blank overrides', () => {
    const message = resolveMessage(
      'TOO_SHORT',
      { TOO_SHORT: '  ' },
      attrs({ 'data-msg-too-short': '' }),
      defaults,
    );
    expect(message).toBe('Default.');
  });

  it('falls back for unknown codes', () => {
    expect(resolveMessage('NOPE', undefined, attrs({}), defaults)).toBe(FALLBACK_MESSAGE);
  });
});

describe('enumAttribute', () => {
  const formats = ['none', 'international', 'national'] as const;

  it('accepts allowed values case-insensitively', () => {
    expect(enumAttribute('National', formats, 'none')).toBe('national');
    expect(enumAttribute(' international ', formats, 'none')).toBe('international');
  });

  it('falls back for missing or unknown values', () => {
    expect(enumAttribute(null, formats, 'none')).toBe('none');
    expect(enumAttribute('e164', formats, 'none')).toBe('none');
  });
});

describe('default messages', () => {
  it('cover every code with a sentence that ends in a full stop', () => {
    for (const table of [PHONE_MESSAGES, COUNTY_MESSAGES, MONEY_MESSAGES]) {
      for (const message of Object.values(table)) {
        expect(message.trim()).toMatch(/^[A-Z].*\.$/);
      }
    }
  });

  it('never present an allocation holder as a network', () => {
    // AGENTS.md section 9: allocation is not identity.
    for (const message of Object.values(PHONE_MESSAGES)) {
      expect(message).not.toMatch(/orange|lonestar|mtn|libtelco|network|carrier/i);
    }
  });
});
