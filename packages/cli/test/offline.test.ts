// The CLI makes no network calls and starts no processes (ADR-0013).
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const src = fileURLToPath(new URL('../src/', import.meta.url));
const sources = readdirSync(src, { recursive: true })
  .map(String)
  .filter((name) => name.endsWith('.ts'))
  .map((name) => ({ name, text: readFileSync(join(src, name), 'utf8') }));

const FORBIDDEN = [
  /from\s+['"](node:)?(http|https|http2|net|tls|dgram|dns|child_process|worker_threads|vm)['"]/,
  /\bfetch\s*\(/,
  /\bWebSocket\b/,
  /\beval\s*\(/,
  /\bnew\s+Function\b/,
  /\bimport\s*\(/,
];

describe('the CLI source', () => {
  it('has files to check', () => {
    expect(sources.length).toBeGreaterThan(8);
  });

  it.each(sources.map((s) => [s.name, s.text] as const))(
    '%s has no network, process or eval use',
    (_name, text) => {
      for (const pattern of FORBIDDEN) expect(text).not.toMatch(pattern);
    },
  );

  it('has no runtime dependencies', () => {
    const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    expect(manifest.dependencies ?? {}).toEqual({});
  });
});
