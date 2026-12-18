// Generates dist/tokens.css, dist/tokens.json, dist/index.js and dist/index.d.ts
// from the JSON sources in src/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, buildCss, loadSources, resolvedMap } from './lib.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const sources = loadSources(join(root, 'src'));
const dist = join(root, 'dist');
mkdirSync(dist, { recursive: true });

const banner = `/*! @231ui/tokens v${version} | MIT License | Generated file: edit src/*.json instead. */`;
writeFileSync(join(dist, 'tokens.css'), buildCss(sources, banner));

const baseScopes = [sources.base];
const resolved = {
  base: resolvedMap(sources.base, baseScopes),
  ...Object.fromEntries(
    THEMES.map((theme) => [
      theme,
      resolvedMap(sources.themes[theme], [sources.themes[theme], sources.base]),
    ]),
  ),
};
writeFileSync(join(dist, 'tokens.json'), `${JSON.stringify(resolved, null, 2)}\n`);

const js = `// @231ui/tokens v${version}. Generated file; edit src/*.json instead.
export const base = Object.freeze(${JSON.stringify(resolved.base, null, 2)});
${THEMES.map((t) => `export const ${t} = Object.freeze(${JSON.stringify(resolved[t], null, 2)});`).join('\n')}

/** Name of the CSS custom property for a token, e.g. cssVar('color-primary') → '--lr-color-primary'. */
export function cssVar(name) {
  return '--lr-' + name;
}
`;
writeFileSync(join(dist, 'index.js'), js);

const keys = (map) =>
  Object.keys(map)
    .map((k) => JSON.stringify(k))
    .join(' | ');
const dts = `// @231ui/tokens v${version}. Generated file.
export type BaseTokenName = ${keys(resolved.base)};
export type ThemeTokenName = ${keys(resolved.light)};
export type TokenName = BaseTokenName | ThemeTokenName;
export declare const base: Readonly<Record<BaseTokenName, string | number>>;
${THEMES.map((t) => `export declare const ${t}: Readonly<Record<ThemeTokenName, string>>;`).join('\n')}
export declare function cssVar<N extends TokenName>(name: N): \`--lr-\${N}\`;
`;
writeFileSync(join(dist, 'index.d.ts'), dts);

console.log(
  `@231ui/tokens: ${sources.base.size} base + ${sources.themes.light.size} themed tokens → dist/`,
);
