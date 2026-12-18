// Self-contained, minified browser bundles for pages without a build step.
// Both register all elements on load and include @231ui/core.
//
//   231ui.min.js         ES module:  <script type="module" src="231ui.min.js"></script>
//   231ui.global.min.js  classic:    <script defer src="231ui.global.min.js"></script>
//                        (works from file:// where module scripts are blocked)
//
// npm consumers should import '@231ui/web' instead and let their bundler tree-shake.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const { version } = JSON.parse(readFileSync(path('../package.json'), 'utf8'));

const shared = {
  entryPoints: [path('../src/index.ts')],
  bundle: true,
  platform: 'browser',
  target: 'es2020',
  conditions: ['@231ui/source'],
  minify: true,
  sourcemap: true,
  legalComments: 'none',
  banner: { js: `/*! @231ui/web v${version} | MIT License */` },
  logLevel: 'info',
};

await build({ ...shared, format: 'esm', outfile: path('../dist/browser/231ui.min.js') });
// No globalName: the classic bundle only defines elements and adds no globals.
await build({ ...shared, format: 'iife', outfile: path('../dist/browser/231ui.global.min.js') });
