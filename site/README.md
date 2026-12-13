# Xevion website

Official website for **Xevion**, the terminal-first AI coding client. Static, dependency-free, and generated from a single source of data so the copy cannot drift away from what the software actually does.

## Requirements

- Node.js 20 or newer. No npm dependencies to install.

## Commands

```bash
npm run build   # generate dist/
npm test        # build + 13 automated checks
npm run dev     # build and serve at http://127.0.0.1:4173
npm run serve   # serve the existing dist/
```

Set `PORT` to change the preview port, and `SITE_URL` to set the canonical / Open Graph base URL before deploying:

```bash
SITE_URL=https://your-domain.tld npm run build
```

If `SITE_URL` is not set, the build uses `https://the-light10.github.io/xevion/`, the GitHub Pages URL. All internal links are relative, so the site also works under a sub-path.

## Structure

```
assets/          styles.css, app.js, favicon.svg, og-image.svg
src/data.mjs     all factual content: features, install commands, roadmap, FAQ, docs
src/components.mjs  reusable layout, navbar, footer, cards, badges, copy blocks
src/logo.mjs     geometric X mark (inline SVG + favicon)
src/pages.mjs    page bodies
scripts/build.mjs  static generator (HTML, sitemap, robots.txt, .nojekyll)
scripts/serve.mjs  local preview server
scripts/test.mjs   link, metadata and content checks
dist/            generated output — publish this folder
```

## Pages

`index.html`, `download.html`, `docs.html`, `roadmap.html`, `faq.html`, `privacy.html`, `terms.html`, `404.html`.

## Behaviour implemented

- Dark mode by default, light mode toggle persisted in `localStorage`, initial choice from `prefers-color-scheme`.
- Responsive layout with a working mobile menu (Escape to close).
- Keyboard-accessible tabs with arrow keys, Home and End.
- Copy buttons using the Clipboard API with a `execCommand` fallback and visible error feedback.
- Animated terminal demo, disabled under `prefers-reduced-motion`.
- Skip link, semantic landmarks, focus styles, ARIA labels and live regions.
- SEO metadata, canonical URL, Open Graph/Twitter tags, favicon, sitemap and robots.txt.
- No external fonts, scripts, styles or trackers. Zero telemetry.

## Honest status of the product

The terminal client is published on npm as **`xevion`** (`npm install -g xevion`). SaaS is marked *Coming Soon* everywhere and has a disabled button. No native installers exist yet; all platforms use npm or the documented source install.

## Deployment

Every push to `main` that touches `site/` runs `.github/workflows/pages.yml`, which builds, tests and publishes `dist/` to GitHub Pages at https://the-light10.github.io/xevion/. Any other static host works too: publish the contents of `dist/`.
