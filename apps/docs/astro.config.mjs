// @ts-check
// 231UI documentation site (ADR-0010): static HTML, no UI framework islands,
// strict Content Security Policy (no inline scripts or styles).
import { satteri } from '@astrojs/markdown-satteri';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import {
  codeBlocksPlugin,
  repoLinksPlugin,
  tablesPlugin,
  taskListsPlugin,
} from './src/lib/markdown-plugins.mjs';
import { SITE_URL } from './src/lib/site-url.mjs';

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never' },
  compressHTML: true,
  devToolbar: { enabled: false },
  markdown: {
    syntaxHighlight: false,
    processor: satteri({
      hastPlugins: [repoLinksPlugin, codeBlocksPlugin, tablesPlugin, taskListsPlugin],
    }),
  },
  integrations: [mdx(), sitemap()],
  vite: {
    // Never inline scripts or assets as data: URIs or inline tags (CSP).
    build: { assetsInlineLimit: 0, target: ['chrome80', 'firefox78', 'safari14'] },
  },
});
