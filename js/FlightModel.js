import * as THREE from 'three';
import { clamp, lerp } from './utils.js';

// Module scratch vector — written fully before read each call (single-threaded), so
// reusing it avoids per-frame heap allocations in the flight hot path.
const _forward = new THREE.Vector3();

/**
 * Arcade flight model. Canonical control convention (intuitive arcade):
 *   pitch > 0  => nose UP   (climb)
 *   yaw   > 0  => turn RIGHT
 *   roll  > 0  => bank RIGHT
 * Both the keyboard, the mouse aim, and the enemy AI feed inputs in this convention.
 */
export class FlightModel {
  constructor(config = {}) {
    this.cruiseSpeed = config.speed ?? 40;
    this.speed = this.cruiseSpeed;
    this.minSpeed = config.minSpeed ?? 20;
    this.maxSpeed = config.maxSpeed ?? 80;
    this.pitchRate = config.pitchRate ?? 1.8;
    this.yawRate = config.yawRate ?? 1.4;
    this.rollRate = config.rollRate ?? 2.5;
    this.accel = config.accel ?? 30;
    this.decel = config.decel ?? 20;
    this.autoLevel = config.autoLevel ?? 0.3;
    this.drag = config.drag ?? 0.5;
    this.autoBank = config.autoBank ?? 0;            // cosmetic bank into turns (player only)
    this.maxPitch = config.maxPitch ?? (Math.PI / 2.4); // ~75°, a bit more vertical freedom

    this.position = new THREE.Vector3(0, 40, 0);
    this.rotation = new THREE.Euler(0, 0, 0, 'YXZ');
    this.velocity = new THREE.Vector3();
  }

  update(dt, input) {
    const { pitch, yaw, roll, boost, brake } = input;
    const throttle = input.throttle;

    // --- speed ---
    if (typeof throttle === 'number') {
      // Wheel-throttle mode (optional): ease toward the requested cruise fraction.
      let target = this.minSpeed + clamp(throttle, 0, 1) * (this.maxSpeed - this.minSpeed);
      if (boost) target = this.maxSpeed;
      else if (brake) target = this.minSpeed;
      this.speed = lerp(this.speed, target, 1 - Math.pow(0.02, dt));
    } else {
      if (boost) this.speed += this.accel * dt;
      else if (brake) this.speed -= this.decel * dt;
      else this.speed -= this.drag * dt;
    }
    this.speed = clamp(this.speed, this.minSpeed, this.maxSpeed);

    // --- orientation (canonical convention) ---
    this.rotation.x += pitch * this.pitchRate * dt;   // pitch+ = nose up
    this.rotation.y -= yaw * this.yawRate * dt;        // yaw+   = turn right

    if (roll !== 0) {
      this.rotation.z += roll * this.rollRate * dt;
    } else if (this.autoBank > 0) {
      // Bank into the turn for a coordinated arcade look (cosmetic).
      const targetRoll = clamp(yaw * this.autoBank, -0.7, 0.7);
      this.rotation.z = lerp(this.rotation.z, targetRoll, 1 - Math.pow(0.02, dt));
    } else {
      this.rotation.z = lerp(this.rotation.z, 0, this.autoLevel * dt * 3);
    }

    this.rotation.x = clamp(this.rotation.x, -this.maxPitch, this.maxPitch);

    // --- integrate ---
    _forward.set(0, 0, -1).applyEuler(this.rotation);
    this.velocity.copy(_forward).multiplyScalar(this.speed);
    this.position.addScaledVector(this.velocity, dt);
  }

  // Pass a scratch vector as `out` to avoid allocating; defaults to a fresh vector
  // so callers that retain the result are never aliased by a later call.
  getForward(out) {
    const v = out || new THREE.Vector3();
    return v.set(0, 0, -1).applyEuler(this.rotation);
  }

  reset(pos, rotY = 0) {
    this.position.copy(pos);
    this.rotation.set(0, rotY, 0);
    this.speed = this.cruiseSpeed;
    this.velocity.set(0, 0, 0);
  }
}
