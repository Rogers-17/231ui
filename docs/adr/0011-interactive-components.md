# 0011. Interactive components: native elements first, readable fallbacks, one bundle

- Status: Accepted
- Date: 2026-12-23

## Context

Milestone 5 adds four components that need JavaScript: Dialog, Dropdown, Tabs and Toast. The rules from ADR-0001 still apply: light DOM, enhance markup the author wrote, never throw during upgrade, work in Node.js imports. Two questions are new:

1. What happens without JavaScript, and in browsers below the baseline (ADR-0003: Chrome 80, Firefox 78, Safari 14)? `<dialog>` and `showModal()` arrived in Firefox 98 and Safari 15.4, so part of the supported range has no native modal.
2. Do the browser bundles keep registering every element, or split? ADR-0001 set a 10 KB gzip budget for the bundle.

## Options considered

| Question              | Option                                                     | Verdict                                                                                              |
| --------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Dialog below baseline | Polyfill (focus trap, inert background, Escape)            | Rejected: larger than the rest of the bundle, and a second, less-tested code path.                   |
|                       | **Open `<dialog>` shown inline; openers stay hidden**      | **Chosen**: the content stays reachable everywhere; modality is an enhancement.                      |
| Dropdown pattern      | ARIA `menu` / `menuitem` with roving focus                 | Rejected: meant for application menus; it changes how screen readers navigate and is often misused.  |
|                       | **Disclosure on `<details>`**                              | **Chosen**: works without JavaScript and below the baseline; JavaScript only adds closing behaviour. |
| Tabs without JS       | Render all tabs, hide panels with CSS                      | Rejected: hidden content without a way to reach it.                                                  |
|                       | **Stacked sections with headings; tabs built on upgrade**  | **Chosen**: the no-JavaScript page is a normal document.                                             |
| Toast API             | Global `window.LR231.toast()` in the classic bundle        | Rejected: the classic bundle adds no globals (ADR-0001).                                             |
|                       | **`show()` method on `<lr-toast-region>`, plus `toast()`** | **Chosen**: works from any script; `toast()` for module users.                                       |
| Bundles               | Split into forms and UI bundles now                        | Deferred: not needed while the all-in bundle fits its budget.                                        |
|                       | **Keep one all-in bundle, add per-element entry points**   | **Chosen**: 8.5 KB gzip with all seven elements. Split if it passes 10 KB.                           |

## Decision

### Shared base

`LrInteractiveElement` (internal, exported from `@231ui/web/classes` for subclassing) runs `setup()` once the element's children are parsed, waits for `DOMContentLoaded` when the script runs in `<head>`, removes its listeners on disconnect, undoes its markup changes in `teardown()`, and warns once in the console when the expected markup is missing. Form elements keep `LrFormElement`. Events are `lr-` prefixed and bubble.

### `<lr-dialog>`

- Markup: `<lr-dialog><dialog class="lr-dialog" id="…" open>…</dialog></lr-dialog>`, with openers `<button data-lr-dialog-open="<id>" hidden>` anywhere in the page.
- Without JavaScript, or without `showModal()`: the dialog stays open as a section of the page; openers stay hidden. Content must make sense inline, and actions inside it should be real links or form submissions.
- Enhanced: the dialog is closed and marked `data-lr-modal`; openers are shown; a click opens it with `showModal()` (native focus handling, inert background, Escape). Focus returns to the opener on close. `[data-lr-dialog-close]` buttons close it with their `value` as `returnValue`. `light-dismiss` closes on a backdrop click. Events: `lr-open`, `lr-close` (`detail.returnValue`). Methods: `show()`, `close(returnValue)`.
- The backdrop uses `var(--lr-color-bg, Canvas)`: before Chrome 122, `::backdrop` did not inherit custom properties, and `Canvas` is the page colour of the current colour scheme.

### `<lr-dropdown>`

- Markup: `<details class="lr-dropdown">` with a `<summary>` and a list of links or buttons. It is a disclosure, not an ARIA menu; `aria-expanded` comes from `<details>`.
- Enhanced: Escape closes and returns focus to the summary; clicks outside, focus leaving, choosing an item, or opening another dropdown close it. Event: `lr-toggle` (`detail.open`). Property: `open`.

### `<lr-tabs>`

- Markup: direct children `.lr-tabs__panel`, each with a heading (`.lr-tabs__heading`, or its first `h2`–`h6`). Without JavaScript these are stacked sections.
- Enhanced: a `role="tablist"` of buttons is built from the headings (named by the `label` attribute). The headings are visually hidden, not removed. ARIA tabs pattern with automatic activation: arrow keys (mirrored in right-to-left text), Home, End; one tab stop; panels are focusable. A panel id in the URL fragment is selected first. `selected` (index) reflects to the attribute. Event: `lr-change` (`detail.index`, `detail.id`).

### `<lr-toast-region>` and `toast()`

- One empty `<lr-toast-region>` per page. `region.show(message, { variant, timeout })`, `toast(message, options)` (which adds a region if the page has none), or a declarative trigger: `<button data-lr-toast="Saved." data-lr-toast-variant="success" data-lr-toast-timeout="0">`, handled by the page's first region, like the dialog openers.
- Messages are set with `textContent` only. Announcements go through two visually hidden live regions created on upgrade, `role="status"` (polite) and `role="alert"` (for `danger`); the visible stack is not a live region, so the close button is not announced.
- Default timeout 6 s, paused while the toast is hovered or focused; `timeout: 0` keeps it until closed. Every toast has a close button (label overridable: `messages.CLOSE` or `data-msg-close`). Toasts never move focus.
- Without JavaScript nothing is shown. Server-rendered messages use the CSS Alert.

### Bundles and entry points

- `@231ui/web` and both browser bundles register all seven elements. New entry points: `@231ui/web/dialog`, `/dropdown`, `/tabs`, `/toast`.
- Budget stays 10 KB gzip per bundle. If it is exceeded, split into `231ui-forms.min.js` (the three form elements) and `231ui-ui.min.js` (the interactive elements), each with its own budget, in a new ADR.

## Consequences

- Every interactive component has a readable no-JavaScript and below-baseline page, tested in the no-JS Playwright project.
- In Firefox 78–97 and Safari 14–15.3, dialogs are not modal. This is documented on the component page.
- Authors write a little more markup (hidden openers, headings in tab panels) in exchange for pages that work before and without the script.
- `toast()` needs the element defined; importing only `@231ui/web/classes` without defining makes it a no-op rather than an error.
