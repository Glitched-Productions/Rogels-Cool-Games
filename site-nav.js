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
      document.getElementById("rcg-game-error").hidden = false;
    }
  }

  const groups = [
    {
      label: "My Games",
      games: [
        ["Flappy Bird", "Games/MyGames/FlappyBird.html"],
        ["Road Crossing", "Games/MyGames/RoadCrossing.html"],
        ["Slither Snake", "Games/MyGames/SlitherSnake.html"],
        ["Better Chess", "Games/MyGames/BetterChess.html"],
        ["Quoridor", "Games/MyGames/Quoridor.html"]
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
        ["They Are Coming", "Games/Others/They Are Coming.html"]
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
        ["Newgrounds", "ProxiedSites/Newgrounds.html"],
        ["Scratch", "ProxiedSites/Scratch.html"],
        ["SilverGames", "ProxiedSites/SilverGames.html"],
        ["Snokido", "ProxiedSites/Snokido.html"],
        ["Y8", "ProxiedSites/Y8.html"]
      ]
    }
  ];

  const host = document.createElement("div");
  host.id = "rcg-navigation";
  host.style.cssText = "position:fixed;inset:0 0 auto;z-index:2147483647;pointer-events:none";
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      :host{font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#f8fafc}
      *{box-sizing:border-box}
      .bar{position:relative;display:flex;align-items:center;gap:8px;min-height:54px;padding:8px 12px;background:rgba(15,23,42,.96);border-bottom:1px solid rgba(148,163,184,.24);box-shadow:0 8px 24px rgba(0,0,0,.24);backdrop-filter:blur(14px);pointer-events:auto;transition:transform .2s ease}
      .brand{color:#fff;text-decoration:none;font-size:13px;font-weight:800;white-space:nowrap;margin-right:4px}
      .tabs{display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:thin;flex:1}
      button,a{font:inherit}
      .tab,.control,.game-link{border:1px solid transparent;border-radius:8px;background:transparent;color:#cbd5e1;text-decoration:none;cursor:pointer;white-space:nowrap}
      .tab{padding:8px 10px;font-size:12px}
      .tab:hover,.tab[aria-pressed=true],.control:hover,.game-link:hover{background:#334155;color:#fff}
      .tab[aria-pressed=true]{border-color:#6366f1}
      .control{padding:7px 9px;border-color:#475569;font-size:12px}
      .hide{font-size:17px;line-height:1;padding:7px 10px}
      .panel,.settings{position:absolute;top:calc(100% + 6px);right:60px;max-width:min(760px,calc(100vw - 24px));padding:10px;background:rgba(15,23,42,.98);border:1px solid #475569;border-radius:12px;box-shadow:0 12px 35px rgba(0,0,0,.42);pointer-events:auto}
      .panel{left:12px;right:auto;display:flex;gap:6px;overflow-x:auto}
      .game-link{display:block;padding:8px 10px;font-size:12px}
      .settings{right:12px;width:min(280px,calc(100vw - 24px));display:grid;gap:12px;font-size:13px}
      .setting-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
      select{max-width:145px;padding:6px;border-radius:7px;background:#1e293b;color:#fff;border:1px solid #475569;font:inherit}
      .message{margin:0;color:#fca5a5;font-size:12px}
      .edge{position:absolute;top:0;left:50%;transform:translateX(-50%);padding:4px 14px;border:0;border-radius:0 0 10px 10px;background:#312e81;color:white;font:600 11px system-ui,sans-serif;cursor:pointer;pointer-events:auto}
      .hover-trigger{display:none;position:absolute;top:0;left:50%;transform:translateX(-50%);padding:5px 14px;border:0;border-radius:0 0 10px 10px;background:#312e81;color:white;font:600 12px system-ui,sans-serif;cursor:pointer;pointer-events:auto}
      :host([mode=hover]:not([revealed]):not([pinned]):not([collapsed])) .bar{transform:translateY(calc(-100% + 7px))}
      :host([mode=hover][revealed]) .bar,:host([mode=hover][pinned]) .bar{transform:translateY(0)}
      :host([mode=hover]:not([revealed]):not([pinned]):not([collapsed])) .hover-trigger{display:block}
      :host([collapsed]) .bar{transform:translateY(-110%)}
      :host([collapsed]) .edge{display:block}
      .edge{display:none}
      @media(max-width:600px){.bar{gap:4px;padding:7px 8px;min-height:50px}.brand{font-size:11px}.tab{padding:7px;font-size:11px}.control{padding:7px;font-size:11px}}
      @media(prefers-reduced-motion:reduce){.bar{transition:none}}
    </style>
    <header class="bar" tabindex="-1" aria-label="Game navigation">
      <a class="brand" href="${path("index.html")}">Rogels Cool Games</a>
      <nav class="tabs" aria-label="Game categories">
        ${groups.map((group, index) => `<button class="tab" type="button" data-group="${index}" aria-controls="game-links" aria-pressed="false">${group.label}</button>`).join("")}
      </nav>
      <button class="control settings-toggle" type="button" aria-expanded="false" aria-label="Navigation settings">⚙</button>
      <button class="control hide" type="button" aria-label="Hide navigation" title="Hide navigation">−</button>
    </header>
    <button class="hover-trigger" type="button" aria-label="Show game navigation">Games</button>
    <button class="edge" type="button" aria-label="Show navigation">Show menu</button>
    <div class="panel" id="game-links" hidden></div>
    <section class="settings" hidden aria-label="Navigation settings">
      <label class="setting-row" for="nav-mode">Navigation display
        <select id="nav-mode"><option value="hover">Show on hover</option><option value="always">Always show</option></select>
      </label>
      <button class="control fullscreen" type="button">Enter fullscreen</button>
      <p class="message" role="status" hidden></p>
    </section>
  `;
  document.body.appendChild(host);

  const panel = shadow.querySelector(".panel");
  const tabs = [...shadow.querySelectorAll(".tab")];
  const settings = shadow.querySelector(".settings");
  const settingsToggle = shadow.querySelector(".settings-toggle");
  const modeSelect = shadow.querySelector("#nav-mode");
  const message = shadow.querySelector(".message");
  const hoverAreas = [shadow.querySelector(".hover-trigger"), shadow.querySelector(".bar"), panel, settings];
  let hoverHideTimer;

  const getMode = () => {
    try {
      return localStorage.getItem("rcg-nav-mode-v2") === "hover" ? "hover" : "always";
    } catch {
      return "always";
    }
  };
  const setMode = mode => {
    host.setAttribute("mode", mode);
    try {
      localStorage.setItem("rcg-nav-mode-v2", mode);
    } catch {
      message.textContent = "Could not save this setting in your browser.";
      message.hidden = false;
    }
    if (mode === "always") {
      host.removeAttribute("collapsed");
      host.removeAttribute("pinned");
      host.removeAttribute("revealed");
    } else {
      host.setAttribute("revealed", "");
    }
  };
  setMode(getMode());
  modeSelect.value = host.getAttribute("mode");

  const revealNavigation = () => {
    clearTimeout(hoverHideTimer);
    if (host.getAttribute("mode") === "hover") host.setAttribute("revealed", "");
  };
  const scheduleHideNavigation = () => {
    clearTimeout(hoverHideTimer);
    hoverHideTimer = setTimeout(() => {
      if (host.getAttribute("mode") !== "hover" || host.hasAttribute("pinned")) return;
      host.removeAttribute("revealed");
      panel.hidden = true;
      settings.hidden = true;
      tabs.forEach(tab => tab.setAttribute("aria-pressed", "false"));
      settingsToggle.setAttribute("aria-expanded", "false");
    }, 250);
  };
  hoverAreas.forEach(area => {
    area.addEventListener("pointerenter", revealNavigation);
    area.addEventListener("pointerleave", scheduleHideNavigation);
    area.addEventListener("focusin", revealNavigation);
    area.addEventListener("focusout", scheduleHideNavigation);
  });

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      const selected = Number(tab.dataset.group);
      const isOpen = panel.dataset.group === String(selected) && !panel.hidden;
      tabs.forEach(item => item.setAttribute("aria-pressed", String(item === tab && !isOpen)));
      panel.replaceChildren();
      if (isOpen) {
        panel.hidden = true;
        delete panel.dataset.group;
        return;
      }
      groups[selected].games.forEach(([label, target]) => {
        const link = document.createElement("a");
        link.className = "game-link";
        link.href = path(target);
        link.textContent = label;
        panel.appendChild(link);
      });
      panel.dataset.group = String(selected);
      panel.hidden = false;
      settings.hidden = true;
      settingsToggle.setAttribute("aria-expanded", "false");
    });
  });

  settingsToggle.addEventListener("click", () => {
    settings.hidden = !settings.hidden;
    panel.hidden = true;
    tabs.forEach(tab => tab.setAttribute("aria-pressed", "false"));
    settingsToggle.setAttribute("aria-expanded", String(!settings.hidden));
  });
  modeSelect.addEventListener("change", () => {
    message.hidden = true;
    setMode(modeSelect.value);
  });
  shadow.querySelector(".hover-trigger").addEventListener("click", () => {
    revealNavigation();
    host.setAttribute("pinned", "");
  });
  shadow.querySelector(".hide").addEventListener("click", () => {
    host.setAttribute("collapsed", "");
    host.removeAttribute("pinned");
    host.removeAttribute("revealed");
    panel.hidden = true;
    settings.hidden = true;
  });
  shadow.querySelector(".edge").addEventListener("click", () => {
    host.removeAttribute("collapsed");
    host.setAttribute("pinned", "");
    host.setAttribute("revealed", "");
    shadow.querySelector(".bar").focus();
  });
  shadow.querySelector(".fullscreen").addEventListener("click", async () => {
    message.hidden = true;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      message.textContent = "Fullscreen is unavailable in this browser or embed.";
      message.hidden = false;
    }
  });
  document.addEventListener("fullscreenchange", () => {
    shadow.querySelector(".fullscreen").textContent = document.fullscreenElement ? "Exit fullscreen" : "Enter fullscreen";
  });
})();
