# Performance budgets

231UI targets users on slow, metered mobile connections. Every distributed file has a gzip budget enforced in CI by `pnpm size` (`scripts/check-size.mjs`, budgets in `scripts/size-budgets.json`).

| File                                                              | Budget (gzip) | Baseline at Milestone 1                     |
| ----------------------------------------------------------------- | ------------- | ------------------------------------------- |
| `@231ui/css/231ui.min.css` (tokens + all components)              | 6 KB          | 3.1 KB; 5.9 KB at Milestone 5               |
| `@231ui/css/base.min.css`                                         | 1 KB          | 0.4 KB                                      |
| `@231ui/core` browser bundle (includes datasets and provenance)   | 5 KB          | 4.3 KB                                      |
| `@231ui/web` ES module bundle `231ui.min.js` (includes core)      | 10 KB         | 5.9 KB (Milestone 2); 8.5 KB at Milestone 5 |
| `@231ui/web` classic bundle `231ui.global.min.js` (includes core) | 10 KB         | 5.8 KB (Milestone 2); 8.3 KB at Milestone 5 |

Rules:

- Raising a budget requires a justification in the pull request description.
- Budgets measure what a no-build user downloads. npm users who tree-shake get less.
- Prefer smaller per-component entry points over raising budgets as components are added.
- No web fonts, icon fonts or images in core packages. (The documentation site loads two self-hosted fonts for itself; its page budgets are in ADR-0010.)
- The web bundles include `@231ui/core` and the datasets, so a page needs only one script. npm users importing one element (`@231ui/web/phone-input`) get less.
- After Milestone 5 (14 general components, 2026-12-23), the full stylesheet has about 0.2 KB of headroom. Each component is also built on its own in `dist/components/`, for pages that need fewer. Milestone 6 will need a budget review: either a raise with a stated reason, or a split into a forms stylesheet and a components stylesheet (ADR-0011 sets the same rule for the scripts).
