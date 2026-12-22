// Minimal static file server for end-to-end tests and local example viewing.
// Serves the repository root (or another directory) on http://127.0.0.1:4231,
// localhost only.
//   node scripts/serve.mjs [port] [root] [config]
// No directory listings; paths outside the served root are refused.
// With a config (the docs site's vercel.json, ADR-0010), its `headers` rules
// are applied and the root's `404.html` is served for missing pages, so local
// previews and tests run with the production Content Security Policy.
// Files may change while it runs (a rebuild cleans the folder): a missing file
// gives a 404 or 500 response, never a crash.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(process.argv[3] ?? fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.argv[2] ?? process.env.PORT ?? 4231);
const configPath = process.argv[4] ? resolve(process.argv[4]) : null;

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

/**
 * Turns a vercel.json `source` into a RegExp. Only the patterns the docs site
 * uses are supported: an exact path, or a prefix ending in `/(.*)`. Anything
 * else throws, so local tests never run under headers that differ from
 * production.
 */
function sourceToRegExp(source) {
  const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const plain = (text) => /^\/[\w./-]*$/.test(text);
  if (typeof source === 'string' && source.endsWith('/(.*)')) {
    const prefix = source.slice(0, -'(.*)'.length);
    if (plain(prefix)) return new RegExp(`^${escape(prefix)}.*$`);
  } else if (typeof source === 'string' && plain(source)) {
    return new RegExp(`^${escape(source)}$`);
  }
  throw new Error(`Unsupported vercel.json source pattern: ${String(source)}`);
}

/** Reads the `headers` rules of a vercel.json. Matching rules apply in order; a later rule wins on the same key. */
function loadHeaderRules(file) {
  if (!file) return [];
  const config = JSON.parse(readFileSync(file, 'utf8'));
  return (config.headers ?? []).map((rule) => ({
    match: sourceToRegExp(rule.source),
    headers: Object.fromEntries(rule.headers.map(({ key, value }) => [key, value])),
  }));
}

const headerRules = loadHeaderRules(configPath);
const notFoundPage = configPath ? join(root, '404.html') : null;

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

/** Streams a file, writing headers only once it has opened. */
function sendFile(response, file, status, headers, headOnly) {
  const stream = createReadStream(file);
  stream.once('error', () => {
    if (response.headersSent) response.destroy();
    else
      response
        .writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
        .end('File changed while serving. Reload the page.');
  });
  stream.once('open', () => {
    response.writeHead(status, headers);
    if (headOnly) {
      stream.destroy();
      response.end();
    } else stream.pipe(response);
  });
}

const server = createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
  const headOnly = request.method === 'HEAD';
  const file = resolvePath(url.pathname);
  if (!file) {
    if (notFoundPage && existsSync(notFoundPage)) {
      const headers = { 'Content-Type': TYPES['.html'], ...headersFor(url.pathname) };
      sendFile(response, notFoundPage, 404, headers, headOnly);
      return;
    }
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
    return;
  }
  // Directory URLs without a trailing slash would break relative links.
  if (
    file.endsWith(`${sep}index.html`) &&
    !url.pathname.endsWith('/') &&
    !url.pathname.endsWith('.html')
  ) {
    response.writeHead(301, { Location: `${url.pathname}/${url.search}` }).end();
    return;
  }
  const headers = {
    'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headersFor(url.pathname),
  };
  sendFile(response, file, 200, headers, headOnly);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`231UI static server: http://127.0.0.1:${port}/`);
});
