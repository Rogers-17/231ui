# 231UI brand guidelines: "Caret" (proposal v4)

> **Status: PROPOSAL, 2026-12-22. Not approved.** This replaces three earlier proposals: the first, rejected by the project owner on 2026-12-21 as bland and without identity; "+231 Signal", rejected on 2026-12-22 (sand colours, a giant +231 headline and a signal-bar logo); and "Caret" v3 (indigo and marigold with a woven texture), turned down the same day in favour of the black-and-blue prototype. Nothing here is final until the project owner approves it in writing, with a name and a date, and the decision is logged in the Decision Register. Until then, do not register, print or launch with these assets.

## 1. The idea

231UI makes form fields that understand Liberian data. The brand is built from that one object: **the input field and its text caret**, the moment a form is ready for someone to type.

- **The caret** is the mark: an input field with a blue caret inside.
- **Black and white** carry everything else. The dark theme is true black; the light theme is white. Type and the product do the work, not colour.
- **Blue** is the one signal colour: the caret, focus rings, valid states and the glow behind the decoder. Nothing on the site is orange.
- **The decoder** is the signature moment: a live demo that reads a phone number, an amount or a county and labels each part. The brand shows the product working instead of describing it.

## 2. Name and positioning

- **Name:** 231UI, with uppercase `UI` and no space. In code and package names it's lowercase: `231ui`, `@231ui/core`.
- **Meaning:** `+231` is Liberia's international calling code.
- **One-line description:** Accessible form components for Liberian web apps.
- **Headline:** _Forms that understand Liberia._
- **Don't claim** to be "Liberia's first UI library" or imply government endorsement. Neither is verified.
- Never use the national flag, star, coat of arms or seal.

## 3. Voice

| We are                        | So we write                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Plain-spoken**              | Short sentences, everyday words. Many readers use English as a second language or read on small screens.     |
| **Honest**                    | Say what is verified and what is not. Mark experimental and planned features. Never overstate data accuracy. |
| **Respectful of constraints** | Assume slow, expensive data and older phones are normal, not edge cases.                                     |
| **Local, not parochial**      | Use Liberian examples (counties, L$, +231) while keeping the system useful elsewhere.                        |

UI copy:

- Errors say what to do: "Enter a 9-digit Liberian number", not "Invalid input".
- Use sentence case for labels, buttons and headings. No all-caps labels.
- Show money with its currency every time: L$1,500.00, never $1,500.00.
- Never put real people's phone numbers in examples. Use illustrative numbers such as `0770 123 456`.
- Never present an LTA allocation holder as a person's network.

## 4. Logo

Files are in [`logo/`](logo/). The overview, with clear space and minimum sizes, is in [`logo-sheet.svg`](logo-sheet.svg). The wordmark is drawn as outlined paths from Geist SemiBold, so it looks the same on machines without the font.

| Asset                                                     | Use                                 | Minimum size |
| --------------------------------------------------------- | ----------------------------------- | ------------ |
| [`231ui-wordmark.svg`](logo/231ui-wordmark.svg)           | Default, on light backgrounds       | 96 px wide   |
| [`231ui-wordmark-dark.svg`](logo/231ui-wordmark-dark.svg) | On black or other dark backgrounds  | 96 px wide   |
| [`231ui-mark.svg`](logo/231ui-mark.svg)                   | Where the name is already shown     | 16 px tall   |
| [`231ui-mark-dark.svg`](logo/231ui-mark-dark.svg)         | The mark on dark backgrounds        | 16 px tall   |
| [`231ui-favicon.svg`](logo/231ui-favicon.svg)             | Favicon, app icon, social avatar    | 16 px        |
| [`231ui-mono-black.svg`](logo/231ui-mono-black.svg)       | One-colour print, fax, embossing    | 96 px wide   |
| [`231ui-mono-white.svg`](logo/231ui-mono-white.svg)       | One colour, reversed out of a photo | 96 px wide   |

Rules:

- Clear space: half the mark's height on every side.
- The caret is always blue (sky 600 on light, sky 400 on dark), or the same single colour as the rest in the one-colour versions.
- In the site header the caret blinks four times on load, then stays. It never blinks under reduced motion and never blinks endlessly (WCAG 2.2.2).
- Don't stretch, rotate, outline or add shadows. Don't put the logo on busy photos without the one-colour version.

## 5. Colour

