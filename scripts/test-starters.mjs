// Installs the packed 231UI tarballs into fresh copies of the starters, in a
// temporary directory outside the repository, then type-checks, builds and
// runs a Playwright smoke test against each (ADR-0009).
//
//   pnpm release:pack && pnpm test:starters            all cases
//   pnpm test:starters html nextjs                     only some starters
//   pnpm test:starters --keep                          keep the temp folders
//
// Needs network access for React, Vite and Next.js. Every @231ui/* package
// must resolve from the local tarballs; the test fails otherwise.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PACKAGES, REPO_ROOT, run } from './lib/packages.mjs';

const CASES = [
  { starter: 'html', pm: null },
  { starter: 'react-vite', pm: 'npm' },
  { starter: 'react-vite', pm: 'pnpm' },
  { starter: 'nextjs', pm: 'npm' },
];
const PORT = 4300;
const NAMES = PACKAGES.map((dir) => `@231ui/${dir}`);
// Installed in every npm starter: the three direct dependencies plus
// @231ui/data (through core). @231ui/tokens is build-time only (a
// devDependency of @231ui/css), so consumers never install it.
const INSTALLED = ['@231ui/data', '@231ui/core', '@231ui/css', '@231ui/web'];
const SKIP_COPY = new Set(['node_modules', '.next', 'dist', 'vendor']);

function fail(message) {
  throw new Error(message);
}

function version() {
  const manifest = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/core/package.json'), 'utf8'));
  return manifest.version;
}

/** Child processes must not inherit pnpm's npm_config_* settings from `pnpm test:starters`. */
function cleanEnv(extra = {}) {
  const env = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!/^(npm_|pnpm_)/i.test(key)) env[key] = value;
  }
  return { ...env, NEXT_TELEMETRY_DISABLED: '1', CI: process.env.CI ?? '1', ...extra };
}

function verifyChecksums(dir) {
  const lines = readFileSync(join(dir, 'SHA256SUMS'), 'utf8').trim().split('\n');
  for (const line of lines) {
    const [hash, path] = line.split(/\s+/);
    const actual = createHash('sha256')
      .update(readFileSync(join(dir, path)))
      .digest('hex');
    if (actual !== hash) fail(`checksum mismatch: ${path}`);
  }
  console.log(`✓ SHA256SUMS verified (${lines.length} files)`);
}

function copyStarter(starter, target, ver) {
  cpSync(join(REPO_ROOT, 'starters', starter), target, {
    recursive: true,
    filter: (source) => !SKIP_COPY.has(source.split(sep).pop() ?? ''),
  });
  const entry = starter === 'html' ? 'index.html' : 'package.json';
  if (!readFileSync(join(target, entry), 'utf8').includes(`vendor/231ui/${ver}/`)) {
    fail(`starters/${starter}/${entry} does not reference ${ver}. Run pnpm version:set ${ver}.`);
  }
}

/** pnpm reads overrides from "pnpm.overrides", npm from "overrides". */
function usePnpmOverrides(dir) {
  const file = join(dir, 'package.json');
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  manifest.pnpm = { overrides: manifest.overrides };
  delete manifest.overrides;
  writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
}

function verifyResolution(dir, pm, ver) {
  const lockfile = pm === 'npm' ? 'package-lock.json' : 'pnpm-lock.yaml';
  const lock = readFileSync(join(dir, lockfile), 'utf8');
  if (/registry\.npmjs\.org\/@231ui|@231ui\/[a-z]+\/-\//.test(lock)) {
    fail(`${lockfile} resolves an @231ui package from a registry`);
  }
  if (pm === 'npm') {
    const { packages } = JSON.parse(lock);
    const found = new Set();
    for (const [path, entry] of Object.entries(packages)) {
      const name = NAMES.find((n) => path.endsWith(`node_modules/${n}`));
      if (!name) continue;
      found.add(name);
      if (!String(entry.resolved).startsWith('file:')) {
        fail(`${path} resolved from ${entry.resolved}`);
      }
      if (entry.version !== ver) fail(`${path} is ${entry.version}, expected ${ver}`);
      if (!String(entry.integrity).startsWith('sha512-')) fail(`${path} has no integrity hash`);
    }
    const missing = INSTALLED.filter((name) => !found.has(name));
    if (missing.length > 0) fail(`${lockfile} is missing ${missing.join(', ')}`);
  }
  for (const name of INSTALLED) {
    const tarball = `231ui-${name.slice('@231ui/'.length)}-${ver}.tgz`;
    if (!lock.includes(tarball)) fail(`${lockfile} does not pin ${name} to ${tarball}`);
  }
  console.log(`✓ every installed @231ui/* package comes from a local ${ver} tarball (${lockfile})`);
}

