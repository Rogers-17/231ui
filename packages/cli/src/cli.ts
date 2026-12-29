// Argument parsing and dispatch for the `231ui` command. Non-interactive:
// every command is scriptable and `--dry-run` writes nothing (ADR-0013).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { add } from './commands/add.js';
import { diff } from './commands/diff.js';
import { init } from './commands/init.js';
import { list } from './commands/list.js';
import { update } from './commands/update.js';
import type { Io } from './commands/shared.js';
import { FRAMEWORKS, isFramework, type Framework } from './detect.js';
import { CliError } from './errors.js';
import { loadRegistry } from './registry.js';

export type { Io } from './commands/shared.js';

const OPTIONS = {
  'dry-run': { type: 'boolean' },
  overwrite: { type: 'boolean' },
  strict: { type: 'boolean' },
  resolved: { type: 'boolean' },
  base: { type: 'boolean' },
  cwd: { type: 'string' },
  'css-dir': { type: 'string' },
  'web-dir': { type: 'string' },
  framework: { type: 'string' },
  help: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' },
} as const;

type OptionName = keyof typeof OPTIONS;

/** Options each command accepts, besides --cwd, --help and --version. */
const ALLOWED: Record<string, readonly OptionName[]> = {
  init: ['dry-run', 'overwrite', 'strict', 'base', 'css-dir', 'web-dir', 'framework'],
  add: ['dry-run', 'overwrite', 'strict', 'framework'],
  list: [],
  diff: ['strict'],
  update: ['dry-run', 'strict', 'resolved', 'framework'],
};

/** Commands that take component names. */
const TAKES_NAMES = new Set(['add', 'diff', 'update']);

export const HELP = `Usage: 231ui <command> [options]

Copies 231UI components into your project as files you can edit.
Works offline. Never runs a package manager, never deletes files.

Commands:
  init                 Write 231ui.json and copy the design tokens
  add <name...>        Copy components and what they require
  list                 Show every component
  diff [name...]       Show how your copies differ from this version
  update [name...]     Update the copies you did not change (default: all)

Options:
  --dry-run            Show what would change; write nothing
  --overwrite          add, init: replace files you changed (default: skip them)
  --strict             add, init, update: exit with an error if a changed file
                       was skipped or is in conflict; diff: if a file is
                       missing, outdated or in conflict
  --resolved           update: record the named components' conflicting files
                       as merged by hand
  --cwd <dir>          Project folder (default: the current folder)
  --css-dir <dir>      init: folder for CSS files (default: src/231ui/css or 231ui/css)
  --web-dir <dir>      init: folder for element files (default: src/231ui/web or 231ui/web)
  --base               init: also copy the optional base styles
  --framework <name>   ${FRAMEWORKS.join(', ')}: changes only the printed usage notes
  -h, --help           Show this help
  -v, --version        Show the version

Examples:
  npx 231ui init
  npx 231ui add card dialog phone-input
  npx 231ui add tabs --dry-run
  npx 231ui diff dialog
  npx 231ui update --dry-run`;

export function cliVersion(): string {
  const manifest: unknown = JSON.parse(
    readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
  );
  const version = (manifest as { version?: unknown }).version;
  return typeof version === 'string' ? version : 'unknown';
}

function parse(argv: readonly string[]) {
  try {
    return parseArgs({ args: [...argv], options: OPTIONS, allowPositionals: true, strict: true });
  } catch (error) {
    throw new CliError(
      `${error instanceof Error ? error.message : String(error)}. Run 231ui --help.`,
    );
  }
}

function frameworkOption(value: string | undefined): Framework | undefined {
  if (value === undefined) return undefined;
  if (!isFramework(value))
    throw new CliError(`--framework must be one of ${FRAMEWORKS.join(', ')}`);
  return value;
}

function dispatch(argv: readonly string[], io: Io): number {
  const { values, positionals } = parse(argv);
  if (values.version === true) {
    io.stdout(cliVersion());
    return 0;
  }
  const [command, ...names] = positionals;
  if (values.help === true || command === undefined || command === 'help') {
    io.stdout(HELP);
    return command === undefined && values.help !== true ? 1 : 0;
  }
  const allowed = ALLOWED[command];
  if (allowed === undefined) throw new CliError(`unknown command "${command}". Run 231ui --help.`);
  for (const name of Object.keys(values) as OptionName[]) {
    if (!['cwd', 'help', 'version'].includes(name) && !allowed.includes(name)) {
      throw new CliError(`--${name} does not apply to ${command}. Run 231ui --help.`);
    }
  }
  if (!TAKES_NAMES.has(command) && names.length > 0)
    throw new CliError(`${command} takes no names: ${names.join(' ')}`);

  const context: Io = { ...io, cwd: resolve(io.cwd, values.cwd ?? '.') };
  const registry = loadRegistry(io.registryDir);
  const write = {
    dryRun: values['dry-run'] === true,
    overwrite: values.overwrite === true,
    strict: values.strict === true,
  };
  const framework = frameworkOption(values.framework);
  if (command === 'list') return list(context, registry);
  if (command === 'diff') return diff(context, registry, names, { strict: write.strict });
  if (command === 'update') {
    return update(context, registry, names, {
      dryRun: write.dryRun,
      strict: write.strict,
      resolved: values.resolved === true,
      framework,
    });
  }
  if (command === 'init') {
    return init(context, registry, {
      ...write,
      base: values.base === true,
      cssDir: values['css-dir'],
      webDir: values['web-dir'],
      framework,
    });
  }
  return add(context, registry, names, { ...write, framework });
}

/** Runs the CLI and returns the exit code. Expected failures print `error: …`. */
export function run(argv: readonly string[], io: Io): number {
  try {
    return dispatch(argv, io);
  } catch (error) {
    if (error instanceof CliError) {
      io.stderr(`error: ${error.message}`);
      return 1;
    }
    throw error;
  }
}
