# @231ui/data

Versioned Liberian reference datasets, each with provenance (sources, retrieval dates, verification status, license and known gaps). **Experimental, unreleased.**

| Dataset               | Export                                     | JSON                                    | Version    | Status             |
| --------------------- | ------------------------------------------ | --------------------------------------- | ---------- | ------------------ |
| Numbering plan (+231) | `numberBlocks`, `phoneNumberingProvenance` | `@231ui/data/json/phone-numbering.json` | 2025.05.22 | verified-primary   |
| Counties              | `counties`, `countiesProvenance`           | `@231ui/data/json/counties.json`        | 2026.12.18 | verified-secondary |
| Currencies            | `currencies`, `currenciesProvenance`       | `@231ui/data/json/currencies.json`      | 2026.12.18 | verified-secondary |

Most applications should use [`@231ui/core`](../core), which wraps this data in validation and formatting functions. Use this package directly when you need the raw lists. The JSON files serve non-JavaScript backends (PHP, Python, Go, …).

Read each dataset's `knownGaps` before relying on it. Sourcing and update policy: [docs/data/sourcing-plan.md](../../docs/data/sourcing-plan.md) and [ADR-0006](../../docs/adr/0006-datasets-and-validation.md). Report corrections with the **Data correction** issue template.
