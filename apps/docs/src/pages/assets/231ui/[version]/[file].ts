// Site-hosted copies of the 231UI browser files, at versioned (immutable)
// URLs, for the playground preview. Built from the workspace packages.
import { readFileSync } from 'node:fs';
import type { APIRoute, GetStaticPaths } from 'astro';
import { VERSION } from '../../../../lib/project';
import { REPO_ROOT } from '../../../../lib/routes.mjs';

const FILES = {
  '231ui.min.css': { path: 'packages/css/dist/231ui.min.css', type: 'text/css; charset=utf-8' },
  // Opt-in base styles: the preview page gets the theme's background and text colour.
  'base.min.css': { path: 'packages/css/dist/base.min.css', type: 'text/css; charset=utf-8' },
  '231ui.global.min.js': {
    path: 'packages/web/dist/browser/231ui.global.min.js',
    type: 'text/javascript; charset=utf-8',
  },
} as const;

export const getStaticPaths: GetStaticPaths = () =>
  Object.keys(FILES).map((file) => ({ params: { version: VERSION, file } }));

export const GET: APIRoute = ({ params }) => {
  const file = FILES[params.file as keyof typeof FILES];
  // The bundle references its source map, which is not copied: strip the comment.
  const body = readFileSync(`${REPO_ROOT}/${file.path}`, 'utf8').replace(
    /\n\/\/# sourceMappingURL=\S+\s*$/,
    '\n',
  );
  return new Response(body, { headers: { 'Content-Type': file.type } });
};
