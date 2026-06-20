import * as THREE from 'three';
import { buildVoxelPlane } from './VoxelBuilder.js';
import { FlightModel } from './FlightModel.js';
import { ENEMY_TYPES } from './EnemyTypes.js';
import { distance3, clamp } from './utils.js';

const STATES = { PATROL: 0, CHASE: 1, ATTACK: 2, EVADE: 3 };

// Module scratch — reused each frame to avoid hot-path allocations.
const _fwd = new THREE.Vector3();
const _lead = new THREE.Vector3();
const _dir = new THREE.Vector3();

export class Enemy {
  constructor(scene, typeName, spawnPos) {
    const config = ENEMY_TYPES[typeName];
    this.config = config;
    this.typeName = typeName;

    this.mesh = buildVoxelPlane(typeName);
    scene.add(this.mesh);

    this.flight = new FlightModel({
      speed: config.speed,
      minSpeed: config.minSpeed,
      maxSpeed: config.maxSpeed,
      pitchRate: config.pitchRate,
      yawRate: config.yawRate,
      rollRate: config.rollRate,
      autoLevel: 0.5,
    });
    this.flight.reset(spawnPos, Math.random() * Math.PI * 2);

    this.alive = true;
    this.health = config.health;
    this.maxHealth = config.health;
    this.hitRadius = this.mesh.userData.hitRadius;
    this.position = this.flight.position;
    this.rotation = this.flight.rotation;

    this.state = STATES.PATROL;
    this.stateTimer = 0;
    this.fireCooldown = 0;
    this.evadeTimer = 0;
    this._flashTimer = 0;
    this.patrolTarget = new THREE.Vector3();
    this._pickPatrolTarget(spawnPos);
    this._aiInput = { pitch: 0, yaw: 0, roll: 0, boost: false, brake: false, throttle: null };
  }

  _pickPatrolTarget(near) {
    this.patrolTarget.set(
      near.x + (Math.random() - 0.5) * 120,
      clamp(near.y + (Math.random() - 0.5) * 30, 15, 120),
      near.z + (Math.random() - 0.5) * 120
    );
  }

  update(dt, player, arena, projectileManager, audio) {
    if (!this.alive) return;

    const dist = distance3(this.position, player.position);
    this.stateTimer += dt;
    if (this.fireCooldown > 0) this.fireCooldown -= dt;

    this._updateAI(dt, player, dist);

    this.flight.update(dt, this._aiInput);
    arena.clampPosition(this.flight.position);

    this.mesh.position.copy(this.flight.position);
    this.mesh.rotation.copy(this.flight.rotation);

    if (this._flashTimer > 0) {
      this._flashTimer -= dt;
      if (this._flashTimer <= 0) this._setEmissive(0x000000);
    }

    if (this.state === STATES.ATTACK && this.fireCooldown <= 0 && dist < 80) {
      this._fireAt(player, projectileManager, audio);
    }
  }

  _updateAI(dt, player, dist) {
    const behavior = this.config.behavior;

    if (behavior === 'patrol') {
      // Bombers: lumbering, but they DO press the attack when you get close.
      if (dist < 70) this.state = STATES.ATTACK;
      else if (dist < 110) this.state = STATES.CHASE;
      else this.state = STATES.PATROL;
    } else if (behavior === 'pursue') {
      if (dist < 50) this.state = STATES.ATTACK;
      else if (dist < 150) this.state = STATES.CHASE;
      else this.state = STATES.PATROL;
    } else if (behavior === 'strafe') {
      // Scouts: strike, then peel off. Evade is a hard-locked window so the
      // attack range-check below can't cancel it a frame later.
      if (this.evadeTimer > 0) {
        this.evadeTimer -= dt;
        this.state = STATES.EVADE;
      } else {
        const prev = this.state;
        if (dist < 60) this.state = STATES.ATTACK;
        else if (dist < 120) this.state = STATES.CHASE;
        else this.state = STATES.PATROL;
        // Fresh arrival into ATTACK => restart the fire window.
        if (this.state === STATES.ATTACK && prev !== STATES.ATTACK) this.stateTimer = 0;
        if (this.state === STATES.ATTACK && this.stateTimer > 2.5) {
          this.evadeTimer = 1.2;
          this.state = STATES.EVADE;
          this.stateTimer = 0;
        }
      }
    }

    const ai = this._aiInput;
    ai.pitch = 0; ai.yaw = 0; ai.roll = 0; ai.boost = false; ai.brake = false;

    switch (this.state) {
      case STATES.PATROL:
        ai.yaw = this._yawToward(this.patrolTarget.x, this.patrolTarget.z, 1.5);
        ai.pitch = clamp((this.patrolTarget.y - this.position.y) * 0.015, -1, 1);
        if (distance3(this.position, this.patrolTarget) < 20 || this.stateTimer > 8) {
          this._pickPatrolTarget(this.position);
          this.stateTimer = 0;
        }
        break;

      case STATES.CHASE:
        ai.yaw = this._yawToward(player.position.x, player.position.z, 2.0);
        ai.pitch = clamp((player.position.y - this.position.y) * 0.02, -1, 1);
        ai.boost = dist > 60;
        break;

      case STATES.ATTACK:
        ai.yaw = this._yawToward(player.position.x, player.position.z, 3.0);
        ai.pitch = clamp((player.position.y - this.position.y) * 0.03, -1, 1);
        if (behavior === 'strafe') ai.roll = Math.sin(this.stateTimer * 3) > 0 ? 1 : -1;
        break;

      case STATES.EVADE:
        ai.yaw = -this._yawToward(player.position.x, player.position.z, 1.0); // turn away
        ai.roll = 1;
        ai.boost = true;
        break;
    }
  }

  // Canonical yaw input (+ = right) that steers the nose toward a world XZ point.
  // desired heading is atan2(-dx,-dz) because forward = (-sinφ,0,-cosφ).
  _yawToward(tx, tz, gain) {
    const dx = tx - this.position.x;
    const dz = tz - this.position.z;
    const desired = Math.atan2(-dx, -dz);
    const err = this._angleDiff(this.rotation.y, desired);
    return clamp(-err * gain, -1, 1);
  }

  _angleDiff(current, target) {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  _fireAt(player, projectileManager, audio) {
    this.flight.getForward(_fwd);
    _lead.copy(player.flight.velocity).multiplyScalar(0.3);
    _dir.subVectors(player.position, this.position).add(_lead).normalize();

    _fwd.multiplyScalar(3).add(this.position);
    projectileManager.spawn(_fwd, _dir, this, this.config.damage, this.config.projectileColor);
    this.fireCooldown = this.config.fireRate;
    audio?.playShoot(false);
  }

  _setEmissive(hex) {
    this.mesh.traverse((o) => {
      if (o.material && o.material.emissive) o.material.emissive.setHex(hex);
    });
  }

  takeDamage(amount) {
    if (!this.alive) return;
    this.health -= amount;
    this._flashTimer = 0.07;
    this._setEmissive(0xffffff);
    if (this.health <= 0) {
      this.health = 0;
      this.alive = false;
    }
  }

  destroy(scene) {
    this.alive = false;
    scene.remove(this.mesh);
    // Materials are per-instance (so each plane can flash independently); the
    // shared box geometry must NOT be disposed.
    this.mesh.traverse((o) => { if (o.material) o.material.dispose(); });
  }
}
