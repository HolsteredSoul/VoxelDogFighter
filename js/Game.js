import * as THREE from 'three';
import { Arena } from './Arena.js';
import { Input } from './Input.js';
import { Player } from './Player.js';
import { ProjectileManager } from './Projectile.js';
import { WaveManager } from './WaveManager.js';
import { ParticleSystem } from './Particles.js';
import { Audio } from './Audio.js';
import { HUD } from './HUD.js';
import { checkProjectileHits, spheresOverlap } from './Collision.js';
import { ENEMY_TYPES } from './EnemyTypes.js';
import { distance3, loadNum, saveNum, loadJSON, saveJSON } from './utils.js';

const STATE = { MENU: 0, PLAYING: 1, PAUSED: 2, GAME_OVER: 3 };
const SETTINGS_KEY = 'vdf.settings';
const BEST_KEY = 'vdf.best';
const BASE_FOV = 70;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.state = STATE.MENU;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, window.innerWidth / window.innerHeight, 0.5, 600);
    this.cameraOffset = new THREE.Vector3(0, 5, 18);
    this.cameraLookOffset = new THREE.Vector3(0, 2, -5);
    this.shakeAmount = 0;

    this.arena = new Arena(this.scene);
    this.input = new Input(this.canvas);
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
    this.best = loadNum(BEST_KEY, 0);
    this.menuAngle = 0;

    // Scratch vectors reused each frame (no per-frame heap churn).
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
    this._fwd = new THREE.Vector3();
    this._to = new THREE.Vector3();
    this._proj = new THREE.Vector3();

    // Persisted settings → apply to input + audio.
    this.settings = loadJSON(SETTINGS_KEY, {
      sensitivity: 1, invertY: false, mouseEnabled: true, wheelThrottle: false, muted: false,
    });
    this.input.applySettings(this.settings);
    this.audio.muted = !!this.settings.muted;

    this._bindHUD();
    this._bindSettingsControls();
    this._bindResize();
    this._bindWindowPause();

    this.waves.onWaveStart = (wave) => {
      this.currentWave = wave;
      this.audio.playWaveStart();
    };
    this.waves.onWaveClear = () => { this.waveBreakTimer = 3; };

    this.lastTime = 0;
    this.accumulator = 0;
    this.fixedDt = 1 / 60;
    this._freshClock = false;

    this.hud.showMenu(this.best);
  }

  _bindHUD() {
    this.hud.onStart(() => this.startGame());
    this.hud.onResume(() => this.resume());
    this.hud.onQuit(() => this.quitToMenu());
    this.hud.onRestart(() => this.startGame());
    this.hud.onSettings(() => this.openSettings());
    this.hud.onSettingsBack(() => this.closeSettings());
  }

  _bindSettingsControls() {
    this.ui = {
      sens: document.getElementById('set-sens'),
      sensVal: document.getElementById('set-sens-val'),
      mouse: document.getElementById('set-mouse'),
      invert: document.getElementById('set-invert'),
      wheel: document.getElementById('set-wheel'),
      mute: document.getElementById('set-mute'),
    };
    this._syncSettingsUI();

    this.ui.sens.addEventListener('input', () => {
      this.settings.sensitivity = parseFloat(this.ui.sens.value);
      this.ui.sensVal.textContent = this.settings.sensitivity.toFixed(1);
      this.input.sensitivity = this.settings.sensitivity;
      this._saveSettings();
    });
    this.ui.mouse.addEventListener('change', () => {
      this.settings.mouseEnabled = this.ui.mouse.checked;
      this.input.mouseEnabled = this.settings.mouseEnabled;
      this._saveSettings();
    });
    this.ui.invert.addEventListener('change', () => {
      this.settings.invertY = this.ui.invert.checked;
      this.input.invertY = this.settings.invertY;
      this._saveSettings();
    });
    this.ui.wheel.addEventListener('change', () => {
      this.settings.wheelThrottle = this.ui.wheel.checked;
      this.input.wheelThrottle = this.settings.wheelThrottle;
      this._saveSettings();
    });
    this.ui.mute.addEventListener('change', () => {
      this.settings.muted = this.ui.mute.checked;
      this.audio.setMuted(this.settings.muted);
      this._saveSettings();
    });
  }

  _syncSettingsUI() {
    if (!this.ui) return;
    this.ui.sens.value = this.settings.sensitivity;
    this.ui.sensVal.textContent = Number(this.settings.sensitivity).toFixed(1);
    this.ui.mouse.checked = !!this.settings.mouseEnabled;
    this.ui.invert.checked = !!this.settings.invertY;
    this.ui.wheel.checked = !!this.settings.wheelThrottle;
    this.ui.mute.checked = !!this.settings.muted;
  }

  _saveSettings() {
    saveJSON(SETTINGS_KEY, this.settings);
  }

  _bindResize() {
    window.addEventListener('resize', () => {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _bindWindowPause() {
    const autoPause = () => { if (this.state === STATE.PLAYING) this.pauseGame(); };
    window.addEventListener('blur', autoPause);
    document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });
  }

  openSettings() {
    this._settingsReturn = (this.state === STATE.PAUSED) ? STATE.PAUSED : STATE.MENU;
    this._syncSettingsUI();
    this.hud.showSettings();
  }

  closeSettings() {
    if (this._settingsReturn === STATE.PAUSED) this.hud.showPause();
    else this.hud.showMenu(this.best);
  }

  startGame() {
    this.audio.init();
    this.audio.setMuted(this.settings.muted);
    this.input.applySettings(this.settings);
    this.input.recenterCursor();

    this.state = STATE.PLAYING;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.currentWave = 0;
    this.waveBreakTimer = 1;
    this.shakeAmount = 0;
    this.camera.fov = BASE_FOV;
    this.camera.updateProjectionMatrix();

    this.player.reset();
    this.projectiles.clear();
    this.waves.clear();
    this.particles.clear();

    this._freshClock = true;
    this.hud.showPlaying();
  }

  resume() {
    if (this.state === STATE.PAUSED) {
      this.state = STATE.PLAYING;
      this._freshClock = true;
      this.hud.showPlaying();
    }
  }

  pauseGame() {
    if (this.state !== STATE.PLAYING) return;
    this.state = STATE.PAUSED;
    this.hud.showPause();
  }

  quitToMenu() {
    this._bankBest();
    this.state = STATE.MENU;
    this.audio.stopEngine();
    this.waves.clear();
    this.projectiles.clear();
    this.particles.clear();
    this.hud.showMenu(this.best);
  }

  gameOver() {
    const isNew = this.score > this.best;
    this._bankBest();
    this.state = STATE.GAME_OVER;
    this.audio.stopEngine();
    this.particles.explode(this.player.position, 0xff3333, 28);
    this.audio.playExplosion();
    this.shakeAmount = 0.8;
    this.hud.showGameOver(this.score, this.currentWave, this.best, isNew);
  }

  _bankBest() {
    if (this.score > this.best) {
      this.best = this.score;
      saveNum(BEST_KEY, this.best);
    }
  }

  update(dt) {
    this.input.update();
    this._handleToggles();

    if (this.state === STATE.PLAYING) {
      const inp = this.input.getFlightInput();
      if (inp.pause) { this.pauseGame(); return; }
      this._updatePlaying(dt, inp);
    } else if (this.state === STATE.PAUSED) {
      if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) this.resume();
    } else if (this.state === STATE.GAME_OVER) {
      if (this.input.wasPressed('KeyR') || this.input.wasPressed('Space') || this.input.wasPressed('Enter')) {
        this.startGame();
      }
    } else if (this.state === STATE.MENU) {
      this._updateMenuCamera(dt);
    }
  }

  // M = mouse steering, Y = invert-Y, N = mute. Work in any state; keep UI + storage in sync.
  _handleToggles() {
    let changed = false;
    if (this.input.wasPressed('KeyM')) {
      this.settings.mouseEnabled = !this.settings.mouseEnabled;
      this.input.mouseEnabled = this.settings.mouseEnabled;
      changed = true;
    }
    if (this.input.wasPressed('KeyY')) {
      this.settings.invertY = !this.settings.invertY;
      this.input.invertY = this.settings.invertY;
      changed = true;
    }
    if (this.input.wasPressed('KeyN')) {
      this.settings.muted = this.audio.toggleMute();
      changed = true;
    }
    if (changed) { this._syncSettingsUI(); this._saveSettings(); }
  }

  _updatePlaying(dt, inp) {
    this.player.update(dt, inp, this.arena);

    if (inp.fire && this.player.canFire()) {
      this.player.flight.getForward(this._fwd);
      this._camPos.copy(this.player.position).addScaledVector(this._fwd, 4); // muzzle point
      this.projectiles.spawn(this._camPos, this._fwd, this.player, 15, 0xffee00);
      this.particles.muzzle(this._camPos);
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
    this._resolveCollisions();

    if (!this.player.alive) { this.gameOver(); return; }

    this._updateCamera(dt);

    const lowHealth = this.player.health / this.player.maxHealth < 0.3;
    const onTarget = this._checkOnTarget();

    this.hud.update({
      score: this.score,
      combo: this.combo,
      wave: this.currentWave,
      best: Math.max(this.best, this.score),
      health: this.player.health,
      maxHealth: this.player.maxHealth,
      playerPos: this.player.position,
      enemies: this.waves.enemies,
      mouseX: this.input.mouseX,
      mouseY: this.input.mouseY,
      mouseEnabled: this.input.mouseEnabled,
      onTarget,
      lowHealth,
    });
  }

  _resolveCombat() {
    const player = this.player;
    const aliveEnemies = this.waves.getAliveEnemies();

    const playerHits = checkProjectileHits(
      this.projectiles.active.filter((p) => p.owner !== player),
      [player]
    );
    for (const { projectile, target } of playerHits) {
      target.takeDamage(projectile.damage);
      this.particles.hitSparks(target.position);
      this.audio.playHit();
      this.hud.flashDamage(0.45);
      this.shakeAmount = Math.max(this.shakeAmount, 0.5);
      this.combo = 0;
    }

    const enemyHits = checkProjectileHits(
      this.projectiles.active.filter((p) => p.owner === player),
      aliveEnemies
    );
    for (const { target } of enemyHits) {
      target.takeDamage(15);
      this.particles.hitSparks(target.position);
      this.audio.playHit();
      if (!target.alive) this._awardKill(target);
    }
  }

  _resolveCollisions() {
    const player = this.player;
    if (!player.alive) return;

    // Plane-to-plane ramming.
    for (const e of this.waves.enemies) {
      if (!e.alive) continue;
      if (player.ramCooldown <= 0 &&
          spheresOverlap(player.position, player.hitRadius, e.position, e.hitRadius)) {
        e.takeDamage(40);
        player.takeDamage(20);
        this.combo = 0;
        this.particles.explode(e.position, 0xffaa33, 16);
        this.audio.playExplosion();
        this.hud.flashDamage(0.6);
        this.shakeAmount = 0.7;
        player.ramCooldown = 0.6;
        // Shove apart so they don't grind through each other.
        this._to.subVectors(player.position, e.position).normalize();
        player.position.addScaledVector(this._to, 6);
        if (!e.alive) this._awardKill(e);
        if (!player.alive) return;
      }
    }

    // Environment (floating voxel rocks).
    for (const ob of this.arena.getObstacles()) {
      const minDist = player.hitRadius + ob.radius;
      if (spheresOverlap(player.position, player.hitRadius, ob.position, ob.radius)) {
        // Push the player out to the obstacle surface to prevent tunnelling.
        this._to.subVectors(player.position, ob.position);
        if (this._to.lengthSq() < 1e-4) this._to.set(0, 1, 0);
        this._to.normalize();
        player.position.copy(ob.position).addScaledVector(this._to, minDist);
        if (player.envCooldown <= 0) {
          player.takeDamage(25);
          this.combo = 0;
          this.particles.explode(player.position, 0xaaccff, 14);
          this.audio.playHit();
          this.hud.flashDamage(0.55);
          this.shakeAmount = 0.6;
          player.envCooldown = 0.5;
          if (!player.alive) return;
        }
      }
    }
  }

  _awardKill(target) {
    const cfg = ENEMY_TYPES[target.typeName];
    this.combo++;
    this.comboTimer = 3;
    const multiplier = 1 + (this.combo - 1) * 0.25;
    const pts = Math.floor(cfg.scoreValue * multiplier);
    this.score += pts;
    this.particles.explode(target.position, 0xff6600, 20);
    this.audio.playExplosion();
    this.shakeAmount = Math.max(this.shakeAmount, 0.35);
    this._popupKill(target.position, pts);
    this.waves.killEnemy(target);
  }

  _popupKill(pos, pts) {
    this._proj.copy(pos).project(this.camera);
    if (this._proj.z > 1) return; // behind camera
    const x = (this._proj.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-this._proj.y * 0.5 + 0.5) * window.innerHeight;
    this.hud.popup(x, y, `+${pts}`, this.combo > 1 ? '#ffaa00' : '#00e5ff');
  }

  _checkOnTarget() {
    this.player.flight.getForward(this._fwd);
    for (const e of this.waves.enemies) {
      if (!e.alive) continue;
      this._to.subVectors(e.position, this.player.position);
      const dist = this._to.length();
      if (dist > 0 && dist < 170) {
        this._to.multiplyScalar(1 / dist);
        if (this._fwd.dot(this._to) > 0.985) return true;
      }
    }
    return false;
  }

  _updateCamera(dt) {
    const player = this.player;
    this._camPos.copy(this.cameraOffset).applyEuler(player.rotation).add(player.position);
    this._camLook.copy(this.cameraLookOffset).applyEuler(player.rotation).add(player.position);

    if (this.shakeAmount > 0) {
      this._camPos.x += (Math.random() - 0.5) * this.shakeAmount;
      this._camPos.y += (Math.random() - 0.5) * this.shakeAmount;
      this.shakeAmount *= 0.9;
      if (this.shakeAmount < 0.01) this.shakeAmount = 0;
    }

    this.camera.position.lerp(this._camPos, 1 - Math.pow(0.001, dt));
    this.camera.lookAt(this._camLook);

    // Speed-based FOV punch for a sense of velocity.
    const f = player.flight;
    const speedT = (f.speed - f.minSpeed) / (f.maxSpeed - f.minSpeed);
    const targetFov = BASE_FOV + speedT * 12;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 4);
    this.camera.updateProjectionMatrix();
  }

  _updateMenuCamera(dt) {
    this.menuAngle += dt * 0.12;
    const r = 70;
    this.camera.position.set(Math.cos(this.menuAngle) * r, 34, Math.sin(this.menuAngle) * r);
    this.camera.lookAt(0, 28, 0);
    if (this.camera.fov !== BASE_FOV) { this.camera.fov = BASE_FOV; this.camera.updateProjectionMatrix(); }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  tick(now) {
    if (this._freshClock) {
      this.lastTime = now;
      this.accumulator = 0;
      this._freshClock = false;
    }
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
