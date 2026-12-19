// Local builds (no DOCS_SITE_URL) disallow everything, like the noindex meta.
import type { APIRoute } from 'astro';
import { INDEXABLE, SITE_URL } from '../lib/project';

export const GET: APIRoute = () => {
  const body = INDEXABLE
    ? `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap-index.xml\n`
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
