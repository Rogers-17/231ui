// Generates dist/registry/ (registry.json + files/) from the built @231ui/css
// and @231ui/web output, for `231ui add` (ADR-0013). Run after `tsc`:
//
//   node build/registry.mjs
//
// Fails the build when a CSS component or element has no entry, when a copied
// file imports something outside the copied set (other than @231ui/core), or
// when an entry or upgrade note is malformed (the finished manifest is checked
// with the CLI's own validator, compiled by tsc just before this runs). Every copied file gets a one-line header and
// loses its source map comment; the recorded sha256 is of the exact bytes the
// CLI writes.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MANIFEST_SCHEMA, validateManifest } from '../dist/manifest.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const packages = join(root, '..');
const cssDist = join(packages, 'css', 'dist');
const webDist = join(packages, 'web', 'dist');
const out = join(root, 'dist', 'registry');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const { entries } = JSON.parse(readFileSync(join(root, 'build', 'entries.json'), 'utf8'));

/** Bare imports a copied file may keep: validation rules stay in the package (AGENTS §5). */
const ALLOWED_PACKAGES = new Set(['@231ui/core']);
const SAFE_PATH = /^[a-z0-9_.\-/]+$/;

function fail(message) {
  console.error(`@231ui/cli registry: ${message}`);
  process.exit(1);
}

for (const dir of [cssDist, webDist]) {
  if (!existsSync(dir)) fail(`${dir} is missing. Build @231ui/css and @231ui/web first.`);
}

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

function header(path, kind) {
  const text = `231UI ${version} · ${path} · copied by @231ui/cli: edit freely`;
  return kind === 'css' ? `/* ${text} */\n` : `// ${text}\n`;
}

/** LF line endings, no source map comments, one header line. */
function prepare(source, path, kind) {
  const body = source
    .replace(/\r\n/g, '\n')
    .replace(/^\/\/# sourceMappingURL=.*$/gm, '')
    .replace(/\/\*# sourceMappingURL=.*?\*\//g, '')
    .replace(/\n+$/, '\n');
  return header(path, kind) + body;
}

/** Relative and bare module specifiers in JavaScript or a declaration file. */
function importsOf(source) {
  const specifiers = new Set();
  // Statements start a line in tsc output; this skips specifiers in comments.
  const patterns = [
    /^\s*(?:import|export)\b[^;'"]*?\bfrom\s+['"]([^'"]+)['"]/gm,
    /^\s*import\s+['"]([^'"]+)['"]/gm,
    /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) specifiers.add(match[1]);
  }
  return [...specifiers];
}

/** Collects `start` and every relative import it reaches, as paths relative to web/dist. */
function moduleGraph(start, owner) {
  const seen = new Set();
  const packagesUsed = new Set();
  const queue = [start];
  while (queue.length > 0) {
    const path = queue.shift();
    if (seen.has(path)) continue;
    const file = join(webDist, path);
    if (!existsSync(file)) fail(`${owner}: ${path} is missing from packages/web/dist`);
    seen.add(path);
    for (const specifier of importsOf(readFileSync(file, 'utf8'))) {
      if (specifier.startsWith('.')) {
        let target = posix.normalize(posix.join(posix.dirname(path), specifier));
        if (target.startsWith('..')) fail(`${owner}: ${path} imports outside the package`);
        if (path.endsWith('.d.ts')) target = target.replace(/\.js$/, '.d.ts');
        queue.push(target);
      } else if (ALLOWED_PACKAGES.has(specifier)) {
        packagesUsed.add(specifier);
      } else {
        fail(`${owner}: ${path} imports ${specifier}, which the CLI cannot copy`);
      }
    }
  }
  return { files: [...seen], packagesUsed };
}

const files = new Map(); // registry file key → content

function addFile(target, path, content) {
  if (!SAFE_PATH.test(path) || path.split('/').some((s) => s === '..' || s === '.' || s === '')) {
    fail(`unsafe file path ${path}`);
  }
  const key = `${target}/${path}`;
  const existing = files.get(key);
  if (existing !== undefined && existing !== content) fail(`${key} differs between entries`);
  files.set(key, content);
  return { path, target, sha256: sha256(content) };
}

function cssFiles(entry) {
  return entry.css.map((source) => {
    const file = join(cssDist, source);
    if (!existsSync(file)) fail(`${entry.name}: ${source} is missing from packages/css/dist`);
    const path = posix.basename(source);
    return addFile('css', path, prepare(readFileSync(file, 'utf8'), path, 'css'));
  });
}

function elementFiles(entry) {
  const starts = [
    `${entry.module}.js`,
    `${entry.module}.d.ts`,
    `define/${entry.module}.js`,
    `define/${entry.module}.d.ts`,
  ];
  const paths = new Set();
  const used = new Set();
  for (const start of starts) {
    const graph = moduleGraph(start, entry.name);
    graph.files.forEach((path) => paths.add(path));
    graph.packagesUsed.forEach((name) => used.add(name));
  }
  const copied = [...paths]
    .sort()
    .map((path) =>
      addFile('web', path, prepare(readFileSync(join(webDist, path), 'utf8'), path, 'js')),
    );
  return { copied, dependencies: Object.fromEntries([...used].sort().map((n) => [n, version])) };
}

function checkCoverage() {
  const buildScript = readFileSync(join(packages, 'css', 'build', 'build.mjs'), 'utf8');
  const list = /COMPONENTS = \[([^\]]+)\]/.exec(buildScript)?.[1] ?? '';
  const components = [...list.matchAll(/'([a-z-]+)'/g)].map((m) => m[1]);
  const covered = new Set(entries.flatMap((entry) => entry.css));
  for (const name of components) {
    if (!covered.has(`components/${name}.css`)) fail(`CSS component "${name}" has no entry`);
  }
  const modules = new Set(entries.map((entry) => entry.module).filter(Boolean));
  for (const name of readdirSync(join(webDist, 'define'))) {
    const match = /^([a-z-]+)\.js$/.exec(name);
    if (match && !modules.has(match[1])) fail(`element "${match[1]}" has no entry`);
  }
}

function main() {
  checkCoverage();
  const names = new Set(entries.map((entry) => entry.name));
  const manifest = {
    schema: MANIFEST_SCHEMA,
    version,
    entries: entries.map((entry) => {
      for (const required of entry.requires) {
        if (!names.has(required)) fail(`${entry.name} requires unknown entry ${required}`);
      }
      const css = cssFiles(entry);
      const web = entry.kind === 'element' ? elementFiles(entry) : { copied: [], dependencies: {} };
      return {
        name: entry.name,
        kind: entry.kind,
        title: entry.title,
        description: entry.description,
        docs: entry.docs,
        requires: entry.requires,
        dependencies: web.dependencies,
        tokens: entry.name !== 'tokens',
        files: [...css, ...web.copied],
        changes: entry.changes ?? [],
      };
    }),
  };
  const problems = validateManifest(manifest);
  if (problems.length > 0) fail(`invalid manifest:\n  ${problems.join('\n  ')}`);

  for (const [key, content] of files) {
    const path = join(out, 'files', ...key.split('/'));
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  writeFileSync(join(out, 'registry.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(
    `@231ui/cli: registry ${version} with ${manifest.entries.length} entries and ${files.size} files`,
  );
}

main();
