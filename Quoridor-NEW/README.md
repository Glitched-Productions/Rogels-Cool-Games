# Rogel's Cool Quoridor

A browser version of the Quoridor board game. Play against a computer opponent with adjustable difficulty, or against a friend on the same device. It is plain HTML, CSS and JavaScript with no build step and no CDN dependencies.

## Deploy on GitHub Pages

1. Put every file from this folder in the root of a GitHub repository.
2. Go to **Settings, Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then save.
4. After a minute your game is live at `https://<your-username>.github.io/<repo-name>/`.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure |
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
