# 231UI starter: plain HTML

A registration form using 231UI with no npm, no bundler and no build step.

## Use it

1. Copy this folder into your project.
2. Copy the 231UI artifact folder (for example `artifacts/0.1.0-alpha.0/` from the 231UI repository, or the folder you were given) to `vendor/231ui/0.1.0-alpha.0/` inside it. Verify it first; see `INSTALL.md` in that folder.
3. Open `index.html` in a browser. It works from the file system and from any static host.

```text
your-site/
  index.html
  app.css
  app.js
  vendor/231ui/0.1.0-alpha.0/
    cdn/css/231ui.min.css
    cdn/js/231ui.global.min.js
    …
```

## What to change

- Set the form's `action` to your server endpoint and `method="post"`, then delete the demo block in `app.js`.
- Your server **must re-validate** every value. Client validation is a convenience. In Node.js, use `@231ui/core` (`parsePhone`, `getCounty`, `parseMoney`); in other languages, use the JSON datasets in `vendor/231ui/<version>/cdn/data/`.
- With JavaScript, the form also sends `phone_e164` (`+231770123456`) and `amount_decimal` (`1500.00`). Without JavaScript, only the raw fields are sent, so the server must handle both.

## Production

- Serve `vendor/231ui/<version>/` with a long cache lifetime: the version is in the path, so a new version gets a new URL.
- The page needs no inline scripts or styles, so a strict Content Security Policy works: `default-src 'self'; img-src 'self' data:` (the select arrow is a small inline SVG `data:` image).
- Upgrading or rolling back: see `INSTALL.md` in the artifact folder.