async function waitFor(url, timeoutMs = 90_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((done) => setTimeout(done, 500));
  }
  fail(`server did not start: ${url}`);
}

function startServer(args, cwd) {
  const child = spawn(process.execPath, args, { cwd, env: cleanEnv(), stdio: 'ignore' });
  return child;
}

async function smokeTest(name, url) {
  run('pnpm', ['exec', 'playwright', 'test', '-c', 'playwright.starters.config.ts'], {
    env: { ...process.env, STARTER_NAME: name, STARTER_URL: url },
    inherit: true,
  });
}

async function runCase({ starter, pm }, work, artifacts, ver) {
  const name = pm ? `${starter} (${pm})` : starter;
  console.log(`\n── ${name} ──`);
  const dir = join(work, pm ? `${starter}-${pm}` : starter);
  copyStarter(starter, dir, ver);
  cpSync(artifacts, join(dir, 'vendor', '231ui', ver), { recursive: true });

  if (starter === 'html') {
    await smokeTest(name, pathToFileURL(join(dir, 'index.html')).href);
    return;
  }

  if (pm === 'pnpm') usePnpmOverrides(dir);
  const env = cleanEnv();
  run(pm, pm === 'npm' ? ['install', '--no-audit', '--no-fund'] : ['install'], {
    cwd: dir,
    env,
    inherit: true,
  });
  verifyResolution(dir, pm, ver);
  run(pm, ['run', 'build'], { cwd: dir, env, inherit: true });
  if (starter === 'nextjs') run(pm, ['run', 'typecheck'], { cwd: dir, env, inherit: true });

  const url = `http://127.0.0.1:${PORT}/`;
  const server =
    starter === 'nextjs'
      ? startServer(
          [
            join(dir, 'node_modules/next/dist/bin/next'),
            'start',
            '-p',
            String(PORT),
            '-H',
            '127.0.0.1',
          ],
          dir,
        )
      : startServer([join(REPO_ROOT, 'scripts/serve.mjs'), String(PORT), join(dir, 'dist')], dir);
  try {
    await waitFor(url);
    await smokeTest(name, url);
  } finally {
    server.kill();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const keep = args.includes('--keep');
  const only = args.filter((arg) => !arg.startsWith('--'));
  const ver = version();
  const artifacts = join(REPO_ROOT, 'artifacts', ver);
  if (!existsSync(artifacts))
    fail(`artifacts/${ver} is missing. Run pnpm build && pnpm release:pack.`);
  verifyChecksums(artifacts);

  const work = mkdtempSync(join(tmpdir(), '231ui-starters-'));
  if (!relative(REPO_ROOT, resolve(work)).startsWith('..'))
    fail('temp directory is inside the repository');
  console.log(`Working in ${work}`);

  const cases = CASES.filter((c) => only.length === 0 || only.includes(c.starter));
  const failures = [];
  try {
    for (const testCase of cases) {
      try {
        await runCase(testCase, work, artifacts, ver);
      } catch (error) {
        failures.push(
          `${testCase.starter}${testCase.pm ? ` (${testCase.pm})` : ''}: ${error.message}`,
        );
        console.error(`✗ ${error.message}`);
      }
    }
  } finally {
    if (keep) console.log(`Kept ${work}`);
    else rmSync(work, { recursive: true, force: true, maxRetries: 3 });
  }

  if (failures.length > 0) {
    console.error(
      `\n✗ ${failures.length} of ${cases.length} starter checks failed:\n  ${failures.join('\n  ')}`,
    );
    process.exit(1);
  }
  console.log(`\n✓ ${cases.length} starter checks passed with 231UI ${ver}`);
}

await main();
