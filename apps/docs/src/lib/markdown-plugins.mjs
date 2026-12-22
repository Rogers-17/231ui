// @ts-check
// HAST plugins for Astro's Markdown and MDX processor (Sätteri, Astro 7).
// Sätteri plugins are objects with visitors per node type; returning a node
// from a visitor replaces the visited node.
import { fileURLToPath } from 'node:url';
import { codeLabel, highlightToHast, languageName } from './highlight.mjs';
import { resolveRepoLink, toRepoPath } from './routes.mjs';

/** @typedef {import('hast').Element} Element */
/** @typedef {import('satteri').HastVisitorContext} Context */

/** Matches hrefs that are not relative file links: schemes, fragments, absolute paths. */
const NOT_RELATIVE = /^(?:[a-z][a-z0-9+.-]*:|#|\/)/i;

/** @param {Context} ctx */
function repoPathOf(ctx) {
  if (!ctx.fileURL) return null;
  const repoPath = toRepoPath(fileURLToPath(ctx.fileURL));
  return repoPath.startsWith('..') || repoPath.startsWith('apps/') ? null : repoPath;
}

/**
 * Rewrites relative links in repository Markdown (docs/, CHANGELOG.md, …) to
 * site routes or, if DOCS_REPO_URL is set, to GitHub. Links that resolve to
 * neither are unwrapped, keeping their text. Site content (apps/) is untouched.
 */
export const repoLinksPlugin = {
  name: '231ui-repo-links',
  element: {
    filter: ['a'],
    /** @param {Readonly<Element>} node @param {Context} ctx */
    visit(node, ctx) {
      const from = repoPathOf(ctx);
      if (!from) return;
      const href = String(node.properties?.href ?? '');
      if (!href || NOT_RELATIVE.test(href)) return;
      const resolved = resolveRepoLink(href, from);
      if (resolved) ctx.setProperty(node, 'href', resolved);
      else ctx.replaceNode(node, [...node.children]);
    },
  },
};

/**
 * Highlights fenced code blocks with class-based tokens (no inline styles) and
 * wraps them in the site's code block markup: a focusable, labelled `<pre>`
 * and a Copy button that the site script reveals.
 */
export const codeBlocksPlugin = {
  name: '231ui-code-blocks',
  element: {
    filter: ['pre'],
    /** @param {Readonly<Element>} node @param {Context} ctx */
    async visit(node, ctx) {
      const code = node.children.find(
        /** @returns {child is Element} */ (child) =>
          child.type === 'element' && child.tagName === 'code',
      );
      if (!code) return;
      const classes = Array.isArray(code.properties?.className) ? code.properties.className : [];
      const languageClass = classes.find((name) => String(name).startsWith('language-'));
      const lang = languageClass ? String(languageClass).slice('language-'.length) : undefined;
      const text = ctx.textContent(code).replace(/\n$/, '');
      return codeBlockHast(await highlightToHast(text, lang), lang);
    },
  },
};

/**
 * Same markup as src/components/CodeBlock.astro: a bar with the language and a
 * Copy button (revealed by the site script), then a focusable, labelled <pre>.
 * @param {import('hast').ElementContent[]} highlighted
 * @param {string | undefined} lang
 * @returns {Element}
 */
function codeBlockHast(highlighted, lang) {
  const label = codeLabel(lang);
  return {
    type: 'element',
    tagName: 'div',
    properties: { className: ['site-code'], dataCode: '' },
    children: [
      {
        type: 'element',
        tagName: 'div',
        properties: { className: ['site-code__bar'], dataPagefindIgnore: '' },
        children: [
          {
            type: 'element',
            tagName: 'span',
            properties: { className: ['site-code__lang'], ariaHidden: 'true' },
            children: [{ type: 'text', value: languageName(lang) }],
          },
          {
            type: 'element',
            tagName: 'button',
            properties: {
              type: 'button',
              className: ['lr-button', 'lr-button--secondary', 'site-code__copy'],
              dataCopy: '',
              ariaLabel: `Copy ${label}`,
              hidden: true,
            },
            children: [{ type: 'text', value: 'Copy' }],
          },
        ],
      },
      {
        type: 'element',
        tagName: 'pre',
        properties: { className: ['site-code__pre'], tabIndex: 0, role: 'group', ariaLabel: label },
        children: [{ type: 'element', tagName: 'code', properties: {}, children: highlighted }],
      },
    ],
  };
}

/**
 * Wraps Markdown tables in a focusable, labelled region that scrolls on narrow
 * screens (the page itself never scrolls horizontally).
 */
export const tablesPlugin = {
  name: '231ui-tables',
  element: {
    filter: ['table'],
    /** @param {Readonly<Element>} node @param {Context} ctx */
    visit(node, ctx) {
      const parent = ctx.parent(node);
      if (
        parent &&
        parent.type === 'element' &&
        parent.properties?.className?.toString().includes('site-table')
      )
        return;
      const headerRow = findFirst(node, 'tr');
      const headers = headerRow
        ? headerRow.children
            .filter(/** @returns {c is Element} */ (c) => c.type === 'element')
            .map((cell) => ctx.textContent(cell).trim())
            .filter(Boolean)
        : [];
      ctx.wrapNode(node, {
        type: 'element',
        tagName: 'div',
        properties: {
          className: ['site-table'],
          tabIndex: 0,
          role: 'region',
          ariaLabel: headers.length > 0 ? `Table: ${headers.join(', ')}` : 'Table',
        },
        children: [],
      });
    },
  },
};

/** @param {Element} node @param {string} tagName @returns {Element | null} */
function findFirst(node, tagName) {
  for (const child of node.children) {
    if (child.type !== 'element') continue;
    if (child.tagName === tagName) return child;
    const found = findFirst(child, tagName);
    if (found) return found;
  }
  return null;
}

/**
 * Names the disabled checkboxes that Markdown task lists (`- [ ] item`) render,
 * using the text of their list item, so they are not unlabelled form controls.
 */
export const taskListsPlugin = {
  name: '231ui-task-lists',
  element: {
    filter: ['input'],
    /** @param {Readonly<Element>} node @param {Context} ctx */
    visit(node, ctx) {
      if (node.properties?.type !== 'checkbox' || node.properties.ariaLabel) return;
      const item = ctx.parent(node);
      if (!item || item.type !== 'element' || item.tagName !== 'li') return;
      const text = ctx.textContent(item).replace(/\s+/g, ' ').trim();
      if (!text) return;
      return { ...node, properties: { ...node.properties, ariaLabel: text } };
    },
  },
};
