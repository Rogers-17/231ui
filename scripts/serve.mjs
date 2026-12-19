// Minimal static file server for end-to-end tests and local example viewing.
// Serves the repository root (or another directory) on http://127.0.0.1:4231,
// localhost only.
//   node scripts/serve.mjs [port] [root]
// No directory listings; paths outside the served root are refused.
// If the root contains a Cloudflare Pages `_headers` file (the docs site), its
// headers are applied and `404.html` is served for missing pages, so local
// previews and tests run with the production Content Security Policy.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(process.argv[3] ?? fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.argv[2] ?? process.env.PORT ?? 4231);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

/** Parses Cloudflare's `_headers` format: a path pattern, then indented `Name: value` lines. */
function loadHeaderRules(file) {
  if (!existsSync(file)) return [];
  const rules = [];
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (line.trim() === '' || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      const pattern = line
        .trim()
        .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '.*');
      rules.push({ match: new RegExp(`^${pattern}$`), headers: {} });
      continue;
    }
    const header = /^\s+([A-Za-z-]+):\s*(.*)$/.exec(line);
    const rule = rules[rules.length - 1];
    if (header && rule) rule.headers[header[1]] = header[2];
  }
  return rules;
}

const headerRules = loadHeaderRules(join(root, '_headers'));
const notFoundPage =
  headerRules.length > 0 && existsSync(join(root, '404.html')) ? join(root, '404.html') : null;

function headersFor(pathname) {
  const headers = {};
  for (const rule of headerRules)
    if (rule.match.test(pathname)) Object.assign(headers, rule.headers);
  return headers;
}

function resolvePath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const target = resolve(join(root, decoded));
  if (target !== root && !target.startsWith(root + sep)) return null;
  try {
    const stats = statSync(target);
    if (stats.isFile()) return target;
    if (stats.isDirectory()) {
      const index = join(target, 'index.html');
      if (statSync(index).isFile()) return index;
    }
  } catch {
    return null;
  }
  return null;
}

const server = createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
  // Directory URLs without a trailing slash would break relative links.
  const file = resolvePath(url.pathname);
  if (!file) {
    if (notFoundPage) {
      response.writeHead(404, { 'Content-Type': TYPES['.html'], ...headersFor(url.pathname) });
      createReadStream(notFoundPage).pipe(response);
      return;
    }
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
    return;
  }
  if (
    file.endsWith(`${sep}index.html`) &&
    !url.pathname.endsWith('/') &&
    !url.pathname.endsWith('.html')
  ) {
    response.writeHead(301, { Location: `${url.pathname}/${url.search}` }).end();
    return;
  }
  response.writeHead(200, {
    'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headersFor(url.pathname),
  });
  if (request.method === 'HEAD') response.end();
  else createReadStream(file).pipe(response);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`231UI static server: http://127.0.0.1:${port}/`);
});
