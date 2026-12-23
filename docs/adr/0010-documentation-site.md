# 0010. Static documentation site with Astro, built with 231UI itself

- Status: Accepted (hosting amended 2026-12-21)
- Date: 2026-12-19
- Amended: 2026-12-21. Hosting moved from Cloudflare Pages to Vercel, deployed through Vercel's Git integration, at the project owner's request; response headers moved from `public/_headers` to `apps/docs/vercel.json`.
- Amended: 2026-12-22. The site (not the library) uses the Geist and Geist Mono web fonts, self-hosted, for the "Caret" brand proposal; page budgets now count fonts and rise to 90 KB (landing) and 100 KB (other pages). The site opens in the dark theme, and the landing page has a live decoder built on `@231ui/core` (see "Landing decoder"). The header is sticky; below 1024 px it collapses to a hamburger menu (a native `<details>`, so it works without JavaScript) that also holds the theme select.
- Amends: [0002](0002-repository-tooling.md) (the deferred docs site is now adopted)

## Context

ADR-0002 deferred a docs site until there were components worth documenting interactively, and asked for "the option with the least client JavaScript". Milestone 2 shipped three custom elements and the CSS components, and a client project now needs to use them. Developers need a public reference: installation, framework guides, live examples, API reference, tokens and theming, the changelog and the decisions.

The site has to follow the same rules as the library it documents:

- low bandwidth: small pages, no framework runtime, and no web fonts in the library (the site itself loads two self-hosted fonts; see "Fonts" below);
- accessible (WCAG 2.2 AA) and usable at 320 px, with and without JavaScript;
- framework independent: it must not require React or Tailwind CSS, and must show 231UI working without them;
- private: no analytics, no third-party requests;
- safe to host as static files on any CDN.

## Options considered

| Option                                 | Verdict                                                                                                                                                         |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Next.js (as the product brief planned) | Rejected: ships a React runtime on every page; the site would contradict the "no React required" message.                                                       |
| Astro Starlight                        | Rejected: its own component and style system would hide 231UI's; its client scripts and inline styles conflict with a strict CSP.                               |
| Eleventy                               | Viable, but MDX, content collections, type-checked pages and build-time syntax highlighting would all be hand-assembled.                                        |
| Storybook                              | Rejected: a component workbench, not a documentation site; heavy client JavaScript. ADR-0002's trigger (HTML examples no longer adequate) has not been met.     |
| **Astro 7, static output, no islands** | **Chosen**: zero JavaScript by default, MDX and typed content collections, pages rendered at build time, and plain `<script>` modules for the little JS needed. |

## Decision

### Shape

