import * as THREE from 'three';

export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (min, max) => min + Math.random() * (max - min);
export const randInt = (min, max) => Math.floor(rand(min, max + 1));

export function distance3(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function forwardFromRotation(rot) {
  const e = new THREE.Euler(rot.x, rot.y, rot.z, 'YXZ');
  const v = new THREE.Vector3(0, 0, -1);
  v.applyEuler(e);
  return v;
}

export class ObjectPool {
  constructor(factory, reset, size = 32) {
    this.factory = factory;
    this.reset = reset;
    this.pool = [];
    for (let i = 0; i < size; i++) this.pool.push(factory());
  }

  acquire() {
    return this.pool.length ? this.pool.pop() : this.factory();
  }

  release(obj) {
    this.reset(obj);
    this.pool.push(obj);
  }
}