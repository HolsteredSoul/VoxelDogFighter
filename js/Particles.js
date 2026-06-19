import * as THREE from 'three';
import { rand } from './utils.js';

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.boxGeo = new THREE.BoxGeometry(1, 1, 1);
  }

  explode(position, color = 0xff6600, count = 16) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: Math.random() > 0.5 ? color : 0xffcc00,
        transparent: true,
      });
      const mesh = new THREE.Mesh(this.boxGeo, mat);
      const size = rand(0.3, 1.2);
      mesh.scale.set(size, size, size);
      mesh.position.copy(position);
      mesh.position.add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)));

      const velocity = new THREE.Vector3(
        rand(-1, 1), rand(-0.5, 1.5), rand(-1, 1)
      ).normalize().multiplyScalar(rand(20, 50));

      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity,
        life: rand(0.4, 1.0),
        age: 0,
        gravity: -30,
      });
    }
  }

  hitSparks(position) {
    this.explode(position, 0x00ccff, 6);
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
      p.mesh.position.add(p.velocity.clone().multiplyScalar(dt));
      const t = p.age / p.life;
      p.mesh.material.opacity = 1 - t;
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