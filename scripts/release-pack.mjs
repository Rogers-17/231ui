// Builds a versioned, checksummed artifact folder for installing 231UI before
// it is published to npm (ADR-0009). Run after `pnpm build`:
//
//   pnpm release:pack            → artifacts/<version>/
//   pnpm release:pack --force    → overwrite an existing folder (local use only)
//
// Output:
//   npm/                    one tarball per package (pnpm pack)
//   cdn/css|js|data/        files for pages without a build step
//   package-overrides.json  npm and pnpm snippets that pin every @231ui/* name
//                           to the local tarballs (never the public registry)
//   manifest.json           version, git commit, dirty flag, files with sizes
//   SHA256SUMS              checksums of every file, sha256sum format
//   INSTALL.md              copy of docs/guides/client-integration.md
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { PACKAGES, REPO_ROOT, TARBALL_ALLOW, run } from './lib/packages.mjs';
import { readTarball } from './lib/tarball.mjs';

const VENDOR_PREFIX = 'vendor/231ui';

/** Built files whose license banner must carry the package version. */
const BANNERS = {
  tokens: ['dist/tokens.css'],
  css: ['dist/231ui.css', 'dist/231ui.min.css'],
  core: ['dist/browser/231ui-core.min.js'],
  web: ['dist/browser/231ui.min.js', 'dist/browser/231ui.global.min.js'],
};

/** Files copied into cdn/: [source directory, file filter, target directory]. */
const CDN = [
  ['packages/css/dist', /\.css$/, 'cdn/css'],
  ['packages/css/dist/components', /\.css$/, 'cdn/css/components'],
  ['packages/web/dist/browser', /\.js(\.map)?$/, 'cdn/js'],
  ['packages/core/dist/browser', /\.js(\.map)?$/, 'cdn/js'],
  ['packages/data/dist/json', /\.json$/, 'cdn/data'],
];

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function readManifest(dir) {
  return JSON.parse(readFileSync(join(REPO_ROOT, 'packages', dir, 'package.json'), 'utf8'));
}

function lockstepVersion() {
  const versions = new Set(PACKAGES.map((dir) => readManifest(dir).version));
  if (versions.size !== 1) {
    fail(
      `packages must share one version (found ${[...versions].join(', ')}). Use pnpm version:set.`,
    );
  }
  return [...versions][0];
}

function checkBuildIsCurrent(version) {
  for (const dir of PACKAGES) {
    if (!existsSync(join(REPO_ROOT, 'packages', dir, 'dist'))) {
      fail(`packages/${dir}/dist is missing. Run pnpm build first.`);
    }
  }
  const registry = join(REPO_ROOT, 'packages', 'cli', 'dist', 'registry', 'registry.json');
  if (JSON.parse(readFileSync(registry, 'utf8')).version !== version) {
    fail(`packages/cli/dist/registry was not built for v${version}. Run pnpm build first.`);
  }
  for (const [dir, files] of Object.entries(BANNERS)) {
    for (const file of files) {
      const head = readFileSync(join(REPO_ROOT, 'packages', dir, file), 'utf8').slice(0, 200);
      if (!head.includes(`v${version}`)) {
        fail(`packages/${dir}/${file} was not built for v${version}. Run pnpm build first.`);
      }
    }
  }
}

function gitState() {
  const commit = run('git', ['rev-parse', 'HEAD']).trim();
  const dirty = run('git', ['status', '--porcelain']).trim() !== '';
  return { commit, dirty };
}

function packPackage(dir, version, npmDir) {
  run('pnpm', ['pack', '--pack-destination', npmDir], {
    cwd: join(REPO_ROOT, 'packages', dir),
  });
  const tarball = join(npmDir, `231ui-${dir}-${version}.tgz`);
  if (!existsSync(tarball)) fail(`pnpm pack did not produce ${tarball}`);
  return tarball;
}

/** Checks contents and @231ui dependency versions; returns the packed manifest. */
function verifyTarball(dir, tarball, version) {
  const entries = readTarball(tarball);
  const allowed = TARBALL_ALLOW[dir];
  for (const path of entries.keys()) {
    if (!allowed.some((pattern) => pattern.test(path))) {
      fail(`${relative(REPO_ROOT, tarball)} contains an unexpected file: ${path}`);
    }
  }
  for (const required of ['package.json', 'README.md', 'LICENSE']) {
    if (!entries.has(required)) fail(`${relative(REPO_ROOT, tarball)} is missing ${required}`);
  }
  const manifest = JSON.parse(entries.get('package.json').toString('utf8'));
  for (const [name, range] of Object.entries(manifest.dependencies ?? {})) {
    if (name.startsWith('@231ui/') && range !== version) {
      fail(`${manifest.name} depends on ${name}@${range}, expected exactly ${version}`);
    }
  }
  if (manifest.version !== version) fail(`${manifest.name} packed as ${manifest.version}`);
  return manifest;
}

