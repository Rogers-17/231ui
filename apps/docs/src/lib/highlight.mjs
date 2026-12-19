// @ts-check
// Build-time syntax highlighting without inline styles.
//
// Shiki's CSS-variables theme gives every token a colour such as
// `var(--shiki-token-keyword)`. Instead of writing that into a style
// attribute (which a strict Content Security Policy blocks), each token
// becomes `<span class="tok-keyword">`, and site CSS maps the classes to
// 231UI semantic colours for light, dark and forced-colours modes.
import { createCssVariablesTheme, createHighlighter } from 'shiki';

const THEME = createCssVariablesTheme({ name: 'site', fontStyle: true });

/** Languages used in the repository's Markdown and the site's examples. */
export const LANGUAGES = /** @type {const} */ ([
  'html',
  'css',
  'js',
  'ts',
  'tsx',
  'json',
  'bash',
  'powershell',
  'markdown',
  'svelte',
]);

/** @type {Record<string, string>} */
const ALIASES = { sh: 'bash', shell: 'bash', javascript: 'js', typescript: 'ts', md: 'markdown' };

/** @type {Promise<import('shiki').Highlighter> | undefined} */
let highlighter;

function getHighlighter() {
  highlighter ??= createHighlighter({ themes: [THEME], langs: [...LANGUAGES] });
  return highlighter;
}

/** @param {string | undefined} lang */
export function normalizeLang(lang) {
  const name = (lang ?? '').toLowerCase();
  const resolved = ALIASES[name] ?? name;
  return /** @type {readonly string[]} */ (LANGUAGES).includes(resolved) ? resolved : 'text';
}

/** @typedef {{ text: string, className: string | null }} Token */

/** @param {string | undefined} color @param {number | undefined} fontStyle */
function classFor(color, fontStyle) {
  const match = /var\(--shiki-(?:token-)?([a-z-]+)/.exec(color ?? '');
  const names = [];
  if (match && match[1] !== 'foreground') names.push(`tok-${match[1]}`);
  if (fontStyle && fontStyle & 1) names.push('tok-italic');
  return names.length > 0 ? names.join(' ') : null;
}

/**
 * Splits code into lines of tokens with CSS class names.
 * @param {string} code
 * @param {string | undefined} lang
 * @returns {Promise<Token[][]>}
 */
export async function tokenize(code, lang) {
  const language = normalizeLang(lang);
  if (language === 'text') return code.split('\n').map((text) => [{ text, className: null }]);
  const shiki = await getHighlighter();
  const { tokens } = shiki.codeToTokens(code, {
    lang: /** @type {any} */ (language),
    theme: 'site',
  });
  return tokens.map((line) =>
    line.map((token) => ({
      text: token.content,
      className: classFor(token.color, token.fontStyle),
    })),
  );
}

/** @param {string} text */
export function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Highlighted code as an HTML string for `<code>` contents.
 * @param {string} code @param {string | undefined} lang
 */
export async function highlightToHtml(code, lang) {
  const lines = await tokenize(code, lang);
  return lines
    .map((line) =>
      line
        .map(({ text, className }) =>
          className ? `<span class="${className}">${escapeHtml(text)}</span>` : escapeHtml(text),
        )
        .join(''),
    )
    .join('\n');
}

/**
 * Highlighted code as hast children for a `<code>` element (rehype plugin).
 * @param {string} code @param {string | undefined} lang
 * @returns {Promise<import('hast').ElementContent[]>}
 */
export async function highlightToHast(code, lang) {
  const lines = await tokenize(code, lang);
  /** @type {import('hast').ElementContent[]} */
  const children = [];
  lines.forEach((line, index) => {
    if (index > 0) children.push({ type: 'text', value: '\n' });
    for (const { text, className } of line) {
      children.push(
        className
          ? {
              type: 'element',
              tagName: 'span',
              properties: { className: className.split(' ') },
              children: [{ type: 'text', value: text }],
            }
          : { type: 'text', value: text },
      );
    }
  });
  return children;
}

/** @type {Record<string, string>} */
const NAMES = {
  html: 'HTML',
  css: 'CSS',
  js: 'JavaScript',
  ts: 'TypeScript',
  tsx: 'TSX',
  json: 'JSON',
  bash: 'Shell',
  powershell: 'PowerShell',
  markdown: 'Markdown',
  svelte: 'Svelte',
  text: 'Text',
};

/** Display name of a language, e.g. "HTML". @param {string | undefined} lang */
export function languageName(lang) {
  return NAMES[normalizeLang(lang)] ?? 'Code';
}

/** Accessible label for a code block, e.g. "HTML code". @param {string | undefined} lang */
export function codeLabel(lang) {
  return `${languageName(lang)} code`;
}
