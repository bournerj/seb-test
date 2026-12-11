# Cat Atlas

An offline-capable web app: a world map showing where cat breeds come from.
Tap a cat marker (or a highlighted country) to see the breeds from there.

Open the GitHub Pages URL in Safari on iPhone, tap Share → Add to Home Screen,
and it launches full-screen and works offline.

- `breeds.js`: breed data, the place to add or edit breeds
- `world.js`: generated map shapes (Natural Earth 1:110m via world-atlas, public domain)
- `app.js`: map, pinch-zoom and breed cards
- `sw.js`: offline cache. **Bump `VERSION` whenever you change any file.**
