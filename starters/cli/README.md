# 231UI starter: components copied with the CLI

A page whose 231UI files live in the project, copied in by the `231ui` command, so you can edit them like your own code. No bundler and no runtime package needed for these components.

## Use it

1. Copy this folder into your project.
2. Copy the 231UI artifact folder (for example `artifacts/0.1.0-alpha.0/` from the 231UI repository, or the folder you were given) to `vendor/231ui/0.1.0-alpha.0/` inside it. Verify it first; see `INSTALL.md` in that folder.
3. Install the CLI from its tarball and copy the components:

   ```bash
   npm install
   npx 231ui init --base
   npx 231ui add card badge dialog
   ```

4. Serve the folder (ES modules do not load from `file://`), for example with `npx serve .`, and open `index.html`.

The CLI writes `231ui.json`, which records where files go and a checksum of each file it wrote. Edit the copied files freely: running `231ui add` again skips files you changed, unless you pass `--overwrite`.

## What to know

- The CLI never installs packages, never deletes files and works offline.
- Elements that validate input (`phone-input`, `county-select`, `currency-input`) import `@231ui/core`. `231ui add` prints how to install it from the tarballs, or how to map it with an import map on a page without a build step.
- Commit the `231ui/` folder and `231ui.json` with your project.
