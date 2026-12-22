# 231UI brand guidelines: "+231 Signal" (proposal)

> **Status: PROPOSAL, 2026-12-22. Not approved.** This replaces the first proposal, which the project owner rejected on 2026-12-21 as too bland, with no clear identity and a weak logo. Nothing here is final until the project owner approves it in writing, with a date, and the decision is logged. Until then, do not register, print or launch with these assets.

## 1. The idea

`+231` is the first thing every Liberian phone number shares. 231UI's identity is built on that dial code and on the **signal**: the bars on every phone, the thing that decides whether a page loads at all.

- **Precise like a developer tool:** near-black ink, hairline rules, a monospace voice for labels, and nothing decorative that costs bytes.
- **Warm like home:** sand-toned paper instead of clinical white, and one pepper-red accent that carries the energy.
- **Honest about conditions:** the signal bars are a reminder that slow, expensive data is normal, not an edge case.

The identity never uses the Liberian flag, the lone star, the coat of arms or the seal (see §4).

## 2. Name and positioning

- **Name:** 231UI, with uppercase `UI` and no space. In code and package names it's lowercase: `231ui`, `@231ui/core`.
- **Meaning:** `+231` is Liberia's international calling code.
- **Tagline:** _Built for Liberia. Designed for everyone._
- **One-line description:** An open-source design system and toolkit for building fast, accessible Liberian web apps.
- **Don't claim** to be "Liberia's first UI library" or imply government endorsement. Neither is verified.

## 3. Voice

| We are                        | So we write                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Plain-spoken**              | Short sentences, everyday words. Many readers use English as a second language or read on small screens.     |
| **Honest**                    | Say what is verified and what is not. Mark experimental and planned features. Never overstate data accuracy. |
| **Respectful of constraints** | Assume slow, expensive data and older phones are normal, not edge cases.                                     |
| **Local, not parochial**      | Use Liberian examples (counties, L$, +231) while keeping the system useful elsewhere.                        |

UI copy:

- Errors say what to do: "Enter a 9-digit Liberian number", not "Invalid input".
- Use sentence case for labels and buttons ("Register", "Phone number").
- Show money with its currency every time: L$1,500.00, never $1,500.00.
- Never put real people's phone numbers in examples. Use illustrative numbers such as `0770 123 456`.

## 4. Logo system

Files are in [`logo/`](logo/). The overview, with clear space and minimum sizes, is in [`logo-sheet.svg`](logo-sheet.svg). Every file is drawn as outlined paths from Geist, so it looks the same on machines without the font.

| Asset                                                                                 | Use                                         | Minimum size |
| ------------------------------------------------------------------------------------- | ------------------------------------------- | ------------ |
| **Symbol** ([light](logo/231ui-symbol.svg), [dark](logo/231ui-symbol-dark.svg))       | App icons, avatars, social cards            | 24 px        |
| **Wordmark** ([light](logo/231ui-wordmark.svg), [dark](logo/231ui-wordmark-dark.svg)) | Docs header, README, slides                 | 96 px wide   |
| **Favicon** ([svg](logo/231ui-favicon.svg))                                           | Browser tabs, 16 to 32 px                   | 16 px        |
| **One colour** ([ink](logo/231ui-mono-ink.svg), [white](logo/231ui-mono-white.svg))   | Print, embossing, single-colour backgrounds | 96 px wide   |

Anatomy:

- **The plus.** A thin, typographic pepper-red "+" set inline before "231", so the mark always reads as a dial code. It is the signature: the one element that is always red.
- **231.** Geist Bold with tight tracking (−0.045 em).
- **UI.** Geist Medium in a softer ink, so "231" leads.
- **Signal bars.** Three ascending bars, like a phone's signal meter.
- **Symbol:** an ink tile (corner radius 22% of its side), with the signal bars top-right and "+231" along the bottom, like a phone's status bar.
- **Favicon:** the tile with the signal bars and a small plus, because "231" is unreadable at 16 px.
- **Never** show the red plus alone, thick or centred on a tile. It would read as a red cross, a protected emblem that also suggests medical services.

Rules:

- **Clear space:** at least the height of the plus on every side.
- Don't use the Liberian flag, lone star, coat of arms or seal in or near the logo. National symbols may carry legal restrictions and would imply official status.
- Don't recolour the plus in anything but pepper red, except in the one-colour versions.
- Don't stretch, rotate, outline, add shadows, or set "231UI" in another typeface next to the mark.
- On photos or busy backgrounds, use the symbol, not the wordmark.

## 5. Colour

Three brand colours, plus functional colours for states. All values live in [`@231ui/tokens`](../../packages/tokens/src/base.json). Components use semantic tokens, never palette values.

| Name           | Role                                                   | Key values                                                     |
| -------------- | ------------------------------------------------------ | -------------------------------------------------------------- |
| **Ink**        | Text, primary buttons, dark surfaces, focus            | `#15171C` (ink-900), `#0B0C0F` (ink-950)                       |
| **Sand**       | Page backgrounds and section bands; text in dark theme | `#FBF8F3` (sand-50), `#F5EFE5` (sand-100)                      |
| **Pepper red** | The plus, accents, kickers; also danger in UI          | `#A82425` (red-600), `#C8302F` (red-500, graphics on ink only) |
| Atlantic blue  | Information messages                                   | `#1A3D85` (blue-700)                                           |
| Palm green     | Success                                                | `#176238` (green-700)                                          |
| Amber          | Warning                                                | `#7A4700` (amber-700)                                          |

Proportions on any screen: mostly sand and ink, with **one** red moment per view. Red is loud on purpose. Used everywhere, it stops meaning anything.

