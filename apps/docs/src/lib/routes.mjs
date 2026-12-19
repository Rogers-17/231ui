// @ts-check
// Which repository Markdown files the site renders, and at which URLs.
// The files stay canonical in the repository (readable on GitHub, shipped in
// artifact folders); the site renders them read-only (ADR-0010).
import { existsSync } from 'node:fs';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';

/**
 * The repository root: the nearest directory above the working directory that
 * holds pnpm-workspace.yaml. (Not derived from import.meta.url, which changes
 * when Astro bundles this module.)
 */
function findRepoRoot() {
  let dir = resolve(process.cwd());
  for (;;) {
    if (existsSync(join(dir, 'pnpm-workspace.yaml'))) return dir;
    const parent = dirname(dir);
    if (parent === dir)
      throw new Error(
        '231UI docs: run inside the 231UI repository (pnpm-workspace.yaml not found).',
      );
    dir = parent;
  }
}

export const REPO_ROOT = findRepoRoot();

/** Optional, e.g. https://github.com/<owner>/231ui. Without it, no GitHub links are generated. */
export const REPO_URL = (process.env.DOCS_REPO_URL ?? '').replace(/\/+$/, '');

/** Repository files rendered as site pages (paths relative to the repository root). */
export const REPO_PAGES = /** @type {const} */ ([
  'CHANGELOG.md',
  'CONTRIBUTING.md',
  'SECURITY.md',
  'CODE_OF_CONDUCT.md',
  'docs/roadmap.md',
  'docs/guides/client-integration.md',
  'docs/data/sourcing-plan.md',
  'docs/conventions/component-api.md',
  'docs/architecture/performance.md',
  'docs/adr/README.md',
  'docs/adr/0*.md',
]);

/** @type {Record<string, string>} */
const FIXED = {
  'CHANGELOG.md': '/changelog/',
  'CONTRIBUTING.md': '/contributing/',
  'SECURITY.md': '/security/',
  'CODE_OF_CONDUCT.md': '/code-of-conduct/',
  'docs/roadmap.md': '/roadmap/',
  'docs/guides/client-integration.md': '/docs/guides/client-integration/',
  'docs/data/sourcing-plan.md': '/docs/data/sourcing-plan/',
  'docs/conventions/component-api.md': '/docs/conventions/',
  'docs/architecture/performance.md': '/docs/performance/',
  'docs/adr/README.md': '/docs/decisions/',
};

/**
 * Site route for a repository path, or null if the site does not render it.
 * Component pages moved into the site, so their old Markdown paths map too.
 * @param {string} repoPath posix path relative to the repository root
 */
export function routeForRepoPath(repoPath) {
  if (FIXED[repoPath]) return FIXED[repoPath];
  const adr = /^docs\/adr\/(\d{4}-[a-z0-9-]+)\.md$/.exec(repoPath);
  if (adr) return `/docs/decisions/${adr[1]}/`;
  const component = /^docs\/components\/([a-z-]+)\.md$/.exec(repoPath);
  if (component) return `/docs/components/${component[1]}/`;
  return null;
}

/** @param {string} absolutePath */
export function toRepoPath(absolutePath) {
  return relative(REPO_ROOT, absolutePath).split(sep).join(posix.sep);
}

/**
 * Resolves a relative link found in a repository Markdown file.
 * Returns a site URL, a GitHub URL (when REPO_URL is set) or null.
 * @param {string} href @param {string} fromRepoPath
 */
export function resolveRepoLink(href, fromRepoPath) {
  const [pathPart = '', hash = ''] = href.split('#');
  const target = pathPart
    ? posix.normalize(posix.join(posix.dirname(fromRepoPath), pathPart))
    : fromRepoPath;
  if (target.startsWith('..')) return null;
  const route = routeForRepoPath(target);
  const fragment = hash ? `#${hash}` : '';
  if (route) return `${route}${fragment}`;
  if (!REPO_URL) return null;
  const kind = pathPart.endsWith('/') || !posix.extname(target) ? 'tree' : 'blob';
  return `${REPO_URL}/${kind}/main/${target}${fragment}`;
}
