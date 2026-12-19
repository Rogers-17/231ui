// Documentation examples: one file, three uses (ADR-0010 D3): the live
// preview, the highlighted code and the copied text are the same bytes.
const FILES = import.meta.glob<string>('../examples/**/*.{html,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

export interface ExampleFile {
  readonly id: string;
  readonly lang: 'html' | 'tsx';
  readonly source: string;
}

export const EXAMPLES: readonly ExampleFile[] = Object.entries(FILES)
  .map(([path, source]) => {
    const match = /^\.\.\/examples\/(.+)\.(html|tsx)$/.exec(path);
    if (!match?.[1] || !match[2]) throw new Error(`Unexpected example path: ${path}`);
    return { id: match[1], lang: match[2] as 'html' | 'tsx', source };
  })
  .sort((a, b) => a.id.localeCompare(b.id));

export function getExample(id: string, lang: 'html' | 'tsx' = 'html'): ExampleFile {
  const example = EXAMPLES.find((entry) => entry.id === id && entry.lang === lang);
  if (!example) throw new Error(`Example not found: ${id}.${lang}`);
  return example;
}
