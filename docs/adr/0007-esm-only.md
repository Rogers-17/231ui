# 0007. ESM-only packages targeting ES2020

- Status: Accepted (development Node floor amended by 0009)
- Date: 2026-12-18

## Context

Packages are consumed by browsers through `<script type="module">`, by bundlers, and by Node.js backends. Dual ESM + CommonJS publishing doubles build output and invites the "dual package hazard" (two copies of module state).

## Decision

- Publish **ES modules only**, with explicit `exports` maps and `"sideEffects": false` (CSS files excepted) for tree-shaking.
- Compile to **ES2020**, which matches the browser baseline (ADR-0003) and is needed for `bigint`.
- Node.js: supported on maintained LTS lines. CommonJS consumers on Node ≥ 20.19 / ≥ 22.12 can `require()` these ESM packages natively.
- Repository development requires Node ≥ 22.12 (Node 20 reached end-of-life in April 2026). **Amended by [ADR-0009](0009-pre-release-distribution.md):** now Node ≥ 22.23.4, for contributors only.
- Browser users without a bundler use the self-contained `dist/browser/*.min.js` files, which have no bare imports to resolve.

## Consequences

- Very old toolchains that only understand CommonJS are unsupported. Given the Node versions above, this affects only unmaintained environments.
