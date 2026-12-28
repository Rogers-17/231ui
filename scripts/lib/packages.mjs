// Shared facts about the distributed packages, for release scripts.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Package directories under packages/, in dependency order. */
export const PACKAGES = ['data', 'core', 'tokens', 'css', 'web', 'cli'];

/**
 * Files each tarball may contain (paths inside the tarball, without the
 * leading "package/"). Anything else fails the release check.
 */
export const TARBALL_ALLOW = {
  data: [/^package\.json$/, /^README\.md$/, /^LICENSE$/, /^dist\//],
  core: [/^package\.json$/, /^README\.md$/, /^LICENSE$/, /^dist\//],
  tokens: [/^package\.json$/, /^README\.md$/, /^LICENSE$/, /^dist\//, /^src\/[a-z-]+\.json$/],
  css: [/^package\.json$/, /^README\.md$/, /^LICENSE$/, /^dist\//],
  web: [/^package\.json$/, /^README\.md$/, /^LICENSE$/, /^dist\//],
  // The CLI and its offline registry (dist/registry/), ADR-0013.
  cli: [/^package\.json$/, /^README\.md$/, /^LICENSE$/, /^dist\//],
};

const WINDOWS = process.platform === 'win32';

function quoteForCmd(arg) {
  if (/["%^&|<>!]/.test(arg)) throw new Error(`unsafe argument for cmd.exe: ${arg}`);
  return /\s/.test(arg) ? `"${arg}"` : arg;
}

/**
 * Runs a command and returns its stdout; throws with the output on failure.
 * On Windows, npm and pnpm are .cmd shims that Node only starts through a
 * shell, so arguments are quoted (and refused if cmd.exe would interpret them).
 */
export function run(name, args, { cwd = REPO_ROOT, env = process.env, inherit = false } = {}) {
  const shell = WINDOWS && ['npm', 'pnpm', 'npx'].includes(name);
  const result = spawnSync(name, shell ? args.map(quoteForCmd) : args, {
    cwd,
    env,
    shell,
    encoding: 'utf8',
    stdio: inherit ? 'inherit' : 'pipe',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const output = inherit ? '' : `\n${result.stdout ?? ''}${result.stderr ?? ''}`;
    throw new Error(`${name} ${args.join(' ')} failed with exit code ${result.status}${output}`);
  }
  return result.stdout ?? '';
}
