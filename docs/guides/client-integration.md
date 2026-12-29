# Using 231UI before the npm release

This guide is for developers adding 231UI to a project before it is published on npm. It is also shipped as `INSTALL.md` in every artifact folder.

**Status:** developer preview. All APIs are **experimental** and may change between preview versions. Read the changelog before every upgrade. No component has had a manual screen reader pass yet.

## 1. What you get

A 231UI release before npm is one versioned folder, for example `0.1.0-alpha.0/`:

| Path                         | Use it for                                                           |
| ---------------------------- | -------------------------------------------------------------------- |
| `npm/*.tgz`                  | Installing with npm or pnpm (React, Next.js, any bundler, Node.js)   |
| `npm/231ui-cli-*.tgz`        | The `231ui` command, to copy components into your project (§14)      |
| `cdn/css/231ui.min.css`      | All styles, for pages without a build step                           |
| `cdn/js/231ui.global.min.js` | All custom elements, classic `<script defer>` (works from `file://`) |
| `cdn/js/231ui.min.js`        | The same as an ES module (`<script type="module">`)                  |
| `cdn/js/231ui-core.min.js`   | Validation and formatting functions only, ES module                  |
| `cdn/data/*.json`            | Datasets for servers in other languages (PHP, Python, …)             |
| `package-overrides.json`     | Ready-to-paste `package.json` snippets for npm and pnpm              |
| `manifest.json`              | Version, the git commit it was built from, file sizes                |
| `SHA256SUMS`                 | Checksums for verifying the folder                                   |

## 2. Get a build

Use one of these, in order of preference:

1. **From CI:** on GitHub, open the latest successful **CI** run on `main` and download the `231ui-<version>-<commit>` artifact (kept for 30 days).
2. **Locally,** from a clean checkout of the 231UI repository (Node 22.23.4 or newer):

   ```bash
   corepack enable
   pnpm install --frozen-lockfile
   pnpm build
   pnpm release:pack        # writes artifacts/<version>/
   ```

Open `manifest.json` and check `"dirty": false`. A dirty build contains uncommitted changes and must not go into a client project.

## 3. Verify the folder

Inside the version folder:

```bash
# Git Bash, Linux, macOS
sha256sum -c --quiet SHA256SUMS && echo "All files match."
```

```powershell
# Windows PowerShell
$bad = 0
Get-Content SHA256SUMS | ForEach-Object {
  $hash, $file = $_ -split '\s+', 2
  if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLower() -ne $hash) { "MISMATCH: $file"; $bad++ }
}
if ($bad -eq 0) { "All files match." }
```

If anything does not match, do not use the folder.

## 4. Vendor it into your project

Copy the whole folder to `vendor/231ui/<version>/` in your project and **commit it**. Your installs, CI and deployments then use exactly these bytes, without the 231UI repository and without network access to it.

```text
your-project/
  vendor/231ui/0.1.0-alpha.0/
    npm/  cdn/  manifest.json  SHA256SUMS  …
  package.json
```

The folder is small: about 470 KB, of which about 200 KB is source maps. Keep one version folder per version you use; old folders are what make rollback possible (section 11).

## 5. Plain HTML or server-rendered sites (no build step)

Works for static sites, PHP, Laravel, Django, Rails and anything else that outputs HTML.

```html
<link rel="stylesheet" href="/vendor/231ui/0.1.0-alpha.0/cdn/css/231ui.min.css" />
<script defer src="/vendor/231ui/0.1.0-alpha.0/cdn/js/231ui.global.min.js"></script>

<lr-phone-input class="lr-field" required normalized-name="phone_e164">
  <label class="lr-label" for="phone">Phone number</label>
  <input class="lr-input" id="phone" name="phone" type="tel" autocomplete="tel" />
</lr-phone-input>
```

- Starter: `starters/html/` in the 231UI repository.
- `cdn/css/base.min.css` adds optional page defaults (body font, colours). Skip it if your site has its own.
- Serve `vendor/231ui/<version>/` with a long cache lifetime (`Cache-Control: public, max-age=31536000, immutable`). The version is in the path, so a new version gets a new URL.
- The files need no inline scripts or styles. A strict Content Security Policy works: `default-src 'self'; img-src 'self' data:` (the select arrow is a tiny inline SVG `data:` image).

## 6. npm or pnpm projects

Paste the snippet for your package manager from `package-overrides.json`. For npm:

