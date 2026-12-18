# 0001. Native custom elements in light DOM, enhancing native controls

- Status: Accepted
- Date: 2026-12-18

## Context

231UI's interactive components (PhoneInput, CountySelect, CurrencyInput, …) must:

- work in plain HTML pages without a build step, and in React, Vue and server-rendered PHP sites;
- participate in native `<form>` submission, reset, validation and browser autofill;
- be accessible: labels, descriptions and error messages correctly associated with the control;
- stay small on slow, expensive mobile data;
- degrade to something usable when JavaScript fails, is slow, or is unavailable (proxy browsers, old WebViews).

The brief asks us to compare **Lit** with **native custom elements**, covering form participation, SSR, styling, bundle size and accessibility. A second, more consequential question sits underneath: **shadow DOM or light DOM**.

## Options considered

### A. Lit + shadow DOM + `ElementInternals` (form-associated custom element)

The element renders its own `<input>` inside a shadow root and reports its value to the form through `ElementInternals`.

### B. Native custom elements + shadow DOM + `ElementInternals`

Same as A without the Lit runtime: more boilerplate, smaller download.

### C. Native custom elements in light DOM, enhancing native controls (chosen)

The server or the author writes ordinary HTML. The custom element wraps it and adds behaviour when JavaScript runs:

```html
<lr-phone-input>
  <label for="phone">Phone number</label>
  <input id="phone" name="phone" type="tel" autocomplete="tel" />
</lr-phone-input>
```

A convenience "render" mode, where the element generates this markup when it is empty, can be offered for JS-only apps, but enhance mode is the documented default.

### Comparison

| Concern                           | A. Lit + shadow DOM                                                                                                                                                     | B. Native + shadow DOM       | **C. Native + light DOM**                                                          |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------- |
| Form submission, reset, autofill  | Via `ElementInternals` (`formAssociated`). Autofill and password managers are inconsistent with shadow-hosted inputs.                                                   | Same as A                    | **Native.** The real `<input>` is in the form. Works without JS.                   |
| Constraint validation             | `internals.setValidity()`; must mirror the inner input                                                                                                                  | Same as A                    | **Native** `setCustomValidity()` on the real control                               |
| `<label for>`, `aria-describedby` | Cannot point across the shadow boundary (cross-root ARIA proposals are not available across the browser baseline). Workarounds duplicate labels inside the shadow root. | Same as A                    | **Native.** IDs live in one document tree.                                         |
| Works without JavaScript          | No: an empty, unknown element                                                                                                                                           | No                           | **Yes:** a plain, styled form control                                              |
| SSR / server-rendered sites       | Needs declarative shadow DOM plus a hydration step (`@lit-labs/ssr` is experimental)                                                                                    | Needs declarative shadow DOM | **Plain HTML.** Any server (PHP, Rails, Next.js) renders it today.                 |
| Styling                           | Only through CSS custom properties and `::part()`. Host-site CSS cannot reach inside.                                                                                   | Same as A                    | **Ordinary CSS.** `231ui.css` classes apply; consumers override with one selector. |
| Runtime bundle cost               | Lit runtime (roughly 5 KB min+gzip) plus components                                                                                                                     | Components only              | Components only                                                                    |
| Browser support floor             | `ElementInternals` form association: Safari 16.4+ (2023)                                                                                                                | Same as A                    | Custom elements v1: Safari 10.1+, Chrome 54+, Firefox 63+                          |
| Style encapsulation               | Strong                                                                                                                                                                  | Strong                       | None. Mitigated by the `lr-` class namespace.                                      |
| Authoring ergonomics              | Best: reactive properties, templates                                                                                                                                    | Most boilerplate             | Moderate. A small internal base class covers the boilerplate.                      |

## Decision

Use **native custom elements without shadow DOM** that **enhance native form controls** (option C).

- No Lit dependency. If component boilerplate becomes costly, add a small internal base class (attribute reflection, upgrade timing, disconnect cleanup) rather than a framework.
- Form value, validation, labels and descriptions are those of the inner native control.
- Shadow DOM is not used for form controls. A future display-only component that genuinely needs style isolation may propose it in a new ADR.
- `ElementInternals` is not needed in enhance mode. If a component must submit a derived value, such as a normalized E.164 number, it manages a hidden `<input>` in light DOM, which works in every browser.

## Consequences

- **Positive:** no-JS and SSR support come at no extra cost. React 19 and Vue render the same markup. Accessibility relies on native semantics. No runtime dependency. Styling is ordinary CSS.
- **Negative:** no style encapsulation, so a host site's global `input { … }` rules will affect 231UI controls (mitigated by flat `lr-` class selectors that win over element selectors). Authors write slightly more markup in enhance mode.
- **Follow-up (Milestone 2):** define the upgrade contract (what the element does if the expected child is missing), the hidden-field naming scheme, and test with React 19, Vue 3, and plain server-rendered HTML in Chromium, Firefox and WebKit.
