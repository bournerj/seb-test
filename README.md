# Cat Atlas

An offline-capable web app: a world map showing where cat breeds come from.
Tap a cat marker (or a highlighted country) to see the breeds from there.

Live at https://bournerj.github.io/seb-test/ . On iPhone: Safari, Share, Add to Home Screen.

## Files
- `breeds.js`: breed data (copy, colours, origin). The place to add or edit breeds.
- `history.js`: how each breed came to be, what it looked like, a timeline and an origins era (`w: 1` means checked against Wikipedia).
- `traits.js`: per-breed size, coat, energy, grooming, voice, type, Wikipedia article and whether the origin was checked; plus notes and "journeys" (dashed arcs) and map regions.
- `world.js`: generated map shapes (Natural Earth 1:110m via world-atlas, public domain).
- `app.js`, `styles.css`, `index.html`: the app.
- `sw.js`: offline cache. `version.js`: **bump `APP_VERSION` whenever any file changes** so installed copies update.
- `scripts/check.js`: `node scripts/check.js` validates breed data and the offline file list. Run before pushing.

## Quality notes
- **Links:** every breed has an address like `#maine-coon`; `#maine-coon~ragdoll` compares two; `#all`, `#quiz`, `#saved` and `#about` open those views. Back closes a card.
- **Facts:** each card says whether its origin was cross-checked against Wikipedia. Weights, lifespans and traits are general ranges and are not individually verified. Photos are not included yet.
- **Accessibility:** keyboard operable (Tab to a cat, Enter; arrows move the map, +/− zoom, 0 resets), screen-reader labels and announcements, text follows the system text size, respects reduced motion, dark mode and forced colours. Audited with axe-core (WCAG 2.1 AA): no violations.
- **Security and privacy:** strict Content-Security-Policy (own files only), no third-party requests, no cookies, no tracking.
- **Resilience:** works offline after the first visit; a plain error message with a Reload button if files fail to load.
