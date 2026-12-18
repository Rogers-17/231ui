// Backend usage of @231ui/core from plain Node.js (no framework, no TypeScript).
// Also run in CI as a smoke test of the BUILT package: `pnpm build && pnpm smoke`.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

// Resolve through the workspace package so we test what would be published.
const require = createRequire(new URL('../../packages/core/package.json', import.meta.url));
const core = await import(pathToFileURL(require.resolve('@231ui/core')).href);
const { formatCurrency, formatPhone, getCounty, parseMoney, parsePhone, phoneNumberingProvenance } =
  core;

// Illustrative input from an allocated block; not a verified subscriber.
const phone = parsePhone('0770 123 456');
assert.equal(phone.ok, true);
console.log('phone   →', phone.value.e164, '|', formatPhone(phone.value, 'national'));

const bad = parsePhone('+233 24 123 4567');
assert.equal(bad.ok, false);
console.log('reject  →', bad.error.code, '-', bad.error.message);

const county = getCounty('Montserrado County');
assert.equal(county?.code, 'LR-MO');
console.log('county  →', county.code, county.name);

const amount = parseMoney('1,500.50', 'LRD');
assert.equal(amount.ok && amount.value.minor, 150050n);
console.log('money   →', formatCurrency(amount.value), '|', formatCurrency('25', 'USD'));

console.log('dataset →', phoneNumberingProvenance.id, phoneNumberingProvenance.version);
console.log('smoke test passed');