### Semantic roles and measured contrast

Computed from the tokens with the WCAG 2.2 formula. The token test suite fails the build if any pair drops below its requirement.

| Pair                                          | Light  | Dark   | Requirement           |
| --------------------------------------------- | ------ | ------ | --------------------- |
| Body text on page (`fg` / `bg`)               | 16.9:1 | 18.5:1 | 4.5:1 (we target 7:1) |
| Secondary text (`fg-muted` / `bg`)            | 7.8:1  | 7.4:1  | 4.5:1                 |
| Button text (`on-primary` / `primary`)        | 17.9:1 | 18.5:1 | 4.5:1                 |
| Links (`primary` / `bg`)                      | 16.9:1 | 18.5:1 | 4.5:1                 |
| Accent (`accent` / `bg`)                      | 6.7:1  | 7.4:1  | 4.5:1                 |
| Error text (`danger` / `surface`)             | 7.1:1  | 6.7:1  | 4.5:1                 |
| Success text (`success` / `surface`)          | 7.4:1  | 9.7:1  | 4.5:1                 |
| Warning text (`warning` / `surface`)          | 7.7:1  | 10.9:1 | 4.5:1                 |
| Info text (`info` / `surface`)                | 10.2:1 | 7.2:1  | 4.5:1                 |
| Control borders (`border-strong` / `surface`) | 4.9:1  | 3.6:1  | 3:1                   |
| Focus ring (`focus` / `bg`)                   | 16.9:1 | 18.5:1 | 3:1                   |

Rules:

- Never convey meaning with colour alone. Pair it with text or an icon.
- In product UI, red means error or destructive action. Brand red (the plus, kickers) appears only in brand graphics and the docs site's decorative accents, never on form controls.
- Links are ink, so they are **always underlined**.
- `border` (sand) is for decorative rules only. Form controls use `border-strong`.
- To keep the previous blue look, override one token: `--lr-color-primary: var(--lr-color-blue-700)` (see the theming guide).

## 6. Typography

| Context                                | Typeface                                                                                      |
| -------------------------------------- | --------------------------------------------------------------------------------------------- |
| Brand assets, docs site, slides        | **Geist** and **Geist Mono** by Vercel (SIL Open Font License 1.1), self-hosted, Latin subset |
| The 231UI library (apps built with it) | **System fonts**: `system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", …`              |

The library stays on system fonts because every app using 231UI would otherwise make its users download a font, on networks where every kilobyte costs money. Apps can opt in to Geist through the `--lr-font-family-sans` token.

- **Display** (`+231`, landing headlines): Geist Bold, tracking −0.05 em, line height 1.0 to 1.1.
- **Headings:** Geist SemiBold, tracking −0.03 em (H1) to −0.015 em (H3).
- **Body:** Geist Regular at 16 px, line height 1.6, max 70 characters per line.
- **Kickers and labels:** Geist Mono, 12 px, uppercase, tracking +0.08 em, often preceded by a short red bar (`01 — PRINCIPLES`).
- **Code, numbers and dial codes:** Geist Mono, with tabular figures.
- **Library scale** (rem): 0.75 · 0.875 · **1** · 1.125 · 1.25 · 1.5 · 1.875 · 2.25. Form controls are never below 1 rem (16 px), which prevents iOS zoom on focus.

## 7. The signal motif

Three ascending bars, in the ratio 1 : 1.9 : 2.8.

- **Use** it as a divider under display type, a section marker, or a loading or strength indicator in brand graphics.
- **Colour:** ink on sand, sand on ink. Red only in the logo's plus.
- **Never** turn the bars horizontal in red, white and blue, or add a star. That reads as the flag.
- In motion, the bars grow from left to right once (600 ms), and stay static under reduced motion.

## 8. Layout and space

- **Grid:** 4 px base (`--lr-space-1` = 0.25 rem … `--lr-space-16` = 4 rem).
- **Sections** alternate sand-50 and sand-100 bands, with generous vertical padding (48 to 96 px).
- **Rules over shadows:** hairline borders separate content. Shadows are reserved for floating things (menus, dialogs).
- **Radius:** 4 px (sm), **6 px (md, default)**, 10 px (lg), pill (full). Tiles and logos use 22%.
- **Touch targets:** 44 px by default (`--lr-control-height-md`).

## 9. Motion

- Short and functional: 120 ms for state changes, 200 ms for larger transitions, easing `cubic-bezier(0.2, 0, 0, 1)`.
- One signature motion: the signal bars growing in.
- All motion is removed under `prefers-reduced-motion: reduce`.

## 10. Iconography

- No icon font and no icon dependency in the core. Components that need an icon inline a tiny SVG.
- Recommended set for applications: [Lucide](https://lucide.dev) (ISC license), imported icon by icon.
- Icons accompany text labels. Icon-only buttons need an accessible name.

## 11. Imagery

None by default. Type, the dial code and the signal motif carry the brand, at zero image bytes. If photography is ever used, it shows real Liberian places and people, with documented consent, never stock "Africa" imagery.

## 12. Themes

- Light (sand and ink) is the default. Dark (ink and sand) and OS-following themes are opt-in with `data-lr-theme="dark"` or `"auto"` ([ADR-0003](../adr/0003-css-architecture-and-browser-baseline.md)).
- Customize by overriding semantic custom properties after loading `231ui.css`.

## 13. Open questions for approval

1. Approve the "+231 Signal" direction, palette and logo system, or request changes.
2. Confirm the default library theme change (blue to ink primary). It affects every app using 231UI.
3. Confirm whether "231UI" and the logo need trademark clearance before public launch.
4. Decide whether to engage Liberian designers for a community review.
