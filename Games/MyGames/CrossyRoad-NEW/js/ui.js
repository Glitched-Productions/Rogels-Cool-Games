/* Menus, HUD, shop, settings and the admin cheats. */
(function (CR) {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  let screen = 'menu';
  let overlayReturn = null;      // where the shop or settings go back to
  let toastTimer = 0;
  let shownPowers = '';
  let previews = null;

  function show(name) {
    screen = name;
    $$('.screen').forEach((el) => { el.hidden = el.dataset.name !== name; });
    document.body.dataset.screen = name || 'game';
    if (name === 'menu') renderMissions($('#menu-missions'));
    const focus = name && $(`.screen[data-name="${name}"] [data-focus]`);
    if (focus) focus.focus({ preventScroll: true });
    else if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  }

  /* ---------- HUD ---------- */
  function hud(score) {
    $('#score').textContent = score;
    $('#best').textContent = CR.save.highscore;
    $$('[data-coins]').forEach((el) => { el.textContent = CR.save.coins; });
  }

  function bumpCoins() {
    const el = $('#coin-pill');
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }

  function powers(active) {
    const box = $('#powers');
    const types = Object.keys(active);
    const key = types.join();
    if (key !== shownPowers) {
      shownPowers = key;
      box.innerHTML = types.map((type) => `
        <div class="power" style="--c:${CR.POWERS[type].color}">
          <span>${CR.POWERS[type].label}</span><b></b><i></i>
        </div>`).join('');
    }
    types.forEach((type, i) => {
      const chip = box.children[i];
      chip.children[1].textContent = `${Math.ceil(active[type])}s`;
      chip.children[2].style.transform = `scaleX(${Math.min(1, active[type] / CR.CONFIG.powerTime)})`;
    });
  }

  function eagleWarning(on) {
    $('#warning').hidden = !on;
  }

  function toast(text) {
    const el = $('#toast');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
  }

  function renderMissions(list) {
    list.innerHTML = CR.missions.list().map((m) => {
      const done = Math.min(m.progress, m.goal);
      return `<li>
        <span>${m.text}</span><em>+${m.reward}</em>
        <progress max="${m.goal}" value="${done}" aria-label="${done} of ${m.goal}"></progress>
      </li>`;
    }).join('');
  }

  function gameOver({ message, score, best, coins, newBest }) {
    $('#over-title').textContent = message;
    $('#over-score').textContent = score;
    $('#over-best').textContent = newBest ? 'New best!' : `Best ${best}`;
    $('#over-best').classList.toggle('new', newBest);
    $('#over-coins').textContent = coins === 1 ? '1 coin picked up' : `${coins} coins picked up`;
    renderMissions($('#over-missions'));
    hud(score);
    show('over');
  }

  /* ---------- Shop ---------- */
  function renderPreviews() {
    if (previews) return previews;
    previews = {};
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(200, 200);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#ffffff', '#55607a', 0.75));
    const light = new THREE.DirectionalLight('#ffffff', 0.55);
    light.position.set(2, 5, -4);
    scene.add(light);
    const camera = new THREE.OrthographicCamera(-1.18, 1.18, 1.18, -1.18, 0.1, 50);
    camera.position.set(-3.4, 3.2, -5);
    camera.lookAt(0, 1, 0);

    CR.SKINS.forEach((skin) => {
      const model = CR.models.character(skin.id);
      scene.add(model);
      renderer.render(scene, camera);
      previews[skin.id] = renderer.domElement.toDataURL();
      scene.remove(model);
    });
    renderer.dispose();
    renderer.forceContextLoss();
    return previews;
  }

  function renderShop() {
    const images = renderPreviews();
    const grid = $('#skins');
    grid.innerHTML = '';
    CR.SKINS.forEach((skin) => {
      const owned = CR.save.unlockedSkins.includes(skin.id);
      const worn = CR.save.currentSkin === skin.id;
      const affordable = CR.save.coins >= skin.cost;
      const status = worn ? 'Wearing' : owned ? 'Wear' : `<i class="coin"></i>${skin.cost}`;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `skin${worn ? ' worn' : ''}${!owned && !affordable ? ' locked' : ''}`;
      card.dataset.skin = skin.id;
      card.setAttribute('aria-pressed', worn);
      card.innerHTML = `<img src="${images[skin.id]}" alt=""><strong>${skin.name}</strong><span>${status}</span>`;
      card.addEventListener('click', () => chooseSkin(skin));
      grid.appendChild(card);
    });
    hud(CR.game.score);
  }

  function chooseSkin(skin) {
    const save = CR.save;
    if (!save.unlockedSkins.includes(skin.id)) {
      if (save.coins < skin.cost) {
        CR.audio.deny();
        toast(`You need ${skin.cost - save.coins} more coins for ${skin.name}.`);
        return;
      }
      save.coins -= skin.cost;
      save.unlockedSkins.push(skin.id);
      CR.audio.buy();
    }
    save.currentSkin = skin.id;
    CR.persist();
    // Do not rebuild the model of a character that is mid death animation.
    if (CR.game.state !== 'dead') CR.game.refreshSkin();
    renderShop();
    const card = $(`.skin[data-skin="${skin.id}"]`);
    if (card) card.focus({ preventScroll: true });
  }

  /* ---------- Shop and settings open on top of whatever is showing ---------- */
  function openOverlay(name) {
    if (CR.game.state === 'dead' && screen !== 'over') return;
    if (screen !== 'shop' && screen !== 'settings') {
      if (screen === null) {
        CR.game.pause();
        overlayReturn = 'game';
      } else {
        overlayReturn = screen;
      }
    }
    if (name === 'shop') renderShop();
    if (name === 'settings') renderSettings();
    show(name);
  }

  function back() {
    if (overlayReturn === 'game') CR.game.resume();
    else show(overlayReturn || 'menu');
  }

  /* ---------- Settings ---------- */
  function renderSettings() {
    $$('[data-setting]').forEach((input) => { input.checked = CR.save.settings[input.dataset.setting]; });
    $('#reset').textContent = 'Erase progress';
    delete $('#reset').dataset.armed;
  }

  function syncSound() {
    const on = CR.save.settings.sound;
    const button = $('#sound');
    button.setAttribute('aria-pressed', on);
    button.setAttribute('aria-label', on ? 'Mute sound' : 'Unmute sound');
    button.classList.toggle('off', !on);
  }

  function setSetting(key, value) {
    CR.save.settings[key] = value;
    CR.persist();
    if (key === 'sound') syncSound();
  }

  /* ---------- Admin cheats ---------- */
  let adminUnlocked = false;
  let adminPaused = false;

  function toggleAdmin() {
    const panel = $('#admin');
    if (!panel.hidden) {
      panel.hidden = true;
    } else if (adminUnlocked) {
      panel.hidden = false;
    } else if ($('#login').hidden) {
      adminPaused = screen === null && CR.game.pause();
      $('#login').hidden = false;
      $('#login-error').textContent = '';
      $('#password').value = '';
      $('#password').focus();
    }
  }

  function closeLogin() {
    $('#login').hidden = true;
    $('#password').blur();
    if (adminPaused) CR.game.resume();
    adminPaused = false;
  }

  function bindAdmin() {
    $('#login form').addEventListener('submit', (e) => {
      e.preventDefault();
      if ($('#password').value === CR.CONFIG.adminPassword) {
        adminUnlocked = true;
        closeLogin();
        $('#admin').hidden = false;
      } else {
        $('#login-error').textContent = 'Wrong password. Try again.';
        $('#password').select();
      }
    });
    $('#set-coins').addEventListener('click', () => {
      const value = parseInt($('#admin-coins').value, 10);
      if (Number.isNaN(value)) return;
      CR.save.coins = Math.max(0, value);
      CR.persist();
      hud(CR.game.score);
      if (screen === 'shop') renderShop();
    });
    $('#set-power').addEventListener('click', () => {
      const seconds = parseInt($('#admin-time').value, 10);
      CR.game.setPower($('#admin-power').value, seconds > 0 ? seconds : 10);
    });
    $('#invincible').addEventListener('change', (e) => CR.game.setInvincible(e.target.checked));
    $('#unlock-all').addEventListener('click', () => {
      CR.save.unlockedSkins = CR.SKINS.map((s) => s.id);
      CR.persist();
      toast('All skins unlocked.');
      if (screen === 'shop') renderShop();
    });
  }

  /* ---------- Wiring ---------- */
  const ACTIONS = {
    play: () => CR.game.start(),
    restart: () => CR.game.restart(),
    menu: () => CR.game.toMenu(),
    pause: () => CR.game.pause(),
    resume: () => CR.game.resume(),
    shop: () => openOverlay('shop'),
    settings: () => openOverlay('settings'),
    back,
    sound: () => setSetting('sound', !CR.save.settings.sound),
    'close-login': closeLogin,
    'close-admin': () => { $('#admin').hidden = true; },
    reset: () => {
      const button = $('#reset');
      if (!button.dataset.armed) {
        button.dataset.armed = '1';
        button.textContent = 'Press again to erase coins, skins and best';
        return;
      }
      CR.resetSave();
      renderSettings();
      CR.game.toMenu();
      toast('Progress erased.');
    }
  };

  function bind() {
    document.addEventListener('click', (e) => {
      const button = e.target.closest('[data-action]');
      if (!button) return;
      if (e.detail > 0) button.blur();   // so Space does not press it again mid-game
      ACTIONS[button.dataset.action]();
    });
    $$('[data-setting]').forEach((input) => {
      input.addEventListener('change', () => setSetting(input.dataset.setting, input.checked));
    });
    bindAdmin();
    syncSound();
  }

  CR.ui = {
    bind, show, hud, bumpCoins, powers, eagleWarning, toast, gameOver,
    back, toggleAdmin, closeLogin,
    get screen() { return screen; },
    get loginOpen() { return !$('#login').hidden; }
  };
})(window.CR);
