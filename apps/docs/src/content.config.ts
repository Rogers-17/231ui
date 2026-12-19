import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { REPO_PAGES } from './lib/routes.mjs';

/** Site-owned pages (MDX with live examples). The id is the path without extension. */
const docs = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    /** Stability label (conventions §6) or framework support status (ADR-0010). */
    status: z.enum(['experimental', 'tested', 'untested']).optional(),
    /** Show the "On this page" table of contents. */
    toc: z.boolean().default(true),
  }),
});

/**
 * Repository Markdown rendered read-only (guides, ADRs, roadmap, changelog…).
 * The files stay canonical in the repository; the id is the repository path.
 */
const repo = defineCollection({
  loader: glob({
    pattern: [...REPO_PAGES],
    base: '../..',
    generateId: ({ entry }) => entry.replace(/\\/g, '/'),
  }),
});

export const collections = { docs, repo };
