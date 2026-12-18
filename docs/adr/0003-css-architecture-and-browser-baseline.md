# 0003. CSS architecture and browser baseline

- Status: Accepted
- Date: 2026-12-18

## Context

`231ui.css` must work when dropped into any existing site, including sites with their own global styles, without a build step. Many target users run low-cost Android phones with older WebViews, or proxy browsers that strip JavaScript and some CSS. The brief asks us to avoid global CSS collisions and to document class prefixes.

## Decisions

### 1. One namespace: `lr-`

`lr` is Liberia's ISO 3166-1 alpha-2 code. It is used for:

- CSS classes: `.lr-input`, `.lr-button--secondary`, `.lr-input-group__addon`
- custom properties: `--lr-color-primary`, `--lr-space-4`
- custom elements: `<lr-phone-input>` (the hyphen is required by the HTML spec anyway)
- custom events: `lr-change` (Milestone 2)
- theme attribute: `data-lr-theme`

`231-` cannot be used: CSS class names cannot begin with a digit without escaping. The generic `ui-` prefix in the brief's example collides with other libraries.

Class naming follows BEM: `block`, `block__element`, `block--modifier`.

### 2. Flat, single-class selectors; no cascade layers

Component rules use one class, plus state pseudo-classes or attributes where needed (`.lr-input:focus`, `.lr-input[aria-invalid='true']`). Consumers override any rule with one class of their own, loaded after 231UI.

`@layer`, `:where()`, `:is()`, `:has()` and native nesting are **not used** in distributed CSS. A browser that does not understand `@layer` drops the entire layer block, which would leave pages unstyled on exactly the devices we most need to support. A test enforces this rule.

### 3. Component CSS never styles bare elements

Only `base.css`, which is optional and opt-in, touches `body`, `a` and similar elements. A test verifies that every selector in component files contains an `lr-` class.

### 4. Dark mode is opt-in

| Markup                  | Result                               |
| ----------------------- | ------------------------------------ |
| no attribute            | light (safe default for drop-in use) |
| `data-lr-theme="light"` | light                                |
| `data-lr-theme="dark"`  | dark                                 |
| `data-lr-theme="auto"`  | follows `prefers-color-scheme`       |

The attribute works on `<html>` or on any subtree. Automatic dark mode would otherwise change label colours on host sites that are themselves light-only.

### 5. Browser baseline

**Fully supported:** Chrome/Edge 80+, Firefox 78+, Safari/iOS Safari 14+, Samsung Internet 13+ (early 2020 to 2021 engines; ES2020, custom properties, custom elements v1, `BigInt`).

**Below baseline**, including Opera Mini extreme mode, Internet Explorer and very old WebViews: pages must remain **usable**. Native controls still render and submit, though styling and JavaScript enhancements may be missing. This is guaranteed structurally by ADR-0001 (enhance real controls) and by avoiding CSS that drops whole rule blocks.

lightningcss lowers syntax to this baseline at build time.

### 6. Accessibility defaults baked into CSS

- Controls are at least 44 px tall and use 16 px text (no iOS focus zoom).
- Focus is shown with a 3 px outline in a colour that meets 3:1 against its surroundings. Buttons hide it only for pointer focus, via `:focus:not(:focus-visible)`, which older browsers ignore safely.
- Invalid state uses border, inner shadow **and** an error message, never colour alone.
- `prefers-reduced-motion` and `forced-colors` are respected.
- Right-to-left mirroring for asymmetric components (`[dir='rtl']`).

## Consequences

- Specificity is predictable and low, so overriding is trivial.
- No style encapsulation (see ADR-0001), so host sites with aggressive element selectors can affect controls. Single-class selectors beat element selectors, which mitigates this.
- Some modern CSS conveniences are unavailable to contributors. Revisit the baseline yearly.
