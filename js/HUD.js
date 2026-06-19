export class HUD {
  constructor() {
    this.el = document.getElementById('hud');
    this.scoreEl = document.getElementById('score');
    this.comboEl = document.getElementById('combo');
    this.comboWrap = document.getElementById('combo-display');
    this.waveEl = document.getElementById('wave');
    this.healthBar = document.getElementById('health-bar');
    this.radarCanvas = document.getElementById('radar');
    this.radarCtx = this.radarCanvas.getContext('2d');

    this.overlay = document.getElementById('overlay');
    this.menuScreen = document.getElementById('menu-screen');
    this.pauseScreen = document.getElementById('pause-screen');
    this.gameoverScreen = document.getElementById('gameover-screen');
    this.finalScoreEl = document.getElementById('final-score');
    this.finalWaveEl = document.getElementById('final-wave');

    this.btnStart = document.getElementById('btn-start');
    this.btnResume = document.getElementById('btn-resume');
    this.btnQuit = document.getElementById('btn-quit');
    this.btnRestart = document.getElementById('btn-restart');
  }

  showMenu() {
    this.el.classList.add('hidden');
    this.overlay.classList.remove('hidden');
    this._showScreen(this.menuScreen);
  }

  showPlaying() {
    this.el.classList.remove('hidden');
    this.overlay.classList.add('hidden');
  }

  showPause() {
    this.overlay.classList.remove('hidden');
    this._showScreen(this.pauseScreen);
  }

  showGameOver(score, wave) {
    this.el.classList.add('hidden');
    this.overlay.classList.remove('hidden');
    this.finalScoreEl.textContent = `SCORE: ${score}`;
    this.finalWaveEl.textContent = `WAVE REACHED: ${wave}`;
    this._showScreen(this.gameoverScreen);
  }

  _showScreen(screen) {
    [this.menuScreen, this.pauseScreen, this.gameoverScreen].forEach(s => s.classList.remove('active'));
    screen.classList.add('active');
  }

  update(score, combo, wave, health, maxHealth, playerPos, enemies) {
    this.scoreEl.textContent = score;
    this.waveEl.textContent = wave;

    if (combo > 1) {
      this.comboWrap.classList.remove('hidden');
      this.comboEl.textContent = combo;
    } else {
      this.comboWrap.classList.add('hidden');
    }

    const pct = (health / maxHealth) * 100;
    this.healthBar.style.setProperty('--health', `${pct}%`);

    this._drawRadar(playerPos, enemies);
  }

  _drawRadar(playerPos, enemies) {
    const ctx = this.radarCtx;
    const w = this.radarCanvas.width;
    const h = this.radarCanvas.height;
    const cx = w / 2, cy = h / 2;
    const scale = 0.6;

    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.3)';
    ctx.beginPath();
    ctx.arc(cx, cy, cx - 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, 4); ctx.lineTo(cx, h - 4);
    ctx.moveTo(4, cy); ctx.lineTo(w - 4, cy);
    ctx.stroke();

    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();

    for (const e of enemies) {
      if (!e.alive) continue;
      const dx = (e.position.x - playerPos.x) * scale;
      const dz = (e.position.z - playerPos.z) * scale;
      if (Math.abs(dx) > cx || Math.abs(dz) > cy) continue;
      ctx.fillStyle = '#ff4466';
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dz, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  onStart(cb) { this.btnStart.addEventListener('click', cb); }
  onResume(cb) { this.btnResume.addEventListener('click', cb); }
  onQuit(cb) { this.btnQuit.addEventListener('click', cb); }
  onRestart(cb) { this.btnRestart.addEventListener('click', cb); }
}