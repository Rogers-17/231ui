// Search (ADR-0010): Pagefind's static index, loaded the first time it is
// needed. Wires every search panel on the page: the dialog and the /search/
// page. Queries never leave the browser: the index is static files on this site.

interface PagefindResultData {
  url: string;
  excerpt: string;
  meta: { title?: string };
}

interface Pagefind {
  init(): Promise<void>;
  search(term: string): Promise<{ results: { data(): Promise<PagefindResultData> }[] } | null>;
}

const MAX_RESULTS = 12;
const SECTIONS: readonly [string, string][] = [
  ['/docs/components/', 'Components'],
  ['/docs/core/', 'Core'],
  ['/docs/frameworks/', 'Frameworks'],
  ['/docs/guides/', 'Guides'],
  ['/docs/decisions/', 'Decisions'],
  ['/docs/data/', 'Data'],
  ['/docs/', 'Guides'],
];

let pagefind: Promise<Pagefind> | undefined;

/** Loads the index once; later calls share the same promise. */
export function loadSearch(): Promise<Pagefind> {
  // A runtime URL keeps the bundler from resolving the index at build time.
  const url = '/pagefind/pagefind.js';
  pagefind ??= (import(/* @vite-ignore */ url) as Promise<Pagefind>).then(async (module) => {
    await module.init();
    return module;
  });
  return pagefind;
}

function sectionOf(url: string): string {
  const path = new URL(url, window.location.href).pathname;
  return SECTIONS.find(([prefix]) => path.startsWith(prefix))?.[1] ?? 'Project';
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

function resultItem(result: PagefindResultData): HTMLLIElement {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.className = 'site-search__result';
  link.href = result.url;
  const title = document.createElement('span');
  title.className = 'site-search__title';
  title.textContent = result.meta.title ?? result.url;
  const section = document.createElement('span');
  section.className = 'site-search__section';
  section.textContent = sectionOf(result.url);
  const excerpt = document.createElement('span');
  excerpt.className = 'site-search__excerpt';
  excerpt.append(...excerptNodes(result.excerpt));
  link.append(title, section, excerpt);
  item.append(link);
  return item;
}

/** ArrowDown from the field moves into the results; arrows move between them. */
function setupKeys(root: HTMLElement, input: HTMLInputElement): void {
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const links = Array.from(
      root.querySelectorAll<HTMLAnchorElement>('.site-search__result'),
    ).filter((link) => link.offsetParent !== null);
    if (links.length === 0) return;
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    let next: HTMLElement | undefined;
    if (event.key === 'ArrowDown') next = index < 0 ? links[0] : links[index + 1];
    else next = index <= 0 ? input : links[index - 1];
    if (!next) return;
    event.preventDefault();
    next.focus();
  });
}

/** Wires one search panel ([data-site-search]): the dialog or the /search/ page. */
export function setupSearchPanel(root: HTMLElement): void {
  const form = root.querySelector<HTMLFormElement>('[data-site-search-form]');
  const input = root.querySelector<HTMLInputElement>('[data-site-search-input]');
  const status = root.querySelector<HTMLElement>('[data-site-search-status]');
  const list = root.querySelector<HTMLOListElement>('[data-site-search-results]');
  const suggest = root.querySelector<HTMLElement>('[data-site-search-suggest]');
  if (!form || !input || !status || !list) return;

  let latest = 0;
  let timer: number | undefined;

  const show = (results: PagefindResultData[], message: string, blank: boolean): void => {
    list.textContent = '';
    list.append(...results.map(resultItem));
    status.textContent = message;
    if (suggest) suggest.hidden = !blank;
  };

  const run = async (term: string): Promise<void> => {
    const request = ++latest;
    const query = term.trim();
    if (query === '') {
      show([], '', true);
      return;
    }
    try {
      const search = await (await loadSearch()).search(query);
      const data = await Promise.all(
        (search?.results ?? []).slice(0, MAX_RESULTS).map((result) => result.data()),
      );
      if (request !== latest) return;
      const message =
        data.length === 0
          ? `No results for “${query}”. Try a component or data name, such as phone, county or currency.`
          : `${data.length === 1 ? '1 result' : `${data.length} results`} for “${query}”`;
      show(data, message, false);
    } catch {
      if (request !== latest) return;
      show([], 'Search is not available. Browse the components and guides instead.', false);
    }
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    window.clearTimeout(timer);
    void run(input.value);
  });
  input.addEventListener('input', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void run(input.value), 150);
  });
  setupKeys(root, input);

  if (root.dataset.siteSearch === 'page') {
    // The script runs: hide the "needs JavaScript" message.
    for (const note of document.querySelectorAll<HTMLElement>('[data-site-no-js]'))
      note.hidden = true;
    const initial = new URLSearchParams(window.location.search).get('q');
    if (initial) {
      input.value = initial;
      void run(initial);
    }
  }
}
