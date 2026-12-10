/* ==========================================================================
   storage.js — save / load (with migration from the old v1 save) + wallet
   ========================================================================== */
(function (S) {
    'use strict';

    const C = S.config;
    let wiping = false;
    let timer = 0;

    function read(key) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
    }

    const num = (v, fallback, min = 0) => (typeof v === 'number' && isFinite(v) ? Math.max(min, v) : fallback);

    function load() {
        const state = {
            coins: C.startingGold,
            highScore: 0,
            runs: 0,
            totalApples: 0,
            totalGolden: 0,
            xp: 0,
            modded: false,
            wins: 0,
            bestLength: 0,
            masteries: {},
            mprog: {},              // progress toward each mastery's *current* tier
            muted: false,
            showDpad: true,
            upgrades: null          // raw; sanitised by shop.hydrate()
        };

        let saved = read(C.storageKey);
        if (!saved) {
            const legacy = read(C.legacyKey);   // { coins, highScore, shopState }
            if (legacy) saved = { coins: legacy.coins, highScore: legacy.highScore, upgrades: legacy.shopState };
        }
        if (saved && typeof saved === 'object') {
            state.coins = num(saved.coins, state.coins);
            state.highScore = num(saved.highScore, 0);
            state.runs = Math.floor(num(saved.runs, 0));
            state.totalApples = Math.floor(num(saved.totalApples, 0));
            state.totalGolden = Math.floor(num(saved.totalGolden, 0));
            state.xp = Math.floor(num(saved.xp, 0));
            state.modded = saved.modded === true;
            state.wins = Math.floor(num(saved.wins, 0));
            state.bestLength = Math.floor(num(saved.bestLength, 0));
            if (saved.masteries && typeof saved.masteries === 'object') {
                C.masteries.forEach(m => { state.masteries[m.id] = Math.min(m.tiers.length, Math.floor(num(saved.masteries[m.id], 0))); });
            }
            if (saved.mprog && typeof saved.mprog === 'object') {
                C.masteries.forEach(m => { state.mprog[m.id] = Math.floor(num(saved.mprog[m.id], 0)); });
            }
            state.muted = saved.muted === true;
            state.showDpad = saved.showDpad !== false;
            state.upgrades = saved.upgrades && typeof saved.upgrades === 'object' ? saved.upgrades : null;
        }
        return state;
    }

    function save() {
        if (wiping) return;
        clearTimeout(timer);
        const s = S.state;
        const data = {
            v: C.version,
            coins: s.coins,
            highScore: s.highScore,
            runs: s.runs,
            totalApples: s.totalApples,
            totalGolden: s.totalGolden,
            xp: s.xp,
            modded: s.modded,
            masteries: s.masteries,
            mprog: s.mprog,
            wins: s.wins,
            bestLength: s.bestLength,
            muted: s.muted,
            showDpad: s.showDpad,
            upgrades: S.shop ? S.shop.serialize() : s.upgrades
        };
        try { localStorage.setItem(C.storageKey, JSON.stringify(data)); } catch (e) { /* private mode / quota: ignore */ }
    }

    function saveSoon() {
        clearTimeout(timer);
        timer = setTimeout(save, 250);
    }

    function wipe() {
        wiping = true;
        clearTimeout(timer);
        // Only remove OUR keys — other games on the same github.io domain share localStorage.
        try {
            localStorage.removeItem(C.storageKey);
            localStorage.removeItem(C.legacyKey);
        } catch (e) { /* ignore */ }
    }

    S.storage = { save, saveSoon, wipe };
    S.state = load();

    // --- wallet ----------------------------------------------------------
    S.wallet = {
        canAfford: (n) => S.state.coins >= n,
        add(n) {
            S.state.coins += n;
            S.bus.emit('coins', S.state.coins);
            saveSoon();
        },
        spend(n) {
            if (S.state.coins < n) return false;
            S.state.coins -= n;
            S.bus.emit('coins', S.state.coins);
            saveSoon();
            return true;
        }
    };

    window.addEventListener('pagehide', save);

})(window.Slither);
