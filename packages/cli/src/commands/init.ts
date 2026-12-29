// `231ui init`: writes 231ui.json and copies the design tokens (and the
// optional base styles with --base).
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIG_FILE, readConfig, type Config } from '../config.js';
import { defaultDirs, detectFramework, type Framework } from '../detect.js';
import { CliError } from '../errors.js';
import { stepLines, usageLines } from '../output.js';
import { toProjectDir } from '../paths.js';
import { recordAfter } from '../plan.js';
import { resolveEntries, type Registry } from '../registry.js';
import {
  apply,
  assertNoDowngrade,
  configLine,
  filesFor,
  finish,
  loadOrder,
  laterVersion,
  openProject,
  plan,
  withComponents,
  type Io,
  type WriteOptions,
} from './shared.js';

export interface InitOptions extends WriteOptions {
  readonly base: boolean;
  readonly cssDir: string | undefined;
  readonly webDir: string | undefined;
  readonly framework: Framework | undefined;
}

function startingConfig(
  root: string,
  packageJson: unknown,
  options: InitOptions,
  registry: Registry,
): Config {
  const version = registry.manifest.version;
  const existing = readConfig(root, registry.manifest);
  if (existing !== null) {
    for (const [key, value] of [
      ['css', options.cssDir],
      ['web', options.webDir],
    ] as const) {
      if (
        value !== undefined &&
        toProjectDir(root, value, `--${key}-dir`) !== existing.paths[key]
      ) {
        throw new CliError(
          `${CONFIG_FILE} already puts ${key} files in ${existing.paths[key]}. Edit ${CONFIG_FILE} and move the files to change it.`,
        );
      }
    }
    return options.framework === undefined
      ? existing
      : { ...existing, framework: options.framework };
  }
  const src = join(root, 'src');
  const dirs = defaultDirs(existsSync(src) && statSync(src).isDirectory());
  return {
    schema: 2,
    version,
    framework: options.framework ?? detectFramework(packageJson),
    paths: {
      css:
        options.cssDir === undefined ? dirs.css : toProjectDir(root, options.cssDir, '--css-dir'),
      web:
        options.webDir === undefined ? dirs.web : toProjectDir(root, options.webDir, '--web-dir'),
    },
    components: {},
    files: {},
  };
}

export function init(io: Io, registry: Registry, options: InitOptions): number {
  const project = openProject(io.cwd);
  const version = registry.manifest.version;
  const config = startingConfig(project.root, project.packageJson, options, registry);
  const names = options.base ? ['tokens', 'base'] : ['tokens'];
  const entries = resolveEntries(registry.manifest, names);
  assertNoDowngrade(config, entries, version);
  const steps = plan(project, filesFor(registry, entries, config, new Set(names)), config, options);

  io.stdout(
    `231UI ${version}: CSS in ${config.paths.css}/, elements in ${config.paths.web}/ (framework: ${config.framework})`,
  );
  stepLines(steps, options.dryRun).forEach((line) => io.stdout(line));
  const next: Config = {
    ...config,
    version: laterVersion(config.version, version),
    components: withComponents(config, entries, version),
    files: recordAfter(config.files, steps),
  };
  if (!options.dryRun) apply(project, steps, next);
  io.stdout(configLine(options.dryRun));
  const { css } = loadOrder(steps);
  usageLines(config.framework, css, []).forEach((line) => io.stdout(line));
  io.stdout('');
  io.stdout('Next: 231ui add <component>. See them all with 231ui list.');
  return finish(io, steps, options);
}
