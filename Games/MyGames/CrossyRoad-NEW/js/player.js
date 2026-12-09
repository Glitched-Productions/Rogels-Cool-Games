/* The hopping character: grid movement, riding logs and hop animation. */
(function (CR) {
  'use strict';

  const { tile, cols, hopTime } = CR.CONFIG;
  const FACING = { forward: 0, backward: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 };
  const SCALE = 1.15;

  CR.createPlayer = function (scene, world) {
    const group = new THREE.Group();     // position in the world
    const pivot = new THREE.Group();     // facing, squash and death tumbles
    group.add(pivot);
    scene.add(group);

    const bubble = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 2.2, 1.9),
      new THREE.MeshBasicMaterial({ color: '#4be08a', transparent: true, opacity: 0.28, depthWrite: false })
    );
    bubble.position.y = 1.0;
    bubble.visible = false;
    group.add(bubble);

    let model = null;
    const player = {
      group, pivot, bubble,
      index: 0,
      hop: null,
      support: null,      // the log being ridden: { mover, offset }
      queued: null,
      origin: null,       // the square the last hop started from
      facing: 0,
      squash: 0,
      colors: ['#ffffff'],

      setSkin(id) {
        if (model) pivot.remove(model);
        model = CR.models.character(id);
        player.colors = model.userData.colors;
        player.floats = id === 'ghost';
        pivot.add(model);
      },

      reset() {
        player.index = 0;
        player.hop = null;
        player.support = null;
        player.queued = null;
        player.origin = { index: 0, x: 0, mover: null, offset: 0 };
        player.facing = 0;
        player.squash = 0;
        group.position.set(0, 0, 0);
        group.visible = true;
        pivot.rotation.set(0, 0, 0);
        pivot.scale.setScalar(SCALE);
        bubble.visible = false;
      },

      /* Returns 'hop', 'blocked' or 'queued'. */
      move(dir, waterWalk) {
        if (player.hop) {
          player.queued = dir;
          return 'queued';
        }
        player.facing = FACING[dir];

        const toIndex = player.index + (dir === 'forward' ? 1 : dir === 'backward' ? -1 : 0);
        let toX = group.position.x + (dir === 'left' ? -tile : dir === 'right' ? tile : 0);
        const target = world.laneAt(toIndex);
        const onWater = target && target.type === 'water' && !waterWalk;

        if (!onWater) {
          toX = Math.round(toX / tile) * tile;
        } else if (target.pads) {
          const col = Math.round(toX / tile);
          if (target.pads.has(col)) toX = col * tile;
        }

        const outOfBounds = onWater ? toIndex < 0 || Math.abs(toX) > cols * tile + 0.9 : world.isBlocked(toX, toIndex);
        if (outOfBounds) {
          player.squash = 1;
          return 'blocked';
        }

        const sameLog = player.support && toIndex === player.index;
        player.origin = {
          index: player.index,
          x: group.position.x,
          mover: player.support ? player.support.mover : null,
          offset: player.support ? player.support.offset : 0
        };
        player.hop = {
          t: 0,
          fromX: group.position.x,
          toX,
          fromY: group.position.y,
          toY: player.surface(target, toX, waterWalk),
          fromZ: group.position.z,
          toZ: -toIndex * tile,
          toIndex,
          carry: sameLog ? player.support.mover.speed : 0
        };
        player.support = null;
        return 'hop';
      },

      surface(lane, x, waterWalk) {
        if (!lane) return 0;
        if (lane.type !== 'water') return lane.top;
        if (waterWalk) return 0.1;
        return lane.pads ? -0.04 : 0.07;
      },

      /* Advances the animation. Returns true on the frame a hop lands. */
      update(dt, speedMod, time) {
        let landed = false;
        const hop = player.hop;

        if (hop) {
          hop.t = Math.min(1, hop.t + dt / hopTime);
          const e = 1 - Math.pow(1 - hop.t, 2);
          hop.fromX += hop.carry * dt * speedMod;
          hop.toX += hop.carry * dt * speedMod;
          group.position.x = hop.fromX + (hop.toX - hop.fromX) * e;
          group.position.z = hop.fromZ + (hop.toZ - hop.fromZ) * e;
          group.position.y = hop.fromY + (hop.toY - hop.fromY) * e + Math.sin(hop.t * Math.PI) * 0.85;
          if (hop.t >= 1) {
            player.index = hop.toIndex;
            player.hop = null;
            player.squash = 1;
            landed = true;
          }
        } else if (player.support) {
          group.position.x = player.support.mover.mesh.position.x + player.support.offset;
        }

        // Turn smoothly toward the hop direction.
        let turn = player.facing - pivot.rotation.y;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        pivot.rotation.y += turn * Math.min(1, dt * 22);

        player.squash = Math.max(0, player.squash - dt * 7);
        const air = player.hop ? Math.sin(player.hop.t * Math.PI) : 0;
        const s = Math.sin(player.squash * Math.PI) * 0.2;
        pivot.scale.set(
          SCALE * (1 + s - air * 0.08),
          SCALE * (1 - s + air * 0.14),
          SCALE * (1 + s - air * 0.08)
        );
        if (model) model.position.y = player.floats ? 0.22 + Math.sin(time * 4) * 0.1 : 0;

        return landed;
      }
    };

    return player;
  };
})(window.CR);
