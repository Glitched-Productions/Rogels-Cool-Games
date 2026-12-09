/* Save data. Everything is validated on load so a broken save never breaks the game. */
(function (CR) {
  'use strict';

  const defaults = () => ({
    coins: 0,
    highscore: 0,
    unlockedSkins: ['white'],
    currentSkin: 'white',
    settings: { sound: true, shake: true },
    missions: []             // [{ id, progress }]
  });

  const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

  function sanitize(raw) {
    const data = defaults();
    if (!raw || typeof raw !== 'object') return data;

    const skinIds = CR.SKINS.map((s) => s.id);
    data.coins = count(raw.coins);
    data.highscore = count(raw.highscore);

    if (Array.isArray(raw.unlockedSkins)) {
      const owned = raw.unlockedSkins.filter((id) => skinIds.includes(id));
      data.unlockedSkins = Array.from(new Set(['white', ...owned]));
    }
    if (data.unlockedSkins.includes(raw.currentSkin)) data.currentSkin = raw.currentSkin;

    if (raw.settings && typeof raw.settings === 'object') {
      for (const key of Object.keys(data.settings)) {
        if (typeof raw.settings[key] === 'boolean') data.settings[key] = raw.settings[key];
      }
    }
    if (Array.isArray(raw.missions)) {
      data.missions = raw.missions
        .filter((m) => m && CR.MISSIONS.some((d) => d.id === m.id))
        .slice(0, 3)
        .map((m) => ({ id: m.id, progress: count(m.progress) }));
    }
    return data;
  }

  function load() {
    try {
      return sanitize(JSON.parse(localStorage.getItem(CR.CONFIG.saveKey)));
    } catch (e) {
      return defaults();
    }
  }

  CR.save = load();

  CR.persist = function () {
    try {
      localStorage.setItem(CR.CONFIG.saveKey, JSON.stringify(CR.save));
    } catch (e) {
      /* storage blocked: progress lasts for this visit only */
    }
  };

  CR.resetSave = function () {
    const settings = CR.save.settings;
    CR.save = defaults();
    CR.save.settings = settings;
    CR.persist();
  };
})(window.CR);