```json
{
  "dependencies": {
    "@231ui/core": "file:vendor/231ui/0.1.0-alpha.0/npm/231ui-core-0.1.0-alpha.0.tgz",
    "@231ui/css": "file:vendor/231ui/0.1.0-alpha.0/npm/231ui-css-0.1.0-alpha.0.tgz",
    "@231ui/web": "file:vendor/231ui/0.1.0-alpha.0/npm/231ui-web-0.1.0-alpha.0.tgz"
  },
  "overrides": {
    "@231ui/data": "file:vendor/231ui/0.1.0-alpha.0/npm/231ui-data-0.1.0-alpha.0.tgz",
    "@231ui/core": "file:vendor/231ui/0.1.0-alpha.0/npm/231ui-core-0.1.0-alpha.0.tgz",
    "@231ui/tokens": "file:vendor/231ui/0.1.0-alpha.0/npm/231ui-tokens-0.1.0-alpha.0.tgz",
    "@231ui/css": "file:vendor/231ui/0.1.0-alpha.0/npm/231ui-css-0.1.0-alpha.0.tgz",
    "@231ui/web": "file:vendor/231ui/0.1.0-alpha.0/npm/231ui-web-0.1.0-alpha.0.tgz"
  }
}
```

For pnpm, the same entries go under `"pnpm": { "overrides": { … } }` instead of `"overrides"`.

> **Keep all the overrides, even for packages you do not import.** `@231ui/web` asks for `@231ui/core@0.1.0-alpha.0`, which asks for `@231ui/data@0.1.0-alpha.0`. Without overrides, your package manager looks those names up on the public npm registry. Today that fails. If someone else ever registers the `@231ui` scope, it would install **their** code. The overrides prevent both.

Then install and check where the packages came from:

```bash
npm install
npm ls @231ui/core @231ui/data     # both must show file:vendor/231ui/…
```

The lockfile records a `sha512` integrity hash for each tarball, so later installs fail if the vendored files change.

Only install what you use: `@231ui/core` alone is enough for server-side validation.

## 7. React (Vite or similar)

Starter: `starters/react-vite/`.

```tsx
// main.tsx
import '@231ui/css/231ui.min.css';
import '@231ui/web'; // registers <lr-phone-input>, <lr-county-select>, <lr-currency-input>
```

```ts
// src/231ui.d.ts: JSX types for the elements (types only, nothing added to the bundle)
import type {} from '@231ui/web/react';
```

Patterns that avoid conflicts between React and the elements:

- Uncontrolled inputs (`defaultValue`); read values with `FormData` on submit.
- Render the error element yourself inside each element: `<p className="lr-error" data-lr-error="" hidden />`.
- Read validity with a ref and `addEventListener('lr-validate', …)`.

## 8. Next.js (App Router)

Starter: `starters/nextjs/`. Tested with Next.js 16.5 in production mode (`next build && next start`) with no hydration warnings.

- Import `@231ui/css/231ui.min.css` in `app/layout.tsx`.
- Register the elements **after hydration**, in a small client component:

  ```tsx
  'use client';
  import { useEffect } from 'react';
  export function Load231UIElements(): null {
    useEffect(() => {
      void import('@231ui/web');
    }, []);
    return null;
  }
  ```

- Give every control an explicit `id` and render the `data-lr-error` element yourself.
- Do not use `normalized-name` in server-rendered forms; normalize in your Server Action with `@231ui/core`.

These rules are deliberately conservative. A test with a top-level import happened not to break hydration, but that depends on module load order, which can change between Next.js versions.

Next.js collects anonymous telemetry by default. Turn it off with `npx next telemetry disable` if your client's policy requires it.

## 9. Always validate on the server

Client-side validation is a convenience. Without JavaScript, or with a modified browser, the server receives whatever was typed.

```js
import { parsePhone, parseCountyCode, parseMoney } from '@231ui/core';

const phone = parsePhone(form.get('phone'));
if (!phone.ok) return error(phone.error.code); // e.g. 'TOO_SHORT'
save({ phone: phone.value.e164 }); // store E.164: +231770123456
```

In other languages, validate against `cdn/data/phone-numbering.json` and `cdn/data/counties.json`. Phone validation is syntactic only: it cannot tell whether a number is in service or who owns it.

## 10. Production build checklist

