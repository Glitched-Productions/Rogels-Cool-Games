/* Little voxel particles: splashes, feathers, dust and sparkles. */
(function (CR) {
  'use strict';

  CR.createEffects = function (scene) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const materials = new Map();
    const pool = [];
    const live = [];

    function material(color) {
      if (!materials.has(color)) materials.set(color, new THREE.MeshLambertMaterial({ color }));
      return materials.get(color);
    }

    function burst(position, { colors, count = 10, speed = 4, up = 6, size = 0.22, life = 0.6, gravity = 18 }) {
      for (let i = 0; i < count; i++) {
        const mesh = pool.pop() || new THREE.Mesh(geo);
        mesh.material = material(colors[i % colors.length]);
        mesh.position.copy(position);
        const angle = Math.random() * Math.PI * 2;
        const v = speed * (0.35 + Math.random() * 0.65);
        const s = size * (0.6 + Math.random() * 0.8);
        scene.add(mesh);
        live.push({
          mesh, size: s, gravity,
          vx: Math.cos(angle) * v,
          vz: Math.sin(angle) * v,
          vy: up * (0.5 + Math.random() * 0.8),
          age: 0,
          life: life * (0.7 + Math.random() * 0.6)
        });
      }
    }

    function update(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i];
        p.age += dt;
        if (p.age >= p.life) {
          scene.remove(p.mesh);
          pool.push(p.mesh);
          live.splice(i, 1);
          continue;
        }
        p.vy -= p.gravity * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += dt * 6;
        p.mesh.rotation.y += dt * 4;
        p.mesh.scale.setScalar(p.size * (1 - p.age / p.life));
      }
    }

    function clear() {
      while (live.length) {
        const p = live.pop();
        scene.remove(p.mesh);
        pool.push(p.mesh);
      }
    }

    return { burst, update, clear };
  };
})(window.CR);
