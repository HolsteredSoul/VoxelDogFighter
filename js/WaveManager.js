import * as THREE from 'three';
import { Enemy } from './Enemy.js';
import { pickEnemyType } from './EnemyTypes.js';
import { ENEMY_TYPES } from './EnemyTypes.js';

export class WaveManager {
  constructor(scene) {
    this.scene = scene;
    this.enemies = [];
    this.wave = 0;
    this.spawnTimer = 0;
    this.waveActive = false;
    this.enemiesRemaining = 0;
    this.spawnInterval = 2.5;
    this.onWaveStart = null;
    this.onWaveClear = null;
  }

  startNextWave(playerPos) {
    this.wave++;
    this.waveActive = true;
    this.enemiesRemaining = 3 + this.wave * 2;
    this.spawnTimer = 0.5;
    this.spawnInterval = Math.max(0.8, 2.5 - this.wave * 0.15);
    this.onWaveStart?.(this.wave);
  }

  update(dt, player, arena, projectileManager, audio) {
    if (!this.waveActive) return;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.enemiesRemaining > 0) {
      this._spawnEnemy(player.position);
      this.enemiesRemaining--;
      this.spawnTimer = this.spawnInterval;
    }

    for (const enemy of this.enemies) {
      enemy.update(dt, player, arena, projectileManager, audio);
    }

    if (this.enemiesRemaining <= 0 && this.enemies.every(e => !e.alive)) {
      this.waveActive = false;
      this.onWaveClear?.(this.wave);
    }
  }

  _spawnEnemy(playerPos) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 60;
    const pos = new THREE.Vector3(
      playerPos.x + Math.sin(angle) * dist,
      playerPos.y + (Math.random() - 0.5) * 20,
      playerPos.z + Math.cos(angle) * dist
    );

    const type = pickEnemyType(this.wave);
    const enemy = new Enemy(this.scene, type, pos);
    this.enemies.push(enemy);
  }

  getAliveEnemies() {
    return this.enemies.filter(e => e.alive);
  }

  killEnemy(enemy) {
    enemy.destroy(this.scene);
  }

  clear() {
    for (const e of this.enemies) e.destroy(this.scene);
    this.enemies = [];
    this.wave = 0;
    this.waveActive = false;
    this.enemiesRemaining = 0;
  }
}