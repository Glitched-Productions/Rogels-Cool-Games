(() => {
  const scriptUrl = document.currentScript?.src;
  if (!scriptUrl || document.getElementById("rcg-navigation")) return;

  const siteRoot = new URL(".", scriptUrl);
  const path = value => new URL(value, siteRoot).href;

  const embedGames = {
    "moto-x3m": {
      title: "Moto X3M",
      url: "https://account.englishbridalcouture.com/resources/semag/motox3m/index.html"
    },
    "moto-x3m-2": {
      title: "Moto X3M 2",
      url: "https://account.englishbridalcouture.com/resources/semag/motox3m2/index.html"
    },
    "moto-x3m-3": {
      title: "Moto X3M 3",
      url: "https://account.englishbridalcouture.com/resources/semag/motox3m3/index.html"
    },
    "moto-x3m-spooky-land": {
      title: "Moto X3M Spooky Land",
      url: "https://account.englishbridalcouture.com/resources/semag/motox3m-spooky/index.html"
    },
    "moto-x3m-pool-party": {
      title: "Moto X3M Pool Party",
      url: "https://account.englishbridalcouture.com/resources/semag/motox3m-pool/index.html"
    },
    "moto-x3m-winter": {
      title: "Moto X3M Winter",
      url: "https://account.englishbridalcouture.com/resources/semag/motox3m-winter/index.html"
    },
    "age-of-war-2": {
      title: "Age of War 2",
      url: "https://account.englishbridalcouture.com/resources/semag/aow2/index.html"
    },
    "basketball-stars": {
      title: "Basketball Stars",
      url: "https://account.englishbridalcouture.com/resources/semag/basketball-stars/index.html"
    },
    "bergen-trucking": {
      title: "Bergen Trucking",
      url: "https://account.englishbridalcouture.com/resources/semag/bergentruck/index.html"
    },
    "buckshot-roulette": {
      title: "Buckshot Roulette",
      url: "https://account.englishbridalcouture.com/resources/semag/buckshot-roulette/index.html"
    },
    "gta-vice-city": {
      title: "GTA Vice City",
      url: "https://account.englishbridalcouture.com/resources/semag/gtavc/index.html"
    },
    "oregon-trail": {
      title: "Oregon Trail",
      url: "https://archive.org/embed/msdos_Oregon_Trail_The_1990"
    },
    "pvz-gardenless": {
      title: "PVZ Gardenless",
      url: "https://account.englishbridalcouture.com/resources/semag/pvzge/index.html"
    },
    "solitaire": {
      title: "Solitaire",
      url: "https://foss-card-games.github.io/Solitairey/"
    },
    "they-are-coming": {
      title: "They Are Coming",
      url: "https://account.englishbridalcouture.com/resources/semag/theyarecoming/index.html"
    },
    "undertale": {
      title: "Undertale",
      url: "https://wigdos-inc.github.io/Undertale-HTML/"
    },
    "deltarune": {
      title: "Deltarune",
      url: "https://byalvaro19.github.io/deltarune/"
    }
  };
  window.RCG_EMBED_GAMES = embedGames;

  const viewer = document.getElementById("rcg-game-frame");
  if (viewer) {
    const game = embedGames[new URL(location.href).searchParams.get("game")];
    if (game) {
      document.title = `${game.title} - Rogels Cool Games`;
      viewer.title = game.title;
      viewer.src = game.url;
    } else {
      document.title = "Game not found - Rogels Cool Games";
      const errEl = document.getElementById("rcg-game-error");
      if (errEl) errEl.hidden = false;
    }
  }

  let pageTitle = document.title;
  let tabDisguiseEnabled = false;
  const tabIconId = "rcg-tab-disguise-icon";
  window.RCG_setTabDisguise = enabled => {
    tabDisguiseEnabled = enabled;
    document.title = enabled ? "Home - Classroom" : pageTitle;
    document.getElementById(tabIconId)?.remove();
    if (enabled) {
      const icon = document.createElement("link");
      icon.id = tabIconId;
      icon.rel = "shortcut icon";
      icon.type = "image/png";
      icon.href = "https://ssl.gstatic.com/classroom/favicon.png?rcg=1";
      document.head.appendChild(icon);
    }
  };
  try {
    tabDisguiseEnabled = localStorage.getItem("rcg-tab-disguise") === "true";
  } catch {}
  window.RCG_setTabDisguise(tabDisguiseEnabled);

  const titleEl = document.querySelector("title");
  if (titleEl) {
    new MutationObserver(() => {
      if (tabDisguiseEnabled && document.title !== "Home - Classroom") {
        pageTitle = document.title;
        document.title = "Home - Classroom";
      }
    }).observe(titleEl, { childList: true, subtree: true, characterData: true });
  }

  const groups = [
    {
      label: "My Games",
      games: [
        ["Flappy Bird", "Games/MyGames/FlappyBird.html"],
        ["Road Crossing", "Games/MyGames/CrossyRoad-NEW/index.html"],
        ["Slither Snake", "Games/MyGames/SlitherSnake-NEW/index.html"],
        ["Better Chess", "Games/MyGames/BetterChess.html"],
        ["Quoridor", "Games/MyGames/Quoridor-NEW/index.html"]
      ]
    },
    {
      label: "Moto X3M",
      games: [
        ["Moto X3M", "Games/MotoX3M/Normal.html"],
        ["Moto X3M 2", "Games/MotoX3M/2.html"],
        ["Moto X3M 3", "Games/MotoX3M/3.html"],
        ["Spooky Land", "Games/MotoX3M/SpookyLand.html"],
        ["Pool Party", "Games/MotoX3M/PoolParty.html"],
        ["Winter", "Games/MotoX3M/Winter.html"]
      ]
    },
    {
      label: "Other Games",
      games: [
        ["Age of War 2", "Games/Others/Age Of War 2.html"],
        ["Basketball Stars", "Games/Others/BasketBall Stars.html"],
        ["Bergen Trucking", "Games/Others/BergenTrucking.html"],
        ["Buckshot Roulette", "Games/Others/Buckshot Roullete.html"],
        ["Friday Night Funkin", "Games/Others/FNF.html"],
        ["GTA Vice City", "Games/Others/GTA Vice City.html"],
        ["Oregon Trail", "Games/Others/Oregon Trail.html"],
        ["PolyTrack", "Games/Others/PolyTrack.html"],
        ["PVZ Gardenless", "Games/Others/PVZ Gardenless.html"],
        ["Solitaire", "Games/Others/Solitare.html"],
        ["They Are Coming", "Games/Others/They Are Coming.html"],
        ["Vs Shaggy FNF", "Games/Others/VsShaggy/index.html"]
      ]
    },
    {
      label: "TobyFox",
      games: [
        ["Undertale", "Games/TobyFox'sGames/Undertale.html"],
        ["Deltarune", "Games/TobyFox'sGames/Deltarune.html"]
      ]
    },
    {
      label: "Game Sites",
      games: [
        ["1001Games", "ProxiedSites/1001Games.html"],
        ["CrazyGames", "ProxiedSites/CrazyGames.html"],
        ["M4ZZXIP (Partner)", "M4ZZXIP.html"],
        ["Newgrounds", "ProxiedSites/Newgrounds.html"],
        ["Scratch", "ProxiedSites/Scratch.html"],
        ["SilverGames", "ProxiedSites/SilverGames.html"],
        ["Snokido", "ProxiedSites/Snokido.html"],
        ["Y8", "ProxiedSites/Y8.html"],
        ["KBHGames", "ProxiedSites/KBHGames.html"]
      ]
    }
  ];

  // Clean inline SVG icons
  // Signing in brings you back to the page you were on.
  const accountHref = () => path("login.html") + "?back=" + encodeURIComponent(location.href);
  const icons = {
    chevron: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
    settings: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>`,
    account: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>`,
    fullscreen: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>`,
    minimize: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/></svg>`,
    close: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
    menuDown: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`
  };

  const host = document.createElement("div");
  host.id = "rcg-navigation";
  host.style.cssText = "position:fixed;inset:0 0 auto;z-index:2147483647;pointer-events:none";
  const siteThemes = ["midnight", "ocean", "sunset", "forest", "light"];
  const getSiteTheme = () => {
    try {
      const savedTheme = localStorage.getItem("rcg-nav-theme");
      return siteThemes.includes(savedTheme) ? savedTheme : "midnight";
    } catch {
      return "midnight";
    }
  };
  const initialTheme = getSiteTheme();
  document.documentElement.setAttribute("data-rcg-theme", initialTheme);
  host.setAttribute("theme", initialTheme);
  let initialGradients = false;
  try {
    initialGradients = localStorage.getItem("rcg-nav-gradients") === "true";
  } catch {}
  if (initialGradients) {
    document.documentElement.setAttribute("data-rcg-gradients", "true");
    host.setAttribute("gradients", "true");
  }
  const shadow = host.attachShadow({ mode: "open" });

  shadow.innerHTML = `
    <style>
      :host {
        --bg-glass: rgba(22, 27, 34, 0.96);
        --bg-panel: rgba(13, 17, 23, 0.98);
        --border-subtle: #30363d;
        --border-highlight: #484f58;
        --accent: #2f81f7;
        --accent-glow: rgba(47, 129, 247, 0.16);
        --accent-light: #58a6ff;
        --text-main: #e6edf3;
        --text-muted: #8b949e;
        --accent-strong: #2f81f7;
        --surface-hover: #21262d;
        --tab-active-bg: rgba(47, 129, 247, 0.12);
        --tab-active-border: rgba(47, 129, 247, 0.4);
        --link-text: #e6edf3;
        --link-hover-bg: rgba(47, 129, 247, 0.12);
        --link-hover-border: rgba(47, 129, 247, 0.4);
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: var(--text-main);
        -webkit-font-smoothing: antialiased;
      }
      :host([theme="ocean"]) {
        --bg-glass: rgba(8, 24, 34, 0.88);
        --bg-panel: rgba(10, 30, 42, 0.96);
        --border-subtle: rgba(125, 211, 252, 0.13);
        --border-highlight: rgba(125, 211, 252, 0.28);
        --accent: #0891b2;
        --accent-glow: rgba(6, 182, 212, 0.25);
        --accent-light: #67e8f9;
        --accent-strong: #22d3ee;
        --tab-active-bg: rgba(8, 145, 178, 0.22);
        --tab-active-border: rgba(103, 232, 249, 0.38);
        --link-hover-bg: rgba(8, 145, 178, 0.18);
        --link-hover-border: rgba(103, 232, 249, 0.38);
      }
      :host([theme="sunset"]) {
        --bg-glass: rgba(35, 18, 24, 0.88);
        --bg-panel: rgba(42, 22, 30, 0.96);
        --border-subtle: rgba(253, 186, 116, 0.13);
        --border-highlight: rgba(253, 186, 116, 0.28);
        --accent: #ea580c;
        --accent-glow: rgba(249, 115, 22, 0.25);
        --accent-light: #fdba74;
        --accent-strong: #fb923c;
        --tab-active-bg: rgba(234, 88, 12, 0.2);
        --tab-active-border: rgba(253, 186, 116, 0.38);
        --link-hover-bg: rgba(234, 88, 12, 0.16);
        --link-hover-border: rgba(253, 186, 116, 0.38);
      }
      :host([theme="forest"]) {
        --bg-glass: rgba(12, 29, 23, 0.88);
        --bg-panel: rgba(17, 39, 30, 0.96);
        --border-subtle: rgba(134, 239, 172, 0.13);
        --border-highlight: rgba(134, 239, 172, 0.28);
        --accent: #16a34a;
        --accent-glow: rgba(34, 197, 94, 0.24);
        --accent-light: #86efac;
        --accent-strong: #4ade80;
        --tab-active-bg: rgba(22, 163, 74, 0.2);
        --tab-active-border: rgba(134, 239, 172, 0.38);
        --link-hover-bg: rgba(22, 163, 74, 0.16);
        --link-hover-border: rgba(134, 239, 172, 0.38);
      }
      :host([theme="light"]) {
        --bg-glass: rgba(255, 255, 255, 0.98);
        --bg-panel: rgba(255, 255, 255, 0.98);
        --border-subtle: #d0d7de;
        --border-highlight: #afb8c1;
        --accent: #0969da;
        --accent-glow: rgba(9, 105, 218, 0.12);
        --accent-light: #0969da;
        --accent-strong: #0550ae;
        --text-main: #1f2328;
        --text-muted: #656d76;
        --surface-hover: #f6f8fa;
        --tab-active-bg: rgba(9, 105, 218, 0.08);
        --tab-active-border: rgba(9, 105, 218, 0.35);
        --link-text: #1f2328;
        --link-hover-bg: rgba(9, 105, 218, 0.08);
        --link-hover-border: rgba(9, 105, 218, 0.35);
      }
      :host([gradients="true"]) .brand-mark,
      :host([gradients="true"]) .account-link {
        background: linear-gradient(135deg, var(--accent), var(--accent-strong));
      }
      * { box-sizing: border-box; }
      button, a { font: inherit; color: inherit; }

      /* Floating Dock Bar */
      .dock-wrapper {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 12px 16px 0;
      }

      .bar {
        position: relative;
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        max-width: 1040px;
        height: 54px;
        padding: 0 10px 0 14px;
        border: 1px solid var(--border-subtle);
        border-radius: 8px;
        background: var(--bg-glass);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.16);
        pointer-events: auto;
        transition: border-color 0.2s ease, box-shadow 0.2s ease;
      }

      .brand {
        display: flex;
        align-items: center;
        gap: 10px;
        flex: none;
        text-decoration: none;
        font-size: 13.5px;
        font-weight: 700;
        letter-spacing: -0.02em;
        color: var(--text-main);
        padding-right: 4px;
        transition: opacity 0.15s ease;
      }
      .brand:hover { opacity: 0.9; }

      .brand-mark {
        display: grid;
        place-items: center;
        width: 30px;
        height: 30px;
        border-radius: 6px;
        background: var(--accent);
        box-shadow: none;
        color: #fff;
        font-size: 14px;
        font-weight: 900;
      }

      .divider {
        width: 1px;
        height: 20px;
        background: var(--border-subtle);
        flex: none;
      }

      /* Navigation Tabs */
      .tabs {
        display: flex;
        align-items: center;
        gap: 4px;
        flex: 1;
        min-width: 0;
        overflow-x: auto;
        scrollbar-width: none;
        padding: 4px 0;
      }
      .tabs::-webkit-scrollbar { display: none; }

      .tab {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 34px;
        padding: 0 12px;
        border: 1px solid transparent;
        border-radius: 6px;
        background: transparent;
        color: var(--text-muted);
        font-size: 12.5px;
        font-weight: 600;
        white-space: nowrap;
        cursor: pointer;
        transition: all 0.16s cubic-bezier(0.2, 0, 0, 1);
      }
      .tab:hover {
        color: var(--text-main);
        background: var(--surface-hover);
      }
      .tab[aria-selected="true"] {
        color: var(--text-main);
        background: var(--tab-active-bg);
        border-color: var(--tab-active-border);
        box-shadow: 0 2px 8px var(--accent-glow);
      }

      .tab-arrow {
        display: grid;
        place-items: center;
        opacity: 0.65;
        transition: transform 0.2s cubic-bezier(0.2, 0, 0, 1), opacity 0.2s ease;
      }
      .tab[aria-selected="true"] .tab-arrow {
        transform: rotate(180deg);
        opacity: 1;
        color: var(--accent-light);
      }

      /* Action Buttons */
      .actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex: none;
      }

      .control {
        display: grid;
        place-items: center;
        width: 34px;
        height: 34px;
        border: 1px solid var(--border-subtle);
        border-radius: 6px;
        background: transparent;
        color: var(--text-muted);
        text-decoration: none;
        cursor: pointer;
        transition: all 0.16s ease;
      }
      .control:hover {
        color: var(--text-main);
        background: var(--surface-hover);
        border-color: var(--border-highlight);
        transform: translateY(-1px);
      }
      .control:active { transform: translateY(0); }

      .account-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        width: auto;
        min-width: 82px;
        padding: 0 9px;
        border-color: #2ea043;
        background: #238636;
        box-shadow: none;
        color: #fff;
        font-size: 11.5px;
        font-weight: 700;
      }
      .account-link:hover {
        background: #2ea043;
        border-color: #2ea043;
        box-shadow: 0 4px 16px var(--accent-glow);
        color: #fff;
      }

      .tab:focus-visible, .control:focus-visible, .game-link:focus-visible, .panel-close:focus-visible, .edge:focus-visible {
        outline: 2px solid var(--accent-light);
        outline-offset: 2px;
      }

      /* Popover Panel */
      .panel {
        width: 100%;
        max-width: 840px;
        margin-top: 10px;
        padding: 20px;
        border: 1px solid var(--border-highlight);
        border-radius: 8px;
        background: var(--bg-panel);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
        pointer-events: auto;
        transform-origin: top center;
        animation: panelEnter 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .panel[hidden] { display: none; }

      @keyframes panelEnter {
        from {
          opacity: 0;
          transform: translateY(-8px) scale(0.985);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      .panel-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 16px;
        padding-bottom: 14px;
        border-bottom: 1px solid var(--border-subtle);
      }

      .panel-title-wrap {
        display: flex;
        align-items: baseline;
        gap: 10px;
      }

      .panel-title {
        margin: 0;
        font-size: 16px;
        font-weight: 700;
        letter-spacing: -0.02em;
        color: var(--text-main);
      }

      .panel-badge {
        padding: 2px 8px;
        border-radius: 99px;
        background: var(--tab-active-bg);
        border: 1px solid var(--tab-active-border);
        color: var(--accent-light);
        font-size: 11px;
        font-weight: 600;
      }

      .panel-description {
        margin: 4px 0 0;
        color: var(--text-muted);
        font-size: 12.5px;
      }

      .panel-close {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        border: 1px solid var(--border-subtle);
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.04);
        color: var(--text-muted);
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .panel-close:hover {
        background: var(--surface-hover);
        color: var(--text-main);
      }

      /* Game Grid */
      .game-list {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
        gap: 8px;
        max-height: min(60vh, 420px);
        overflow-y: auto;
        padding-right: 2px;
      }
      .game-list::-webkit-scrollbar { width: 5px; }
      .game-list::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.15);
        border-radius: 99px;
      }

      .game-link {
        display: flex;
        align-items: center;
        padding: 10px 13px;
        border: 1px solid var(--border-subtle);
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.025);
        text-decoration: none;
        font-size: 13px;
        font-weight: 550;
        color: var(--link-text);
        transition: all 0.16s cubic-bezier(0.2, 0, 0, 1);
      }

      .game-label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .game-link:hover {
        background: var(--link-hover-bg);
        border-color: var(--link-hover-border);
        color: var(--text-main);
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
      }
      /* Collapsed / Hover Modes */
      .edge {
        display: none;
        position: absolute;
        top: 0;
        left: 50%;
        transform: translateX(-50%);
        align-items: center;
        gap: 6px;
        padding: 5px 14px;
        border: 1px solid var(--border-highlight);
        border-top: 0;
        border-radius: 0 0 12px 12px;
        background: var(--bg-glass);
        backdrop-filter: blur(16px);
        color: var(--text-main);
        font-size: 11.5px;
        font-weight: 600;
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.4);
        cursor: pointer;
        pointer-events: auto;
        transition: background 0.15s ease, padding 0.15s ease;
      }
      .edge:hover {
        background: var(--accent);
        padding-top: 7px;
      }

      .hover-trigger {
        display: none;
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: var(--rcg-reveal-zone, 24px);
        padding: 0;
        border: 0;
        background: transparent;
        color: transparent;
        opacity: 0;
        cursor: pointer;
        pointer-events: auto;
        touch-action: manipulation;
      }

      :host([mode=hover]:not([revealed]):not([pinned]):not([collapsed])) .bar {
        transform: translateY(calc(-100% - 6px));
      }
      :host([mode=hover][revealed]) .bar,
      :host([mode=hover][pinned]) .bar {
        transform: translateY(0);
      }
      :host([mode=hover]:not([revealed]):not([pinned]):not([collapsed])) .hover-trigger {
        display: block;
      }
      :host([collapsed]) .bar {
        transform: translateY(calc(-100% - 24px));
      }
      :host([collapsed]) .edge {
        display: inline-flex;
      }

      /* Responsive */
      @media (max-width: 720px) {
        .dock-wrapper { padding: 8px 10px 0; }
        .bar { height: 48px; gap: 8px; padding: 0 8px 0 10px; border-radius: 14px; }
        .brand-text, .divider { display: none; }
        .tab { height: 32px; padding: 0 9px; font-size: 11.5px; gap: 4px; }
        .control { width: 32px; height: 32px; }
        .panel { padding: 16px; border-radius: 16px; }
      }
      @media (max-width: 440px) {
        .game-list { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
        .game-link { padding: 8px 9px; font-size: 12px; gap: 8px; }
      }

      /* Full-width, compact header with GitHub-inspired surfaces. */
      :host {
        --bg-glass: #010409;
        --bg-panel: #0d1117;
        --border-subtle: #30363d;
        --border-highlight: #484f58;
        --accent: #2f81f7;
        --accent-glow: rgba(47, 129, 247, 0.2);
        --accent-light: #79c0ff;
        --text-main: #e6edf3;
        --text-muted: #8b949e;
        --accent-strong: #58a6ff;
        --surface-hover: rgba(177, 186, 196, 0.12);
        --tab-active-bg: rgba(47, 129, 247, 0.12);
        --tab-active-border: rgba(88, 166, 255, 0.32);
        --link-text: #e6edf3;
        --link-hover-bg: rgba(47, 129, 247, 0.12);
        --link-hover-border: rgba(88, 166, 255, 0.35);
      }
      .dock-wrapper {
        align-items: stretch;
        padding: 0;
      }
      .bar {
        max-width: none;
        height: 62px;
        padding: 0 max(18px, calc((100vw - 1260px) / 2));
        border: 0;
        border-bottom: 1px solid var(--border-subtle);
        border-radius: 0;
        background: #010409;
        box-shadow: none;
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
      }
      .brand-mark {
        width: 32px;
        height: 32px;
        border: 1px solid rgba(240, 246, 252, 0.18);
        border-radius: 50%;
        background: #161b22;
        box-shadow: none;
        font-size: 13px;
      }
      .tab {
        border-radius: 6px;
      }
      .tab[aria-selected="true"] {
        border-color: transparent;
        background: var(--tab-active-bg);
        box-shadow: inset 0 -2px 0 var(--accent-strong);
      }
      .control {
        border-radius: 6px;
        background: transparent;
      }
      .account-link {
        border-color: var(--border-highlight);
        background: #21262d;
        box-shadow: none;
      }
      .account-link:hover {
        border-color: var(--border-highlight);
        background: #30363d;
        box-shadow: none;
      }
      .panel {
        max-width: 980px;
        margin: 8px auto 0;
        border-radius: 10px;
        background: var(--bg-panel);
      }
      .game-link,
      .game-list {
        border-radius: 6px;
      }
      .hover-trigger {
        border-radius: 0 0 8px 8px;
      }

      @media (max-width: 720px) {
        .bar {
          height: 54px;
          padding: 0 10px;
          gap: 6px;
        }
        .actions { gap: 3px; }
        .account-link { min-width: 34px; padding: 0; }
      }
    </style>

    <div class="dock-wrapper">
      <header class="bar" tabindex="-1" aria-label="Game navigation">
        <a class="brand" href="${path("index.html")}">
          <span class="brand-mark" aria-hidden="true">R</span>
          <span class="brand-text">Rogels Games</span>
        </a>
        <div class="divider" aria-hidden="true"></div>
        <nav class="tabs" role="tablist" aria-label="Game categories">
          ${groups.map((group, index) => `
            <button class="tab" type="button" role="tab" id="game-tab-${index}" data-group="${index}" aria-controls="game-links" aria-selected="false" aria-expanded="false" aria-label="${group.label}, ${group.games.length} games">
              <span>${group.label}</span>
              <span class="tab-arrow" aria-hidden="true">${icons.chevron}</span>
            </button>
          `).join("")}
        </nav>
        <div class="divider" aria-hidden="true"></div>
        <div class="actions">
          <a class="control account-link" href="${accountHref()}" aria-label="Account: sign in to keep saves" title="Account">${icons.account}<span>Account</span></a>
          <a class="control settings-link" href="${path("settings.html")}" aria-label="Navigation settings" title="Settings">${icons.settings}</a>
          <button class="control fullscreen" type="button" aria-label="Enter fullscreen" title="Fullscreen">${icons.fullscreen}</button>
          <button class="control hide" type="button" aria-label="Hide navigation" title="Hide navigation">${icons.minimize}</button>
        </div>
      </header>

      <section class="panel" id="game-links" role="tabpanel" aria-labelledby="" hidden>
        <div class="panel-heading">
          <div>
            <div class="panel-title-wrap">
              <h2 class="panel-title">Choose a game</h2>
              <span class="panel-badge">0 games</span>
            </div>
            <p class="panel-description">Select a game to launch it.</p>
          </div>
          <button class="panel-close" type="button" aria-label="Close game tabs">${icons.close}</button>
        </div>
        <div class="game-list"></div>
      </section>
    </div>

    <button class="hover-trigger" type="button" aria-label="Show game navigation">Games</button>
    <button class="edge" type="button" aria-label="Show navigation">${icons.menuDown}<span>Menu</span></button>
  `;
  document.body.appendChild(host);
  window.RCG_setSiteTheme = theme => {
    if (!siteThemes.includes(theme)) return;
    document.documentElement.setAttribute("data-rcg-theme", theme);
    host.setAttribute("theme", theme);
  };
  window.RCG_setGradients = enabled => {
    if (enabled) {
      document.documentElement.setAttribute("data-rcg-gradients", "true");
      host.setAttribute("gradients", "true");
    } else {
      document.documentElement.removeAttribute("data-rcg-gradients");
      host.removeAttribute("gradients");
    }
  };

  const panel = shadow.querySelector(".panel");
  const tabs = [...shadow.querySelectorAll(".tab")];
  const gameList = shadow.querySelector(".game-list");
  const panelTitle = shadow.querySelector(".panel-title");
  const panelBadge = shadow.querySelector(".panel-badge");
  const panelDescription = shadow.querySelector(".panel-description");
  const bar = shadow.querySelector(".bar");
  const hoverAreas = [shadow.querySelector(".hover-trigger"), bar, panel];
  let hoverHideTimer;

  const getMode = () => {
    try {
      return localStorage.getItem("rcg-nav-mode") === "hover" ? "hover" : "always";
    } catch {
      return "always";
    }
  };
  host.setAttribute("mode", getMode());

  try {
    const savedZone = localStorage.getItem("rcg-nav-reveal-zone");
    const revealZone = ["16", "24", "32"].includes(savedZone) ? savedZone : "24";
    host.style.setProperty("--rcg-reveal-zone", `${revealZone}px`);
  } catch {
    host.style.setProperty("--rcg-reveal-zone", "24px");
  }
  window.RCG_setRevealZone = value => host.style.setProperty("--rcg-reveal-zone", `${value}px`);

  const animateBar = updateState => {
    const from = getComputedStyle(bar).transform;
    bar.getAnimations().forEach(animation => animation.cancel());
    updateState();
    const to = getComputedStyle(bar).transform;
    if (from === to) return;
    bar.animate([{ transform: from }, { transform: to }], {
      duration: 420,
      easing: "cubic-bezier(.22,1,.36,1)",
      fill: "both"
    });
  };

  window.RCG_setNavMode = mode => {
    animateBar(() => {
      host.setAttribute("mode", mode);
      host.removeAttribute("collapsed");
      host.removeAttribute("pinned");
      host.removeAttribute("revealed");
    });
  };

  const revealNavigation = () => {
    clearTimeout(hoverHideTimer);
    if (host.getAttribute("mode") === "hover" && !host.hasAttribute("revealed")) {
      animateBar(() => host.setAttribute("revealed", ""));
    }
  };

  const scheduleHideNavigation = () => {
    clearTimeout(hoverHideTimer);
    hoverHideTimer = setTimeout(() => {
      if (host.getAttribute("mode") !== "hover" || host.hasAttribute("pinned")) return;
      animateBar(() => {
        host.removeAttribute("revealed");
        closeGamePanel();
      });
    }, 280);
  };

  hoverAreas.forEach(area => {
    area.addEventListener("pointerenter", revealNavigation);
    area.addEventListener("pointerleave", scheduleHideNavigation);
    area.addEventListener("focusin", revealNavigation);
    area.addEventListener("focusout", scheduleHideNavigation);
  });

  const closeGamePanel = () => {
    panel.hidden = true;
    panel.removeAttribute("aria-labelledby");
    delete panel.dataset.group;
    tabs.forEach(tab => {
      tab.setAttribute("aria-selected", "false");
      tab.setAttribute("aria-expanded", "false");
    });
  };

  const openGameTab = tab => {
    const selected = Number(tab.dataset.group);
    const isOpen = panel.dataset.group === String(selected) && !panel.hidden;
    if (isOpen) {
      closeGamePanel();
      return;
    }

    tabs.forEach(item => {
      const active = item === tab;
      item.setAttribute("aria-selected", String(active));
      item.setAttribute("aria-expanded", String(active));
    });

    gameList.replaceChildren();
    const currentGroup = groups[selected];
    currentGroup.games.forEach(([label, target]) => {
      const link = document.createElement("a");
      link.className = "game-link";
      link.href = path(target);
      const labelElement = document.createElement("span");
      labelElement.className = "game-label";
      labelElement.textContent = label;
      link.appendChild(labelElement);
      gameList.appendChild(link);
    });

    panelTitle.textContent = currentGroup.label;
    panelBadge.textContent = `${currentGroup.games.length} ${currentGroup.games.length === 1 ? "game" : "games"}`;
    panelDescription.textContent = `Browse and launch titles from ${currentGroup.label}.`;
    panel.setAttribute("aria-labelledby", tab.id);
    panel.dataset.group = String(selected);
    panel.hidden = false;
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => openGameTab(tab));
    tab.addEventListener("keydown", event => {
      let nextIndex;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      else return;
      event.preventDefault();
      tabs[nextIndex].focus();
      openGameTab(tabs[nextIndex]);
    });
  });

  // Close panel when clicking outside the navigation host
  document.addEventListener("pointerdown", e => {
    if (!panel.hidden && !host.contains(e.target)) {
      closeGamePanel();
    }
  });

  shadow.querySelector(".panel-close").addEventListener("click", closeGamePanel);

  shadow.querySelector(".hover-trigger").addEventListener("click", () => {
    animateBar(() => {
      host.setAttribute("revealed", "");
      host.setAttribute("pinned", "");
    });
  });

  shadow.querySelector(".hide").addEventListener("click", () => {
    animateBar(() => {
      host.setAttribute("collapsed", "");
      host.removeAttribute("pinned");
      host.removeAttribute("revealed");
      closeGamePanel();
    });
  });

  shadow.querySelector(".edge").addEventListener("click", () => {
    animateBar(() => {
      host.removeAttribute("collapsed");
      host.setAttribute("pinned", "");
      host.setAttribute("revealed", "");
    });
    bar.focus();
  });

  shadow.querySelector(".fullscreen").addEventListener("click", async () => {
    const fullscreenButton = shadow.querySelector(".fullscreen");
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      fullscreenButton.setAttribute("aria-label", "Fullscreen unavailable");
      fullscreenButton.title = "Fullscreen unavailable";
      setTimeout(() => {
        const label = document.fullscreenElement ? "Exit fullscreen" : "Enter fullscreen";
        fullscreenButton.setAttribute("aria-label", label);
        fullscreenButton.title = label;
      }, 2000);
    }
  });

  document.addEventListener("fullscreenchange", () => {
    const fullscreenButton = shadow.querySelector(".fullscreen");
    const label = document.fullscreenElement ? "Exit fullscreen" : "Enter fullscreen";
    fullscreenButton.setAttribute("aria-label", label);
    fullscreenButton.title = label;
  });
})();