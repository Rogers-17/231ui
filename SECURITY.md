# Security policy

## Supported versions

231UI has not been released. Once published, the latest minor version receives security fixes.

## Reporting a vulnerability

**Please do not open a public issue for security problems.**

> **To be configured before public launch:** enable GitHub private vulnerability reporting on the repository and/or publish a dedicated security contact address here. Until then, contact the project owner privately.

Include a description, affected package and version, reproduction steps and impact. We aim to acknowledge reports within 5 working days and to agree a disclosure timeline with the reporter.

## Scope

Examples of issues we treat as security vulnerabilities:

- Cross-site scripting or HTML injection through component inputs or attributes
- Validation bypasses in `@231ui/core` that accept clearly invalid input (e.g. non-Liberian numbers accepted as Liberian)
- Path traversal, arbitrary file writes or script execution in the future CLI or registry
- Leakage of user-entered data (phone numbers, addresses, amounts) to any third party

## Security and privacy principles

- **No telemetry.** 231UI never sends data anywhere.
- **No secrets in UI.** Payment components never ask for PINs, OTPs or passwords. Payment verification belongs on the integrating application's server.
- **Client validation is a convenience.** Servers must re-validate all input; `@231ui/core` runs in Node.js for this purpose.
- **Supply chain.** Lockfile committed, `pnpm install --frozen-lockfile` in CI, Dependabot updates, minimal dependencies. Releases will use npm trusted publishing with provenance.
