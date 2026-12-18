# @231ui/css

The 231UI standalone stylesheet: accessible, mobile-first styles for semantic HTML forms. **No JavaScript, framework or build step.** Experimental, unreleased.

```html
<link rel="stylesheet" href="231ui.min.css" />
<!-- optional page-level base styles (body font/colour, box-sizing, links): -->
<link rel="stylesheet" href="base.min.css" />
```

| File                          | Contents                                                | Size (gzip) |
| ----------------------------- | ------------------------------------------------------- | ----------- |
| `231ui.css` / `231ui.min.css` | Tokens + all components                                 | ~3.1 KB     |
| `base.css` / `base.min.css`   | Optional page base. Only use it if 231UI owns the page. | ~0.4 KB     |
| `tokens.css`                  | Tokens only                                             |             |
| `components/<name>.css`       | One component (load `tokens.css` first)                 |             |

## Components

| Class                                                                         | Element                  | Notes                                                      |
| ----------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------- |
| `lr-field`                                                                    | `<div>`                  | Stacks label, hint, control and error                      |
| `lr-label`, `lr-label__optional`                                              | `<label>`, `<span>`      |                                                            |
| `lr-hint`, `lr-error`                                                         | `<p>`                    | Link with `aria-describedby`; `lr-error` respects `hidden` |
| `lr-fieldset`, `lr-legend`                                                    | `<fieldset>`, `<legend>` |                                                            |
| `lr-input` (`--numeric`, `--sm`, `--lg`)                                      | `<input>`                | Invalid: `aria-invalid="true"`                             |
| `lr-textarea`                                                                 | `<textarea>`             |                                                            |
| `lr-select`                                                                   | `<select>`               | Falls back to the native control in forced-colours mode    |
| `lr-button` (`--secondary`, `--ghost`, `--danger`, `--sm`, `--lg`, `--block`) | `<button>`, `<a>`        |                                                            |
| `lr-input-group`, `lr-input-group__addon`                                     | `<div>`, `<span>`        | Children must be the joined controls only                  |
| `lr-visually-hidden`                                                          | any                      | Screen-reader-only text                                    |

Full working page: [examples/html/index.html](../../examples/html/index.html).

## Design rules

- Single-class selectors with the `lr-` prefix: easy to override, no collisions, nothing global.
- No `@layer`, `:where()` or nesting, so older browsers never drop whole blocks ([ADR-0003](../../docs/adr/0003-css-architecture-and-browser-baseline.md)).
- Light theme by default; dark is opt-in with `data-lr-theme`.
- 44 px controls, 16 px input text, visible focus, reduced-motion and forced-colours support.
