// Emits language-neutral JSON copies of every dataset (with provenance) so that
// non-JavaScript consumers (PHP, Python, Go, mobile apps) can use the same data.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = await import(new URL('../dist/index.js', import.meta.url).href);

const outputs = {
  'phone-numbering': {
    provenance: data.phoneNumberingProvenance,
    countryCode: data.LIBERIA_COUNTRY_CODE,
    nsnLength: data.LIBERIA_NSN_LENGTH,
    blocks: data.numberBlocks,
  },
  counties: { provenance: data.countiesProvenance, counties: data.counties },
  currencies: { provenance: data.currenciesProvenance, currencies: data.currencies },
};

const outDir = join(root, 'dist', 'json');
mkdirSync(outDir, { recursive: true });
for (const [name, value] of Object.entries(outputs)) {
  writeFileSync(join(outDir, `${name}.json`), `${JSON.stringify(value, null, 2)}\n`);
}
console.log(`@231ui/data: wrote ${Object.keys(outputs).length} JSON datasets to dist/json`);
