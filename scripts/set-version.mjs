// Sets one version on every distributed package (lockstep versioning, ADR-0009)
// and updates the vendored-artifact paths in starters/ to match.
//   node scripts/set-version.mjs 0.1.0-alpha.0.1
// Only "version" fields and starter paths change; "private": true is untouched.
// Changesets replaces this script when publishing starts (roadmap, Milestone 7).
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PACKAGES, REPO_ROOT } from './lib/packages.mjs';

// Semantic Versioning 2.0.0, without build metadata (npm drops it).
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?$/;
const STARTER_FILES = /^(package\.json|index\.html|README\.md)$/;
const SKIP_DIRS = new Set(['node_modules', '.next', 'dist', 'vendor']);

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function setPackageVersions(version) {
  const previous = new Set();
  for (const dir of PACKAGES) {
    const file = join(REPO_ROOT, 'packages', dir, 'package.json');
    const text = readFileSync(file, 'utf8');
    const manifest = JSON.parse(text);
    previous.add(manifest.version);
    // Replace only the version line, preserving the file's formatting.
    writeFileSync(file, text.replace(/("version":\s*)"[^"]*"/, `$1"${version}"`));
    console.log(`${manifest.name}: ${manifest.version} → ${version}`);
  }
  return previous;
}

function starterFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return SKIP_DIRS.has(name) ? [] : starterFiles(path);
    return STARTER_FILES.test(name) ? [path] : [];
  });
}

function updateStarters(previous, version) {
  for (const old of previous) {
    // Matches vendor/231ui/<old>/ and 231ui-<package>-<old>.tgz only.
    const pattern = new RegExp(`(vendor/231ui/|231ui-[a-z]+-)${escape(old)}(/|\\.tgz)`, 'g');
    for (const file of starterFiles(join(REPO_ROOT, 'starters'))) {
      const text = readFileSync(file, 'utf8');
      const updated = text.replace(pattern, `$1${version}$2`);
      if (updated !== text) {
        writeFileSync(file, updated);
        console.log(`updated ${file.slice(REPO_ROOT.length + 1)}`);
      }
    }
  }
}

function main() {
  const version = process.argv[2];
  if (!version || !SEMVER.test(version)) {
    console.error('usage: pnpm version:set <semver>   e.g. pnpm version:set 0.1.0-alpha.0.1');
    process.exit(1);
  }
  updateStarters(setPackageVersions(version), version);
  console.log('Run `pnpm build` so the file banners carry the new version.');
}

main();
