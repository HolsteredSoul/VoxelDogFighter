import * as THREE from 'three';
import { buildVoxelPlane } from './VoxelBuilder.js';
import { FlightModel } from './FlightModel.js';
import { ENEMY_TYPES } from './EnemyTypes.js';
import { distance3, clamp, lerp } from './utils.js';

const STATES = { PATROL: 0, CHASE: 1, ATTACK: 2, EVADE: 3 };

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
    this.patrolTarget = new THREE.Vector3();
    this._pickPatrolTarget(spawnPos);
    this.evadeTimer = 0;
  }

  _pickPatrolTarget(near) {
    this.patrolTarget.set(
      near.x + (Math.random() - 0.5) * 120,
      near.y + (Math.random() - 0.5) * 30,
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

    if (this.state === STATES.ATTACK && this.fireCooldown <= 0 && dist < 80) {
      this._fireAt(player, projectileManager, audio);
    }
  }

  _updateAI(dt, player, dist) {
    const behavior = this.config.behavior;

    if (behavior === 'patrol') {
      if (dist < 100) this.state = STATES.CHASE;
      else this.state = STATES.PATROL;
    } else if (behavior === 'pursue') {
      if (dist < 50) this.state = STATES.ATTACK;
      else if (dist < 150) this.state = STATES.CHASE;
      else this.state = STATES.PATROL;
    } else if (behavior === 'strafe') {
      if (dist < 60) this.state = STATES.ATTACK;
      else if (dist < 120) this.state = STATES.CHASE;
      else this.state = STATES.PATROL;

      if (this.state === STATES.ATTACK && this.stateTimer > 2) {
        this.state = STATES.EVADE;
        this.evadeTimer = 1.5;
        this.stateTimer = 0;
      }
      if (this.state === STATES.EVADE) {
        this.evadeTimer -= dt;
        if (this.evadeTimer <= 0) this.state = STATES.CHASE;
      }
    }

    this._aiInput = { pitch: 0, yaw: 0, roll: 0, boost: false, brake: false };

    const toPlayer = new THREE.Vector3().subVectors(player.position, this.position);
    const targetYaw = Math.atan2(toPlayer.x, toPlayer.z);
    const yawDiff = this._angleDiff(this.rotation.y, targetYaw);

    switch (this.state) {
      case STATES.PATROL:
        this._steerToward(this.patrolTarget);
        if (distance3(this.position, this.patrolTarget) < 20 || this.stateTimer > 8) {
          this._pickPatrolTarget(this.position);
          this.stateTimer = 0;
        }
        break;

      case STATES.CHASE:
        this._aiInput.yaw = clamp(yawDiff * 2, -1, 1);
        this._aiInput.pitch = clamp(-toPlayer.y * 0.02, -1, 1);
        this._aiInput.boost = dist > 60;
        break;

      case STATES.ATTACK:
        this._aiInput.yaw = clamp(yawDiff * 3, -1, 1);
        this._aiInput.pitch = clamp(-toPlayer.y * 0.03, -1, 1);
        if (behavior === 'strafe') {
          this._aiInput.roll = Math.sin(this.stateTimer * 3) > 0 ? 1 : -1;
        }
        break;

      case STATES.EVADE:
        this._aiInput.yaw = -clamp(yawDiff, -1, 1);
        this._aiInput.roll = 1;
        this._aiInput.boost = true;
        break;
    }
  }

  _steerToward(target) {
    const toTarget = new THREE.Vector3().subVectors(target, this.position);
    const targetYaw = Math.atan2(toTarget.x, toTarget.z);
    const yawDiff = this._angleDiff(this.rotation.y, targetYaw);
    this._aiInput.yaw = clamp(yawDiff * 1.5, -1, 1);
    this._aiInput.pitch = clamp(-toTarget.y * 0.015, -1, 1);
  }

  _angleDiff(current, target) {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  _fireAt(player, projectileManager, audio) {
    const forward = this.flight.getForward();
    const lead = player.flight.velocity.clone().multiplyScalar(0.3);
    const dir = new THREE.Vector3()
      .subVectors(player.position, this.position)
      .add(lead)
      .normalize();

    const spawnPos = this.position.clone().add(forward.clone().multiplyScalar(3));
    projectileManager.spawn(spawnPos, dir, this, this.config.damage, this.config.projectileColor);
    this.fireCooldown = this.config.fireRate;
    audio?.playShoot(false);
  }

  takeDamage(amount) {
    if (!this.alive) return;
    this.health -= amount;
    if (this.health <= 0) {
      this.health = 0;
      this.alive = false;
    }
  }

  destroy(scene) {
    this.alive = false;
    scene.remove(this.mesh);
  }
}