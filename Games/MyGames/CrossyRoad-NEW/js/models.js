/*
 * Voxel models. A "part" is a coloured box: [color, width, height, depth, x, y, z].
 * Parts are merged into one mesh per object, which keeps draw calls low on phones.
 */
(function (CR) {
  'use strict';

  const unit = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  const unitPos = unit.attributes.position.array;
  const unitNrm = unit.attributes.normal.array;

  const solidMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const ghostMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.6 });

  function geometry(parts) {
    const n = unitPos.length;
    const pos = new Float32Array(parts.length * n);
    const nrm = new Float32Array(parts.length * n);
    const col = new Float32Array(parts.length * n);
    const c = new THREE.Color();

    parts.forEach(([color, sx, sy, sz, x, y, z], p) => {
      c.set(color);
      for (let i = 0; i < n; i += 3) {
        const o = p * n + i;
        pos[o] = unitPos[i] * sx + x;
        pos[o + 1] = unitPos[i + 1] * sy + y;
        pos[o + 2] = unitPos[i + 2] * sz + z;
        nrm[o] = unitNrm[i];
        nrm[o + 1] = unitNrm[i + 1];
        nrm[o + 2] = unitNrm[i + 2];
        col[o] = c.r;
        col[o + 1] = c.g;
        col[o + 2] = c.b;
      }
    });

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }

  function mesh(geo, material = solidMat, cast = true, receive = true) {
    const m = new THREE.Mesh(geo, material);
    m.castShadow = cast;
    m.receiveShadow = receive;
    return m;
  }

  /* Cache geometry for things that repeat (cars, logs, characters). */
  const cache = new Map();
  function cached(key, build) {
    if (!cache.has(key)) {
      const { solid = [], glow = [] } = build();
      cache.set(key, {
        solid: solid.length ? geometry(solid) : null,
        glow: glow.length ? geometry(glow) : null
      });
    }
    return cache.get(key);
  }

  function assemble(geos, material = solidMat) {
    const group = new THREE.Group();
    if (geos.solid) group.add(mesh(geos.solid, material));
    if (geos.glow) group.add(mesh(geos.glow, glowMat, false, false));
    return group;
  }

  /* ---------- Scenery (returned as parts so a whole lane merges into one mesh) ---------- */

  function treeParts(x, z, variant, shade) {
    const leaf = shade ? ['#2f8a57', '#3aa064'] : ['#35a36b', '#48bd77'];
    const parts = [['#7a4a21', 0.55, 1.0, 0.55, x, 0.5, z]];
    if (variant === 0) {
      parts.push([leaf[0], 1.6, 1.1, 1.6, x, 1.5, z], [leaf[1], 1.1, 0.6, 1.1, x, 2.35, z]);
    } else if (variant === 1) {
      parts.push([leaf[0], 1.65, 0.8, 1.65, x, 1.35, z], [leaf[1], 1.35, 0.8, 1.35, x, 2.15, z],
        [leaf[0], 0.9, 0.7, 0.9, x, 2.9, z]);
    } else {
      parts.push([leaf[0], 1.5, 2.2, 1.5, x, 2.0, z], [leaf[1], 0.9, 0.25, 0.9, x, 3.22, z]);
    }
    return parts;
  }

  function rockParts(x, z) {
    return [
      ['#9aa7b8', 1.4, 0.75, 1.25, x, 0.37, z],
      ['#b7c2d0', 0.85, 0.45, 0.8, x - 0.15, 0.95, z + 0.05]
    ];
  }

  function tuftParts(x, z) {
    if (Math.random() < 0.3) {
      const petal = ['#ffffff', '#ffd23f', '#ff8fb1'][(Math.random() * 3) | 0];
      return [['#4fae52', 0.08, 0.25, 0.08, x, 0.12, z], [petal, 0.24, 0.16, 0.24, x, 0.3, z]];
    }
    return [['#68bf5c', 0.14, 0.2, 0.14, x, 0.1, z], ['#68bf5c', 0.12, 0.3, 0.12, x + 0.2, 0.15, z + 0.08]];
  }

  /* ---------- Moving things ---------- */

  const CAR_COLORS = ['#ef4d5a', '#2d8cf0', '#ffa21f', '#9b5fc0', '#18b7a0', '#f4f1ea'];

  /* Vehicles point toward +x; the world turns them round for the other direction. */
  function car(colorIndex, width) {
    const w = width;
    return assemble(cached(`car-${colorIndex}-${w}`, () => {
      const paint = CAR_COLORS[colorIndex];
      const solid = [
        [paint, w, 0.7, 1.55, 0, 0.65, 0],
        ['#f4f6fb', w * 0.52, 0.6, 1.35, -w * 0.07, 1.3, 0],
        ['#33415e', w * 0.54, 0.34, 1.15, -w * 0.07, 1.3, 0],
        ['#33415e', w * 0.4, 0.34, 1.37, -w * 0.07, 1.3, 0]
      ];
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) solid.push(['#1d2130', 0.62, 0.55, 0.28, sx * w * 0.3, 0.28, sz * 0.76]);
      }
      const glow = [];
      for (const sz of [-0.5, 0.5]) {
        glow.push(['#fff3a8', 0.08, 0.2, 0.3, w / 2 + 0.01, 0.72, sz]);
        glow.push(['#ff2f45', 0.08, 0.2, 0.3, -w / 2 - 0.01, 0.72, sz]);
      }
      return { solid, glow };
    }));
  }

  function truck(colorIndex) {
    const w = 5.6;
    return assemble(cached(`truck-${colorIndex}`, () => {
      const paint = CAR_COLORS[colorIndex];
      const solid = [
        ['#3b4256', w, 0.3, 1.4, 0, 0.55, 0],
        ['#eef1f6', 3.7, 1.55, 1.65, -0.9, 1.45, 0],
        [paint, 3.72, 0.3, 1.67, -0.9, 1.2, 0],
        [paint, 1.55, 1.3, 1.55, 1.95, 1.3, 0],
        ['#33415e', 0.5, 0.45, 1.57, 2.5, 1.6, 0]
      ];
      for (const x of [-2.1, -0.9, 1.9]) {
        for (const sz of [-1, 1]) solid.push(['#1d2130', 0.65, 0.62, 0.3, x, 0.31, sz * 0.74]);
      }
      const glow = [];
      for (const sz of [-0.5, 0.5]) glow.push(['#fff3a8', 0.08, 0.2, 0.3, 2.74, 0.85, sz]);
      return { solid, glow };
    }));
  }

  const TRAIN_LENGTH = 45;
  function train() {
    return assemble(cached('train', () => {
      const solid = [];
      const glow = [];
      const cars = 5;
      const len = TRAIN_LENGTH / cars;
      for (let i = 0; i < cars; i++) {
        const x = -TRAIN_LENGTH / 2 + len * (i + 0.5);
        const engine = i === cars - 1;
        solid.push(
          ['#20242f', len - 0.4, 0.45, 1.5, x, 0.4, 0],
          [engine ? '#d63a48' : '#4a5470', len - 0.25, 1.9, 1.75, x, 1.55, 0],
          [engine ? '#8f2330' : '#2f374d', len - 0.5, 0.22, 1.55, x, 2.6, 0],
          ['#f4c63d', len - 0.24, 0.18, 1.77, x, 0.95, 0],
          ['#20242f', 0.3, 1.1, 0.8, x - len / 2, 1.3, 0]
        );
        for (let k = -2.7; k <= 2.7; k += 1.8) glow.push(['#ffe08a', 1.1, 0.55, 1.79, x + k, 1.8, 0]);
      }
      for (const sz of [-0.5, 0.5]) glow.push(['#fffbe0', 0.1, 0.3, 0.35, TRAIN_LENGTH / 2 - 0.08, 1.2, sz]);
      return { solid, glow };
    }));
  }

  /* Log tops sit at y = 0.07 so the player can stand on them. */
  function log(width) {
    return assemble(cached(`log-${width}`, () => {
      const solid = [
        ['#a85a30', width, 0.5, 1.35, 0, -0.2, 0],
        ['#bd6a39', width - 0.1, 0.1, 0.95, 0, 0.02, 0],
        ['#e2ad74', 0.08, 0.36, 1.05, width / 2 + 0.01, -0.17, 0],
        ['#e2ad74', 0.08, 0.36, 1.05, -width / 2 - 0.01, -0.17, 0]
      ];
      for (let x = -width / 2 + 0.8; x < width / 2 - 0.5; x += 1.25) {
        solid.push(['#8a4624', 0.5, 0.04, 0.14, x, 0.09, ((x * 7) % 3) * 0.12]);
      }
      return { solid };
    }));
  }

  function lilyParts(x, z) {
    const y = -0.15;
    return [
      ['#2fbf62', 1.5, 0.24, 1.0, x, y, z],
      ['#2fbf62', 1.0, 0.235, 1.5, x, y, z],
      ['#5ede87', 0.7, 0.26, 0.7, x - 0.15, y, z + 0.15]
    ];
  }

  /* ---------- Pickups ---------- */

  const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 18);
  coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshLambertMaterial({ color: '#ffd02b', emissive: '#6b4c00' });
  const coinMarkGeo = new THREE.BoxGeometry(0.14, 0.4, 0.17);
  const coinMarkMat = new THREE.MeshLambertMaterial({ color: '#fff0a0', emissive: '#6b5500' });

  function coin() {
    const m = mesh(coinGeo, coinMat, true, false);
    m.add(new THREE.Mesh(coinMarkGeo, coinMarkMat));
    return m;
  }

  function power(type) {
    const color = CR.POWERS[type].color;
    return assemble(cached(`power-${type}`, () => {
      const glow = [];
      if (type === 'MAGNET') {
        glow.push([color, 0.26, 0.62, 0.26, -0.27, 0.06, 0], [color, 0.26, 0.62, 0.26, 0.27, 0.06, 0],
          [color, 0.8, 0.28, 0.26, 0, -0.38, 0], ['#ffffff', 0.26, 0.2, 0.26, -0.27, 0.47, 0],
          ['#ffffff', 0.26, 0.2, 0.26, 0.27, 0.47, 0]);
      } else if (type === 'SLOW MOTION') {
        glow.push(['#ffffff', 0.82, 0.14, 0.4, 0, 0.48, 0], ['#ffffff', 0.82, 0.14, 0.4, 0, -0.48, 0],
          [color, 0.62, 0.24, 0.3, 0, 0.3, 0], [color, 0.2, 0.4, 0.2, 0, 0, 0],
          [color, 0.62, 0.24, 0.3, 0, -0.3, 0]);
      } else if (type === 'WATER WALK') {
        glow.push([color, 0.72, 0.46, 0.4, 0, -0.22, 0], [color, 0.48, 0.28, 0.38, 0, 0.13, 0],
          [color, 0.24, 0.28, 0.36, 0, 0.4, 0], ['#d8f4ff', 0.14, 0.2, 0.42, -0.18, -0.18, 0]);
      } else {
        glow.push([color, 0.86, 0.5, 0.3, 0, 0.2, 0], [color, 0.62, 0.28, 0.3, 0, -0.19, 0],
          [color, 0.3, 0.22, 0.3, 0, -0.42, 0], ['#ffffff', 0.16, 0.46, 0.34, 0, 0.1, 0],
          ['#ffffff', 0.46, 0.16, 0.34, 0, 0.14, 0]);
      }
      return { glow };
    }));
  }

  /* ---------- The eagle ---------- */

  function eagle() {
    const group = assemble(cached('eagle', () => ({
      solid: [
        ['#5b3a22', 1.5, 1.0, 2.4, 0, 0, 0],
        ['#f6f2e8', 1.0, 0.85, 0.95, 0, 0.35, 1.5],
        ['#ffb21f', 0.4, 0.3, 0.6, 0, 0.25, 2.2],
        ['#1d1d24', 1.04, 0.16, 0.16, 0, 0.55, 1.75],
        ['#4a2e1a', 3.0, 0.22, 1.3, -2.2, 0.3, -0.1],
        ['#4a2e1a', 3.0, 0.22, 1.3, 2.2, 0.3, -0.1],
        ['#38220f', 1.4, 0.18, 0.9, -4.3, 0.42, -0.35],
        ['#38220f', 1.4, 0.18, 0.9, 4.3, 0.42, -0.35],
        ['#f6f2e8', 1.2, 0.25, 0.9, 0, 0, -1.6],
        ['#ffb21f', 0.25, 0.5, 0.35, -0.4, -0.7, 0.3],
        ['#ffb21f', 0.25, 0.5, 0.35, 0.4, -0.7, 0.3]
      ]
    })));
    return group;
  }

  /* ---------- Characters (face -z, feet at y = 0) ---------- */

  const DARK = '#1c1f2b';
  const ORANGE = '#ff9a2e';
  const RED = '#ee4a55';

  function bird({ body, wing, beak = ORANGE, legs = ORANGE, eye = DARK }) {
    return [
      [legs, 0.16, 0.26, 0.16, -0.24, 0.13, 0.05], [legs, 0.16, 0.26, 0.16, 0.24, 0.13, 0.05],
      [legs, 0.26, 0.08, 0.34, -0.24, 0.04, -0.04], [legs, 0.26, 0.08, 0.34, 0.24, 0.04, -0.04],
      [body, 0.96, 0.74, 1.08, 0, 0.62, 0.06],
      [body, 0.8, 0.66, 0.72, 0, 1.28, -0.18],
      [body, 0.54, 0.34, 0.22, 0, 0.86, 0.7],
      [wing, 0.14, 0.4, 0.66, -0.54, 0.64, 0.1], [wing, 0.14, 0.4, 0.66, 0.54, 0.64, 0.1],
      [eye, 0.06, 0.14, 0.14, -0.41, 1.38, -0.3], [eye, 0.06, 0.14, 0.14, 0.41, 1.38, -0.3],
      [beak, 0.32, 0.18, 0.3, 0, 1.24, -0.68]
    ];
  }

  const comb = (c) => [[c, 0.2, 0.2, 0.2, 0, 1.7, -0.32], [c, 0.2, 0.28, 0.22, 0, 1.73, -0.08]];
  const wattle = [[RED, 0.16, 0.2, 0.1, 0, 1.06, -0.57]];

  const CHARACTERS = {
    white: () => ({ solid: [...bird({ body: '#ffffff', wing: '#e6e9f2' }), ...comb(RED), ...wattle] }),

    gold: () => ({
      solid: [...bird({ body: '#ffd21f', wing: '#f0ae00' }), ...wattle,
        ['#fff08a', 0.56, 0.16, 0.5, 0, 1.69, -0.18],
        ['#fff08a', 0.14, 0.24, 0.14, -0.21, 1.86, -0.36], ['#fff08a', 0.14, 0.24, 0.14, 0.21, 1.86, -0.36],
        ['#fff08a', 0.14, 0.24, 0.14, 0, 1.86, 0]],
      glow: [['#ff3d68', 0.14, 0.1, 0.04, 0, 1.69, -0.44]]
    }),

    neon: () => ({
      solid: bird({ body: '#1d3350', wing: '#2a4a73', beak: '#ff4fd8', legs: '#ff4fd8', eye: '#1d3350' }),
      glow: [['#3df6ff', 0.84, 0.18, 0.36, 0, 1.4, -0.4], ['#3df6ff', 1.0, 0.07, 1.12, 0, 0.5, 0.06],
        ['#ff4fd8', 0.2, 0.26, 0.4, 0, 1.73, -0.14]]
    }),

    frog: () => ({
      solid: [
        ['#3f9e3a', 0.34, 0.3, 0.7, -0.55, 0.18, 0.2], ['#3f9e3a', 0.34, 0.3, 0.7, 0.55, 0.18, 0.2],
        ['#5ccc4a', 1.0, 0.68, 1.1, 0, 0.54, 0],
        ['#5ccc4a', 1.08, 0.46, 0.8, 0, 1.08, -0.16],
        ['#e8f7b0', 0.7, 0.44, 0.06, 0, 0.45, -0.56],
        ['#ffffff', 0.36, 0.36, 0.34, -0.31, 1.46, -0.28], ['#ffffff', 0.36, 0.36, 0.34, 0.31, 1.46, -0.28],
        [DARK, 0.16, 0.18, 0.05, -0.31, 1.48, -0.47], [DARK, 0.16, 0.18, 0.05, 0.31, 1.48, -0.47],
        [DARK, 0.76, 0.07, 0.05, 0, 1.02, -0.57]
      ]
    }),

    zombie: () => ({
      solid: [...bird({ body: '#93d98a', wing: '#6aa86a', beak: '#c9a35b', legs: '#6f6a52', eye: '#93d98a' }),
        ['#f6f7e0', 0.07, 0.26, 0.26, -0.41, 1.38, -0.3], [DARK, 0.09, 0.1, 0.1, -0.43, 1.38, -0.33],
        [DARK, 0.07, 0.07, 0.16, 0.41, 1.38, -0.3],
        ['#6d4f86', 0.2, 0.26, 0.18, 0.1, 1.7, -0.3], ['#6d4f86', 0.16, 0.16, 0.2, -0.12, 1.66, 0],
        ['#4f7a52', 0.4, 0.3, 0.05, -0.18, 0.7, -0.49], ['#4f7a52', 0.05, 0.28, 0.3, 0.49, 0.45, 0.35],
        ['#b5484f', 0.34, 0.06, 0.06, 0.1, 1.12, -0.54]]
    }),

    ghost: () => ({
      translucent: true,
      solid: [
        ['#f4f6ff', 1.0, 0.95, 0.96, 0, 0.82, 0],
        ['#f4f6ff', 0.78, 0.36, 0.76, 0, 1.46, 0],
        ['#f4f6ff', 0.28, 0.28, 0.9, -0.36, 0.22, 0], ['#f4f6ff', 0.28, 0.2, 0.9, 0, 0.27, 0],
        ['#f4f6ff', 0.28, 0.28, 0.9, 0.36, 0.22, 0],
        ['#f4f6ff', 0.2, 0.2, 0.4, -0.6, 0.85, -0.2], ['#f4f6ff', 0.2, 0.2, 0.4, 0.6, 0.85, -0.2]
      ],
      glow: [['#232a4a', 0.18, 0.3, 0.06, -0.23, 1.2, -0.49], ['#232a4a', 0.18, 0.3, 0.06, 0.23, 1.2, -0.49],
        ['#232a4a', 0.24, 0.18, 0.06, 0, 0.84, -0.49]]
    }),

    ninja: () => ({
      solid: [...bird({ body: '#2b3144', wing: '#1b2030', beak: '#7d869c', legs: '#555e75', eye: '#2b3144' }),
        ['#f2c9a0', 0.82, 0.24, 0.5, 0, 1.38, -0.31],
        [DARK, 0.14, 0.1, 0.05, -0.19, 1.38, -0.57], [DARK, 0.14, 0.1, 0.05, 0.19, 1.38, -0.57],
        [RED, 0.84, 0.16, 0.76, 0, 1.58, -0.18],
        [RED, 0.12, 0.12, 0.5, -0.12, 1.56, 0.4], [RED, 0.12, 0.12, 0.36, 0.14, 1.42, 0.34],
        ['#c9cfdd', 0.1, 1.0, 0.1, 0.3, 1.2, 0.62], ['#6b4a2b', 0.14, 0.34, 0.14, 0.3, 1.82, 0.62]]
    }),

    penguin: () => ({
      solid: [...bird({ body: '#27304a', wing: '#1a2136' }),
        ['#ffffff', 0.7, 0.66, 0.06, 0, 0.6, -0.5],
        ['#ffffff', 0.62, 0.34, 0.05, 0, 1.38, -0.55],
        [DARK, 0.12, 0.14, 0.04, -0.17, 1.42, -0.58], [DARK, 0.12, 0.14, 0.04, 0.17, 1.42, -0.58],
        ['#4fc3ff', 0.86, 0.16, 0.8, 0, 1.0, -0.14], ['#4fc3ff', 0.2, 0.4, 0.1, 0.24, 0.8, -0.56]]
    }),

    lava: () => ({
      solid: [...bird({ body: '#4a2730', wing: '#33191f', beak: '#ff7a1f', legs: '#ff7a1f', eye: '#4a2730' })],
      glow: [['#ffe45c', 0.07, 0.14, 0.18, -0.41, 1.38, -0.3], ['#ffe45c', 0.07, 0.14, 0.18, 0.41, 1.38, -0.3],
        ['#ff5a2a', 0.98, 0.09, 0.4, 0, 0.55, -0.1], ['#ff5a2a', 0.09, 0.4, 1.1, 0.18, 0.8, 0.06],
        ['#ff5a2a', 0.45, 0.09, 0.74, -0.2, 1.12, -0.18],
        ['#ff8a1f', 0.24, 0.3, 0.24, 0, 1.76, -0.26], ['#ffd23f', 0.16, 0.24, 0.16, 0.1, 1.86, -0.02]]
    }),

    robot: () => ({
      solid: [
        ['#59627a', 0.24, 0.3, 0.36, -0.28, 0.15, 0], ['#59627a', 0.24, 0.3, 0.36, 0.28, 0.15, 0],
        ['#aab4c8', 1.0, 0.7, 0.9, 0, 0.65, 0],
        ['#59627a', 0.4, 0.14, 0.4, 0, 1.06, 0],
        ['#c6cede', 0.86, 0.6, 0.76, 0, 1.42, -0.05],
        ['#232a3a', 0.72, 0.28, 0.05, 0, 1.48, -0.44],
        ['#59627a', 0.16, 0.5, 0.24, -0.6, 0.65, 0], ['#59627a', 0.16, 0.5, 0.24, 0.6, 0.65, 0],
        ['#59627a', 0.08, 0.28, 0.08, 0, 1.85, -0.05]
      ],
      glow: [['#7dffb0', 0.14, 0.12, 0.04, -0.17, 1.48, -0.47], ['#7dffb0', 0.14, 0.12, 0.04, 0.17, 1.48, -0.47],
        ['#ff3d55', 0.18, 0.18, 0.18, 0, 2.05, -0.05], ['#ffd23f', 0.34, 0.18, 0.04, 0, 0.68, -0.46]]
    })
  };

  function character(id) {
    const build = CHARACTERS[id] || CHARACTERS.white;
    const translucent = !!build().translucent;
    const group = assemble(cached(`char-${id}`, build), translucent ? ghostMat : solidMat);
    group.userData.colors = Array.from(new Set(build().solid.map((p) => p[0]))).slice(0, 3);
    return group;
  }

  CR.models = {
    geometry, mesh, solidMat, glowMat,
    treeParts, rockParts, tuftParts, lilyParts,
    car, truck, train, log, coin, power, eagle, character,
    CAR_COLORS, TRAIN_LENGTH
  };
})(window.CR);
