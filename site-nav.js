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
  } catch {
    // The setting control reports storage errors; keep the page's normal title here.
  }
  window.RCG_setTabDisguise(tabDisguiseEnabled);
  new MutationObserver(() => {
    if (tabDisguiseEnabled && document.title !== "Home - Classroom") {
      pageTitle = document.title;
      document.title = "Home - Classroom";
    }
  }).observe(document.querySelector("title"), { childList: true, subtree: true, characterData: true });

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
      .bar{position:relative;display:flex;align-items:center;gap:14px;width:calc(100% - 32px);max-width:1120px;min-height:60px;margin:0 auto;padding:9px 14px 0;border:1px solid rgba(148,163,184,.2);border-top:0;border-radius:0 0 16px 16px;background:rgba(15,23,42,.97);box-shadow:0 12px 32px rgba(2,6,23,.34);backdrop-filter:blur(16px);pointer-events:auto}
      .brand{display:flex;align-items:center;gap:9px;flex:none;color:#f8fafc;text-decoration:none;font-size:13px;font-weight:750;white-space:nowrap;letter-spacing:-.02em}
      .brand-mark{display:grid;width:30px;height:30px;place-items:center;border:1px solid rgba(165,180,252,.3);border-radius:9px;background:linear-gradient(145deg,#6366f1,#4f46e5);color:#fff;font-size:14px;font-weight:900;box-shadow:0 4px 12px rgba(79,70,229,.25)}
      .tabs{align-self:stretch;display:flex;align-items:stretch;gap:3px;overflow-x:auto;scrollbar-width:none;flex:1;min-width:0}
      .tabs::-webkit-scrollbar{display:none}
      button,a{font:inherit}
      .tab,.control,.game-link,.panel-close{border:1px solid transparent;border-radius:9px;background:transparent;color:#b8c2d4;text-decoration:none;cursor:pointer;white-space:nowrap}
      .tab:focus-visible,.control:focus-visible,.game-link:focus-visible,.panel-close:focus-visible{outline:2px solid #a5b4fc;outline-offset:2px}
      .tab{position:relative;align-self:stretch;display:flex;align-items:center;gap:7px;padding:8px 13px;border-radius:9px 9px 0 0;font-size:12px;font-weight:650;transition:background .16s ease,color .16s ease}
      .tab:hover{background:rgba(148,163,184,.09);color:#fff}
      .tab[aria-selected=true]{border-color:rgba(148,163,184,.17);border-bottom-color:#1b263b;background:#1b263b;color:#fff;box-shadow:inset 0 2px 0 #818cf8}
      .tab-arrow{color:#77849b;font-size:12px;transition:transform .18s ease}
      .tab[aria-selected=true] .tab-arrow{transform:rotate(180deg);color:#a5b4fc}
      .actions{display:flex;align-items:center;gap:5px;flex:none;padding-left:9px;border-left:1px solid rgba(148,163,184,.16)}
      .control{display:grid;min-width:34px;height:34px;place-items:center;padding:0 9px;border-color:rgba(148,163,184,.17);background:rgba(255,255,255,.025);font-size:12px}
      .control:hover{border-color:rgba(165,180,252,.36);background:rgba(129,140,248,.11);color:#fff}
      .hide{font-size:17px;line-height:1}
      .panel{position:absolute;top:calc(100% + 7px);left:0;width:min(820px,calc(100vw - 32px));padding:18px;border:1px solid rgba(148,163,184,.2);border-radius:14px;background:#111b2d;box-shadow:0 20px 46px rgba(2,6,23,.52);pointer-events:auto}
      .panel:not([hidden]){display:block}
      .panel[hidden]{display:none}
      .panel-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:15px;padding-bottom:13px;border-bottom:1px solid rgba(148,163,184,.13)}
      .panel-kicker{display:block;margin-bottom:3px;color:#a5b4fc;font-size:10px;font-weight:750;letter-spacing:.12em;text-transform:uppercase}
      .panel-title{margin:0;color:#fff;font-size:17px;font-weight:750;letter-spacing:-.02em}
      .panel-description{margin:3px 0 0;color:#93a1b7;font-size:12px}
      .panel-close{width:32px;height:32px;border-color:rgba(148,163,184,.16);background:rgba(255,255,255,.04);font-size:19px;line-height:1}
      .panel-close:hover{background:rgba(129,140,248,.15);color:white}
      .game-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}
      .game-link{display:flex;align-items:center;gap:10px;min-height:44px;padding:8px 10px;border-color:rgba(148,163,184,.13);background:rgba(255,255,255,.025);font-size:12px;font-weight:600;transition:border-color .16s ease,background .16s ease,color .16s ease}
      .game-link::before{content:"";width:24px;height:24px;flex:none;border-radius:7px;background:linear-gradient(145deg,rgba(129,140,248,.28),rgba(79,70,229,.12));box-shadow:inset 0 0 0 1px rgba(165,180,252,.18)}
      .game-link::after{content:"›";margin-left:auto;color:#77849b;font-size:17px}
      .game-link:hover{border-color:rgba(165,180,252,.3);background:rgba(129,140,248,.08);color:#fff}
      .edge{position:absolute;top:0;left:50%;transform:translateX(-50%);padding:4px 14px;border:0;border-radius:0 0 10px 10px;background:#312e81;color:white;font:600 11px system-ui,sans-serif;cursor:pointer;pointer-events:auto}
      .hover-trigger{display:none;position:absolute;top:0;left:0;width:100%;height:var(--rcg-reveal-zone,24px);padding:0;border:0;background:transparent;color:transparent;opacity:0;cursor:pointer;pointer-events:auto;touch-action:manipulation}
      :host([mode=hover]:not([revealed]):not([pinned]):not([collapsed])) .bar{transform:translateY(calc(-100% + 7px))}
      :host([mode=hover][revealed]) .bar,:host([mode=hover][pinned]) .bar{transform:translateY(0)}
      :host([mode=hover]:not([revealed]):not([pinned]):not([collapsed])) .hover-trigger{display:block}
      :host([collapsed]) .bar{transform:translateY(-110%)}
      :host([collapsed]) .edge{display:block}
      .edge{display:none}
      @media(max-width:700px){.bar{width:calc(100% - 16px);gap:8px;padding:8px 9px 0;min-height:56px}.brand{gap:6px;font-size:11px}.brand-mark{width:27px;height:27px}.tab{gap:5px;padding:8px 9px;font-size:11px}.settings-link{font-size:0}.settings-link::before{content:"⚙";font-size:14px}.fullscreen{font-size:0}.fullscreen::before{content:"⛶";font-size:16px}.control{min-width:31px;height:31px}}
      @media(max-width:420px){.bar{width:100%;gap:5px;padding-right:7px;padding-left:8px;border-radius:0 0 13px 13px}.brand-text{display:none}.tabs{gap:1px}.tab{gap:4px;padding-right:7px;padding-left:7px;font-size:10px}.panel{left:8px;width:calc(100vw - 16px);padding:14px}.game-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
    </style>
    <header class="bar" tabindex="-1" aria-label="Game navigation">
      <a class="brand" href="${path("index.html")}"><span class="brand-mark" aria-hidden="true">R</span><span class="brand-text">Rogels Games</span></a>
      <nav class="tabs" role="tablist" aria-label="Game categories">
        ${groups.map((group, index) => `<button class="tab" type="button" role="tab" id="game-tab-${index}" data-group="${index}" aria-controls="game-links" aria-selected="false" aria-expanded="false" aria-label="${group.label}, ${group.games.length} games"><span>${group.label}</span><span class="tab-arrow" aria-hidden="true">⌄</span></button>`).join("")}
      </nav>
      <div class="actions">
        <a class="control settings-link" href="${path("settings.html")}" aria-label="Navigation settings" title="Settings">⚙</a>
        <button class="control fullscreen" type="button" aria-label="Enter fullscreen" title="Fullscreen">⛶</button>
        <button class="control hide" type="button" aria-label="Hide navigation" title="Hide navigation">−</button>
      </div>
    </header>
    <button class="hover-trigger" type="button" aria-label="Show game navigation">Games</button>
    <button class="edge" type="button" aria-label="Show navigation">Show menu</button>
    <section class="panel" id="game-links" role="tabpanel" aria-labelledby="" hidden>
      <div class="panel-heading">
        <div>
          <span class="panel-kicker">Games in this tab</span>
          <h2 class="panel-title">Choose a game</h2>
          <p class="panel-description">Pick a game to open it.</p>
        </div>
        <button class="panel-close" type="button" aria-label="Close game tabs">×</button>
      </div>
      <div class="game-list"></div>
    </section>
  `;
  document.body.appendChild(host);

  const panel = shadow.querySelector(".panel");
  const tabs = [...shadow.querySelectorAll(".tab")];
  const gameList = shadow.querySelector(".game-list");
  const panelTitle = shadow.querySelector(".panel-title");
  const panelDescription = shadow.querySelector(".panel-description");
  const bar = shadow.querySelector(".bar");
  const hoverAreas = [shadow.querySelector(".hover-trigger"), shadow.querySelector(".bar"), panel];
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
      duration: 500,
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
        panel.hidden = true;
        tabs.forEach(tab => {
          tab.setAttribute("aria-selected", "false");
          tab.setAttribute("aria-expanded", "false");
        });
      });
    }, 250);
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
    groups[selected].games.forEach(([label, target]) => {
      const link = document.createElement("a");
      link.className = "game-link";
      link.href = path(target);
      link.textContent = label;
      gameList.appendChild(link);
    });
    panelTitle.textContent = groups[selected].label;
    panelDescription.textContent = `Choose one of these ${groups[selected].games.length} games to open it.`;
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
