# Rogel's Cool Quoridor

A browser version of the Quoridor board game. Play against a computer opponent with adjustable difficulty, or against a friend on the same device. It is plain HTML, CSS and JavaScript with no build step and no CDN dependencies.

## Location

This game lives at `Games/MyGames/Quoridor-NEW` in the Rogel's Cool Games site.
The main library and game navigation link to it from there; it shares the site's
global theme and navigation, while keeping its own game files together.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure and site integration |
| `style.css` | All styling |
| `engine.js` | Rules: moves, jumps, wall legality, path finding |
| `ai.js` | Computer opponent (negamax with alpha-beta pruning) |
| `worker.js` | Runs the AI in a Web Worker so the page never freezes |
| `sound.js` | Synthesized sound effects |
| `ui.js` | Board drawing, input, game flow |
| `favicon.svg` | Tab icon |

## Notes

- Web Workers need the site to be served over http(s), which GitHub Pages does. If you open `index.html` straight from disk and the browser blocks the worker, the game automatically falls back to running the AI on the main thread.
- Settings (mode, difficulty, who moves first, sound) are saved in the browser's local storage.
- Shortcuts: `U` undo, `N` new game, `M` mute.
