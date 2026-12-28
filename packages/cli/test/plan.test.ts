import { describe, expect, it } from 'vitest';
import { planWrites, recordAfter, type PlannedFile } from '../src/plan.js';

const file = (path: string, sha256: string, requested = true): PlannedFile => ({
  path,
  sha256,
  requested,
  bytes: new Uint8Array(),
});

describe('planWrites', () => {
  const recorded = { 'a.css': 'old', 'b.css': 'old', 'c.css': 'old' };
  const onDisk: Record<string, string> = {
    'a.css': 'old',
    'b.css': 'edited',
    'c.css': 'new',
    'd.css': 'other',
  };
  const plan = (overwrite: boolean): Record<string, string> =>
    Object.fromEntries(
      planWrites({
        files: ['a.css', 'b.css', 'c.css', 'd.css', 'e.css'].map((p) => file(p, 'new')),
        current: (path) => onDisk[path] ?? null,
        recorded,
        overwrite,
      }).map((step) => [step.path, step.action]),
    );

  it('creates, updates, keeps and skips', () => {
    expect(plan(false)).toEqual({
      'a.css': 'update', // the CLI wrote it and nobody changed it
      'b.css': 'skip', // changed since the CLI wrote it
      'c.css': 'unchanged', // already the registry version
      'd.css': 'skip', // not written by the CLI
      'e.css': 'create', // missing
    });
  });

  it('overwrites customised and unknown files only with --overwrite', () => {
    expect(plan(true)).toMatchObject({
      'b.css': 'overwrite',
      'd.css': 'overwrite',
      'a.css': 'update',
    });
  });

  it('plans each path once and keeps it requested if any entry named it', () => {
    const steps = planWrites({
      files: [file('x.js', 'h', false), file('x.js', 'h', true)],
      current: () => null,
      recorded: {},
      overwrite: false,
    });
    expect(steps).toHaveLength(1);
    expect(steps[0]).toMatchObject({ path: 'x.js', action: 'create', requested: true });
  });
});

describe('recordAfter', () => {
  it('records written and unchanged files and keeps the old hash of skipped ones', () => {
    const steps = planWrites({
      files: [file('a.css', 'new'), file('b.css', 'new'), file('c.css', 'new')],
      current: (path) => ({ 'a.css': null, 'b.css': 'edited', 'c.css': 'new' })[path] ?? null,
      recorded: { 'b.css': 'old' },
      overwrite: false,
    });
    expect(recordAfter({ 'b.css': 'old', 'z.css': 'kept' }, steps)).toEqual({
      'a.css': 'new',
      'b.css': 'old',
      'c.css': 'new',
      'z.css': 'kept',
    });
  });
});
