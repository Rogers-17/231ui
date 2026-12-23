// Builds the standalone stylesheets:
//   dist/231ui.css, dist/231ui.min.css    tokens + all components (the CDN file)
//   dist/base.css,  dist/base.min.css     optional page-level base styles
//   dist/tokens.css                       tokens only
//   dist/components/<name>.css            per-component files (need tokens.css)
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'lightningcss';

// Order matters: later components may refine earlier ones.
export const COMPONENTS = [
  'field',
  'input',
  'select',
  'button',
  'input-group',
  'choice',
  'card',
  'badge',
  'alert',
  'table',
  'skeleton',
  'navbar',
  'sidebar',
  'pagination',
  'dialog',
  'dropdown',
  'tabs',
  'toast',
  'utilities',
];

// Baseline browsers (see docs/adr/0003). Encoded as major << 16.
const TARGETS = {
  chrome: 80 << 16,
  edge: 80 << 16,
  firefox: 78 << 16,
  safari: 14 << 16,
  ios_saf: 14 << 16,
  samsung: 13 << 16,
};

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const require = createRequire(import.meta.url);
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const tokensCssPath = require.resolve('@231ui/tokens/tokens.css');

const read = (path) => readFileSync(path, 'utf8');
const stripBanner = (css) => css.replace(/^\/\*![\s\S]*?\*\/\s*/, '');

function minify(filename, css) {
  const { code, warnings } = transform({
    filename,
    code: Buffer.from(css),
    minify: true,
    targets: TARGETS,
  });
  for (const warning of warnings) console.warn(`${filename}: ${warning.message}`);
  return code.toString();
}

function write(name, css) {
  writeFileSync(join(dist, name), css);
  const minName = name.replace(/\.css$/, '.min.css');
  // Keep the license banner in minified output.
  const banner = css.match(/^\/\*![\s\S]*?\*\//)?.[0] ?? '';
  writeFileSync(join(dist, minName), `${banner}\n${minify(name, stripBanner(css))}\n`);
}

mkdirSync(join(dist, 'components'), { recursive: true });

const banner = (what) => `/*! @231ui/css v${version} (${what}) | MIT License */\n`;

const componentCss = COMPONENTS.map((name) => {
  const css = read(join(root, 'src', 'components', `${name}.css`));
  writeFileSync(join(dist, 'components', `${name}.css`), css);
  return `/* --- ${name} --- */\n${css}`;
});

write(
  '231ui.css',
  `${banner('tokens + components')}\n${stripBanner(read(tokensCssPath))}\n${componentCss.join('\n')}`,
);
write('base.css', `${banner('optional base')}\n${read(join(root, 'src', 'base.css'))}`);
copyFileSync(tokensCssPath, join(dist, 'tokens.css'));

console.log(`@231ui/css: built 231ui.css, base.css and ${COMPONENTS.length} component files`);
