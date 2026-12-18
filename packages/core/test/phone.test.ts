import { numberBlocks } from '@231ui/data';
import { describe, expect, it } from 'vitest';
import { formatPhone, isValidPhone, normalizePhone, parsePhone } from '../src/index.js';

// Illustrative numbers built from allocated blocks. They are NOT known
// subscribers; never use real people's numbers in tests or docs.
const ORANGE = '770123456';
const LONESTAR = '886123456';

describe('parsePhone: accepted input forms', () => {
  it.each([
    ['+231770123456'],
    ['+231 770 123 456'],
    ['+231-770-123-456'],
    ['+231 (770) 123.456'],
    ['00231770123456'],
    ['231770123456'],
    ['0770123456'],
    ['0770 123 456'],
    ['770123456'],
    ['  770 123 456  '],
    ['+231\u00A0770\u00A0123\u00A0456'],
    ['+231 0770 123 456'], // trunk zero after country code, a common mistake
  ])('%s → +231770123456', (input) => {
    const result = parsePhone(input);
    expect(result).toMatchObject({
      ok: true,
      value: { e164: '+231770123456', nationalNumber: ORANGE },
    });
  });
});

describe('parsePhone: errors', () => {
  it.each([
    ['', 'EMPTY'],
    ['   ', 'EMPTY'],
    ['0770abc456', 'INVALID_CHARACTERS'],
    ['+231+770123456', 'INVALID_CHARACTERS'],
    ['077O123456', 'INVALID_CHARACTERS'], // letter O instead of zero
    ['+233241234567', 'NOT_LIBERIAN'],
    ['0044770123456', 'NOT_LIBERIAN'],
    ['77012345', 'TOO_SHORT'],
    ['+23177012345', 'TOO_SHORT'],
    ['7701234567', 'TOO_LONG'],
    ['+2317701234567', 'TOO_LONG'],
    ['123456789', 'UNALLOCATED_RANGE'],
    ['771123456', 'UNALLOCATED_RANGE'], // 771 is not in any LTA communication
    ['333331234', 'UNALLOCATED_RANGE'], // withdrawn K3 Telecoms block
  ])('%j → %s', (input, code) => {
    const result = parsePhone(input);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(code);
      expect(result.error.message.length).toBeGreaterThan(0);
    }
  });

  it('throws on non-string input (programmer error)', () => {
    expect(() => parsePhone(770123456 as unknown as string)).toThrow(TypeError);
  });
});

describe('numbering plan coverage', () => {
  it('accepts a number from every active block and rejects every withdrawn block', () => {
    for (const block of numberBlocks) {
      const sample = block.leadingDigits.padEnd(9, '0');
      expect(isValidPhone(sample), `${block.leadingDigits} (${block.status})`).toBe(
        block.status === 'active',
      );
    }
  });

  it('reports the allocation block', () => {
    const result = parsePhone(LONESTAR);
    expect(result.ok && result.value.block?.allocatedTo).toBe('Lonestar Cell MTN');
  });

  it('allowUnallocated accepts well-formed numbers outside known blocks', () => {
    const result = parsePhone('123456789', { allowUnallocated: true });
    expect(result).toMatchObject({ ok: true, value: { e164: '+231123456789', block: null } });
    expect(parsePhone('12345678', { allowUnallocated: true }).ok).toBe(false);
  });
});

describe('formatting helpers', () => {
  it('normalizes to E.164 or null', () => {
    expect(normalizePhone('0886 123 456')).toBe('+231886123456');
    expect(normalizePhone('not a number')).toBeNull();
  });

  it('formats in each style', () => {
    expect(formatPhone('0770123456')).toBe('+231 770 123 456');
    expect(formatPhone('0770123456', 'national')).toBe('0770 123 456');
    expect(formatPhone('0770123456', 'e164')).toBe('+231770123456');
    expect(formatPhone('bad')).toBeNull();
  });

  it('formats an already-parsed number', () => {
    const result = parsePhone(LONESTAR);
    if (!result.ok) throw new Error('fixture should parse');
    expect(formatPhone(result.value, 'national')).toBe('0886 123 456');
  });

  it('round-trips every output style', () => {
    for (const style of ['e164', 'international', 'national'] as const) {
      const formatted = formatPhone(ORANGE, style);
      expect(formatted && normalizePhone(formatted)).toBe('+231770123456');
    }
  });
});
