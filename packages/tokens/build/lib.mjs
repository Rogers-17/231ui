// Token pipeline shared by the build script and the tests.
//
// Source format follows the W3C Design Tokens Community Group (DTCG) draft:
// `$value`, `$type` (inherited from groups), `$description`, and `{path.to.token}`
// references. Dimensions are authored as CSS strings for simplicity.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const PREFIX = 'lr';
export const THEMES = /** @type {const} */ (['light', 'dark']);

/**
 * @typedef {{ path: string[], type: string | undefined, value: unknown, description: string | undefined }} Token
 * @typedef {Map<string, Token>} TokenMap  keyed by dotted path, e.g. `color.blue.700`
 */

/** @returns {TokenMap} */
export function flatten(tree, path = [], inheritedType = undefined, out = new Map()) {
  const groupType = typeof tree.$type === 'string' ? tree.$type : inheritedType;
  if (Object.prototype.hasOwnProperty.call(tree, '$value')) {
    out.set(path.join('.'), {
      path,
      type: groupType,
      value: tree.$value,
      description: tree.$description,
    });
    return out;
  }
  for (const [key, child] of Object.entries(tree)) {
    if (key.startsWith('$')) continue;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key)) {
      throw new Error(`Invalid token name "${key}" at ${path.join('.') || '<root>'}`);
    }
    if (child === null || typeof child !== 'object') {
      throw new Error(`Token group expected at ${[...path, key].join('.')}`);
    }
    flatten(child, [...path, key], groupType, out);
  }
  return out;
}

export function loadSources(srcDir) {
  const read = (name) => flatten(JSON.parse(readFileSync(join(srcDir, name), 'utf8')));
  const base = read('base.json');
  const themes = Object.fromEntries(THEMES.map((t) => [t, read(`theme-${t}.json`)]));

  // Themes must define exactly the same tokens, and never shadow base tokens.
  const lightKeys = [...themes.light.keys()].sort().join('|');
  for (const theme of THEMES) {
    if ([...themes[theme].keys()].sort().join('|') !== lightKeys) {
      throw new Error(`Theme "${theme}" does not define the same tokens as "light"`);
    }
    for (const key of themes[theme].keys()) {
      if (base.has(key)) throw new Error(`Theme token ${key} collides with a base token`);
    }
  }
  return { base, themes };
}

const REFERENCE = /^\{([a-z0-9.-]+)\}$/;

export function referenceOf(value) {
  const match = typeof value === 'string' ? REFERENCE.exec(value) : null;
  return match ? match[1] : undefined;
}

/** Resolves a token value to a literal, following references through `scopes` in order. */
export function resolve(value, scopes, seen = []) {
  const ref = referenceOf(value);
  if (!ref) return value;
  if (seen.includes(ref))
    throw new Error(`Circular token reference: ${[...seen, ref].join(' → ')}`);
  const target = scopes.map((s) => s.get(ref)).find(Boolean);
  if (!target) throw new Error(`Unknown token reference {${ref}}`);
  return resolve(target.value, scopes, [...seen, ref]);
}

export function cssVarName(path) {
  return `--${PREFIX}-${(Array.isArray(path) ? path : path.split('.')).join('-')}`;
}

function quoteFamily(name) {
  return /^[a-z-]+$/i.test(name) && !/\s/.test(name) ? name : `"${name}"`;
}

/** CSS text for a value. References stay live as `var()` so overrides cascade. */
export function cssValue(token) {
  const ref = referenceOf(token.value);
  if (ref) return `var(${cssVarName(ref)})`;
  if (Array.isArray(token.value)) return token.value.map(quoteFamily).join(', ');
  return String(token.value);
}

/** Fully resolved literal values keyed by CSS-variable name without `--lr-`. */
export function resolvedMap(tokens, scopes) {
  const out = {};
  for (const [key, token] of tokens) {
    const value = resolve(token.value, scopes);
    out[key.replace(/\./g, '-')] = Array.isArray(value) ? value.map(quoteFamily).join(', ') : value;
  }
  return out;
}

function declarations(tokens, indent = '  ') {
  return [...tokens.values()]
    .map((t) => `${indent}${cssVarName(t.path)}: ${cssValue(t)};`)
    .join('\n');
}

export function buildCss({ base, themes }, banner) {
  const all = [...base.keys(), ...themes.light.keys()].map((k) => cssVarName(k));
  if (new Set(all).size !== all.length) throw new Error('Two tokens map to the same CSS variable');

  return `${banner}
:root {
${declarations(base)}
${declarations(themes.light)}
}

/* Explicit themes. Apply data-lr-theme to <html> or to any subtree. */
[data-lr-theme="light"] {
  color-scheme: light;
${declarations(themes.light)}
}

[data-lr-theme="dark"] {
  color-scheme: dark;
${declarations(themes.dark)}
}

/* Opt-in automatic theme that follows the operating system. */
[data-lr-theme="auto"] {
  color-scheme: light dark;
}

@media (prefers-color-scheme: dark) {
  [data-lr-theme="auto"] {
${declarations(themes.dark, '    ')}
  }
}
`;
}
