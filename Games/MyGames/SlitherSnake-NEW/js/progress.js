/* ==========================================================================
   progress.js — XP, levels and masteries (tiered long-term goals)
   Runs earn XP; levels pay gold, unlock shop tiers and grant permanent multipliers.
   Each mastery tier pays gold and a permanent multiplier too.
   ========================================================================== */
(function (S) {
    'use strict';

    const C = S.config, G = S.game, bus = S.bus;
    const need = (level) => C.xpBase + C.xpStep * level;
    const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

    function info() {
        let xp = S.state.xp, level = 1;
        while (xp >= need(level)) { xp -= need(level); level++; }
        return { level: level, into: xp, need: need(level) };
    }

    // Permanent multipliers from masteries + level milestones.
    function bonus() {
        const b = { score: 0, gold: 0, xp: 0 };
        C.masteries.forEach(function (m) {
            const n = S.state.masteries[m.id] || 0;
            b[m.buff] += m.base * n * (n + 1) / 2;
        });
        const L = info().level;
        Object.keys(C.levelBuffs).forEach(function (k) {
            if (L >= +k) { const x = C.levelBuffs[k]; for (const key in x) b[key] += x[key]; }
        });
        return { score: 1 + b.score, gold: 1 + b.gold, xp: 1 + b.xp };
    }

    function fmtBuff(x) {
        const n = { score: 'score', gold: 'gold', xp: 'XP' };
        return Object.keys(x).map(function (k) { return '+' + Math.round(x[k] * 100) + '% ' + n[k]; }).join(', ');
    }

    function nextMilestone() {
        const L = info().level;
        const k = Object.keys(C.levelBuffs).map(Number).sort(function (a, b) { return a - b; }).find(function (v) { return v > L; });
        return k ? { level: k, text: fmtBuff(C.levelBuffs[k]) } : null;
    }

    const xpForLevel = (L) => { let t = 0; for (let l = 1; l < L; l++) t += need(l); return t; };

    // Mod menu: jump straight to a level (no level gold is paid).
    function setLevel(L) {
        L = Math.max(1, Math.min(999, Math.floor(+L) || 1));
        S.state.xp = xpForLevel(L);
        S.storage.saveSoon();
        bus.emit('level', L);
    }

    // Mod menu: set a mastery tier directly; its progress restarts from zero.
    function setMastery(id, t) {
        const m = C.masteries.find(function (x) { return x.id === id; });
        if (!m) return;
        S.state.masteries[id] = Math.max(0, Math.min(m.tiers.length, Math.floor(+t) || 0));
        S.state.mprog[id] = 0;
        S.storage.saveSoon();
        bus.emit('mastery', m);
    }

    // Progress toward the mastery's current tier (resets to 0 whenever a tier is completed).
    const value = (m) => S.state.mprog[m.id] || 0;

    function bump(track, n) {
        C.masteries.forEach(function (m) {
            if (m.kind === 'count' && m.track === track) S.state.mprog[m.id] = value(m) + (n || 1);
        });
    }

    function grant(m, t) {                       // t = the tier just completed (1-based)
        const gold = C.masteryGold(t - 1);
        S.state.masteries[m.id] = t;
        S.wallet.add(gold);
        G.gold += gold;
        const buff = {}; buff[m.buff] = m.base * t;
        G.newAch.push(m.name + ' ' + ROMAN[t] + ' (' + fmtBuff(buff) + ')');
        S.audio.play('gold');
        if (S.ui) S.ui.toast(m.icon + ' ' + m.name + ' ' + ROMAN[t] + '  +' + gold + ' 🪙', 'good');
        bus.emit('mastery', m);
    }

    function check(run) {
        run = run || { apples: G.apples, score: G.score, length: G.snake.length, won: false };
        C.masteries.forEach(function (m) {
            let t = S.state.masteries[m.id] || 0;
            if (m.kind === 'count') {
                let v = value(m);
                while (t < m.tiers.length && v >= m.tiers[t]) { v -= m.tiers[t]; t++; S.state.mprog[m.id] = v; grant(m, t); }
                if (t >= m.tiers.length) S.state.mprog[m.id] = 0;
            } else {
                const v = run[m.track] || 0, before = t;
                while (t < m.tiers.length && v >= m.tiers[t]) { t++; grant(m, t); }
                S.state.mprog[m.id] = t >= m.tiers.length ? 0 : (t > before ? v : Math.max(value(m), v));
            }
        });
    }

    function endRun(won) {
        const before = info().level;
        G.xpGained = Math.round((Math.floor(G.score / 2) + G.apples * 2 + (won ? 100 : 0)) * bonus().xp);
        S.state.xp += G.xpGained;
        const after = info().level;
        for (let l = before; l < after; l++) {
            const g = C.levelGold(l + 1);
            G.levelGold += g;
            S.wallet.add(g);
            if (C.levelBuffs[l + 1]) G.newAch.push('Level ' + (l + 1) + ' (' + fmtBuff(C.levelBuffs[l + 1]) + ')');
        }
        G.levelUps = after - before;
        bump('run');
        if (won) bump('win');
        G.gold += G.levelGold;
        check({ apples: G.apples, score: G.score, length: G.snake.length, won: won });
        S.storage.saveSoon();
        bus.emit('level', after);
    }

    bus.on('eat', function (e) { bump('apple'); if (e && e.golden) bump('golden'); check(); });
    bus.on('buy', function () { bump('buy'); check(); });
    bus.on('die', function () { endRun(false); });
    bus.on('win', function () { endRun(true); });

    S.progress = {
        info: info, level: function () { return info().level; },
        check: check, bonus: bonus, fmtBuff: fmtBuff, nextMilestone: nextMilestone, setLevel: setLevel, setMastery: setMastery, value: value,
        roman: function (n) { return ROMAN[n] || String(n); }
    };

})(window.Slither);