- `apps/docs` is a private workspace app (`@231ui-apps/docs`). It is never published.
- Astro 7 with `output: 'static'`, `trailingSlash: 'always'` and directory output. No UI framework integration and no client islands.
- The site is styled with `@231ui/css` and its own `site-*` classes, which use semantic tokens only and follow the CSS rules of ADR-0003. Interactive examples use `@231ui/web` from the workspace.
- Guides and component pages are MDX in `src/content/docs/`. Repository Markdown (changelog, contributing, roadmap, ADRs, conventions, sourcing plan) is rendered from its source files, so it is never copied or out of date.
- Example markup lives in `src/examples/` as plain `.html` and `.tsx` files. The same file is rendered as the live preview and shown as the copyable code; a test checks they are identical.
- Values shown as results in the API reference (`// → …`) are computed at build time by calling `@231ui/core`, so they cannot drift from the code.
- `pnpm build` builds the site after the packages (pnpm's topological order).

### Markdown processing

Astro 7's default Markdown processor (Sätteri) does not run rehype plugins. The site's three transforms (repository link rewriting, code blocks, accessible table wrappers) are written as Sätteri HAST plugins in `src/lib/markdown-plugins.mjs`.

### Strict Content Security Policy

The site ships a strict CSP in `apps/docs/vercel.json`: `script-src 'self' 'wasm-unsafe-eval'; style-src 'self'`, with no `'unsafe-inline'`. To keep it:

- No inline `<script>` or `<style>`, and no `style` attributes. Stylesheets are never inlined (`build.inlineStylesheets: 'never'`, `assetsInlineLimit: 0`).
- Syntax highlighting uses Shiki at build time with a CSS-variables theme, mapped to `tok-*` classes instead of inline colours. Token colours are tested for 4.5:1 contrast in both themes.
- The early theme script is a static file (`/theme.js`), not inline.
- Colour swatches are SVG `fill` attributes, not styles.

`'wasm-unsafe-eval'` is required by Pagefind only. It does not allow `eval()` of JavaScript.

### Search

Pagefind indexes the built HTML after the build. The index is static and loaded on demand from the search page. No external search service is used and queries never leave the browser.

### Playground

The playground renders author HTML in an `<iframe sandbox="allow-scripts allow-forms">` with no `allow-same-origin`, so the frame has an opaque origin and cannot read the site's storage or cookies. It inherits the page CSP, so scripts typed into it do not run. Only the site-hosted, versioned 231UI bundle (`/assets/231ui/<version>/`) and a small preview helper load. State is shared through the URL fragment, which is never sent to a server.

### Budgets and checks

- Page weight (gzip of HTML, linked CSS and scripts, plus the `.woff2` fonts the stylesheets reference; excluding the search index): landing page ≤ 90 KB, every other page ≤ 100 KB. Before fonts were added the limits were 35 KB and 50 KB; the fonts add about 52 KB and are cached after the first visit. `pnpm --filter @231ui-apps/docs check:weight` enforces it, and each page's footer shows its measured weight.
- `pnpm test` includes content tests: every public export is documented, every component has a page with its status, navigation links resolve, examples are faithful, phone numbers are illustrative, and the site CSS follows ADR-0003.
- `pnpm test:docs` runs Playwright and axe-core on every page in both themes, in Chromium, Firefox, WebKit, mobile and with JavaScript disabled. It also checks the built HTML for inline scripts and styles, one `h1` per page, canonical URLs and broken internal links.

### Fonts

The site is set in Geist and Geist Mono (SIL Open Font License 1.1, by Vercel), self-hosted from `apps/docs/public/fonts/` as Latin-subset variable `.woff2` files with `font-display: swap` and metric-matched local fallbacks, so text shows at once and barely shifts when the font arrives. No font is requested from a third party, and the CSP stays `font-src 'self'`. The library packages still ship no fonts: `@231ui/css` uses the system font stack, and the site overrides `--lr-font-family-sans` and `--lr-font-family-mono` for itself only.

### Landing decoder

The landing page's demo (`src/components/Decoder.astro`, `src/scripts/decoder.ts`) reads a phone number, an amount or a county with `@231ui/core` and labels each part. It is rendered at build time in its finished state, so it reads correctly without JavaScript. The script only draws what core returns: no validation logic lives in the site, the LTA allocation holder is never shown, and nothing typed is stored or sent. Its status line is a polite live region that updates once typing pauses; the digit slots and brackets are decorative. It shows its finished sample on load and changes only when someone types: an earlier intro that cleared and retyped the sample made the hero redraw for about two seconds after load, which read as slow loading.

### Search dialog and theme icons

- Search is a native modal `<dialog>` on every page (`SearchDialog.astro`), opened by the header search button, "/" and Ctrl/Cmd+K. It and the `/search/` page share `SearchPanel.astro` and `src/scripts/search-ui.ts`. Pagefind loads when the dialog first opens, or when the search button is hovered or focused. The search button is a link to `/search/`, so search still works without JavaScript or `<dialog>` support. The field's label is visually hidden: the dialog's purpose, the search icon and the placeholder make it clear, and the dialog is named "Search the documentation".
- Code blocks and live example previews carry `data-pagefind-ignore`, so results show prose excerpts.
- The theme control is three icon radios (Dark, Light, System) in a fieldset named "Theme" (`ThemeSwitch.astro`): in the header from 1024 px, with text labels in the menu below that.

### Performance

- No `backdrop-filter` on the sticky header: it was the largest rendering cost on docs pages.
- Astro prefetch (`prefetchAll`, hover strategy): pages load in the background on hover or focus. HTML is served with `Cache-Control: public, max-age=60`: browsers reuse a prefetched page only when it is fresh (measured: `max-age=0`, with or without `stale-while-revalidate`, refetches on click). The cost is that a visitor may see a page up to 60 seconds old just after a deploy.
- Same-site navigations cross-fade with CSS cross-document view transitions, only when reduced motion is off.
- Fonts are cached for a year (`immutable`). **Rename a font file when replacing it.**

### Tests

The axe spec runs with a 90-second timeout per test and reduced motion: one scan takes several seconds per page, and example pages are scanned twice.

### Hosting

The output in `apps/docs/dist` is plain static files. Vercel is the host, at `https://231ui.mohammednrogers.online` (amended 2026-12-21; Cloudflare Pages was the original choice).

- Vercel's Git integration builds the site from the GitHub repository. The Vercel project's Root Directory is `apps/docs`.
- `apps/docs/vercel.json` holds the deployment settings and the response headers:
  - the "Other" framework preset;
  - install with `pnpm install --frozen-lockfile` at the repository root;
  - build the docs and the workspace packages they depend on (`pnpm --filter "@231ui-apps/docs..." run build`), then the page-weight check, so a page over budget fails the deploy;
  - output `dist`;
  - `trailingSlash: true`, to match Astro's `trailingSlash: 'always'`.
    The file sits beside the app, not in `public/`, so it is never part of the served output.
- Pushes to `main` deploy to production. Other branches and pull requests get preview deployments. The project owner chose this over a manually approved workflow (2026-12-21), so what reaches `main` is what goes live. Vercel does not run the test suite before deploying; CI on GitHub does.
- `DOCS_SITE_URL` is set in Vercel for **Production only**, so preview deployments stay `noindex`.
- `scripts/serve.mjs` takes the same `vercel.json` as an argument and applies its `headers` rules locally, so tests run under the production headers. It supports only exact paths and `/prefix/(.*)` sources and fails on anything else, so local and production headers cannot silently differ.
- No Vercel analytics, toolbar or other injected script is enabled (the CSP and the no-telemetry rule forbid them).

Until `DOCS_SITE_URL` is set for a real domain, every page is `noindex` and `robots.txt` disallows crawling.

## Consequences

- The site proves the library's claims: it is built from `@231ui/css` and `@231ui/web` without React or Tailwind, and stays within its page budget.
- Adding a component now includes a docs page and examples (CONTRIBUTING, definition of done). The content tests fail if a public export or CSS component has no page.
- The docs app needs Node ≥ 22.23.4 (ADR-0009 already raised the development floor). It adds dev-only dependencies (Astro, MDX, Shiki, Pagefind) that do not affect any published package.
- Layout patterns built for the site (header, sidebar, table of contents, code block, cards) are `site-*` classes, not public API. They are candidates for Milestone 5 components once their markup has settled.
- A strict CSP rules out third-party embeds, analytics and inline styles. Any future need for them requires a new ADR.
