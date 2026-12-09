/* Rules, camera, lighting and the main loop. */
(function (CR) {
  'use strict';

  const C = CR.CONFIG;
  const { tile, cols } = C;

  /* ---------- Rendering ---------- */
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#8ed3f4');

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400);
  const CAMERA_OFFSET = new THREE.Vector3(-10, 68, 40);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    document.getElementById('stage').innerHTML =
      '<p class="no-webgl">This game needs WebGL. Try turning on hardware acceleration or using another browser.</p>';
    document.body.dataset.screen = 'error';
    return;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('stage').appendChild(renderer.domElement);

  const hemi = new THREE.HemisphereLight('#ffffff', '#55607a', 0.6);
  const sun = new THREE.DirectionalLight('#fff4dd', 0.48);
  sun.castShadow = true;
  const shadowSize = Math.min(window.screen.width, window.screen.height) < 700 ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 120 });
  sun.shadow.bias = -0.0006;
  scene.add(hemi, sun, sun.target);

  let portrait = false;
  let halfWidth = 20;
  let halfHeight = C.viewHalfHeight;

  function resize() {
    const w = window.innerWidth || 800;
    const h = window.innerHeight || 600;
    const aspect = w / h;
    portrait = aspect < 1;
    if (portrait) {
      halfWidth = C.viewHalfWidthPortrait;
      halfHeight = halfWidth / aspect;
    } else {
      halfHeight = C.viewHalfHeight;
      halfWidth = halfHeight * aspect;
    }
    Object.assign(camera, { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight });
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', resize);

  /* ---------- Day and night, driven by how far you get ---------- */
  const SKIES = {
    day:   { sky: '#8ed3f4', hemi: '#ffffff', ground: '#55607a', hemiI: 0.6,  sun: '#fff4dd', sunI: 0.48 },
    dusk:  { sky: '#f2a97a', hemi: '#ffd9c4', ground: '#59456e', hemiI: 0.62, sun: '#ffa45c', sunI: 0.62 },
    night: { sky: '#1d2a55', hemi: '#a9bcff', ground: '#262b55', hemiI: 0.58, sun: '#8ea6ff', sunI: 0.34 },
    dawn:  { sky: '#f7c6c0', hemi: '#ffe8e2', ground: '#5b5680', hemiI: 0.65, sun: '#ffc9a0', sunI: 0.55 }
  };
  const skyColor = new THREE.Color();

  function skyFor(score) {
    const t = score % 180;
    if (t < 55) return SKIES.day;
    if (t < 85) return SKIES.dusk;
    if (t < 145) return SKIES.night;
    if (t < 165) return SKIES.dawn;
    return SKIES.day;
  }

  function updateSky(dt, score) {
    const s = skyFor(score);
    const k = Math.min(1, dt * 0.8);
    scene.background.lerp(skyColor.set(s.sky), k);
    hemi.color.lerp(skyColor.set(s.hemi), k);
    hemi.groundColor.lerp(skyColor.set(s.ground), k);
    sun.color.lerp(skyColor.set(s.sun), k);
    hemi.intensity += (s.hemiI - hemi.intensity) * k;
    sun.intensity += (s.sunI - sun.intensity) * k;
  }

  /* ---------- Game objects ---------- */
  const world = CR.createWorld(scene, {
    onTrainWarning: () => { if (state === 'playing') CR.audio.alarm(); },
    onTrain: () => { if (state === 'playing') CR.audio.horn(); }
  });
  const effects = CR.createEffects(scene);
  const player = CR.createPlayer(scene, world);
  const eagle = CR.models.eagle();
  eagle.visible = false;
  scene.add(eagle);

  const run = {};
  let state = 'menu';               // menu | playing | paused | dead
  let invincible = false;
  const cam = { x: 0, z: 0 };

  function resetRun() {
    Object.assign(run, {
      score: 0,
      coins: 0,
      powers: {},
      invuln: 0,
      idle: 0,
      eagleWarned: false,
      shake: 0,
      deathType: null,
      deathTime: 0,
      overShown: false,
      bestAtStart: CR.save.highscore
    });
    CR.missions.newRun();
    effects.clear();
    world.reset();
    player.reset();
    player.setSkin(CR.save.currentSkin);
    eagle.visible = false;
    cam.x = 0;
    cam.z = lookAhead();
    CR.ui.eagleWarning(false);
    CR.ui.powers(run.powers);
    CR.ui.hud(0);
  }

  const lookAhead = () => {
    if (state === 'menu' && portrait) return halfHeight * 0.2;   // keep clear of the menu buttons
    return -Math.min(8, halfHeight * 0.26);
  };
  const hasPower = (type) => run.powers[type] > 0;
  const canWalkOnWater = () => invincible || hasPower('WATER WALK');

  /* ---------- Actions ---------- */
  function move(dir) {
    if (state === 'menu') {
      state = 'playing';
      CR.ui.show(null);
    }
    if (state !== 'playing') return;
    CR.audio.unlock();
    const result = player.move(dir, canWalkOnWater());
    if (result === 'hop') {
      CR.audio.jump();
      reward(CR.missions.track('hop'));
    } else if (result === 'blocked') {
      CR.audio.bump();
    }
  }

  function reward(done) {
    for (const mission of done) {
      CR.audio.mission();
      CR.ui.toast(`Mission done: ${mission.text} (+${mission.reward} coins)`);
    }
    if (done.length) CR.ui.hud(run.score);
  }

  function addCoin(position) {
    CR.save.coins++;
    run.coins++;
    CR.audio.coin();
    effects.burst(position, { colors: ['#ffd02b', '#fff0a0'], count: 6, speed: 2.5, up: 4, size: 0.18, life: 0.4 });
    reward(CR.missions.track('coin'));
    CR.persist();
    CR.ui.hud(run.score);
    CR.ui.bumpCoins();
  }

  function grantPower(type, seconds) {
    run.powers[type] = seconds;
    CR.audio.power();
    CR.ui.powers(run.powers);
  }

  /* ---------- Death ---------- */
  const DEATHS = {
    car: 'Squashed!',
    train: 'Flattened by a train!',
    drown: 'Drowned!',
    swept: 'Swept away!',
    eagle: 'Snatched by an eagle!'
  };

  function die(type) {
    if (state !== 'playing') return;
    state = 'dead';
    run.deathType = type;
    run.deathTime = 0;
    player.queued = null;
    player.bubble.visible = false;
    run.powers = {};
    CR.ui.powers(run.powers);
    CR.ui.eagleWarning(false);

    const at = player.group.position.clone().add(new THREE.Vector3(0, 0.6, 0));
    if (type === 'car' || type === 'train') {
      CR.audio.hit();
      run.shake = 0.4;
      effects.burst(at, { colors: player.colors, count: 22, speed: 7, up: 7, size: 0.3, life: 0.8 });
    } else if (type === 'drown' || type === 'swept') {
      CR.audio.splash();
      run.shake = 0.2;
      effects.burst(at, { colors: ['#bfe9ff', '#45b3ee', '#ffffff'], count: 26, speed: 4, up: 9, size: 0.3 });
    } else {
      CR.audio.screech();
      eagle.visible = true;
      eagle.position.set(player.group.position.x, 5, player.group.position.z - 34);
    }
    CR.persist();
  }

  /* The shield sends you back to the square the last hop started from. */
  function pushBack() {
    const origin = player.origin;
    const lane = origin && world.laneAt(origin.index);
    if (!lane) return;

    let x = origin.x;
    player.support = null;
    if (origin.mover && lane.movers.includes(origin.mover)) {
      x = origin.mover.mesh.position.x + origin.offset;
      player.support = { mover: origin.mover, offset: origin.offset };
    }
    player.hop = null;
    player.queued = null;
    player.index = origin.index;
    player.squash = 1;
    player.group.position.set(x, player.surface(lane, x, canWalkOnWater()), lane.z);

    const bare = lane.type === 'water' && !player.support && !(lane.pads && lane.pads.has(Math.round(x / tile)));
    if (bare && !canWalkOnWater()) run.powers['WATER WALK'] = 2.5;
    effects.burst(player.group.position.clone().add(new THREE.Vector3(0, 1, 0)),
      { colors: ['#4be08a', '#ffffff'], count: 10, speed: 4, up: 4 });
  }

  /* Called when something would kill you. Returns true if you were saved. */
  function protectedFromHit() {
    if (invincible || run.invuln > 0) return true;
    if (!hasPower('SHIELD')) return false;
    delete run.powers.SHIELD;
    run.invuln = 1.2;
    CR.audio.shield();
    effects.burst(player.group.position.clone().add(new THREE.Vector3(0, 1, 0)),
      { colors: ['#4be08a', '#ffffff'], count: 18, speed: 6, up: 5 });
    pushBack();
    CR.ui.powers(run.powers);
    return true;
  }

  /* ---------- Per-frame rules ---------- */
  function standOnWater(lane, justLanded) {
    const x = player.group.position.x;
    if (canWalkOnWater()) {
      player.support = null;
      player.group.position.y = 0.1;
      return;
    }
    if (lane.pads) {
      const col = Math.round(x / tile);
      if (lane.pads.has(col) && Math.abs(x - col * tile) < 0.95) {
        player.group.position.set(col * tile, -0.04, player.group.position.z);
        return;
      }
    } else {
      if (player.support) {
        player.group.position.y = 0.07;
        return;
      }
      const log = lane.movers.find((m) => Math.abs(x - m.mesh.position.x) < m.w / 2 + 0.35);
      if (log) {
        player.support = { mover: log, offset: x - log.mesh.position.x };
        player.group.position.y = 0.07;
        if (justLanded) reward(CR.missions.track('log'));
        return;
      }
    }
    if (!protectedFromHit()) die('drown');
  }

  function onLand() {
    const lane = world.laneAt(player.index);
    if (!lane) return;
    if (lane.type === 'water') {
      standOnWater(lane, true);
    } else {
      player.group.position.y = lane.top;
      effects.burst(player.group.position,
        { colors: ['#e8f0d8'], count: 4, speed: 2.2, up: 1.5, size: 0.16, life: 0.3 });
    }
    if (state !== 'playing' || player.index <= run.score) return;

    run.score = player.index;
    run.idle = 0;
    run.eagleWarned = false;
    CR.ui.eagleWarning(false);
    const previous = world.laneAt(player.index - 1);
    if (previous && previous.type === 'rail') reward(CR.missions.track('rail'));
    reward(CR.missions.track('score', run.score));
    if (run.score > CR.save.highscore) {
      CR.save.highscore = run.score;
      CR.persist();
      if (run.bestAtStart > 0 && run.score === run.bestAtStart + 1) CR.ui.toast('New best!');
    }
    world.extend(run.score);
    CR.ui.hud(run.score);
  }

  function checkWaterAndEdges() {
    if (player.hop) return;
    const lane = world.laneAt(player.index);
    if (!lane || lane.type !== 'water') return;
    standOnWater(lane, false);
    const edge = cols * tile + 0.9;
    if (state === 'playing' && Math.abs(player.group.position.x) > edge) {
      if (!protectedFromHit()) die('swept');
      else if (Math.abs(player.group.position.x) > edge) {
        player.support = null;
        player.group.position.x = Math.sign(player.group.position.x) * cols * tile;
      }
    }
  }

  function checkTraffic() {
    const { x, z } = player.group.position;
    const lane = world.laneAt(Math.round(-z / tile));
    if (!lane) return;
    const rail = lane.type === 'rail' && lane.rail.active;
    if (lane.type !== 'road' && !rail) return;
    const hit = lane.movers.some((m) => Math.abs(x - m.mesh.position.x) < m.w / 2 + 0.45);
    if (hit && !protectedFromHit()) die(rail ? 'train' : 'car');
  }

  function collectPickups(dt) {
    const pos = player.group.position;
    const here = Math.round(-pos.z / tile);
    const magnet = hasPower('MAGNET');
    const reach = magnet ? Math.ceil(C.magnetRadius / tile) : 1;
    const pull = 1 - Math.exp(-dt * 9);
    const target = new THREE.Vector3(pos.x, pos.y + 0.6, pos.z);

    for (let index = here - reach; index <= here + reach; index++) {
      const lane = world.laneAt(index);
      if (!lane) continue;

      for (const [list, radius] of [[lane.coins, 1.0], [lane.powers, 1.3]]) {
        for (let i = list.length - 1; i >= 0; i--) {
          const item = list[i];
          const flat = Math.hypot(item.position.x - pos.x, item.position.z - pos.z);
          if (magnet && flat < C.magnetRadius) {
            item.userData.pulled = true;
          }
          if (item.userData.pulled) item.position.lerp(target, pull);
          if (flat >= radius) continue;

          lane.group.remove(item);
          list.splice(i, 1);
          if (list === lane.coins) {
            addCoin(item.position);
          } else {
            grantPower(item.userData.type, C.powerTime);
            reward(CR.missions.track('power'));
          }
        }
      }
    }
  }

  function updateEagle(dt) {
    if (invincible || run.score === 0) return;
    run.idle += dt;
    if (run.score - player.index >= C.eagleBackLimit || run.idle >= C.eagleStrike) {
      die('eagle');
    } else if (run.idle >= C.eagleWarn && !run.eagleWarned) {
      run.eagleWarned = true;
      CR.audio.screech();
      CR.ui.eagleWarning(true);
    }
  }

  function updatePowers(dt) {
    run.invuln = Math.max(0, run.invuln - dt);
    for (const type of Object.keys(run.powers)) {
      run.powers[type] -= dt;
      if (run.powers[type] <= 0) delete run.powers[type];
    }
    player.bubble.visible = hasPower('SHIELD');
    CR.ui.powers(run.powers);
  }

  function updatePlaying(dt, speedMod, time) {
    updatePowers(dt);
    const landed = player.update(dt, speedMod, time);
    if (landed) onLand();
    if (state === 'playing') checkWaterAndEdges();
    if (state === 'playing') checkTraffic();
    if (state === 'playing') collectPickups(dt);
    if (state === 'playing') updateEagle(dt);
    if (state === 'playing' && landed && player.queued) {
      const dir = player.queued;
      player.queued = null;
      move(dir);
    }
  }

  function updateDeath(dt) {
    run.deathTime += dt;
    const { group, pivot } = player;
    const k = (rate) => 1 - Math.exp(-dt * rate);

    if (run.deathType === 'car' || run.deathType === 'train') {
      pivot.scale.x += (1.7 - pivot.scale.x) * k(14);
      pivot.scale.z += (1.7 - pivot.scale.z) * k(14);
      pivot.scale.y += (0.1 - pivot.scale.y) * k(18);
      const lane = world.laneAt(Math.round(-group.position.z / tile));
      if (lane) group.position.y += (lane.top - group.position.y) * k(18);
    } else if (run.deathType === 'drown' || run.deathType === 'swept') {
      group.position.y -= dt * 3.5;
      pivot.rotation.x += dt * 4;
      pivot.rotation.z += dt * 2.5;
      pivot.scale.multiplyScalar(Math.exp(-dt * 2.5));
    } else {
      const grabbed = eagle.position.z >= group.position.z - 0.5;
      eagle.position.z += dt * 52;
      eagle.position.y += ((grabbed ? 12 : 2.2) - eagle.position.y) * k(grabbed ? 1.6 : 5);
      if (grabbed) group.position.set(group.position.x, eagle.position.y - 1.9, eagle.position.z);
    }

    if (run.deathTime > 1.1 && !run.overShown) {
      run.overShown = true;
      CR.ui.gameOver({
        message: DEATHS[run.deathType],
        score: run.score,
        best: CR.save.highscore,
        coins: run.coins,
        newBest: run.score > run.bestAtStart
      });
    }
  }

  function updateCamera(dt) {
    const pos = player.group.position;
    // The camera stops following a character being carried off by the eagle.
    const followZ = !(state === 'dead' && run.deathType === 'eagle');
    const k = 1 - Math.exp(-dt * 5);

    let targetX = 0;
    if (portrait) {
      const limit = Math.max(0, (cols + 0.5) * tile - halfWidth);
      targetX = Math.max(-limit, Math.min(limit, pos.x));
    }
    cam.x += (targetX - cam.x) * k;
    if (followZ) cam.z += (pos.z + lookAhead() - cam.z) * k;

    let sx = 0;
    let sy = 0;
    if (run.shake > 0) {
      run.shake -= dt;
      if (CR.save.settings.shake) {
        sx = (Math.random() - 0.5) * 0.7;
        sy = (Math.random() - 0.5) * 0.7;
      }
    }
    camera.position.set(cam.x + CAMERA_OFFSET.x + sx, CAMERA_OFFSET.y + sy, cam.z + CAMERA_OFFSET.z);
    camera.lookAt(cam.x + sx, sy, cam.z);

    const snap = 0.5;
    const lx = Math.round(cam.x / snap) * snap;
    const lz = Math.round(cam.z / snap) * snap;
    sun.target.position.set(lx, 0, lz);
    sun.position.set(lx + 18, 38, lz + 12);
  }

  /* ---------- Loop ---------- */
  const clock = new THREE.Clock();
  let time = 0;

  function step(dt) {
    if (state !== 'paused') {
      time += dt;
      const speedMod = state === 'playing' && hasPower('SLOW MOTION') ? 0.35 : 1;
      document.body.classList.toggle('slow-motion', speedMod < 1);
      world.update(dt, speedMod, player.index, time);
      if (state === 'playing') updatePlaying(dt, speedMod, time);
      else if (state === 'menu') player.update(dt, 1, time);
      else updateDeath(dt);
      effects.update(dt);
      updateSky(dt, run.score);
    }
    updateCamera(dt);
  }

  function frame() {
    requestAnimationFrame(frame);
    step(Math.min(clock.getDelta(), 0.05));
    renderer.render(scene, camera);
  }

  /* ---------- Public controls used by the menus ---------- */
  CR.game = {
    get state() { return state; },
    get score() { return run.score; },
    get invincible() { return invincible; },
    move,
    start() {
      CR.audio.unlock();
      state = 'playing';
      CR.ui.show(null);
    },
    restart() {
      resetRun();
      state = 'playing';
      CR.ui.show(null);
    },
    toMenu() {
      state = 'menu';
      resetRun();
      CR.ui.show('menu');
    },
    pause() {
      if (state !== 'playing') return false;
      state = 'paused';
      CR.ui.show('pause');
      return true;
    },
    resume() {
      if (state !== 'paused') return;
      state = 'playing';
      clock.getDelta();
      CR.ui.show(null);
    },
    refreshSkin() { player.setSkin(CR.save.currentSkin); },
    refreshView: resize,
    setPower(type, seconds) {
      if (state === 'dead') return;
      if (type === 'NONE') {
        run.powers = {};
        player.bubble.visible = false;
        CR.ui.powers(run.powers);
      } else {
        grantPower(type, seconds);
        player.bubble.visible = hasPower('SHIELD');
      }
    },
    setInvincible(value) {
      invincible = value;
      run.idle = 0;
      run.eagleWarned = false;
      CR.ui.eagleWarning(false);
    },
    /* Handy for debugging from the browser console. */
    debug: { world, player, run, step, scene, camera, renderer, die }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      CR.game.pause();
      CR.persist();
    }
  });
  window.addEventListener('pagehide', CR.persist);

  CR.startEngine = function () {
    resize();
    resetRun();
    frame();
  };
})(window.CR);
