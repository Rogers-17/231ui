import { describe, expect, it } from 'vitest';
import { fileState } from '../src/status.js';

const [A, B, C] = ['a', 'b', 'c'].map((c) => c.repeat(64)) as [string, string, string];

describe('fileState', () => {
  it.each([
    ['missing', null, A, A],
    ['missing', null, undefined, A],
    ['same', A, A, A],
    ['same', A, undefined, A],
    ['same', A, B, A],
    ['outdated', B, B, A],
    ['customised', C, A, A],
    ['conflict', C, B, A],
    ['untracked', B, undefined, A],
  ] as const)('%s: disk %s, recorded %s, registry %s', (state, current, recorded, registry) => {
    expect(fileState(current, recorded, registry)).toBe(state);
  });
});
