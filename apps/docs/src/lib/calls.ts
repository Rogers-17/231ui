// Code samples whose results are computed by calling the real functions at
// build time, so the documented output cannot drift from the library.

export type Call = readonly [source: string, result: unknown];

function show(value: unknown, depth = 0): string {
  if (typeof value === 'string') return `'${value.replace(/'/g, "\\'")}'`;
  if (typeof value === 'bigint') return `${value}n`;
  if (value === undefined) return 'undefined';
  if (value === null || typeof value !== 'object') return String(value);
  if (depth > 1) return Array.isArray(value) ? '[…]' : '{ … }';
  if (Array.isArray(value)) return `[${value.map((item) => show(item, depth + 1)).join(', ')}]`;
  const entries = Object.entries(value).map(([key, item]) => `${key}: ${show(item, depth + 1)}`);
  return `{ ${entries.join(', ')} }`;
}

/** Formats calls as "source; // → result" lines, after optional leading lines (imports). */
export function calls(lead: string, list: readonly Call[]): string {
  const body = list.map(([source, result]) => `${source};\n// → ${show(result)}`).join('\n\n');
  return lead ? `${lead}\n\n${body}` : body;
}
