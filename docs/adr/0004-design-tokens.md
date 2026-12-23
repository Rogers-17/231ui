# 0004. Design tokens

- Status: Accepted
- Date: 2026-12-18

## Context

Tokens must feed plain CSS today, and later JavaScript and a React Native UI (brief §3). They must support light and dark themes, consumer customization, and verifiable accessibility.

## Options considered

1. **Hand-written CSS variables only.** Simplest, but not portable to native apps and not testable for contrast without parsing CSS.
2. **Style Dictionary.** Capable and widely used, but a large dependency and configuration surface for about 120 tokens.
3. **DTCG-style JSON + small in-repo generator (chosen).**

## Decision

- **Source of truth:** `packages/tokens/src/base.json` (theme-independent) and `theme-light.json` / `theme-dark.json` (semantic colours). The format follows the W3C Design Tokens Community Group draft: `$value`, inherited `$type`, `$description`, and `{path.to.token}` references. Dimensions are authored as CSS strings for simplicity.
- **Two tiers:** primitive palette (`color.blue.700`) and semantic roles (`color.primary`, `color.fg-muted`). Components use **only semantic tokens**, so themes change only semantic tokens.
- **Generator** (`packages/tokens/build/lib.mjs`, about 150 lines) validates names, inheritance, theme parity and references (unknown or circular references fail), then emits:
  - `tokens.css`: custom properties; semantic tokens keep `var()` references to primitives, so overriding `--lr-color-blue-700` cascades into `--lr-color-primary`;
  - `tokens.json` and `index.js` / `index.d.ts`: fully resolved values with typed token names.
- **Accessibility is enforced in CI:** a test computes WCAG 2.2 contrast for every relevant foreground/background pair in both themes. That covers text at 4.5:1 or above (body text 7:1), and control boundaries and focus indicators at 3:1 or above.

### Palette (amended 2026-12-22)

The palette adds `gray` (a true neutral, white to black) and `sky` (the blue accent) for the "Caret" brand proposal. The light theme maps text, borders and `primary` to gray on a white background, with a `sky-600` `accent` and focus ring. The dark theme uses a true-black background with near-white `primary` and a `sky-400` `accent` and `focus`. Status colours (`danger`, `success`, `warning`, `info`) are unchanged. The blue and neutral scales remain in the palette, so a consumer can restore the earlier look by overriding semantic tokens (the docs "Theming" page shows how). Every pair is still checked by the contrast test.

## Consequences

- Adding a semantic colour means adding it to both themes, or the build fails.
- No third-party token tooling to upgrade. If needs grow (multiple brands, platform-specific transforms), migrate to Style Dictionary; the DTCG source format keeps that migration cheap.
