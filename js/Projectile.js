import * as THREE from 'three';
import { buildProjectileMesh } from './VoxelBuilder.js';

let nextId = 0;

export class Projectile {
  constructor() {
    this.id = nextId++;
    this.mesh = buildProjectileMesh();
    this.active = false;
    this.speed = 120;
    this.damage = 10;
    this.lifetime = 3;
    this.age = 0;
    this.owner = null;
    this.velocity = new THREE.Vector3();
    this.hitRadius = 1.2;
  }

  fire(position, direction, owner, damage, color) {
    this.active = true;
    this.age = 0;
    this.owner = owner;
    this.damage = damage;
    this.mesh.position.copy(position);
    this.velocity.copy(direction).normalize().multiplyScalar(this.speed);
    this.mesh.lookAt(position.x + direction.x, position.y + direction.y, position.z + direction.z);
    if (color !== undefined) {
      this.mesh.material.color.setHex(color);
    }
  }

  update(dt) {
    if (!this.active) return;
    this.age += dt;
    if (this.age >= this.lifetime) {
      this.deactivate();
      return;
    }
    this.mesh.position.addScaledVector(this.velocity, dt);
  }

  deactivate() {
    this.active = false;
    this.owner = null;
  }
}

export class ProjectileManager {
  constructor(scene) {
    this.scene = scene;
    this.pool = [];
    this.active = [];
    for (let i = 0; i < 80; i++) {
      this.pool.push(new Projectile());
    }
  }

  spawn(position, direction, owner, damage = 10, color) {
    let p = this.pool.find((q) => !q.active);
    if (!p) {
      // Overflow: grow the pool so the extra projectile is re-used later too.
      p = new Projectile();
      this.pool.push(p);
    }
    p.fire(position, direction, owner, damage, color);
    if (!this.active.includes(p)) {
      this.active.push(p);
      this.scene.add(p.mesh);
    }
    return p;
  }

  update(dt) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      p.update(dt);
      if (!p.active) {
        this.scene.remove(p.mesh);
        this.active.splice(i, 1);
      }
    }
  }

  clear() {
    for (const p of this.active) {
      p.deactivate();
      this.scene.remove(p.mesh);
    }
    this.active.length = 0;
  }
}