Two palette scales carry the brand; the rest of the palette (red, green, amber, blue, neutral) is for status colours.

| Gray | Hex       | Sky | Hex       |
| ---- | --------- | --- | --------- |
| 0    | `#FFFFFF` | 50  | `#EEF4FF` |
| 50   | `#FAFAFA` | 100 | `#DCE8FF` |
| 100  | `#F2F2F2` | 300 | `#8AB8FF` |
| 200  | `#E6E6E6` | 400 | `#5B9DFF` |
| 300  | `#D1D1D1` | 500 | `#2F7DF6` |
| 400  | `#A1A1A1` | 600 | `#1059E0` |
| 500  | `#7D7D7D` | 700 | `#0B47B8` |
| 600  | `#5C5C5C` |     |           |
| 700  | `#3D3D3D` |     |           |
| 800  | `#262626` |     |           |
| 900  | `#161616` |     |           |
| 950  | `#0A0A0A` |     |           |
| 1000 | `#000000` |     |           |

### Semantic roles and measured contrast

Components use semantic tokens only. The library's default theme uses these mappings; contrast is checked in CI (`packages/tokens/test`).

| Pair                     | Light             | Ratio | Dark                 | Ratio |
| ------------------------ | ----------------- | ----- | -------------------- | ----- |
| fg on bg                 | gray 950 on white | 19.8  | gray 100 on black    | 18.8  |
| fg-muted on bg           | gray 600 on white | 6.7   | gray 400 on black    | 8.1   |
| on-primary on primary    | white on gray 950 | 19.8  | black on gray 100    | 18.8  |
| accent on bg             | sky 600 on white  | 6.0   | sky 400 on black     | 7.7   |
| focus on bg              | sky 600 on white  | 6.0   | sky 400 on black     | 7.7   |
| border-strong on surface | gray 500 on white | 4.1   | gray 500 on gray 950 | 4.8   |
| danger on surface        | red 600           | 7.1   | red 300              | 7.4   |
| success on surface       | green 700         | 7.4   | green 300            | 10.7  |
| warning on surface       | amber 700         | 7.7   | amber 300            | 12.1  |
| info on surface          | blue 700          | 10.2  | blue 300             | 8.0   |

Primary buttons are black on the light theme and near-white on the dark theme. Blue (the focus colour) is the "understood" colour: valid states in the decoder, the caret, focus rings. Amber appears only where something is a warning.

## 6. Typography

- **Docs site and brand materials:** Geist and Geist Mono by Vercel (SIL Open Font License 1.1), self-hosted. Headlines are Geist SemiBold with tight tracking (about −0.05 em at display sizes). Numbers being decoded are set in Geist Mono.
- **The library:** system fonts only. 231UI ships no fonts.

## 7. Texture

- A fine dot grid sits behind the landing hero only, masked so it fades out from the centre. It is never behind body text.
- A soft blue glow rises above the headline and under the decoder.
- Both are drawn from the theme's own colours with CSS `color-mix()`; without it they simply don't appear.

## 8. Layout and space

- Centre the landing hero; left-align everything else.
- Hairline borders (1 px) separate sections. Cards have a 10 px radius; buttons on the landing page, header controls and pills are fully rounded.
- The header is sticky and translucent, with a blur behind it where the browser supports it. Below 1024 px it shows only the logo, a search button and a hamburger menu.
- Content width 72 rem on the landing page; 45 rem for reading.

## 9. Motion

Motion answers what people do. Pages open finished: the decoder shows its sample at once, and its slots fill and brackets draw in only as you type. Pages cross-fade into each other where the browser supports it, and the menu and search dialog fade in when opened. Nothing animates on its own after load. Reduced motion turns all of it off.

## 10. Iconography and imagery

No icon font and no stock imagery. Use the product itself (inputs, digits, codes) as the illustration.

## 11. Themes

The docs site opens in the dark (black) theme, with Light and Auto in the theme menu. The library stays light by default; dark is opt-in with `data-lr-theme="dark"` or `"auto"`.

## 12. Open questions for approval

1. Approve the name treatment, the caret logo and the black, white and blue palette, or ask for changes.
2. Confirm the library's default colours (black buttons in light, near-white in dark, blue focus rings) before the first public release.

Approval must be written, name the approver and be dated, and the decision must be logged in the Decision Register (date, item, version, approver, decision).
