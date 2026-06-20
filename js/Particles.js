import * as THREE from 'three';
import { rand } from './utils.js';

const MAX_PARTICLES = 600; // hard cap so heavy combat can't snowball allocations
const _tmp = new THREE.Vector3();

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.boxGeo = new THREE.BoxGeometry(1, 1, 1);
  }

  burst(position, opts = {}) {
    const {
      color = 0xff6600, mix = 0xffcc00, count = 16,
      minSpeed = 20, maxSpeed = 50, minLife = 0.4, maxLife = 1.0,
      minSize = 0.3, maxSize = 1.2, gravity = -30, spread = 1,
    } = opts;
    if (this.particles.length > MAX_PARTICLES) return;

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: Math.random() > 0.5 ? color : mix,
        transparent: true,
      });
      const mesh = new THREE.Mesh(this.boxGeo, mat);
      const size = rand(minSize, maxSize);
      mesh.scale.set(size, size, size);
      mesh.position.copy(position).add(
        _tmp.set(rand(-spread, spread), rand(-spread, spread), rand(-spread, spread))
      );

      const velocity = new THREE.Vector3(
        rand(-1, 1), rand(-0.5, 1.5), rand(-1, 1)
      ).normalize().multiplyScalar(rand(minSpeed, maxSpeed));

      this.scene.add(mesh);
      this.particles.push({ mesh, velocity, life: rand(minLife, maxLife), age: 0, gravity });
    }
  }

  explode(position, color = 0xff6600, count = 16) {
    this.burst(position, { color, count });
  }

  hitSparks(position) {
    this.burst(position, {
      color: 0x00ccff, mix: 0x66eaff, count: 6,
      maxSpeed: 35, maxLife: 0.5, minSize: 0.2, maxSize: 0.6, gravity: -10, spread: 0.6,
    });
  }

  muzzle(position) {
    this.burst(position, {
      color: 0xffee66, mix: 0xffaa33, count: 4,
      minSpeed: 6, maxSpeed: 16, minLife: 0.08, maxLife: 0.18,
      minSize: 0.15, maxSize: 0.45, gravity: 0, spread: 0.3,
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.velocity.y += p.gravity * dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.mesh.material.opacity = 1 - p.age / p.life;
      p.mesh.scale.multiplyScalar(0.98);
    }
  }

  clear() {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      p.mesh.material.dispose();
    }
    this.particles = [];
  }
}
