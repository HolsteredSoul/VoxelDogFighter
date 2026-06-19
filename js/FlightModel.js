import * as THREE from 'three';
import { clamp, lerp } from './utils.js';

export class FlightModel {
  constructor(config = {}) {
    this.speed = config.speed ?? 40;
    this.minSpeed = config.minSpeed ?? 20;
    this.maxSpeed = config.maxSpeed ?? 80;
    this.pitchRate = config.pitchRate ?? 1.8;
    this.yawRate = config.yawRate ?? 1.4;
    this.rollRate = config.rollRate ?? 2.5;
    this.accel = config.accel ?? 30;
    this.decel = config.decel ?? 20;
    this.autoLevel = config.autoLevel ?? 0.3;
    this.drag = config.drag ?? 0.5;

    this.position = new THREE.Vector3(0, 40, 0);
    this.rotation = new THREE.Euler(0, 0, 0, 'YXZ');
    this.velocity = new THREE.Vector3();
  }

  update(dt, input) {
    const { pitch, yaw, roll, boost, brake } = input;

    if (boost) this.speed += this.accel * dt;
    else if (brake) this.speed -= this.decel * dt;
    else this.speed -= this.drag * dt;

    this.speed = clamp(this.speed, this.minSpeed, this.maxSpeed);

    this.rotation.x += pitch * this.pitchRate * dt;
    this.rotation.y += yaw * this.yawRate * dt;
    this.rotation.z += roll * this.rollRate * dt;

    if (roll === 0) {
      this.rotation.z = lerp(this.rotation.z, 0, this.autoLevel * dt * 3);
    }
    this.rotation.x = clamp(this.rotation.x, -Math.PI / 3, Math.PI / 3);

    const forward = new THREE.Vector3(0, 0, -1);
    forward.applyEuler(this.rotation);
    this.velocity.copy(forward).multiplyScalar(this.speed);

    this.position.add(this.velocity.clone().multiplyScalar(dt));
  }

  getForward() {
    const v = new THREE.Vector3(0, 0, -1);
    v.applyEuler(this.rotation);
    return v;
  }

  reset(pos, rotY = 0) {
    this.position.copy(pos);
    this.rotation.set(0, rotY, 0);
    this.speed = 40;
    this.velocity.set(0, 0, 0);
  }
}