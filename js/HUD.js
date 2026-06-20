export class HUD {
  constructor() {
    this.el = document.getElementById('hud');
    this.scoreEl = document.getElementById('score');
    this.comboEl = document.getElementById('combo');
    this.comboWrap = document.getElementById('combo-display');
    this.waveEl = document.getElementById('wave');
    this.bestEl = document.getElementById('best');
    this.healthBar = document.getElementById('health-bar');
    this.healthWrap = document.getElementById('health-bar-wrap');
    this.radarCanvas = document.getElementById('radar');
    this.radarCtx = this.radarCanvas.getContext('2d');
    this.crosshair = document.getElementById('crosshair');
    this.popupLayer = document.getElementById('popup-layer');
    this.vignette = document.getElementById('damage-vignette');

    this.overlay = document.getElementById('overlay');
    this.menuScreen = document.getElementById('menu-screen');
    this.pauseScreen = document.getElementById('pause-screen');
    this.gameoverScreen = document.getElementById('gameover-screen');
    this.settingsScreen = document.getElementById('settings-screen');

    this.menuBestEl = document.querySelector('#menu-best span');
    this.finalScoreEl = document.getElementById('final-score');
    this.finalWaveEl = document.getElementById('final-wave');
    this.finalBestEl = document.querySelector('#final-best span');
    this.newBestEl = document.getElementById('new-best');

    this.btnStart = document.getElementById('btn-start');
    this.btnResume = document.getElementById('btn-resume');
    this.btnQuit = document.getElementById('btn-quit');
    this.btnRestart = document.getElementById('btn-restart');
    this.btnSettings = document.getElementById('btn-settings');
    this.btnSettingsPause = document.getElementById('btn-settings-pause');
    this.btnSettingsBack = document.getElementById('btn-settings-back');
  }

  showMenu(best = 0) {
    this.el.classList.add('hidden');
    this.overlay.classList.remove('hidden');
    this.menuBestEl.textContent = best;
    document.body.classList.remove('playing');
    this._showScreen(this.menuScreen);
  }

  showPlaying() {
    this.el.classList.remove('hidden');
    this.overlay.classList.add('hidden');
    document.body.classList.add('playing');
  }

  showPause() {
    this.overlay.classList.remove('hidden');
    document.body.classList.remove('playing');
    this._showScreen(this.pauseScreen);
  }

  showGameOver(score, wave, best, isNewBest) {
    this.el.classList.add('hidden');
    this.overlay.classList.remove('hidden');
    document.body.classList.remove('playing');
    this.finalScoreEl.textContent = `SCORE: ${score}`;
    this.finalWaveEl.textContent = `WAVE REACHED: ${wave}`;
    this.finalBestEl.textContent = best;
    this.newBestEl.classList.toggle('hidden', !isNewBest);
    this._showScreen(this.gameoverScreen);
  }

  showSettings() {
    this.overlay.classList.remove('hidden');
    document.body.classList.remove('playing');
    this._showScreen(this.settingsScreen);
  }

  _showScreen(screen) {
    [this.menuScreen, this.pauseScreen, this.gameoverScreen, this.settingsScreen]
      .forEach((s) => s.classList.remove('active'));
    screen.classList.add('active');
  }

  update(s) {
    this.scoreEl.textContent = s.score;
    this.waveEl.textContent = s.wave;
    this.bestEl.textContent = s.best;

    if (s.combo > 1) {
      this.comboWrap.classList.remove('hidden');
      this.comboEl.textContent = s.combo;
    } else {
      this.comboWrap.classList.add('hidden');
    }

    const pct = (s.health / s.maxHealth) * 100;
    this.healthBar.style.setProperty('--health', `${pct}%`);
    this.healthWrap.classList.toggle('low', !!s.lowHealth);

    if (s.mouseEnabled) {
      this.crosshair.style.left = `${s.mouseX}px`;
      this.crosshair.style.top = `${s.mouseY}px`;
    } else {
      this.crosshair.style.left = '50%';
      this.crosshair.style.top = '50%';
    }
    this.crosshair.classList.toggle('on-target', !!s.onTarget);

    this._drawRadar(s.playerPos, s.enemies);
  }

  flashDamage(intensity = 0.6) {
    const v = this.vignette;
    v.style.transition = 'none';
    v.style.opacity = String(intensity);
    void v.offsetWidth; // force reflow so the fade re-triggers
    v.style.transition = 'opacity 0.5s ease';
    v.style.opacity = '0';
  }

  popup(x, y, text, color) {
    const d = document.createElement('div');
    d.className = 'score-popup';
    d.textContent = text;
    d.style.left = `${x}px`;
    d.style.top = `${y}px`;
    if (color) d.style.color = color;
    this.popupLayer.appendChild(d);
    d.addEventListener('animationend', () => d.remove());
    if (this.popupLayer.childElementCount > 24) {
      this.popupLayer.firstChild.remove();
    }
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
  onSettings(cb) {
    this.btnSettings.addEventListener('click', cb);
    this.btnSettingsPause.addEventListener('click', cb);
  }
  onSettingsBack(cb) { this.btnSettingsBack.addEventListener('click', cb); }
}
