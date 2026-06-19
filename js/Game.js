import * as THREE from 'three';
import { Arena } from './Arena.js';
import { Input } from './Input.js';
import { Player } from './Player.js';
import { ProjectileManager } from './Projectile.js';
import { WaveManager } from './WaveManager.js';
import { ParticleSystem } from './Particles.js';
import { Audio } from './Audio.js';
import { HUD } from './HUD.js';
import { checkProjectileHits } from './Collision.js';
import { ENEMY_TYPES } from './EnemyTypes.js';

const STATE = { MENU: 0, PLAYING: 1, PAUSED: 2, GAME_OVER: 3 };

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.state = STATE.MENU;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.5, 600);
    this.cameraOffset = new THREE.Vector3(0, 5, 18);
    this.cameraLookOffset = new THREE.Vector3(0, 2, -5);
    this.shakeAmount = 0;

    this.arena = new Arena(this.scene);
    this.input = new Input();
    this.player = new Player(this.scene);
    this.projectiles = new ProjectileManager(this.scene);
    this.waves = new WaveManager(this.scene);
    this.particles = new ParticleSystem(this.scene);
    this.audio = new Audio();
    this.hud = new HUD();

    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.currentWave = 0;
    this.waveBreakTimer = 0;

    this._bindHUD();
    this._bindResize();
    this.hud.showMenu();

    this.waves.onWaveStart = (wave) => {
      this.currentWave = wave;
      this.audio.playWaveStart();
    };
    this.waves.onWaveClear = () => {
      this.waveBreakTimer = 3;
    };

    this.lastTime = 0;
    this.accumulator = 0;
    this.fixedDt = 1 / 60;
  }

  _bindHUD() {
    this.hud.onStart(() => this.startGame());
    this.hud.onResume(() => this.resume());
    this.hud.onQuit(() => this.quitToMenu());
    this.hud.onRestart(() => this.startGame());
  }

  _bindResize() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  startGame() {
    this.audio.init();
    this.state = STATE.PLAYING;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.currentWave = 0;
    this.waveBreakTimer = 1;

    this.player.reset();
    this.projectiles.clear();
    this.waves.clear();
    this.particles.clear();

    this.hud.showPlaying();
  }

  resume() {
    if (this.state === STATE.PAUSED) {
      this.state = STATE.PLAYING;
      this.hud.showPlaying();
    }
  }

  quitToMenu() {
    this.state = STATE.MENU;
    this.audio.stopEngine();
    this.waves.clear();
    this.projectiles.clear();
    this.particles.clear();
    this.hud.showMenu();
  }

  gameOver() {
    this.state = STATE.GAME_OVER;
    this.audio.stopEngine();
    this.particles.explode(this.player.position, 0xff3333, 24);
    this.hud.showGameOver(this.score, this.currentWave);
  }

  update(dt) {
    this.input.update();

    if (this.state === STATE.PLAYING) {
      const inp = this.input.getFlightInput();
      if (inp.pause) {
        this.state = STATE.PAUSED;
        this.hud.showPause();
        return;
      }
      this._updatePlaying(dt, inp);
    } else if (this.state === STATE.PAUSED) {
      if (this.input.wasPressed('KeyP')) this.resume();
    }
  }

  _updatePlaying(dt, inp) {
    this.player.update(dt, inp, this.arena);

    if (inp.fire && this.player.canFire()) {
      const forward = this.player.flight.getForward();
      const spawnPos = this.player.position.clone().add(forward.clone().multiplyScalar(4));
      this.projectiles.spawn(spawnPos, forward, this.player, 15, 0xffee00);
      this.player.onFire();
      this.audio.playShoot(true);
    }

    this.audio.setEnginePitch(this.player.flight.speed, this.player.flight.maxSpeed);

    if (this.waveBreakTimer > 0) {
      this.waveBreakTimer -= dt;
      if (this.waveBreakTimer <= 0 && !this.waves.waveActive) {
        this.waves.startNextWave(this.player.position);
      }
    }

    this.waves.update(dt, this.player, this.arena, this.projectiles, this.audio);
    this.projectiles.update(dt);
    this.arena.update(dt);
    this.particles.update(dt);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    this._resolveCombat();
    this._updateCamera(dt);

    if (!this.player.alive) {
      this.gameOver();
      return;
    }

    this.hud.update(
      this.score,
      this.combo,
      this.currentWave,
      this.player.health,
      this.player.maxHealth,
      this.player.position,
      this.waves.enemies
    );
  }

  _resolveCombat() {
    const aliveEnemies = this.waves.getAliveEnemies();

    const playerHits = checkProjectileHits(
      this.projectiles.active.filter(p => p.owner !== this.player),
      [this.player]
    );
    for (const { projectile, target } of playerHits) {
      target.takeDamage(projectile.damage);
      this.particles.hitSparks(target.position);
      this.audio.playHit();
      this.shakeAmount = 0.4;
      this.combo = 0;
    }

    const enemyHits = checkProjectileHits(
      this.projectiles.active.filter(p => p.owner === this.player),
      aliveEnemies
    );
    for (const { target } of enemyHits) {
      target.takeDamage(15);
      this.particles.hitSparks(target.position);
      this.audio.playHit();

      if (!target.alive) {
        const cfg = ENEMY_TYPES[target.typeName];
        this.combo++;
        this.comboTimer = 3;
        const multiplier = 1 + (this.combo - 1) * 0.25;
        this.score += Math.floor(cfg.scoreValue * multiplier);
        this.particles.explode(target.position, 0xff6600, 20);
        this.audio.playExplosion();
        this.shakeAmount = 0.3;
        this.waves.killEnemy(target);
      }
    }
  }

  _updateCamera(dt) {
    const player = this.player;
    const offset = this.cameraOffset.clone();
    offset.applyEuler(player.rotation);
    const targetPos = player.position.clone().add(offset);
    const lookTarget = player.position.clone().add(
      this.cameraLookOffset.clone().applyEuler(player.rotation)
    );

    if (this.shakeAmount > 0) {
      targetPos.x += (Math.random() - 0.5) * this.shakeAmount;
      targetPos.y += (Math.random() - 0.5) * this.shakeAmount;
      this.shakeAmount *= 0.9;
      if (this.shakeAmount < 0.01) this.shakeAmount = 0;
    }

    this.camera.position.lerp(targetPos, 1 - Math.pow(0.001, dt));
    this.camera.lookAt(lookTarget);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  tick(now) {
    const rawDt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.accumulator += rawDt;

    while (this.accumulator >= this.fixedDt) {
      this.update(this.fixedDt);
      this.accumulator -= this.fixedDt;
    }

    this.render();
  }

  run() {
    const loop = (now) => {
      this.tick(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}