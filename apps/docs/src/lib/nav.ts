// Documentation navigation: one ordered list, used by the sidebar, the
// components index and the tests (every entry must resolve to a page).

export interface NavItem {
  readonly label: string;
  readonly href: string;
}

export interface NavSection {
  readonly label: string;
  readonly items: readonly NavItem[];
}

export const DOCS_NAV: readonly NavSection[] = [
  {
    label: 'Start here',
    items: [
      { label: 'Getting started', href: '/docs/getting-started/' },
      { label: 'All components', href: '/docs/components/' },
      { label: 'Installation', href: '/docs/installation/' },
      { label: 'CLI: copy components', href: '/docs/cli/' },
      { label: 'Client integration guide', href: '/docs/guides/client-integration/' },
    ],
  },
  {
    label: 'Frameworks',
    items: [
      { label: 'HTML', href: '/docs/frameworks/html/' },
      { label: 'React', href: '/docs/frameworks/react/' },
      { label: 'Next.js', href: '/docs/frameworks/nextjs/' },
      { label: 'Vue', href: '/docs/frameworks/vue/' },
      { label: 'Angular', href: '/docs/frameworks/angular/' },
      { label: 'Svelte', href: '/docs/frameworks/svelte/' },
    ],
  },
  {
    label: 'Liberia components',
    items: [
      { label: 'Phone input', href: '/docs/components/phone-input/' },
      { label: 'County select', href: '/docs/components/county-select/' },
      { label: 'Currency input', href: '/docs/components/currency-input/' },
    ],
  },
  {
    label: 'CSS components',
    items: [
      { label: 'Button', href: '/docs/components/button/' },
      { label: 'Field and input', href: '/docs/components/field/' },
      { label: 'Select', href: '/docs/components/select/' },
      { label: 'Input group', href: '/docs/components/input-group/' },
      { label: 'Checkbox and radio', href: '/docs/components/choice/' },
      { label: 'Card', href: '/docs/components/card/' },
      { label: 'Badge', href: '/docs/components/badge/' },
      { label: 'Alert', href: '/docs/components/alert/' },
      { label: 'Table', href: '/docs/components/table/' },
      { label: 'Skeleton', href: '/docs/components/skeleton/' },
      { label: 'Navbar', href: '/docs/components/navbar/' },
      { label: 'Sidebar', href: '/docs/components/sidebar/' },
      { label: 'Pagination', href: '/docs/components/pagination/' },
    ],
  },
  {
    label: 'Interactive components',
    items: [
      { label: 'Dialog', href: '/docs/components/dialog/' },
      { label: 'Dropdown', href: '/docs/components/dropdown/' },
      { label: 'Tabs', href: '/docs/components/tabs/' },
      { label: 'Toast', href: '/docs/components/toast/' },
    ],
  },
  {
    label: 'API reference',
    items: [
      { label: 'Phone numbers', href: '/docs/core/phone/' },
      { label: 'Counties', href: '/docs/core/counties/' },
      { label: 'Money', href: '/docs/core/money/' },
      { label: 'Results and types', href: '/docs/core/results/' },
      { label: 'Elements (JavaScript)', href: '/docs/core/elements/' },
    ],
  },
  {
    label: 'Foundations',
    items: [
      { label: 'Theming and tokens', href: '/docs/theming/' },
      { label: 'Accessibility', href: '/docs/accessibility/' },
      { label: 'Data and sources', href: '/docs/data/' },
      { label: 'Data sourcing plan', href: '/docs/data/sourcing-plan/' },
      { label: 'Performance budgets', href: '/docs/performance/' },
    ],
  },
  {
    label: 'Project',
    items: [
      { label: 'Component conventions', href: '/docs/conventions/' },
      { label: 'Decisions (ADRs)', href: '/docs/decisions/' },
      { label: 'Roadmap', href: '/roadmap/' },
      { label: 'Changelog', href: '/changelog/' },
      { label: 'Contributing', href: '/contributing/' },
      { label: 'Security', href: '/security/' },
      { label: 'Code of conduct', href: '/code-of-conduct/' },
    ],
  },
];

export const HEADER_NAV: readonly NavItem[] = [
  { label: 'Docs', href: '/docs/getting-started/' },
  { label: 'Components', href: '/docs/components/' },
  { label: 'Playground', href: '/playground/' },
  { label: 'Changelog', href: '/changelog/' },
];

/** True when `href` is the current page or (for section links) an ancestor of it. */
export function isCurrent(href: string, pathname: string): boolean {
  return normalize(pathname) === href;
}

export function isInSection(href: string, pathname: string): boolean {
  const path = normalize(pathname);
  if (href === '/docs/getting-started/')
    return path.startsWith('/docs/') && !path.startsWith('/docs/components/');
  return path === href || path.startsWith(href);
}

function normalize(pathname: string): string {
  return pathname.endsWith('/') ? pathname : `${pathname}/`;
}
