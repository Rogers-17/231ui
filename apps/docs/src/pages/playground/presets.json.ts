// Playground presets: the documentation examples (one source, ADR-0010 D3).
import type { APIRoute } from 'astro';
import { EXAMPLES } from '../../lib/examples';

export const GET: APIRoute = () => {
  const presets = EXAMPLES.filter((example) => example.lang === 'html').map((example) => ({
    id: example.id,
    source: example.source,
  }));
  return new Response(JSON.stringify(presets), { headers: { 'Content-Type': 'application/json' } });
};
