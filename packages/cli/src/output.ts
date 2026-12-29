// Plain-text output: one line per file, each starting with a word, no colour,
// no spinners (readable by screen readers in a terminal).
import type { Framework, PackageManager } from './detect.js';
import type { Step } from './plan.js';

const LABELS: Record<Step['action'], string> = {
  create: 'create',
  update: 'update',
  unchanged: 'unchanged',
  overwrite: 'overwrite',
  skip: 'skip (customised)',
};

export function stepLine(step: Step): string {
  const label =
    step.action === 'skip' && !step.requested ? 'keep (customised)' : LABELS[step.action];
  return `  ${label.padEnd(18)} ${step.path}`;
}

export function stepLines(steps: readonly Step[], dryRun: boolean): string[] {
  const lines = steps.map(stepLine);
  if (dryRun) lines.unshift('Dry run: nothing was written. These changes would be made:');
  const skipped = steps.filter((step) => step.action === 'skip');
  if (skipped.length > 0) {
    lines.push(
      '',
      skipped.length > 1
        ? `${skipped.length} files were changed in your project and left as they are.`
        : '1 file was changed in your project and left as it is.',
      `Run again with --overwrite to replace ${skipped.length > 1 ? 'them' : 'it'} with the registry version.`,
    );
  }
  return lines;
}

const FRAMEWORK_NOTES: Record<Framework, string> = {
  none: 'Add these to your page, after any other stylesheets. Paths are from the project root.',
  react: 'Import these in your entry file, such as src/main.tsx. Paths are from the project root.',
  next: "Import the CSS in app/layout.tsx and the define files from a 'use client' component. Paths are from the project root.",
  vue: 'Import these in src/main.ts and treat lr-* tags as custom elements (compilerOptions.isCustomElement). Paths are from the project root.',
  svelte: 'Import these in your root layout or entry file. Paths are from the project root.',
  angular:
    'Add the CSS files to "styles" in angular.json, import the define files in main.ts and use CUSTOM_ELEMENTS_SCHEMA. Paths are from the project root.',
};

/** How to load the copied CSS and define files, for the project's framework. */
export function usageLines(
  framework: Framework,
  css: readonly string[],
  scripts: readonly string[],
): string[] {
  if (css.length === 0 && scripts.length === 0) return [];
  const lines = ['', FRAMEWORK_NOTES[framework]];
  if (framework === 'none') {
    css.forEach((path) => lines.push(`  <link rel="stylesheet" href="${path}" />`));
    scripts.forEach((path) => lines.push(`  <script type="module" src="${path}"></script>`));
  } else {
    [...css, ...scripts].forEach((path) => lines.push(`  import './${path}';`));
  }
  return lines;
}

const OVERRIDE_FIELD: Record<PackageManager, string> = {
  npm: '"overrides"',
  pnpm: '"pnpm": { "overrides" }',
  yarn: '"resolutions"',
  bun: '"overrides"',
  none: '"overrides" (npm)',
};

export interface Dependency {
  readonly name: string;
  readonly version: string;
  readonly neededBy: readonly string[];
  readonly installed: boolean;
}

/** Printed steps for packages the copied files import. The CLI never installs them. */
export function dependencyLines(
  dependencies: readonly Dependency[],
  packageManager: PackageManager,
  framework: Framework,
): string[] {
  const lines: string[] = [];
  for (const dep of dependencies) {
    lines.push(
      '',
      `${dep.neededBy.join(', ')} import${dep.neededBy.length > 1 ? '' : 's'} ${dep.name} ${dep.version}.`,
    );
    if (dep.installed) {
      lines.push(`  ${dep.name} is already in package.json: keep it at ${dep.version}.`);
      continue;
    }
    lines.push(
      '  The CLI does not install packages. Before 231UI is on npm, install it from the',
      '  231UI release folder: see INSTALL.md, "npm or pnpm projects". Keep the',
      `  ${OVERRIDE_FIELD[packageManager]} entries for every @231ui/* name, so nothing`,
      '  resolves from the public npm registry.',
    );
    if (framework === 'none' && dep.name === '@231ui/core') {
      lines.push(
        '  Without a build step, map it with an import map before the module scripts:',
        `  <script type="importmap">{ "imports": { "@231ui/core": "/vendor/231ui/${dep.version}/cdn/js/231ui-core.min.js" } }</script>`,
      );
    }
  }
  return lines;
}
