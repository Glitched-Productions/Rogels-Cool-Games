/* ==========================================================================
   ui.js — HUD, overlays, toasts, sheets, dialogs and all input
   ========================================================================== */
(function (S) {
    'use strict';

    const C = S.config, G = S.game, bus = S.bus;
    const $ = (id) => document.getElementById(id);

    const el = {
        hi: $('hi-score'), score: $('score'),
        btnPause: $('btn-pause'), btnSound: $('btn-sound'),
        board: $('board'), stage: $('stage'),
        overlay: $('overlay'), ovTitle: $('ov-title'), ovSub: $('ov-sub'), ovStats: $('ov-stats'), ovBtn: $('ov-btn'), ovHint: $('ov-hint'),
        toasts: $('toasts'), badge: $('mod-badge'),
        dlgMod: $('dlg-mod'), dlgWipe: $('dlg-wipe'),
        god: $('adm-god')
    };

    const isCoarse = () => window.matchMedia('(pointer: coarse)').matches;
    const isCompact = () => window.innerWidth <= C.compactBreakpoint;
    const KEYS = {
        ArrowUp: [0, -1], KeyW: [0, -1],
        ArrowDown: [0, 1], KeyS: [0, 1],
        ArrowLeft: [-1, 0], KeyA: [-1, 0],
        ArrowRight: [1, 0], KeyD: [1, 0]
    };

    /* ---------- toasts ---------- */

    function toast(msg, kind) {
        const t = document.createElement('div');
        t.className = 'toast' + (kind ? ' ' + kind : '');
        t.textContent = msg;
        el.toasts.appendChild(t);
        while (el.toasts.children.length > 4) el.toasts.firstChild.remove();
        setTimeout(function () {
            t.style.opacity = '0';
            setTimeout(function () { t.remove(); }, 300);
        }, 2600);
    }

    /* ---------- HUD ---------- */

    function updateHud() {
        el.hi.textContent = Math.floor(S.state.highScore);
        document.querySelectorAll('[data-bind="coins"]').forEach(function (n) { n.textContent = Math.floor(S.state.coins); });
        $('st-runs').textContent = S.state.runs;
        $('st-apples').textContent = S.state.totalApples;
        updateProgress();
        $('st-diff').textContent = '× ' + G.difficulty().toFixed(2);
    }

    function updateProgress() {
        const p = S.progress.info();
        $('lvl-label').textContent = 'Level ' + p.level;
        $('hud-level').textContent = p.level;
        $('lvl-xp').textContent = p.into + ' / ' + p.need + ' XP';
        $('lvl-bar').style.width = Math.round(100 * p.into / p.need) + '%';
        const nm = S.progress.nextMilestone();
        $('lvl-next').textContent = nm ? 'Level ' + nm.level + ' reward: ' + nm.text : 'All level rewards earned';
        const bn = S.progress.bonus();
        $('st-bonus').textContent = 'Score ×' + bn.score.toFixed(2) + ' · Gold ×' + bn.gold.toFixed(2) + ' · XP ×' + bn.xp.toFixed(2);
        let got = 0, total = 0;
        $('ach-list').innerHTML = C.masteries.map(function (m) {
            const t = S.state.masteries[m.id] || 0, full = t >= m.tiers.length;
            got += t; total += m.tiers.length;
            const v = S.progress.value(m);
            const next = full ? '' : '<small class="buff">Next: +' + C.masteryGold(t) + ' 🪙, ' + S.progress.fmtBuff({ [m.buff]: m.base * (t + 1) }) + '</small>';
            return '<li class="' + (t ? 'done' : '') + '"><b>' + m.icon + ' ' + m.name + ' ' + (t ? S.progress.roman(t) : '') + ' <small>' + t + '/' + m.tiers.length + '</small></b>' +
                '<small>' + (full ? 'Maxed out' : m.desc(m.tiers[t]) + ' (' + Math.min(v, m.tiers[t]) + '/' + m.tiers[t] + (m.kind === 'best' ? ', best run' : '') + ')') + '</small>' + next + '</li>';
        }).join('');
        $('ach-count').textContent = got + '/' + total;
    }

    function updateMuteBtn() {
        el.btnSound.textContent = S.state.muted ? '🔇' : '🔊';
        el.btnSound.setAttribute('aria-pressed', String(S.state.muted));
    }

    function applySkin() {
        document.documentElement.style.setProperty('--skin', S.settings.skin);
    }

    let shown = 0;
    function tick(dt) {
        const target = G.score;
        if (shown === target) return;
        if (shown > target) shown = target;
        else {
            const diff = target - shown;
            shown += diff < 1 ? diff : diff * Math.min(1, dt / 90);
            if (target - shown < 0.5) shown = target;
        }
        el.score.textContent = Math.round(shown);
    }

    function popScore() {
        el.score.classList.remove('pop');
        void el.score.offsetWidth;
        el.score.classList.add('pop');
    }

    /* ---------- pause button + overlay ---------- */

    function updateButtons() {
        const label = { ready: '▶ Play', running: '⏸ Pause', paused: '▶ Resume', dead: '🔄 Restart', won: '🔄 Restart' };
        el.btnPause.textContent = label[G.status];
    }

    function statRow(label, value, cls) {
        return '<div' + (cls ? ' class="' + cls + '"' : '') + '><dt>' + label + '</dt><dd>' + value + '</dd></div>';
    }

    function renderOverlay() {
        const s = G.status;
        el.overlay.hidden = s === 'running';
        if (s === 'running') return;

        el.ovTitle.className = '';
        el.ovStats.hidden = true;
        el.ovSub.hidden = false;

        if (s === 'ready') {
            el.ovTitle.textContent = 'SLITHER';
            el.ovSub.textContent = isCoarse() ? 'Swipe the board or use the arrows to start' : 'Press an arrow key or WASD to start';
            el.ovBtn.textContent = '▶ Play';
            el.ovHint.textContent = 'Space to pause · M to mute';
        } else if (s === 'paused') {
            el.ovTitle.textContent = 'PAUSED';
            el.ovSub.textContent = 'Press any direction to keep going';
            el.ovBtn.textContent = '▶ Resume';
            el.ovHint.textContent = 'Space to resume';
        } else {
            const won = s === 'won';
            el.ovTitle.textContent = won ? 'PERFECT!' : 'GAME OVER';
            el.ovTitle.className = won ? 'good' : 'bad';
            const notes = [];
            if (won) notes.push('You filled the entire board.');
            if (G.newBest) notes.push('🏆 New high score!');
            if (G.levelUps) notes.push('⭐ Level up! You are now level ' + S.progress.level() + ' (+' + G.levelGold + ' 🪙)');
            if (G.newAch.length) notes.push('🏆 ' + G.newAch.join(', '));
            el.ovSub.innerHTML = notes.join('<br>');
            el.ovSub.hidden = !el.ovSub.textContent;
            el.ovStats.innerHTML =
                statRow('Score', Math.floor(G.score)) +
                statRow('Best', Math.floor(S.state.highScore), 'best') +
                statRow('Length', G.snake.length) +
                statRow('Apples', G.apples) +
                statRow('XP', '+' + G.xpGained) +
                (G.gold ? statRow('Gold earned', '+' + G.gold + ' 🪙') : '') +
                statRow('Points bonus', '× ' + G.difficulty().toFixed(2));
            el.ovStats.hidden = false;
            el.ovBtn.textContent = '🔄 Play again';
            el.ovHint.textContent = 'Space or any arrow key';
        }
    }

    let overlayTimer = 0;
    bus.on('status', function (s) {
        updateButtons();
        clearTimeout(overlayTimer);
        if (s === 'dead' || s === 'won') {
            if (s === 'dead') {
                el.board.classList.remove('shake');
                void el.board.offsetWidth;
                el.board.classList.add('shake');
                if (navigator.vibrate && isCoarse()) navigator.vibrate(70);
            }
            updateHud();
            overlayTimer = setTimeout(renderOverlay, 380);   // let the crash play out first
        } else {
            renderOverlay();
        }
    });
    bus.on('reset', function () { shown = 0; el.score.textContent = '0'; });
    bus.on('eat', function () { popScore(); });
    bus.on('coins', updateHud);
    bus.on('level', updateHud);
    bus.on('mastery', updateHud);
    bus.on('god', function (on) {
        el.board.classList.toggle('god', on);
        el.god.textContent = on ? '🛡️ God Mode: ON' : '🛡️ God Mode: off';
        toast('God Mode: ' + (on ? 'ON' : 'OFF'), on ? 'good' : '');
    });
    bus.on('setting', function (id) { if (id === 'skin') applySkin(); updateHud(); });

    /* ---------- layout ---------- */

    function layout() {
        const w = el.stage.clientWidth, h = el.stage.clientHeight;
        if (!w || !h) return;
        const pad = isCompact() ? 10 : 24;
        const px = Math.max(120, Math.floor(Math.min(w, h) - pad * 2 - 4));
        el.board.style.width = el.board.style.height = (px + 4) + 'px';   // +4 for the 2px border
        S.render.resize(px);
        if (!isCompact()) closeSheets();
    }

    /* ---------- sheets (small screens) & dialogs ---------- */

    function openSheet(id) {
        closeSheets();
        $(id).classList.add('is-open');
        G.pause();
    }
    function closeSheets() {
        document.querySelectorAll('.panel.is-open').forEach(function (p) { p.classList.remove('is-open'); });
    }

    function openDialog(d) {
        closeDialogs();
        G.pause();
        if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    }
    function closeDialogs() {
        document.querySelectorAll('dialog[open]').forEach(function (d) {
            if (d.close) d.close(); else d.removeAttribute('open');
        });
    }
    const dialogOpen = () => !!document.querySelector('dialog[open]');

    function markModded() {
        if (!S.state.modded) { S.state.modded = true; S.storage.save(); }
        el.badge.hidden = false;
    }

    // Secret entrance: tap the score 7 times within 3 seconds.
    function bindSecret() {
        let taps = 0, timer = 0;
        el.score.addEventListener('click', function () {
            taps++;
            clearTimeout(timer);
            timer = setTimeout(function () { taps = 0; }, 3000);
            if (taps >= 7) { taps = 0; fillMod(); openDialog(el.dlgMod); }
        });
    }

    /* ---------- input ---------- */

    function toggleMute() {
        S.state.muted = !S.state.muted;
        updateMuteBtn();
        S.storage.saveSoon();
        if (!S.state.muted) S.audio.play('click');
    }

    function keyToggle() {
        if ((G.status === 'dead' || G.status === 'won') && performance.now() - G.diedAt < C.restartDelay) return;
        G.toggle();
    }

    function onKeyDown(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (dialogOpen()) return;
        const t = e.target, tag = t && t.tagName;
        const typing = tag === 'TEXTAREA' || (tag === 'INPUT' && ['range', 'checkbox', 'color', 'button'].indexOf(t.type) === -1);
        if (typing) return;
        const onButton = tag === 'BUTTON' || (tag === 'INPUT' && t.type === 'checkbox');

        S.audio.unlock();

        if (e.code === 'Space') {
            if (onButton) return;                       // keyboard users keep native button activation
            e.preventDefault();
            if (!e.repeat) keyToggle();
            return;
        }
        if (e.key === 'p' || e.key === 'P') { if (!e.repeat) keyToggle(); return; }
        if (e.key === 'm' || e.key === 'M') { toggleMute(); return; }
        if (e.key === 'Escape') {
            if (document.querySelector('.panel.is-open')) closeSheets(); else G.pause();
            return;
        }

        const d = KEYS[e.code];
        if (!d) return;
        if (tag === 'INPUT' && t.type === 'range') return;   // let a focused slider keep its arrow keys
        e.preventDefault();
        G.turn(d[0], d[1]);
    }

    function bindSwipe() {
        let id = null, sx = 0, sy = 0;
        el.board.addEventListener('pointerdown', function (e) {
            if (e.pointerType === 'mouse') return;
            id = e.pointerId; sx = e.clientX; sy = e.clientY;
        });
        el.board.addEventListener('pointermove', function (e) {
            if (e.pointerId !== id) return;
            const dx = e.clientX - sx, dy = e.clientY - sy;
            const need = Math.max(22, el.board.clientWidth * 0.05);
            if (Math.max(Math.abs(dx), Math.abs(dy)) < need) return;
            if (Math.abs(dx) > Math.abs(dy)) G.turn(dx > 0 ? 1 : -1, 0);
            else G.turn(0, dy > 0 ? 1 : -1);
            sx = e.clientX; sy = e.clientY;       // allows chaining swipes without lifting the finger
        });
        const end = function (e) { if (e.pointerId === id) id = null; };
        el.board.addEventListener('pointerup', end);
        el.board.addEventListener('pointercancel', end);
    }

    function bindDpad() {
        const map = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
        $('dpad').addEventListener('pointerdown', function (e) {
            const b = e.target.closest('[data-dir]');
            if (!b) return;
            e.preventDefault();
            S.audio.unlock();
            const d = map[b.dataset.dir];
            G.turn(d[0], d[1]);
        });
    }


    /* ---------- mod menu (secret) ---------- */

    function bindMod() {
        const num = (id) => $(id);
        const read = (id, min, max) => {
            const v = parseFloat(num(id).value);
            return isFinite(v) ? Math.max(min, Math.min(max, v)) : null;
        };
        const done = (msg) => { markModded(); S.audio.play('gold'); toast(msg, 'good'); fillMod(); updateHud(); };

        $('mod-gold-set').addEventListener('click', function () {
            const v = read('mod-gold', 0, 1e12); if (v === null) return;
            S.state.coins = Math.floor(v); bus.emit('coins', S.state.coins); S.storage.saveSoon(); done('Gold set to ' + Math.floor(v).toLocaleString());
        });
        $('mod-gold-add').addEventListener('click', function () {
            const v = read('mod-gold', -1e12, 1e12); if (v === null) return;
            S.state.coins = Math.max(0, S.state.coins + Math.floor(v)); bus.emit('coins', S.state.coins); S.storage.saveSoon(); done('Gold: ' + Math.floor(S.state.coins).toLocaleString());
        });
        $('mod-level-set').addEventListener('click', function () {
            const v = read('mod-level', 1, 999); if (v === null) return;
            S.progress.setLevel(v); done('Level ' + S.progress.level());
        });
        $('mod-hi-set').addEventListener('click', function () {
            const v = read('mod-hi', 0, 1e12); if (v === null) return;
            S.state.highScore = Math.floor(v); S.storage.saveSoon(); done('High score set');
        });
        el.god.addEventListener('click', function () { markModded(); G.setGod(!G.god); });
        $('adm-unlock').addEventListener('click', function () { markModded(); S.shop.unlockAll(); S.audio.play('buy'); toast('All upgrades unlocked', 'good'); fillMod(); });

        // Enter applies whichever field you're typing in
        document.querySelectorAll('#dlg-mod [data-enter]').forEach(function (inp) {
            inp.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') { e.preventDefault(); const b = $(inp.dataset.enter); if (b) b.click(); }
                e.stopPropagation();            // typing must never steer the snake
            });
        });

        // generated rows: masteries + upgrades
        $('mod-masteries').innerHTML = C.masteries.map(function (m) {
            return '<div class="mod-row"><label for="mm-' + m.id + '">' + m.icon + ' ' + m.name + ' <small>(0–' + m.tiers.length + ')</small></label>' +
                '<input type="number" id="mm-' + m.id + '" min="0" max="' + m.tiers.length + '" step="1" data-mastery="' + m.id + '"></div>';
        }).join('');
        $('mod-upgrades').innerHTML = C.upgrades.filter(function (u) { return u.type === 'num'; }).map(function (u) {
            return '<div class="mod-row"><label for="mu-' + u.id + '"><input type="checkbox" data-uunlock="' + u.id + '"> ' + u.name + '</label>' +
                '<input type="number" id="mu-' + u.id + '" data-uval="' + u.id + '" step="' + u.step + '" min="' + u.hardMin + '" max="' + u.hardMax + '"></div>';
        }).join('');
        $('mod-masteries').addEventListener('change', function (e) {
            const id = e.target.dataset.mastery; if (!id) return;
            S.progress.setMastery(id, e.target.value); done('Mastery updated');
        });
        $('mod-upgrades').addEventListener('change', function (e) {
            const t = e.target, id = t.dataset.uval || t.dataset.uunlock; if (!id) return;
            const unlocked = document.querySelector('[data-uunlock="' + id + '"]').checked;
            S.shop.modSet(id, unlocked, document.querySelector('[data-uval="' + id + '"]').value);
            done('Upgrade updated');
        });
        document.querySelectorAll('#mod-masteries input, #mod-upgrades input[type=number]').forEach(function (i) {
            i.addEventListener('keydown', function (e) { e.stopPropagation(); });
        });
    }

    function fillMod() {
        $('mod-gold').value = Math.floor(S.state.coins);
        $('mod-level').value = S.progress.level();
        $('mod-hi').value = S.state.highScore;
        C.masteries.forEach(function (m) { $('mm-' + m.id).value = S.state.masteries[m.id] || 0; });
        C.upgrades.forEach(function (u) {
            if (u.type !== 'num') return;
            const st = S.shop.state[u.id];
            document.querySelector('[data-uunlock="' + u.id + '"]').checked = st.unlocked;
            document.querySelector('[data-uval="' + u.id + '"]').value = st.unlocked ? st.val : u.def;
        });
        el.god.textContent = G.god ? '🛡️ God Mode: ON' : '🛡️ God Mode: off';
    }

    function bindDialogs() {
        document.addEventListener('click', function (e) {
            const c = e.target.closest('[data-close]');
            if (c) { const d = c.closest('dialog'); if (d) d.close(); }
        });
        bindMod();
        $('btn-wipe').addEventListener('click', function () { openDialog(el.dlgWipe); });
        $('wipe-yes').addEventListener('click', function () { S.storage.wipe(); location.reload(); });
    }

    function init() {
        applySkin();
        updateHud();
        updateMuteBtn();
        updateButtons();
        renderOverlay();
        document.body.classList.toggle('no-dpad', !S.state.showDpad);
        $('opt-dpad').checked = S.state.showDpad;

        // buttons
        el.btnPause.addEventListener('click', function () { G.toggle(); });
        el.ovBtn.addEventListener('click', function () { G.toggle(); });
        el.btnSound.addEventListener('click', toggleMute);
        $('btn-shop').addEventListener('click', function () { openSheet('shop-panel'); });
        $('btn-menu').addEventListener('click', function () { openSheet('system-panel'); });
        document.querySelectorAll('[data-close-sheet]').forEach(function (b) { b.addEventListener('click', closeSheets); });
        $('opt-dpad').addEventListener('change', function (e) {
            S.state.showDpad = e.target.checked;
            document.body.classList.toggle('no-dpad', !S.state.showDpad);
            S.storage.saveSoon();
        });

        // mouse clicks shouldn't leave a button focused (otherwise Space would re-press it)
        document.addEventListener('click', function (e) {
            const b = e.target.closest('button');
            if (b && e.detail > 0) b.blur();
        });
        document.addEventListener('pointerdown', S.audio.unlock, { once: true, capture: true });

        window.addEventListener('keydown', onKeyDown);
        bindSwipe();
        bindDpad();
        bindDialogs();
        bindSecret();
        el.badge.hidden = !S.state.modded;

        // auto-pause when the player looks away
        document.addEventListener('visibilitychange', function () { if (document.hidden) G.pause(); });
        window.addEventListener('blur', function () { G.pause(); });

        if ('ResizeObserver' in window) new ResizeObserver(layout).observe(el.stage);
        window.addEventListener('resize', layout);
        layout();
    }

    S.ui = { init: init, toast: toast, tick: tick, layout: layout };

})(window.Slither);
