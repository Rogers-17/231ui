# 231UI starter: Next.js (App Router)

A server-rendered registration form using 231UI custom elements with Next.js 16 and React 19. The form validates in the browser with 231UI, and again on the server in a Server Action with `@231ui/core`.

## Use it

1. Copy this folder to where your project will live (outside the 231UI repository).
2. Copy the verified 231UI artifact folder to `vendor/231ui/0.1.0-alpha.0/` inside it (see `INSTALL.md` in that folder).
3. Install and run:

```bash
npx next telemetry disable   # optional: Next.js collects anonymous usage data by default
npm install
npm run dev                  # http://localhost:3000
npm run build && npm start   # production
```

Keep the `overrides` block in `package.json`: it pins every `@231ui/*` name to the local tarballs, so nothing is fetched from the public npm registry. For pnpm, move it into `"pnpm": { "overrides": { … } }`.

## How it fits together

| File                          | Role                                                                            |
| ----------------------------- | ------------------------------------------------------------------------------- |
| `app/layout.tsx`              | Imports `231ui.min.css`; renders `Load231UIElements` once                       |
| `app/load-231ui-elements.tsx` | Client component that imports `@231ui/web` **after hydration** (in `useEffect`) |
| `app/registration-form.tsx`   | Client component with the form markup and `useActionState`                      |
| `app/actions.ts`              | Server Action: re-validates with `@231ui/core`, returns normalized values       |
| `231ui.d.ts`                  | JSX typings for the elements (`@231ui/web/react`, types only)                   |

## Rules for server-rendered 231UI markup

These keep React's hydration check clean:

- Give every control an explicit `id`.
- Render the error element yourself: `<p className="lr-error" id="…-error" data-lr-error="" hidden />`.
- Do not use `normalized-name` in server-rendered forms; normalize in the Server Action instead.
- Load `@231ui/web` in an effect, never at the top level of a module that runs during hydration.
- Keep inputs uncontrolled (`defaultValue`) and read `FormData` on the server.

Without JavaScript, or before the script loads, the form still submits to the Server Action and the server's messages are shown.
