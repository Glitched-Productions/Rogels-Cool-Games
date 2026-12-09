/* The endless map: lane generation, traffic, logs and trains. */
(function (CR) {
  'use strict';

  const { tile, cols, lanesAhead, lanesBehind } = CR.CONFIG;
  const M = CR.models;

  const TRACK = 40;          // movers wrap at +/- this x
  const TRAIN_START = 64;
  const TRAIN_SPEED = 45;

  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const lampOff = new THREE.MeshBasicMaterial({ color: '#4a0d12' });
  const lampOn = new THREE.MeshBasicMaterial({ color: '#ff3d4f' });
  const lampGeo = new THREE.BoxGeometry(0.42, 0.42, 0.3);

  const SURFACE = {              // [top height, playable colour(s), outside colour]
    grass: [0, ['#8fdc6e', '#83d264'], '#66b353'],
    road: [-0.08, ['#555f78', '#555f78'], '#434b61'],
    water: [-0.3, ['#45b3ee', '#45b3ee'], '#348fc4'],
    rail: [-0.05, ['#8a8794', '#8a8794'], '#6e6b78']
  };

  CR.createWorld = function (scene, hooks) {
    const lanes = new Map();
    let gen;

    function reset() {
      lanes.forEach(removeLane);
      lanes.clear();
      gen = { section: 'grass', left: 4, next: -lanesBehind, path: 0, waterDir: 1 };
      extend(0);
    }

    function removeLane(lane) {
      scene.remove(lane.group);
      lane.ownGeometry.forEach((g) => g.dispose());
    }

    function extend(playerIndex) {
      while (gen.next <= playerIndex + lanesAhead) {
        lanes.set(gen.next, createLane(gen.next));
        gen.next++;
      }
      for (const [index, lane] of lanes) {
        if (index < playerIndex - lanesBehind) {
          removeLane(lane);
          lanes.delete(index);
        }
      }
    }

    function nextType(index, difficulty) {
      if (index <= 3) return 'grass';
      if (gen.left <= 0) {
        if (gen.section !== 'grass') {
          gen.section = 'grass';
          gen.left = randInt(1, 2);
        } else {
          const r = Math.random();
          if (r < 0.46) {
            gen.section = 'road';
            gen.left = randInt(2, 4) + Math.floor(difficulty * 2);
          } else if (r < 0.8) {
            gen.section = 'water';
            gen.left = randInt(2, 4);
          } else {
            gen.section = 'rail';
            gen.left = Math.random() < difficulty * 0.4 ? 2 : 1;
          }
        }
      }
      gen.left--;
      return gen.section;
    }

    function createLane(index) {
      const difficulty = clamp((index - 26) / 80, 0, 1);
      const type = nextType(index, difficulty);
      const prev = lanes.get(index - 1);
      const z = -index * tile;

      const lane = {
        index, type, z,
        top: SURFACE[type][0],
        group: new THREE.Group(),
        ownGeometry: [],
        blocked: new Set(),
        pads: null,
        movers: [],
        coins: [],
        powers: [],
        rail: null
      };

      const ground = [];
      const props = [];
      buildGround(lane, ground);

      if (type === 'grass') buildGrass(lane, props);
      else if (type === 'road') buildRoad(lane, ground, prev, difficulty);
      else if (type === 'water') buildWater(lane, props, prev, difficulty);
      else buildRail(lane, ground, props);

      addMerged(lane, ground, false);
      if (props.length) addMerged(lane, props, true);
      scene.add(lane.group);
      return lane;
    }

    function addMerged(lane, parts, casts) {
      const geo = M.geometry(parts);
      lane.ownGeometry.push(geo);
      lane.group.add(M.mesh(geo, M.solidMat, casts, true));
    }

    function buildGround(lane, ground) {
      const [top, inner, outer] = SURFACE[lane.type];
      const half = (cols + 0.5) * tile;
      const sideWidth = 60 - half;
      const color = inner[Math.abs(lane.index) % 2];
      ground.push([color, half * 2, 0.6, tile, 0, top - 0.3, lane.z]);
      for (const side of [-1, 1]) {
        ground.push([outer, sideWidth, 0.6, tile, side * (half + sideWidth / 2), top - 0.3, lane.z]);
      }
    }

    function addCoin(lane, x, y = 0.55) {
      const mesh = M.coin();
      mesh.position.set(x, lane.top + y, lane.z);
      mesh.rotation.y = Math.random() * Math.PI;
      lane.group.add(mesh);
      lane.coins.push(mesh);
    }

    function addPower(lane, x) {
      const type = pick(Object.keys(CR.POWERS));
      const mesh = M.power(type);
      mesh.position.set(x, 0.75, lane.z);
      mesh.userData.type = type;
      lane.group.add(mesh);
      lane.powers.push(mesh);
    }

    function buildGrass(lane, props) {
      const { index, z } = lane;
      const from = gen.path;
      const to = clamp(from + randInt(-3, 3), -cols, cols);
      gen.path = to;

      for (let i = -cols; i <= cols; i++) {
        const x = i * tile;
        const onPath = i >= Math.min(from, to) && i <= Math.max(from, to);
        const nearStart = index >= -1 && index <= 3 && Math.abs(i) <= 4;
        const obstacleChance = index < 0 ? 0.55 : 0.26;

        if (!onPath && !nearStart && index !== 0 && Math.random() < obstacleChance) {
          if (Math.random() < 0.3) props.push(...M.rockParts(x, z));
          else props.push(...M.treeParts(x, z, randInt(0, 2), false));
          lane.blocked.add(i);
        } else if (index > 2 && Math.random() < 0.06) {
          addCoin(lane, x);
        } else if (index > 4 && Math.random() < 0.018) {
          addPower(lane, x);
        } else if (Math.random() < 0.16) {
          props.push(...M.tuftParts(x + rand(-0.6, 0.6), z + rand(-0.6, 0.6)));
        }
      }

      // Forest beyond the edges marks where you cannot go.
      for (let i = cols + 1; i <= cols + 14; i++) {
        for (const side of [-1, 1]) {
          if (i === cols + 1 || Math.random() < 0.5) {
            props.push(...M.treeParts(side * i * tile, z, randInt(0, 2), true));
          }
        }
      }
    }

    function buildRoad(lane, ground, prev, difficulty) {
      if (prev && prev.type === 'road') {
        for (let x = -48; x <= 48; x += 4) {
          ground.push(['#c9d0e0', 1.4, 0.02, 0.14, x, lane.top + 0.005, lane.z + tile / 2]);
        }
      }

      const dir = Math.random() > 0.5 ? 1 : -1;
      const speed = rand(6.2, 13.5) + difficulty * 5.5;
      const count = randInt(2, 3);
      const spacing = (TRACK * 2) / count;
      const offset = rand(0, spacing);

      for (let i = 0; i < count; i++) {
        const isTruck = speed < 11 && Math.random() < 0.3;
        const width = isTruck ? 5.6 : pick([3.2, 3.6, 4.0, 4.4]);
        const color = randInt(0, M.CAR_COLORS.length - 1);
        const mesh = isTruck ? M.truck(color) : M.car(color, width);
        const x = -TRACK + offset + i * spacing + rand(-spacing, spacing) * 0.15;
        mesh.position.set(x, lane.top, lane.z);
        if (dir < 0) mesh.rotation.y = Math.PI;
        lane.group.add(mesh);
        lane.movers.push({ mesh, w: width, speed: speed * dir });
      }

      if (Math.random() < 0.14) addCoin(lane, randInt(-cols + 1, cols - 1) * tile);
    }

    function buildWater(lane, props, prev, difficulty) {
      const lilies = !(prev && prev.pads) && Math.random() < 0.26;

      if (lilies) {
        const from = gen.path;
        const to = clamp(from + randInt(-1, 1), -cols, cols);
        gen.path = to;
        lane.pads = new Set([from, to]);
        const extras = randInt(1, 3);
        for (let i = 0; i < extras; i++) lane.pads.add(randInt(-cols, cols));
        lane.pads.forEach((col) => {
          props.push(...M.lilyParts(col * tile, lane.z));
          if (col !== from && Math.random() < 0.2) addCoin(lane, col * tile, 0.9);
        });
        return;
      }

      gen.waterDir *= -1;
      const speed = (rand(2.9, 5.3) + difficulty * 2.0) * gen.waterDir;
      const count = 6;
      const spacing = (TRACK * 2) / count;
      const offset = rand(0, spacing);

      for (let i = 0; i < count; i++) {
        const width = pick(Math.random() < difficulty ? [3.5, 3.5, 4.5] : [3.5, 4.5, 5.5]);
        const mesh = M.log(width);
        mesh.position.set(-TRACK + offset + i * spacing + rand(-1.2, 1.2), 0, lane.z);
        lane.group.add(mesh);
        lane.movers.push({ mesh, w: width, speed });
      }
    }

    function buildRail(lane, ground, props) {
      for (let x = -50; x <= 50; x += 1.3) {
        ground.push(['#6b4a35', 0.45, 0.06, 1.7, x, lane.top + 0.02, lane.z]);
      }
      for (const dz of [-0.45, 0.45]) {
        ground.push(['#e4e7ee', 120, 0.1, 0.14, 0, lane.top + 0.08, lane.z + dz]);
      }

      const lamps = [];
      for (const x of [-3.5 * tile, 3.5 * tile]) {
        props.push(['#2c3142', 0.2, 2.2, 0.2, x, 1.0, lane.z + 0.85]);
        props.push(['#f4f6fb', 0.8, 0.18, 0.12, x, 1.6, lane.z + 0.85]);
        const lamp = new THREE.Mesh(lampGeo, lampOff);
        lamp.position.set(x, 2.25, lane.z + 0.85);
        lane.group.add(lamp);
        lamps.push(lamp);
      }

      const dir = Math.random() > 0.5 ? 1 : -1;
      const mesh = M.train();
      mesh.visible = false;
      mesh.position.set(-dir * TRAIN_START, lane.top, lane.z);
      if (dir < 0) mesh.rotation.y = Math.PI;
      lane.group.add(mesh);
      lane.movers.push({ mesh, w: M.TRAIN_LENGTH, speed: TRAIN_SPEED * dir });
      lane.rail = { timer: rand(4, 11), active: false, warned: false, lamps };
    }

    function updateRail(lane, dt, time, near) {
      const rail = lane.rail;
      const train = lane.movers[0];

      if (rail.active) {
        train.mesh.position.x += train.speed * dt;
        if (train.mesh.position.x * Math.sign(train.speed) > TRAIN_START) {
          rail.active = false;
          rail.warned = false;
          rail.timer = rand(5, 12);
          train.mesh.visible = false;
        }
      } else {
        rail.timer -= dt;
        if (rail.timer < 1.6 && !rail.warned) {
          rail.warned = true;
          if (near) hooks.onTrainWarning();
        }
        if (rail.timer <= 0) {
          rail.active = true;
          train.mesh.visible = true;
          train.mesh.position.x = -Math.sign(train.speed) * TRAIN_START;
          if (near) hooks.onTrain();
        }
      }

      const warning = rail.warned;
      const phase = Math.floor(time * 8) % 2;
      rail.lamps.forEach((lamp, i) => {
        lamp.material = warning && phase === i ? lampOn : lampOff;
      });
    }

    function update(dt, speedMod, playerIndex, time) {
      lanes.forEach((lane) => {
        for (const c of lane.coins) c.rotation.y += dt * 2.4;
        for (const p of lane.powers) {
          p.rotation.y += dt * 2.5;
          if (!p.userData.pulled) p.position.y = 0.75 + Math.sin(time * 5 + p.position.x) * 0.12;
        }

        if (lane.rail) {
          updateRail(lane, dt * speedMod, time, Math.abs(lane.index - playerIndex) < 8);
          return;
        }
        for (const m of lane.movers) {
          m.mesh.position.x += m.speed * dt * speedMod;
          if (m.speed > 0 && m.mesh.position.x > TRACK) m.mesh.position.x -= TRACK * 2;
          if (m.speed < 0 && m.mesh.position.x < -TRACK) m.mesh.position.x += TRACK * 2;
        }
      });
    }

    function isBlocked(x, index) {
      if (index < 0 || Math.abs(x) > cols * tile + 0.1) return true;
      const lane = lanes.get(index);
      return !!lane && lane.blocked.has(Math.round(x / tile));
    }

    return {
      lanes,
      reset,
      extend,
      update,
      isBlocked,
      laneAt: (index) => lanes.get(index)
    };
  };
})(window.CR);
