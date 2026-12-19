// Runs the Astro CLI with telemetry disabled for this process only, so
// building the docs never sends usage data and never changes global settings.
//   node scripts/astro.mjs build | dev | check
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const bin = join(dirname(require.resolve('astro/package.json')), 'bin', 'astro.mjs');

const child = spawn(process.execPath, [bin, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
});
child.on('exit', (code, signal) => process.exit(signal ? 1 : (code ?? 1)));
