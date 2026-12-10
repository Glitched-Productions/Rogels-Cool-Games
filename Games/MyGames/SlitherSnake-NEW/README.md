# Slither Snake

A smooth, upgradeable Snake game. Eat apples, earn gold, and spend it on upgrades that reshape the game
(board size, speed, growth, rotting apples, golden apples, skins…). Plain HTML/CSS/JS — no build step.

## Deploy to GitHub Pages

1. Keep this folder together at `Games/MyGames/SlitherSnake-NEW/`.
2. Deploy the repository's `main` branch with GitHub Pages.
3. The game will be live at `https://<username>.github.io/<repo>/Games/MyGames/SlitherSnake-NEW/`.

All paths are relative, so it works from a sub-folder URL like that. The `.nojekyll` file stops GitHub
from running Jekyll over the site.

## Run locally

Just open `index.html`, or serve the folder (`python3 -m http.server`) and visit `http://localhost:8000`.

## Controls

| Action | Keys / touch |
| --- | --- |
| Move | Arrow keys or `W A S D` · swipe the board · on-screen D-pad |
| Pause / resume | `Space` or `P` (any direction key also resumes) |
| Mute | `M` |

The game auto-pauses when you switch tabs or windows.

## Project layout

```
index.html          page structure
css/style.css       all styling (desktop 3-column layout, phone layout with slide-over sheets)
js/config.js        every tunable number: costs, ranges, defaults, masteries  <- start here to rebalance
js/util.js          helpers + tiny event bus
js/storage.js       save/load (+ migration from the old single-file version) and the gold wallet
js/audio.js         synthesised sound effects (no audio files)
js/shop.js          upgrade state, pricing and the shop UI
js/game.js          engine: movement, food, scoring, death
js/progress.js      XP, levels (gate shop tiers) and achievements
js/render.js        canvas drawing, particles, radar
js/ui.js            HUD, overlays, dialogs, keyboard/touch input
js/main.js          boot + animation loop
sw.js, manifest.json, assets/   offline support and install-to-home-screen icons
```

Scripts are classic (non-module) `<script>` tags on purpose, so the game also works when you
double-click `index.html` (browsers block ES modules on `file://`).

## Notes

- **Saves** live in the browser's `localStorage` under `slither-snake:v2`. Saves from the old
  `snake_smooth_v1` version are imported automatically. "Wipe Save Data" only removes this game's keys,
  so it won't touch other games hosted on the same `github.io` domain.
- **Progression**: runs earn XP; each level pays gold and unlocks shop tiers (`reqLevel` per upgrade in
  `js/config.js`). Masteries (tiered goals; progress restarts from zero after every tier) pay gold and permanent multipliers. Existing unlocked upgrades stay unlocked.
- **Balance**: golden apples pay 2 gold (× Gold Multiplier) and every run pays 1 gold per 5 apples eaten.
  Harder settings (faster, smaller board, more growth, fewer apples) multiply points; the current bonus
  is shown in the System panel. Each *Expand* costs 12% more than the last (`costGrowth` in `js/config.js`).
- **Offline / installable**: on https the service worker caches the game. It serves from cache and updates
  in the background, so a new deploy appears on the *next* visit. Bump `CACHE` in `sw.js` to force a refresh.
- To get a link preview image when sharing, add
  `<meta property="og:image" content="https://<username>.github.io/<repo>/assets/icon-512.png">` to `index.html`.
