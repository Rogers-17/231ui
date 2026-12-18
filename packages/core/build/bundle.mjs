// Self-contained, minified ES module for browsers without a build step:
//   <script type="module">
//     import { parsePhone } from './231ui-core.min.js';
//   </script>
// npm consumers should import '@231ui/core' instead and let their bundler tree-shake.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const { version } = JSON.parse(readFileSync(path('../package.json'), 'utf8'));

await build({
  entryPoints: [path('../src/index.ts')],
  outfile: path('../dist/browser/231ui-core.min.js'),
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2020',
  conditions: ['@231ui/source'],
  minify: true,
  sourcemap: true,
  legalComments: 'none',
  banner: { js: `/*! @231ui/core v${version} | MIT License */` },
  logLevel: 'info',
});