- [ ] `manifest.json` says `"dirty": false` and `SHA256SUMS` verifies.
- [ ] Every `@231ui/*` entry in your lockfile resolves to `file:vendor/231ui/…`.
- [ ] Your server re-validates every 231UI field.
- [ ] Static files under `vendor/231ui/<version>/` are cached long-term; HTML is not.
- [ ] Your CSP allows `img-src data:`.
- [ ] You tested the form with JavaScript turned off: it still submits.
- [ ] You tested on a narrow phone screen (320 px) and with the keyboard only.

## 11. Upgrading

1. Get and verify the new folder (sections 2–3). Read the 231UI `CHANGELOG.md` for changes since your version.
2. Copy it to `vendor/231ui/<new-version>/`, **next to** the old one.
3. Update paths: for npm or pnpm, replace the snippet with the one from the new `package-overrides.json`; for HTML, change the version in `<link>` and `<script>` paths.
4. `npm install` (or `pnpm install`), then run your tests and build.
5. If you copied components with the CLI (§14), run `npx 231ui update` after installing the new CLI tarball.
6. Commit the new folder, `package.json`, the lockfile and any updated copies with `231ui.json` **in one commit**, so it can be reverted as a unit.
7. After the new version has run in production without problems, delete the old folder in a separate commit.

## 12. Rolling back

- **Not committed yet:** `git checkout -- package.json package-lock.json`, then `npm ci`.
- **Committed or deployed:** `git revert <upgrade commit>`, then `npm ci`, build and redeploy. Because the old folder is still in the repository (step 7 above has not happened yet) and the lockfile has the old integrity hashes, this restores exactly the previous files.
- **HTML sites:** point the `<link>` and `<script>` paths back to the old version folder and redeploy.

## 13. What is tested

| Integration                                           | Status                                                                                                                                  |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Plain HTML, classic script, opened from `file://`     | **Tested** on every change (Chromium; axe-core in light and dark themes; 320 px)                                                        |
| React 19.3 + Vite 8, installed with npm and with pnpm | **Tested** on every change, from the tarballs in a clean project                                                                        |
| Next.js 16.5 App Router, installed with npm           | **Tested** on every change, production build, no hydration warnings                                                                     |
| The elements themselves                               | **Tested** in Chromium, Firefox, WebKit, a mobile viewport, with JavaScript disabled and on a slow network (repository tests)           |
| Components copied with the CLI (`231ui add`)          | **Tested** on every change: CLI installed from its tarball, `add`, `diff` and `update`, copied dialog and CSS in Chromium with axe-core |
| Yarn, Vue, Nuxt, Angular, Svelte, Astro               | **Untested.** Standard custom elements should work; report what you find                                                                |

## 14. Copying components with the CLI

Instead of installing `@231ui/css` and `@231ui/web`, you can copy components into your project and edit them like your own code (ADR-0013):

```bash
npm install -D ./vendor/231ui/0.1.0-alpha.0/npm/231ui-cli-0.1.0-alpha.0.tgz
npx 231ui init
npx 231ui add card dialog phone-input
```

- The CLI works offline, never runs a package manager and never deletes files. It prints the `<link>`, `<script>` or `import` lines to add.
- `231ui.json` records a checksum of every file it wrote. Running `add` again updates files you did not change and skips the ones you did, unless you pass `--overwrite`. Commit `231ui/` and `231ui.json`.
- The phone, county and currency elements import `@231ui/core`. Install it from the tarballs with the overrides in §6, or, without a build step, map it with the import map `add` prints.
- Copies do not upgrade themselves. After an upgrade (§11), install the new CLI tarball, then run `npx 231ui diff` to see what changed and `npx 231ui update` to copy it (ADR-0014). `update` replaces only files you did not change, prints each component's upgrade notes and lists files no longer used; it never deletes. A file you changed that 231UI also changed is reported as a `conflict` and kept: merge it by hand, then run `npx 231ui update <name> --resolved`.
- `npx 231ui diff --strict` in CI fails when a copy is missing, outdated or in conflict.

Full reference: the CLI page on the documentation site, or `npx 231ui --help`.

## 15. Known limitations in 0.1.0-alpha.0

- No component has had a manual screen reader pass; all are experimental.
- No CDN URL exists yet; self-host the `cdn/` files.
- Dataset status: phone numbering `verified-primary`; counties and currencies `verified-secondary`. Districts are not available.

## 16. Reporting problems

Open an issue in the 231UI repository with the version (from `manifest.json`), your framework and browser, and what happened. Never include real people's phone numbers or other personal data in reports. Use illustrative values such as `0770 123 456`.
