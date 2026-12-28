// Framework and package manager detection for `231ui init` (ADR-0013). Only
// the printed usage notes depend on it: the copied files are the same for
// every framework.

export const FRAMEWORKS = ['none', 'react', 'next', 'vue', 'svelte', 'angular'] as const;
export type Framework = (typeof FRAMEWORKS)[number];

export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun' | 'none';

export function isFramework(value: string): value is Framework {
  return (FRAMEWORKS as readonly string[]).includes(value);
}

function dependencyNames(packageJson: unknown): Set<string> {
  const names = new Set<string>();
  if (typeof packageJson !== 'object' || packageJson === null) return names;
  for (const field of ['dependencies', 'devDependencies', 'peerDependencies']) {
    const deps: unknown = (packageJson as Record<string, unknown>)[field];
    if (typeof deps === 'object' && deps !== null) Object.keys(deps).forEach((n) => names.add(n));
  }
  return names;
}

/** The most specific framework in a parsed package.json, or `none`. */
export function detectFramework(packageJson: unknown): Framework {
  const names = dependencyNames(packageJson);
  if (names.has('next')) return 'next';
  if (names.has('@angular/core')) return 'angular';
  if (names.has('svelte') || names.has('@sveltejs/kit')) return 'svelte';
  if (names.has('vue') || names.has('nuxt')) return 'vue';
  if (names.has('react')) return 'react';
  return 'none';
}

/** The package manager whose lockfile is present; `npm` for a package.json alone. */
export function detectPackageManager(exists: (file: string) => boolean): PackageManager {
  if (exists('pnpm-lock.yaml')) return 'pnpm';
  if (exists('yarn.lock')) return 'yarn';
  if (exists('bun.lock') || exists('bun.lockb')) return 'bun';
  if (exists('package-lock.json') || exists('package.json')) return 'npm';
  return 'none';
}

/** `src/231ui/…` when the project has a `src/` folder, else `231ui/…`. */
export function defaultDirs(hasSrc: boolean): { css: string; web: string } {
  const base = hasSrc ? 'src/231ui' : '231ui';
  return { css: `${base}/css`, web: `${base}/web` };
}
