// Fails when a distributed file grows past its gzip budget (scripts/size-budgets.json).
// Run after `pnpm build`.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { budgets } = JSON.parse(readFileSync(join(root, 'scripts', 'size-budgets.json'), 'utf8'));

// Minimal glob: supports a `*` in the file-name part only.
function expand(pattern) {
  const dir = join(root, dirname(pattern));
  const name = basename(pattern);
  if (!name.includes('*')) return existsSync(join(dir, name)) ? [join(dir, name)] : [];
  if (!existsSync(dir)) return [];
  const re = new RegExp(`^${name.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`);
  return readdirSync(dir)
    .filter((f) => re.test(f))
    .map((f) => join(dir, f));
}

let failed = false;
for (const budget of budgets) {
  const files = budget.files.flatMap(expand);
  const label = budget.label ?? budget.files.join(', ');
  if (files.length === 0) {
    console.error(`✗ ${label}: no files found. Run \`pnpm build\` first.`);
    failed = true;
    continue;
  }
  const gzip = gzipSync(Buffer.concat(files.map((f) => readFileSync(f))), { level: 9 }).length;
  const ok = gzip <= budget.maxGzipBytes;
  failed ||= !ok;
  const pct = Math.round((gzip / budget.maxGzipBytes) * 100);
  console.log(
    `${ok ? '✓' : '✗'} ${label}: ${gzip} B gzip / ${budget.maxGzipBytes} B budget (${pct}%)`,
  );
}
process.exit(failed ? 1 : 0);
