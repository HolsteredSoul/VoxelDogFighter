import { buildVoxelPlane } from './VoxelBuilder.js';
import { FlightModel } from './FlightModel.js';

export class Player {
  constructor(scene) {
    this.mesh = buildVoxelPlane('player');
    scene.add(this.mesh);

    this.flight = new FlightModel({
      speed: 45,
      minSpeed: 25,
      maxSpeed: 90,
      pitchRate: 2.0,
      yawRate: 1.6,
      rollRate: 3.0,
      autoBank: 0.5, // bank visually into turns
    });

    this.alive = true;
    this.health = 100;
    this.maxHealth = 100;
    this.hitRadius = 2.5;
    this.fireCooldown = 0;
    this.fireRate = 0.12;
    this.ramCooldown = 0;   // i-frames after a mid-air collision
    this.envCooldown = 0;   // i-frames after scraping an obstacle
    this.position = this.flight.position;
    this.rotation = this.flight.rotation;
  }

  reset() {
    this.flight.position.set(0, 40, 0);
    this.flight.reset(this.flight.position, 0);
    this.alive = true;
    this.health = this.maxHealth;
    this.fireCooldown = 0;
    this.ramCooldown = 0;
    this.envCooldown = 0;
  }

  update(dt, input, arena) {
    if (!this.alive) return;

    this.flight.update(dt, input);
    arena.clampPosition(this.flight.position);

    this.mesh.position.copy(this.flight.position);
    this.mesh.rotation.copy(this.flight.rotation);

    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.ramCooldown > 0) this.ramCooldown -= dt;
    if (this.envCooldown > 0) this.envCooldown -= dt;
  }

  canFire() {
    return this.alive && this.fireCooldown <= 0;
  }

  onFire() {
    this.fireCooldown = this.fireRate;
  }

  takeDamage(amount) {
    if (!this.alive) return;
    this.health -= amount;
    if (this.health <= 0) {
      this.health = 0;
      this.alive = false;
    }
  }
}
