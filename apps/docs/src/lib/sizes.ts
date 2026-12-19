// Real gzip sizes of the distributed files, measured at build time.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { REPO_ROOT } from './routes.mjs';

function gzipKb(relativePath: string): string {
  const bytes = gzipSync(readFileSync(`${REPO_ROOT}/${relativePath}`), { level: 9 }).length;
  return (bytes / 1024).toFixed(1);
}

export const SIZES = {
  css: gzipKb('packages/css/dist/231ui.min.css'),
  elements: gzipKb('packages/web/dist/browser/231ui.min.js'),
  core: gzipKb('packages/core/dist/browser/231ui-core.min.js'),
} as const;
