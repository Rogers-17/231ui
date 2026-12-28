// `231ui list`: every registry entry, grouped, with what it needs.
import type { RegistryEntry } from '../manifest.js';
import type { Registry } from '../registry.js';
import type { Io } from './shared.js';

const FOUNDATIONS = new Set(['tokens', 'base']);

function line(entry: RegistryEntry, width: number): string {
  const needs = entry.requires.length > 0 ? ` (also copies ${entry.requires.join(', ')})` : '';
  const packages = Object.keys(entry.dependencies);
  const imports = packages.length > 0 ? ` (imports ${packages.join(', ')})` : '';
  return `  ${entry.name.padEnd(width)}  ${entry.description}${needs}${imports}`;
}

export function list(io: Io, registry: Registry): number {
  const { entries, version } = registry.manifest;
  const width = Math.max(...entries.map((entry) => entry.name.length));
  const groups: [string, RegistryEntry[]][] = [
    ['Foundations (copied by init)', entries.filter((e) => FOUNDATIONS.has(e.name))],
    [
      'CSS components (no JavaScript)',
      entries.filter((e) => e.kind === 'css' && !FOUNDATIONS.has(e.name)),
    ],
    ['Elements (CSS and a custom element)', entries.filter((e) => e.kind === 'element')],
  ];
  io.stdout(`231UI ${version}: ${entries.length} entries`);
  for (const [title, group] of groups) {
    io.stdout('');
    io.stdout(`${title}:`);
    group.forEach((entry) => io.stdout(line(entry, width)));
  }
  io.stdout('');
  io.stdout('Copy one with: 231ui add <name> [more names]');
  return 0;
}
