// A small, dependency-free line diff (Myers, "An O(ND) Difference Algorithm",
// 1986) and the unified diff format, for `231ui diff` (ADR-0014). Pure: no
// disk access. Lines are compared with CRLF read as LF, so a file an editor
// saved with Windows line endings is not shown as changed on every line.

export type LineOp = ' ' | '-' | '+';

export interface Edit {
  readonly op: LineOp;
  /** The line with its own line ending, if it has one. */
  readonly line: string;
}

/** Files above this many lines are not diffed. */
export const MAX_LINES = 5000;
/** Diffs needing more than this many inserted plus deleted lines give up. */
export const MAX_EDITS = 2000;

/** Splits text into lines that keep their `\n` (the last one may have none). */
export function splitLines(text: string): string[] {
  return text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
}

const key = (line: string): string => line.replace(/\r\n$/, '\n');

/** True when the texts differ but only in CRLF versus LF line endings. */
export function onlyLineEndingsDiffer(a: string, b: string): boolean {
  return a !== b && a.replace(/\r\n/g, '\n') === b.replace(/\r\n/g, '\n');
}

/**
 * The shortest edit script from `a` to `b`, in order, or `null` when the
 * inputs are larger than {@link MAX_LINES} or need more than
 * {@link MAX_EDITS} edits.
 */
export function diffLines(a: readonly string[], b: readonly string[]): Edit[] | null {
  if (a.length > MAX_LINES || b.length > MAX_LINES) return null;
  const left = a.map(key);
  const right = b.map(key);
  const n = left.length;
  const m = right.length;
  const offset = n + m + 1;
  const v = new Int32Array(2 * offset + 1);
  // trace[d] holds v[k] for k in -(d+1)…d+1 as it was before step d.
  const trace: Int32Array[] = [];
  for (let d = 0; d <= n + m; d += 1) {
    if (d > MAX_EDITS) return null;
    trace.push(v.slice(offset - d - 1, offset + d + 2));
    for (let k = -d; k <= d; k += 2) {
      const down = k === -d || (k !== d && (v[offset + k - 1] ?? 0) < (v[offset + k + 1] ?? 0));
      let x = down ? (v[offset + k + 1] ?? 0) : (v[offset + k - 1] ?? 0) + 1;
      let y = x - k;
      while (x < n && y < m && left[x] === right[y]) {
        x += 1;
        y += 1;
      }
      v[offset + k] = x;
      if (x >= n && y >= m) return backtrack(trace, a, b);
    }
  }
  return backtrack(trace, a, b);
}

function backtrack(
  trace: readonly Int32Array[],
  a: readonly string[],
  b: readonly string[],
): Edit[] {
  const edits: Edit[] = [];
  let x = a.length;
  let y = b.length;
  for (let d = trace.length - 1; d >= 0; d -= 1) {
    const saved = trace[d];
    if (saved === undefined) break;
    const at = (k: number): number => saved[k + d + 1] ?? 0;
    const k = x - y;
    const prevK = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1;
    const prevX = at(prevK);
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      x -= 1;
      y -= 1;
      edits.push({ op: ' ', line: b[y] ?? '' });
    }
    if (d > 0) {
      if (x === prevX) edits.push({ op: '+', line: b[prevY] ?? '' });
      else edits.push({ op: '-', line: a[prevX] ?? '' });
    }
    x = prevX;
    y = prevY;
  }
  return edits.reverse();
}

function range(start: number, count: number): string {
  if (count === 0) return `${start},0`;
  return count === 1 ? `${start + 1}` : `${start + 1},${count}`;
}

function print(edit: Edit): string[] {
  const text = edit.line.replace(/\r?\n$/, '');
  const lines = [`${edit.op}${text}`];
  if (!edit.line.endsWith('\n')) lines.push('\\ No newline at end of file');
  return lines;
}

export interface UnifiedOptions {
  readonly oldLabel: string;
  readonly newLabel: string;
  /** Unchanged lines around each change. Default 3. */
  readonly context?: number;
}

/**
 * A unified diff of two texts: `---`/`+++` headers and `@@` hunks. An empty
 * list when the lines are the same (CRLF read as LF); `null` when the texts
 * are too large or too different to diff.
 */
export function unifiedDiff(
  oldText: string,
  newText: string,
  options: UnifiedOptions,
): string[] | null {
  const edits = diffLines(splitLines(oldText), splitLines(newText));
  if (edits === null) return null;
  if (edits.every((edit) => edit.op === ' ')) return [];
  const context = options.context ?? 3;
  const lines = [`--- ${options.oldLabel}`, `+++ ${options.newLabel}`];
  let i = 0;
  let oldLine = 0;
  let newLine = 0;
  const advance = (edit: Edit): void => {
    if (edit.op !== '+') oldLine += 1;
    if (edit.op !== '-') newLine += 1;
  };
  while (i < edits.length) {
    const edit = edits[i];
    if (edit === undefined) break;
    if (edit.op === ' ') {
      advance(edit);
      i += 1;
      continue;
    }
    // Start `context` lines back; extend while the next change is close.
    const start = Math.max(0, i - context);
    let lastChange = i;
    let j = i;
    while (j < edits.length) {
      if (edits[j]?.op !== ' ') lastChange = j;
      else if (j - lastChange > 2 * context) break;
      j += 1;
    }
    const end = Math.min(edits.length, lastChange + context + 1);
    const hunk = edits.slice(start, end);
    const before = edits.slice(start, i);
    const oldStart = oldLine - before.length;
    const newStart = newLine - before.length;
    const oldCount = hunk.filter((e) => e.op !== '+').length;
    const newCount = hunk.filter((e) => e.op !== '-').length;
    lines.push(`@@ -${range(oldStart, oldCount)} +${range(newStart, newCount)} @@`);
    hunk.forEach((e) => lines.push(...print(e)));
    edits.slice(i, end).forEach(advance);
    i = end;
  }
  return lines;
}
