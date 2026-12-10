/* ==========================================================================
   shop.js — upgrade state, pricing and the shop UI
   Every upgrade is an "unlock" (buy the right to change a setting) followed by
   optional "expansions" that widen the allowed range of the slider.
   ========================================================================== */
(function (S) {
    'use strict';

    const C = S.config, U = S.util, bus = S.bus;

    const state = {};      // id -> { unlocked, val, min, max, expansions, enabled }
    const cfgById = {};
    const cards = {};      // id -> DOM element
    let root = null, tabsEl = null, activeCat = C.categories[0].id;

    C.upgrades.forEach(c => { cfgById[c.id] = c; });

    const toast = (m, k) => { if (S.ui) S.ui.toast(m, k); };
    const sfx = (n) => S.audio.play(n);

    /* ---------- state ---------- */

    function fresh(cfg) {
        return { unlocked: false, val: cfg.def, min: cfg.min, max: cfg.max, expansions: 0, enabled: true };
    }

    // Turn (possibly old / tampered) saved data into valid state.
    function hydrate(saved) {
        saved = saved && typeof saved === 'object' ? saved : {};
        C.upgrades.forEach(cfg => {
            const st = fresh(cfg);
            const s = saved[cfg.id] || (cfg.id === 'goldChance' ? saved.coinChance : null); // v1 used "coinChance"
            if (s && typeof s === 'object') {
                st.unlocked = s.unlocked === true;
                st.expansions = Math.max(0, parseInt(s.expansions, 10) || 0);
                st.enabled = s.enabled !== false;
                if (cfg.type === 'num') {
                    let min = Number(s.min), max = Number(s.max), v = Number(s.val);
                    if (!isFinite(min)) min = cfg.min;
                    if (!isFinite(max)) max = cfg.max;
                    if (!isFinite(v)) v = cfg.def;
                    st.min = cfg.expand === 'max' ? cfg.min : U.clamp(min, cfg.hardMin, cfg.min);
                    st.max = U.clamp(max, cfg.max, cfg.hardMax);
                    st.val = U.clamp(v, st.min, st.max);
                } else if (U.isHex(s.val)) {
                    st.val = s.val;
                }
            }
            state[cfg.id] = st;
        });
        recompute();
    }

    function serialize() {
        const out = {};
        C.upgrades.forEach(cfg => {
            const st = state[cfg.id];
            out[cfg.id] = { unlocked: st.unlocked, val: st.val, min: st.min, max: st.max, expansions: st.expansions, enabled: st.enabled };
        });
        return out;
    }

    // Work out the live settings the engine uses. Locked upgrades fall back to their default.
    function recompute() {
        const s = S.settings;
        C.upgrades.forEach(cfg => {
            const st = state[cfg.id];
            s[cfg.id] = st.unlocked ? st.val : cfg.def;
        });
    }

    /* ---------- pricing ---------- */

    const expandCost = (cfg, st) => Math.max(1, Math.round(cfg.upgradeCost * Math.pow(C.costGrowth, st.expansions)));
    const canExpand = (cfg, st) => st.max < cfg.hardMax - 1e-9 || (cfg.expand === 'both' && st.min > cfg.hardMin + 1e-9);

    /* ---------- actions ---------- */

    function buyUnlock(id) {
        const cfg = cfgById[id], st = state[id];
        if (st.unlocked) return;
        if (S.progress.level() < cfg.reqLevel) { toast('Reach level ' + cfg.reqLevel + ' to unlock ' + cfg.name + '.', 'bad'); sfx('error'); return; }
        if (!S.wallet.spend(cfg.unlockCost)) { toast('Not enough Gold.', 'bad'); sfx('error'); return; }
        st.unlocked = true;
        recompute();
        refresh(id);
        refreshAffordability();
        bus.emit('setting', id);
        bus.emit('buy', id);
        S.storage.saveSoon();
        sfx('buy');
        toast('Unlocked ' + cfg.name + '!', 'good');
    }

    function buyExpand(id, silent) {
        const cfg = cfgById[id], st = state[id];
        if (!canExpand(cfg, st)) { if (!silent) toast('Already fully expanded.'); return false; }
        if (!S.wallet.spend(expandCost(cfg, st))) {
            if (!silent) { toast('Not enough Gold.', 'bad'); sfx('error'); }
            return false;
        }
        const d = U.decimals(cfg.step) + 2;
        if (cfg.expand === 'both' && st.min > cfg.hardMin + 1e-9) st.min = Number(Math.max(cfg.hardMin, st.min - cfg.step).toFixed(d));
        if (st.max < cfg.hardMax - 1e-9) st.max = Number(Math.min(cfg.hardMax, st.max + cfg.step).toFixed(d));
        st.expansions++;
        if (!silent) bus.emit('buy', id);
        refresh(id);
        refreshAffordability();
        S.storage.saveSoon();
        if (!silent) sfx('buy');
        return true;
    }

    function buyMax(id) {
        let n = 0;
        while (n < 500 && buyExpand(id, true)) n++;
        if (n > 0) { bus.emit('buy', id); sfx('buy'); toast('Expanded range ' + n + ' time' + (n > 1 ? 's' : '') + '!', 'good'); }
        else if (!canExpand(cfgById[id], state[id])) toast('Already fully expanded.');
        else { toast('Not enough Gold.', 'bad'); sfx('error'); }
    }

    function setValue(id, raw, src) {
        const cfg = cfgById[id], st = state[id];
        let v;
        if (cfg.type === 'num') {
            v = parseFloat(raw);
            if (!isFinite(v)) v = st.val;
            v = U.clamp(U.snap(v, st.min, cfg.step), st.min, st.max);
        } else {
            if (!U.isHex(raw)) return;
            v = raw.toLowerCase();
        }
        st.val = v;
        recompute();
        refresh(id, src);
        bus.emit('setting', id);
        S.storage.saveSoon();
    }

    // Mod menu: set an upgrade directly (ignores price and level gate; widens the range if needed).
    function modSet(id, unlocked, raw) {
        const cfg = cfgById[id], st = state[id];
        st.unlocked = !!unlocked;
        if (cfg.type === 'num') {
            let v = parseFloat(raw);
            if (isFinite(v)) {
                v = U.clamp(v, cfg.hardMin, cfg.hardMax);
                st.min = Math.min(st.min, v);
                st.max = Math.max(st.max, v);
                st.val = v;
            }
        }
        recompute();
        refresh(id);
        refreshAffordability();
        bus.emit('setting', id);
        S.storage.saveSoon();
    }

    function setToggle(id, on) {
        state[id].enabled = !!on;
        recompute();
        bus.emit('setting', id);
        S.storage.saveSoon();
        toast(cfgById[id].name + (on ? ' on' : ' off'));
    }

    function unlockAll() {
        C.upgrades.forEach(cfg => { state[cfg.id].unlocked = true; });
        recompute();
        C.upgrades.forEach(cfg => { refresh(cfg.id); bus.emit('setting', cfg.id); });
        refreshAffordability();
        S.storage.saveSoon();
    }

    /* ---------- DOM ---------- */

    const fmtN = (cfg, v) => Number(v).toFixed(U.decimals(cfg.step));

    function cardHTML(cfg) {
        let controls;
        if (cfg.type === 'num') {
            controls = `
                <div class="range-note" data-role="bounds"></div>
                <div class="input-row">
                    <input type="range" data-role="range" aria-label="${cfg.name}">
                    <input type="number" class="num-box" data-role="num" inputmode="decimal" aria-label="${cfg.name} value">
                </div>
                ${cfg.toggle ? '<label class="switch"><input type="checkbox" data-role="toggle"><span>Active</span></label>' : ''}
                <div class="btn-row">
                    <button class="btn" data-act="expand"></button>
                    <button class="btn" data-act="max" title="Buy as many expansions as you can afford">MAX</button>
                    <button class="btn" data-act="reset" title="Reset to default">RST</button>
                </div>`;
        } else {
            const sw = C.skinPresets.map(c =>
                `<button class="swatch" data-act="pick" data-color="${c}" style="background:${c}" aria-label="Colour ${c}" aria-pressed="false"></button>`).join('');
            controls = `
                <div class="swatches">${sw}<input type="color" data-role="color" aria-label="Custom colour"></div>
                <div class="btn-row"><button class="btn" data-act="reset">RST</button></div>`;
        }
        return `
            <header class="card-head"><h3>${cfg.name}</h3><output class="card-val" data-role="val"></output></header>
            <p class="card-desc">${cfg.desc}</p>
            <div data-role="locked"><button class="btn btn-block" data-act="unlock"></button></div>
            <div data-role="body" hidden>${controls}</div>`;
    }

    function refresh(id, src) {
        const cfg = cfgById[id], st = state[id], card = cards[id];
        if (!card) return;
        const q = (r) => card.querySelector('[data-role="' + r + '"]');

        q('locked').hidden = st.unlocked;
        q('body').hidden = !st.unlocked;
        q('val').textContent = cfg.type === 'num' ? cfg.fmt(st.unlocked ? st.val : cfg.def) : (st.unlocked ? st.val : cfg.def).toUpperCase();
        if (cfg.type === 'color') q('val').style.color = st.unlocked ? st.val : cfg.def;

        if (cfg.type === 'num') {
            const range = q('range'), num = q('num');
            range.min = num.min = st.min;
            range.max = num.max = st.max;
            range.step = num.step = cfg.step;
            if (range !== src) range.value = st.val;
            if (num !== src) num.value = st.val;
            q('bounds').textContent = 'Range: ' + fmtN(cfg, st.min) + ' to ' + fmtN(cfg, st.max);
            const tg = q('toggle');
            if (tg) tg.checked = st.enabled;
        } else {
            card.querySelectorAll('.swatch').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.color === st.val)));
            q('color').value = st.val;
        }
        paintAfford(id);
    }

    function paintAfford(id) {
        const cfg = cfgById[id], st = state[id], card = cards[id];
        if (!card) return;
        const unlockBtn = card.querySelector('[data-act="unlock"]');
        const lvlOk = S.progress.level() >= cfg.reqLevel;
        unlockBtn.textContent = lvlOk ? 'Unlock (' + cfg.unlockCost + ' 🪙)' : '🔒 Reach level ' + cfg.reqLevel;
        unlockBtn.classList.toggle('is-poor', !lvlOk || !S.wallet.canAfford(cfg.unlockCost));
        if (cfg.type !== 'num') return;
        const ex = card.querySelector('[data-act="expand"]'), mx = card.querySelector('[data-act="max"]');
        const can = canExpand(cfg, st);
        const cost = expandCost(cfg, st);
        ex.textContent = can ? 'Expand (' + cost + ' 🪙)' : 'Maxed out';
        const poor = !can || !S.wallet.canAfford(cost);
        ex.classList.toggle('is-poor', poor);
        mx.classList.toggle('is-poor', poor);
    }

    function refreshAffordability() {
        C.upgrades.forEach(cfg => paintAfford(cfg.id));
    }

    function setCategory(cat) {
        activeCat = cat;
        tabsEl.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.cat === cat)));
        C.upgrades.forEach(cfg => { cards[cfg.id].hidden = cfg.category !== cat; });
    }

    function init(rootEl, tabs) {
        root = rootEl;
        tabsEl = tabs;

        tabs.innerHTML = C.categories.map(c =>
            `<button class="tab" role="tab" data-cat="${c.id}" aria-selected="false">${c.icon} ${c.id}</button>`).join('');
        tabs.addEventListener('click', e => {
            const t = e.target.closest('.tab');
            if (t) { setCategory(t.dataset.cat); sfx('click'); }
        });

        C.upgrades.forEach(cfg => {
            const card = document.createElement('article');
            card.className = 'card';
            card.dataset.id = cfg.id;
            card.dataset.cat = cfg.category;
            card.innerHTML = cardHTML(cfg);
            root.appendChild(card);
            cards[cfg.id] = card;
        });

        root.addEventListener('click', e => {
            const btn = e.target.closest('[data-act]');
            if (!btn) return;
            const id = btn.closest('.card').dataset.id;
            switch (btn.dataset.act) {
                case 'unlock': buyUnlock(id); break;
                case 'expand': buyExpand(id); break;
                case 'max':    buyMax(id); break;
                case 'reset':  setValue(id, cfgById[id].def); toast(cfgById[id].name + ' reset.'); break;
                case 'pick':   setValue(id, btn.dataset.color); sfx('click'); break;
            }
        });
        root.addEventListener('input', e => {
            const el = e.target, role = el.dataset.role;
            if (role !== 'range' && role !== 'color') return;
            setValue(el.closest('.card').dataset.id, el.value, el);
        });
        root.addEventListener('change', e => {
            const el = e.target, role = el.dataset.role, id = el.closest('.card').dataset.id;
            if (role === 'num') setValue(id, el.value);
            else if (role === 'toggle') setToggle(id, el.checked);
        });
        // After dragging a slider, hand arrow-key control back to the game.
        root.addEventListener('pointerup', e => { if (e.target.matches('input[type="range"]')) e.target.blur(); });

        C.upgrades.forEach(cfg => refresh(cfg.id));
        setCategory(activeCat);
        bus.on('coins', refreshAffordability);
        bus.on('level', refreshAffordability);
    }

    S.shop = { init, hydrate, modSet, serialize, unlockAll, setCategory, state, refreshAffordability };

})(window.Slither);
