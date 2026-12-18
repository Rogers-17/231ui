// Cross-platform `rm -rf` for build output directories (works on Windows without a shell).
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

const targets = process.argv.slice(2);
if (targets.length === 0) {
  console.error('usage: node scripts/clean.mjs <dir> [dir...]');
  process.exit(1);
}
for (const target of targets) {
  const path = resolve(process.cwd(), target);
  if (!path.startsWith(process.cwd())) {
    console.error(`refusing to delete outside the package: ${path}`);
    process.exit(1);
  }
  rmSync(path, { recursive: true, force: true });
}
