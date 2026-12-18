# @231ui/tokens

231UI design tokens: colours, typography, spacing, radius, sizes, motion and elevation, with light and dark themes. **Experimental, unreleased.**

| Output                      | Use                                                                                                |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| `@231ui/tokens/tokens.css`  | CSS custom properties (`--lr-color-primary`, `--lr-space-4`, …). Already included in `@231ui/css`. |
| `@231ui/tokens/tokens.json` | Resolved values for other platforms and tools                                                      |
| `@231ui/tokens` (JS)        | `base`, `light`, `dark` objects and `cssVar(name)`, with typed token names                         |

## Themes

Light is the default. Opt in to other themes with an attribute on `<html>` or on any subtree:

```html
<html data-lr-theme="auto">
  <!-- follows the operating system -->
  <section data-lr-theme="dark"><!-- always dark --></section>
</html>
```

## Customizing

Override semantic tokens after loading 231UI:

```css
:root {
  --lr-color-primary: #0b5d3b;
  --lr-radius-md: 2px;
}
```

Overriding a palette token (e.g. `--lr-color-blue-700`) also updates every semantic token that references it. Check contrast when changing colours; the source palette is tested for WCAG 2.2 AA in both themes.

## Editing tokens

Sources are DTCG-style JSON in `src/` (`base.json`, `theme-light.json`, `theme-dark.json`). Run `pnpm build` to regenerate `dist/`. See [ADR-0004](../../docs/adr/0004-design-tokens.md).
