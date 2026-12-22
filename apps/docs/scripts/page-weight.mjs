// Page weight of the built docs site (ADR-0010 D13): gzip size of each page's
// HTML plus the stylesheets, web fonts and scripts it loads for first render
// (including static imports between script chunks). Fonts are counted in full
// on every page, although browsers download them once and cache them.
// Search index files are excluded.
//
//   node scripts/page-weight.mjs stamp   writes the weight into each footer
//   node scripts/page-weight.mjs check   fails if a page is over budget
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const DIST = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
// Raised from 35/50 KB on 2026-12-22: the site now self-hosts Geist and
// Geist Mono (Latin subset, about 51 KB together, cached after the first visit).
const BUDGET_KB = { landing: 90, page: 100 };
const PLACEHOLDER = /(<span class="site-num" data-page-weight>)[^<]*(<\/span>)/;

/** @param {string} dir @returns {string[]} */
function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'pagefind' ? [] : htmlFiles(path);
    return name.endsWith('.html') ? [path] : [];
  });
}

/** @type {Map<string, number>} */
const gzipCache = new Map();

/** @param {string} path */
function gzipSize(path) {
  let size = gzipCache.get(path);
  if (size === undefined) {
    size = gzipSync(readFileSync(path), { level: 9 }).length;
    gzipCache.set(path, size);
  }
  return size;
}

/** Site-absolute URL → file in dist, or null for other origins and the search index. @param {string} url */
function fileFor(url) {
  if (!url.startsWith('/') || url.startsWith('//') || url.startsWith('/pagefind/')) return null;
  return join(DIST, decodeURI(url.split(/[?#]/)[0] ?? ''));
}

/** Static imports in a built module chunk (relative specifiers). @param {string} file @param {Set<string>} seen */
function collectModule(file, seen) {
  if (seen.has(file)) return;
  seen.add(file);
  const code = readFileSync(file, 'utf8');
  for (const match of code.matchAll(/(?:\bimport|\bfrom)\s*["'](\.{1,2}\/[^"']+)["']/g)) {
    collectModule(resolve(dirname(file), match[1] ?? ''), seen);
  }
}

/** @param {string} html @returns {Set<string>} */
function assetsOf(html) {
  /** @type {Set<string>} */
  const files = new Set();
  for (const match of html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"/g)) {
    const file = fileFor(match[1] ?? '');
    if (!file) continue;
    files.add(file);
    // Web fonts the stylesheet declares.
    for (const font of readFileSync(file, 'utf8').matchAll(
      /url\(["']?(\/[^"')]+\.woff2)["']?\)/g,
    )) {
      const fontFile = fileFor(font[1] ?? '');
      if (fontFile) files.add(fontFile);
    }
  }
  for (const match of html.matchAll(/<script\b([^>]*)\bsrc="([^"]+)"/g)) {
    const file = fileFor(match[2] ?? '');
    if (!file) continue;
    if (/\btype="module"/.test(match[1] ?? '')) collectModule(file, files);
    else files.add(file);
  }
  return files;
}

/** @param {string} html */
function weigh(html) {
  let bytes = gzipSync(html, { level: 9 }).length;
  for (const file of assetsOf(html)) bytes += gzipSize(file);
  return bytes;
}

/** @param {number} bytes */
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

/** @param {string} path */
const pageName = (path) =>
  `/${relative(DIST, path).split(sep).join('/')}`.replace(/index\.html$/, '');

const mode = process.argv[2];
if (mode !== 'stamp' && mode !== 'check') {
  console.error('Usage: node scripts/page-weight.mjs stamp|check');
  process.exit(2);
}

const pages = htmlFiles(DIST);
/** @type {string[]} */
const failures = [];
let heaviest = { name: '', bytes: 0 };

for (const path of pages) {
  let html = readFileSync(path, 'utf8');
  if (mode === 'stamp') {
    // Two passes: the stamped number is part of the HTML it measures.
    for (let pass = 0; pass < 2; pass += 1) {
      html = html.replace(PLACEHOLDER, `$1${kb(weigh(html))}$2`);
    }
    writeFileSync(path, html);
  }
  const bytes = weigh(html);
  const name = pageName(path);
  const budget = name === '/' ? BUDGET_KB.landing : BUDGET_KB.page;
  if (bytes > budget * 1024) failures.push(`${name}: ${kb(bytes)} (budget ${budget} KB)`);
  if (bytes > heaviest.bytes) heaviest = { name, bytes };
}

console.log(
  `page weight: ${pages.length} pages, heaviest ${heaviest.name} at ${kb(heaviest.bytes)}`,
);
if (failures.length > 0) {
  console.error(`Over budget:\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
