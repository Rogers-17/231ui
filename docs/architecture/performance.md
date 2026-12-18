# Performance budgets

231UI targets users on slow, metered mobile connections. Every distributed file has a gzip budget enforced in CI by `pnpm size` (`scripts/check-size.mjs`, budgets in `scripts/size-budgets.json`).

| File                                                            | Budget (gzip) | Baseline at Milestone 1 |
| --------------------------------------------------------------- | ------------- | ----------------------- |
| `@231ui/css/231ui.min.css` (tokens + all components)            | 6 KB          | 3.1 KB                  |
| `@231ui/css/base.min.css`                                       | 1 KB          | 0.4 KB                  |
| `@231ui/core` browser bundle (includes datasets and provenance) | 5 KB          | 4.3 KB                  |

Rules:

- Raising a budget requires a justification in the pull request description.
- Budgets measure what a no-build user downloads. npm users who tree-shake get less.
- Prefer smaller per-component entry points over raising budgets as components are added.
- No web fonts, icon fonts or images in core packages.
