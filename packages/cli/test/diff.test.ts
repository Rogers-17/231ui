import { describe, expect, it } from 'vitest';
import {
  MAX_LINES,
  diffLines,
  onlyLineEndingsDiffer,
  splitLines,
  unifiedDiff,
} from '../src/diff.js';

const labels = { oldLabel: 'a.css (your copy)', newLabel: 'a.css (231UI 2.0.0)' };
const lines = (...items: string[]): string => items.map((item) => `${item}\n`).join('');
const numbered = (count: number, change: Record<number, string> = {}): string =>
  lines(...Array.from({ length: count }, (_, i) => change[i + 1] ?? `line ${i + 1}`));

describe('splitLines', () => {
  it('keeps line endings and a last line without one', () => {
    expect(splitLines('a\nb\r\nc')).toEqual(['a\n', 'b\r\n', 'c']);
    expect(splitLines('')).toEqual([]);
    expect(splitLines('\n\n')).toEqual(['\n', '\n']);
  });
});

describe('diffLines', () => {
  it('finds a shortest edit script', () => {
    const edits = diffLines(splitLines('a\nb\nc\na\nb\nb\na\n'), splitLines('c\nb\na\nb\na\nc\n'));
    expect(edits?.filter((e) => e.op !== ' ')).toHaveLength(5);
  });

  it('handles empty input on either side', () => {
    expect(diffLines([], [])).toEqual([]);
    expect(diffLines([], ['a\n'])).toEqual([{ op: '+', line: 'a\n' }]);
    expect(diffLines(['a\n'], [])).toEqual([{ op: '-', line: 'a\n' }]);
  });

  it('gives up on very large input', () => {
    expect(diffLines(Array(MAX_LINES + 1).fill('x\n'), [])).toBeNull();
  });
});

describe('unifiedDiff', () => {
  it('returns nothing for the same lines', () => {
    expect(unifiedDiff('a\nb\n', 'a\nb\n', labels)).toEqual([]);
    expect(unifiedDiff('a\r\nb\r\n', 'a\nb\n', labels)).toEqual([]);
  });

  it('prints one hunk with three lines of context', () => {
    expect(unifiedDiff(numbered(10), numbered(10, { 5: 'changed' }), labels)).toEqual([
      '--- a.css (your copy)',
      '+++ a.css (231UI 2.0.0)',
      '@@ -2,7 +2,7 @@',
      ' line 2',
      ' line 3',
      ' line 4',
      '-line 5',
      '+changed',
      ' line 6',
      ' line 7',
      ' line 8',
    ]);
  });

  it('splits distant changes into hunks and joins close ones', () => {
    const far = unifiedDiff(numbered(20), numbered(20, { 2: 'x', 18: 'y' }), labels) ?? [];
    expect(far.filter((line) => line.startsWith('@@'))).toEqual([
      '@@ -1,5 +1,5 @@',
      '@@ -15,6 +15,6 @@',
    ]);
    // 6 unchanged lines between two changes: one hunk.
    const near = unifiedDiff(numbered(20), numbered(20, { 5: 'x', 12: 'y' }), labels) ?? [];
    expect(near.filter((line) => line.startsWith('@@'))).toEqual(['@@ -2,14 +2,14 @@']);
  });

  it('prints insertions, deletions and empty files with GNU ranges', () => {
    expect(unifiedDiff('', 'a\n', labels)?.slice(2)).toEqual(['@@ -0,0 +1 @@', '+a']);
    expect(unifiedDiff('a\n', '', labels)?.slice(2)).toEqual(['@@ -1 +0,0 @@', '-a']);
    expect(unifiedDiff(lines('a', 'b'), lines('a', 'new', 'b'), labels)?.slice(2)).toEqual([
      '@@ -1,2 +1,3 @@',
      ' a',
      '+new',
      ' b',
    ]);
  });

  it('marks a last line without a newline', () => {
    expect(unifiedDiff('a\nb', 'a\nb\n', labels)?.slice(2)).toEqual([
      '@@ -1,2 +1,2 @@',
      ' a',
      '-b',
      '\\ No newline at end of file',
      '+b',
    ]);
    expect(unifiedDiff('a\nb', 'x\nb', labels)?.slice(2)).toEqual([
      '@@ -1,2 +1,2 @@',
      '-a',
      '+x',
      ' b',
      '\\ No newline at end of file',
    ]);
  });

  it('compares CRLF as LF but prints the lines without carriage returns', () => {
    expect(unifiedDiff('a\r\nb\r\n', 'a\nc\n', labels)?.slice(2)).toEqual([
      '@@ -1,2 +1,2 @@',
      ' a',
      '-b',
      '+c',
    ]);
  });
});

describe('onlyLineEndingsDiffer', () => {
  it('is true only when CRLF versus LF is the whole difference', () => {
    expect(onlyLineEndingsDiffer('a\r\nb\r\n', 'a\nb\n')).toBe(true);
    expect(onlyLineEndingsDiffer('a\nb\n', 'a\nb\n')).toBe(false);
    expect(onlyLineEndingsDiffer('a\r\nb\r\n', 'a\nc\n')).toBe(false);
  });
});
