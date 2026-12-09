# Road Crossing

A voxel road-crossing game built with plain HTML, CSS and JavaScript (Three.js). No build step.
Fan-made, not affiliated with Hipster Whale.

## Location

This game lives at `Games/MyGames/CrossyRoad-NEW` in the Rogel's Cool Games site.
The main library and game navigation link to it from there. Its game assets stay
together in this folder, and it keeps the same original game styling.

To test on your computer first, just open `index.html` in a browser.

## Controls

| Action     | Keyboard             | Touch                  |
|------------|----------------------|------------------------|
| Hop        | Arrows / WASD, Space | Tap, or swipe a way    |
| Pause      | P or Esc             | Pause button           |
| Admin menu | Z                    | Hold bottom-right corner for 1 second |

## Changing things

| To change...                    | Edit                |
|---------------------------------|---------------------|
| Admin password, speeds, timers  | `js/config.js`      |
| Skin names and prices, missions | `js/config.js`      |
| How characters and cars look    | `js/models.js`      |
| Map generation and traffic      | `js/world.js`       |
| Colours of menus                | `css/style.css`     |

The admin password is readable by anyone who views your source code, so treat it as a
secret cheat menu rather than real security.

When you add a new file to the game, also list it in `sw.js` so it works offline.

## Third-party

- [Three.js](https://threejs.org) r149, MIT licence (`vendor/three.LICENSE.txt`)
- Lilita One font, SIL Open Font Licence (`vendor/lilita-one.LICENSE.txt`)
