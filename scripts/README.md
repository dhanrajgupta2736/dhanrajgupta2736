# Updating the profile images

Every SVG in `assets/` is generated. Don't edit them by hand.

1. Change the text in `content.mjs` (hero, terminal logs, project cards, stack, credentials, contact card).
2. Run `npm install` once, then `npm run build`.
3. Commit `assets/` together with your change.

Links, the intro paragraph and the "More builds" table live in the root `README.md`.

## How it works

GitHub shows README images through `<img>`, which can't load web fonts or scripts. So `build.mjs` writes self-contained SVGs: each one embeds Geist, Geist Mono and Instrument Serif as base64 WOFF2, cut down to the characters that image uses (`lib/fonts.mjs`). Text is measured with the real font metrics, so pills, chips and line wraps size themselves.

The animations are plain CSS inside the SVGs. Each element's un-animated state is its final frame, so viewers with "reduce motion" turned on get a finished, static image.

Section headers sit directly on the page, so each has a `-light.svg` twin; the README picks one with `<picture>` and `prefers-color-scheme`. The contribution snake comes from `.github/workflows/snake.yml`, which redraws it daily on the `output` branch.

## Credits

Fonts: [Geist and Geist Mono](https://github.com/vercel/geist-font) and [Instrument Serif](https://github.com/Instrument/instrument-serif), all under the SIL Open Font License 1.1. Icons: [Lucide](https://lucide.dev) (ISC) and [Simple Icons](https://simpleicons.org) (CC0). Snake: [Platane/snk](https://github.com/Platane/snk).
