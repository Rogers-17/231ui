// Project facts shown on the site, read from the packages at build time.
import webPackage from '@231ui/web/package.json' with { type: 'json' };
import { INDEXABLE, SITE_URL } from './site-url.mjs';
import { REPO_URL } from './routes.mjs';

export const VERSION: string = webPackage.version;
export const SITE_NAME = '231UI';
export const SITE_DESCRIPTION =
  'Accessible, framework-independent UI components and localization utilities for Liberian web apps.';
export { INDEXABLE, REPO_URL, SITE_URL };

/** "Edit this page" / source link for a repository path, or null without DOCS_REPO_URL. */
export function sourceUrl(repoPath: string): string | null {
  return REPO_URL ? `${REPO_URL}/blob/main/${repoPath}` : null;
}
