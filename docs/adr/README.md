# Architecture decision records

Each record captures one significant decision: its context, the options considered, what was decided and the consequences. Records are immutable once accepted. To change a decision, add a new record that supersedes the old one.

| #                                                     | Decision                                                                                                | Status                           |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------- |
| [0001](0001-web-components-light-dom.md)              | Native custom elements in light DOM, enhancing native controls (not Lit, not shadow DOM)                | Accepted                         |
| [0002](0002-repository-tooling.md)                    | pnpm workspaces, tsc, esbuild, lightningcss, Vitest; defer Turborepo, Storybook and docs site           | Accepted (amended by 0010, 0013) |
| [0003](0003-css-architecture-and-browser-baseline.md) | `lr-` namespace, flat class selectors, opt-in dark mode, browser baseline                               | Accepted                         |
| [0004](0004-design-tokens.md)                         | DTCG-style JSON tokens with an in-repo generator and contrast tests                                     | Accepted                         |
| [0005](0005-money-representation.md)                  | Money as bigint minor units; decimal strings at boundaries; no implicit FX                              | Accepted                         |
| [0006](0006-datasets-and-validation.md)               | Dataset provenance, strict phone validation and data versioning                                         | Accepted                         |
| [0007](0007-esm-only.md)                              | ESM-only packages targeting ES2020                                                                      | Accepted (amended by 0009)       |
| [0008](0008-form-value-contract.md)                   | Web components submit raw values; opt-in formatting and normalized hidden fields                        | Accepted                         |
| [0009](0009-pre-release-distribution.md)              | Pre-release distribution: lockstep versions, versioned artifact folders, mandatory `@231ui/*` overrides | Accepted                         |
| [0010](0010-documentation-site.md)                    | Static Astro documentation site built with 231UI, strict CSP, Pagefind search, sandboxed playground     | Accepted                         |
| [0011](0011-interactive-components.md)                | Interactive components: native elements first, readable no-JS fallbacks, one bundle                     | Accepted                         |
| [0013](0013-cli-and-registry.md)                      | CLI and source registry: copy-in, offline, path-safe, never overwrites changes                          | Accepted (amended by 0014)       |
| [0014](0014-cli-diff-and-update.md)                   | CLI diff and update: per-component versions, file states, upgrade notes, no merging                     | Accepted                         |

## Template

```markdown
# NNNN. Title

- Status: Proposed | Accepted | Superseded by NNNN
- Date: YYYY-MM-DD

## Context

## Options considered

## Decision

## Consequences
```