function copyCdnFiles(outDir) {
  for (const [source, filter, target] of CDN) {
    const from = join(REPO_ROOT, source);
    const to = join(outDir, target);
    mkdirSync(to, { recursive: true });
    for (const name of readdirSync(from)) {
      if (filter.test(name) && statSync(join(from, name)).isFile()) {
        copyFileSync(join(from, name), join(to, name));
      }
    }
  }
}

function overrides(version, packages) {
  const spec = (dir) => `file:${VENDOR_PREFIX}/${version}/npm/231ui-${dir}-${version}.tgz`;
  // Library packages only: nothing depends on @231ui/cli, which projects
  // install directly from its tarball path (ADR-0013).
  const libraries = PACKAGES.filter((dir) => dir !== 'cli');
  const all = Object.fromEntries(libraries.map((dir) => [packages[dir].name, spec(dir)]));
  const direct = Object.fromEntries(
    ['core', 'css', 'web'].map((dir) => [packages[dir].name, spec(dir)]),
  );
  return {
    $comment: [
      `231UI ${version}: paste into your package.json. Paths assume the folder is vendored at ${VENDOR_PREFIX}/${version}/.`,
      'Every @231ui/* name is overridden so nothing resolves from the public npm registry. See INSTALL.md.',
    ],
    npm: { dependencies: direct, overrides: all },
    pnpm: { dependencies: direct, pnpm: { overrides: all } },
  };
}

function listFiles(dir) {
  return readdirSync(dir, { recursive: true })
    .map((name) => join(dir, name))
    .filter((path) => statSync(path).isFile())
    .map((path) => relative(dir, path).split(sep).join('/'))
    .sort();
}

const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');

function main() {
  const force = process.argv.includes('--force');
  const version = lockstepVersion();
  checkBuildIsCurrent(version);

  const outDir = join(REPO_ROOT, 'artifacts', version);
  if (existsSync(outDir)) {
    if (!force)
      fail(
        `artifacts/${version} already exists. Versions are immutable; bump the version or pass --force.`,
      );
    rmSync(outDir, { recursive: true, force: true });
  }
  const npmDir = join(outDir, 'npm');
  mkdirSync(npmDir, { recursive: true });

  const git = gitState();
  if (git.dirty) {
    console.warn('! The working tree has uncommitted changes. manifest.json records dirty: true.');
    console.warn('  Do not give a dirty build to a client project; commit first and pack again.');
  }

  const packages = {};
  for (const dir of PACKAGES) {
    const tarball = packPackage(dir, version, npmDir);
    packages[dir] = verifyTarball(dir, tarball, version);
    console.log(`✓ packed ${packages[dir].name}@${version}`);
  }

  copyCdnFiles(outDir);
  writeFileSync(
    join(outDir, 'package-overrides.json'),
    `${JSON.stringify(overrides(version, packages), null, 2)}\n`,
  );
  copyFileSync(
    join(REPO_ROOT, 'docs', 'guides', 'client-integration.md'),
    join(outDir, 'INSTALL.md'),
  );

  const files = listFiles(outDir).map((path) => {
    const buffer = readFileSync(join(outDir, path));
    return {
      path,
      bytes: buffer.length,
      gzipBytes: gzipSync(buffer, { level: 9 }).length,
      sha256: sha256(buffer),
    };
  });
  const manifest = {
    name: '231ui',
    version,
    commit: git.commit,
    dirty: git.dirty,
    packages: PACKAGES.map((dir) => ({
      name: packages[dir].name,
      tarball: `npm/231ui-${dir}-${version}.tgz`,
      dependencies: packages[dir].dependencies ?? {},
    })),
    files,
  };
  writeFileSync(join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

  const sums = listFiles(outDir)
    .map((path) => `${sha256(readFileSync(join(outDir, path)))}  ${path}`)
    .join('\n');
  writeFileSync(join(outDir, 'SHA256SUMS'), `${sums}\n`);

  console.log(
    `✓ artifacts/${version}/ (${files.length + 2} files, commit ${git.commit.slice(0, 7)}${git.dirty ? ', dirty' : ''})`,
  );
}

main();
