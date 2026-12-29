import { describe, expect, it } from 'vitest';
import { compareVersions, isVersion } from '../src/semver.js';

describe('compareVersions', () => {
  it('orders versions by SemVer 2.0 precedence', () => {
    const ordered = [
      '0.1.0-alpha.0',
      '0.1.0-alpha.0.1',
      '0.1.0-alpha.1',
      '0.1.0-alpha.10',
      '0.1.0-alpha.beta',
      '0.1.0-beta',
      '0.1.0-beta.2',
      '0.1.0-rc.1',
      '0.1.0',
      '0.1.1',
      '0.2.0',
      '1.0.0',
      '10.0.0',
    ];
    for (let i = 0; i < ordered.length - 1; i += 1) {
      const a = ordered[i] ?? '';
      const b = ordered[i + 1] ?? '';
      expect(compareVersions(a, b), `${a} < ${b}`).toBeLessThan(0);
      expect(compareVersions(b, a), `${b} > ${a}`).toBeGreaterThan(0);
    }
  });

  it('ignores build metadata', () => {
    expect(compareVersions('1.0.0+build.1', '1.0.0+build.2')).toBe(0);
    expect(compareVersions('1.0.0', '1.0.0')).toBe(0);
  });

  it('throws on a version that is not SemVer', () => {
    expect(() => compareVersions('latest', '1.0.0')).toThrow(TypeError);
  });
});

describe('isVersion', () => {
  it.each(['0.1.0-alpha.0', '1.2.3', '1.0.0+sha.5'])('accepts %s', (version) => {
    expect(isVersion(version)).toBe(true);
  });

  it.each(['v1.0.0', '1.0', '01.0.0', '1.0.0-01', 'latest', ''])('rejects %s', (version) => {
    expect(isVersion(version)).toBe(false);
  });
});
