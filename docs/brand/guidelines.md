# 231UI brand guidelines (proposal)

> **Status: REJECTED by the project owner on 2026-12-21** (too bland, no clear identity). Kept for reference until a new brand direction is approved. Do not use it for a public launch, and do not register or print any assets from it.

## 1. Name and positioning

- **Name:** 231UI, written with uppercase `UI` and no space. In code and package names it is lowercase: `231ui`, `@231ui/core`.
- **Meaning:** `+231` is Liberia's international calling code, so the name is instantly recognizable to Liberians without using national symbols.
- **Tagline:** _Built for Liberia. Designed for everyone._
- **One-line description:** An open-source design system and toolkit for building fast, accessible Liberian web apps.
- **Do not claim** to be "Liberia's first UI library" or imply government endorsement; neither is verified.

## 2. Voice

| We are                        | So we write                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Plain-spoken**              | Short sentences, everyday words. Many readers use English as a second language or read on small screens.     |
| **Honest**                    | Say what is verified and what is not. Mark experimental and planned features. Never overstate data accuracy. |
| **Respectful of constraints** | Assume slow, expensive data and older phones are normal, not edge cases.                                     |
| **Local, not parochial**      | Use Liberian examples (counties, L$, +231) while keeping the system useful elsewhere.                        |

UI copy guidelines:

- Errors say what to do: "Enter a 9-digit Liberian number", not "Invalid input".
- Use sentence case for labels and buttons ("Register", "Phone number").
- Show money with its currency every time: L$1,500.00, never $1,500.00.
- Never put real people's phone numbers in examples. Use illustrative numbers such as `0770 123 456`.

## 3. Logo concepts

See [logo-concepts.svg](logo-concepts.svg). These are sketches rendered with system fonts; a final logo would be drawn as outlined paths.

- **Concept A, "Tile":** "231" in white on an Atlantic Blue rounded square, with three thin alternating stripes along the base. The stripes echo, without reproducing, the striped flag. Works as a favicon at 16 px with the stripes dropped.
- **Concept B, "Wordmark":** "231" in Atlantic Blue, bold, followed by "UI" in Pepper Coast Red, with a short underline bar. For docs headers and READMEs.

Usage rules:

- Do **not** use the Liberian flag, coat of arms, seal or lone-star emblem as or within the logo. National symbols may carry legal restrictions on commercial use and would imply official status.
- Minimum size: 16 px (Tile), 80 px wide (Wordmark). Keep clear space equal to the height of the "2" on all sides.
- On dark backgrounds, use the Tile, or the Wordmark in Blue 300 and Red 300.
- Do not stretch, rotate, recolour outside the palette, or add effects.

## 4. Colour

Palette names nod to Liberia's coast and landscape. All values live in [`@231ui/tokens`](../../packages/tokens/src/base.json).

| Name                 | Role                           | Key value                            |
| -------------------- | ------------------------------ | ------------------------------------ |
| **Atlantic Blue**    | Primary: actions, links, focus | `#1A3D85` (blue-700)                 |
| **Pepper Coast Red** | Accent and danger              | `#A82425` (red-600)                  |
| **Palm Green**       | Success                        | `#176238` (green-700)                |
| **Amber**            | Warning                        | `#7A4700` (amber-700)                |
| **Neutral**          | Text, surfaces, borders        | `#1A1E25` (neutral-900) to `#FFFFFF` |

Each hue has a scale (50–900/950) for tints and dark-mode use.

### Semantic roles and measured contrast

Components use semantic tokens, never raw palette values. Contrast is computed by the token test suite (WCAG 2.2); figures below are from that computation.

| Pair                                          | Light  | Dark   | Requirement           |
| --------------------------------------------- | ------ | ------ | --------------------- |
| Body text on page (`fg` / `bg`)               | 16.7:1 | 17.7:1 | 4.5:1 (we target 7:1) |
| Secondary text (`fg-muted` / `bg`)            | 6.9:1  | 7.3:1  | 4.5:1                 |
| Button text (`on-primary` / `primary`)        | 10.2:1 | 7.6:1  | 4.5:1                 |
| Links (`primary` / `bg`)                      | 10.2:1 | 7.6:1  | 4.5:1                 |
| Error text (`danger` / `surface`)             | 7.1:1  | 6.3:1  | 4.5:1                 |
| Success text (`success` / `surface`)          | 7.4:1  | 9.0:1  | 4.5:1                 |
| Warning text (`warning` / `surface`)          | 7.7:1  | 10.2:1 | 4.5:1                 |
| Control borders (`border-strong` / `surface`) | 4.5:1  | 3.7:1  | 3:1                   |
| Focus ring (`focus` / `bg`)                   | 8.2:1  | 7.6:1  | 3:1                   |

Rules:

- Never convey meaning with colour alone; pair it with text or an icon.
- Red is reserved for errors and destructive actions in UI. Use it as decoration only in brand graphics.
- `border` (light grey) is for decorative dividers only. Form controls use `border-strong`.

## 5. Typography

- **System fonts only:** `system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif`. Zero font downloads keep pages fast on 2G/3G and avoid layout shift. A brand typeface, if ever adopted, would be for the logo and marketing pages only.
- **Scale** (rem): 0.75 · 0.875 · **1** · 1.125 · 1.25 · 1.5 · 1.875 · 2.25.
- **Form controls are never below 1 rem (16 px)**, which prevents iOS zoom-on-focus.
- **Weights:** 400 body, 500 emphasis, 600 labels and buttons, 700 headings.
- **Line height:** 1.5 body, 1.25 headings and controls.
- **Numbers:** tabular figures (`lr-input--numeric`) for phone numbers, amounts and codes.

## 6. Space, size, radius, elevation

- **Spacing:** 4 px grid (`--lr-space-1` = 0.25 rem … `--lr-space-16` = 4 rem).
- **Touch targets:** default control height 44 px (`--lr-control-height-md`); 36 px small; 52 px large.
- **Radius:** 4 px (sm), **6 px (md, default)**, 10 px (lg), pill (full). Friendly but not playful.
- **Elevation:** two soft shadows only (`sm`, `md`). Prefer borders and background tints, which survive low-quality screens and forced-colours mode better.

## 7. Iconography

- No icon font and no icon dependency in the core. Components that need an icon (such as the select arrow) inline a tiny SVG.
- Recommended set for applications: [Lucide](https://lucide.dev) (ISC license). Import icons individually; never load a full sprite on slow connections. Verify the license in each release before bundling any icon.
- Icons accompany text labels. Icon-only buttons need an accessible name.

## 8. Motion

- Short and functional: 120 ms for state changes, 200 ms for larger transitions, standard easing `cubic-bezier(0.2, 0, 0, 1)`.
- All motion is removed under `prefers-reduced-motion: reduce`.

## 9. Themes

- Light is the default. Dark and OS-following themes are opt-in with `data-lr-theme="dark"` or `"auto"` (see [ADR-0003](../adr/0003-css-architecture-and-browser-baseline.md)).
- Customize by overriding semantic custom properties, for example `--lr-color-primary`, after loading `231ui.css`.

## 10. Open questions for approval

1. Approve or replace the name usage, tagline and palette names.
2. Choose a logo direction (A, B, both, or neither), then commission a final vector drawing.
3. Confirm whether "231UI" needs trademark clearance before public launch.
4. Decide whether to engage Liberian designers for a community review of the palette and logo.
