# 231UI starter: React 19 + Vite

A registration form using 231UI custom elements in React 19, with no React wrapper package.

## Use it

1. Copy this folder to where your project will live (outside the 231UI repository).
2. Copy the verified 231UI artifact folder to `vendor/231ui/0.1.0-alpha.0/` inside it (see `INSTALL.md` in that folder).
3. Install and run:

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-checks, then writes dist/
```

pnpm works too: move the `overrides` block into `"pnpm": { "overrides": { … } }` first. `package-overrides.json` in the artifact folder has both forms.

## Why the `overrides` block matters

Until the `@231ui` npm scope is published, `@231ui/core` asks for `@231ui/data@0.1.0-alpha.0` and `@231ui/web` asks for `@231ui/core@0.1.0-alpha.0`. Without overrides, npm would look those up on the public registry. The overrides pin **every** `@231ui/*` name to the local tarballs. Keep all five entries, even for packages you do not import.

## Patterns

- Uncontrolled inputs (`defaultValue`) and `FormData` on submit: React never fights the element over the value.
- Render the error element yourself: `<p className="lr-error" data-lr-error="" hidden />`.
- JSX types for the elements come from `src/231ui.d.ts` (`@231ui/web/react`, types only).
- Listen to `lr-validate` with a ref and `addEventListener` if you need validity in React state.
- Your server must re-validate every value; use `@231ui/core` in Node.js.
