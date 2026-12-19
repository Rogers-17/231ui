// @ts-check
// The public URL comes from DOCS_SITE_URL. Without it the build is a local
// build: canonical URLs point at localhost and every page is marked noindex,
// so an accidental deploy of a development build is never indexed.
const configured = (process.env.DOCS_SITE_URL ?? '').trim().replace(/\/+$/, '');

export const SITE_URL = configured || 'http://localhost:4321';
export const INDEXABLE = configured.length > 0;
