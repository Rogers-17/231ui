// Search page (ADR-0010): Pagefind's static index, loaded only on this page.
// Queries never leave the browser: the index is static files on this site.

interface PagefindResultData {
  url: string;
  excerpt: string;
  meta: { title?: string };
}

interface Pagefind {
  init(): Promise<void>;
  search(term: string): Promise<{ results: { data(): Promise<PagefindResultData> }[] } | null>;
}

const form = document.querySelector<HTMLFormElement>('[data-site-search-form]');
const input = document.querySelector<HTMLInputElement>('[data-site-search-input]');
const status = document.querySelector<HTMLElement>('[data-site-search-status]');
const list = document.querySelector<HTMLOListElement>('[data-site-search-results]');

let pagefind: Promise<Pagefind> | undefined;
let latest = 0;
let timer: number | undefined;

function load(): Promise<Pagefind> {
  // A runtime URL keeps the bundler from resolving the index at build time.
  const url = '/pagefind/pagefind.js';
  pagefind ??= (import(/* @vite-ignore */ url) as Promise<Pagefind>).then(async (module) => {
    await module.init();
    return module;
  });
  return pagefind;
}

/** Copies Pagefind's excerpt, keeping only text and <mark> highlights. */
function excerptNodes(html: string): Node[] {
  const template = document.createElement('template');
  template.innerHTML = html;
  return Array.from(template.content.childNodes).map((node) => {
    if (node.nodeName === 'MARK') {
      const mark = document.createElement('mark');
      mark.textContent = node.textContent;
      return mark;
    }
    return document.createTextNode(node.textContent ?? '');
  });
}

function render(results: PagefindResultData[]): void {
  if (!list) return;
  list.textContent = '';
  for (const result of results) {
    const item = document.createElement('li');
    item.className = 'site-search__result';
    const heading = document.createElement('h2');
    heading.className = 'site-search__result-title';
    const link = document.createElement('a');
    link.href = result.url;
    link.textContent = result.meta.title ?? result.url;
    heading.append(link);
    const excerpt = document.createElement('p');
    excerpt.className = 'site-search__excerpt';
    excerpt.append(...excerptNodes(result.excerpt));
    item.append(heading, excerpt);
    list.append(item);
  }
}

async function run(term: string): Promise<void> {
  const request = ++latest;
  if (!status) return;
  if (term.trim() === '') {
    render([]);
    status.textContent = '';
    return;
  }
  try {
    const search = await (await load()).search(term);
    const data = await Promise.all(
      (search?.results ?? []).slice(0, 20).map((result) => result.data()),
    );
    if (request !== latest) return;
    render(data);
    status.textContent = data.length === 1 ? '1 result' : `${data.length} results`;
  } catch {
    if (request !== latest) return;
    status.textContent = 'Search is not available. Browse the components and guides instead.';
  }
}

if (form && input) {
  // The script runs: hide the "needs JavaScript" message.
  for (const note of document.querySelectorAll<HTMLElement>('[data-site-no-js]'))
    note.hidden = true;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    window.clearTimeout(timer);
    void run(input.value);
  });
  input.addEventListener('input', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void run(input.value), 250);
  });
  const initial = new URLSearchParams(window.location.search).get('q');
  if (initial) {
    input.value = initial;
    void run(initial);
  }
}

export {};
