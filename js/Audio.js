export class Audio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this._engineOsc = null;
    this._engineGain = null;
  }

  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.enabled = true;
    this._startEngine();
  }

  _startEngine() {
    if (!this.ctx) return;
    this._engineOsc = this.ctx.createOscillator();
    this._engineGain = this.ctx.createGain();
    this._engineOsc.type = 'sawtooth';
    this._engineOsc.frequency.value = 60;
    this._engineGain.gain.value = 0.03;
    this._engineOsc.connect(this._engineGain);
    this._engineGain.connect(this.ctx.destination);
    this._engineOsc.start();
  }

  setEnginePitch(speed, maxSpeed) {
    if (!this._engineOsc) return;
    const t = speed / maxSpeed;
    this._engineOsc.frequency.value = 50 + t * 80;
    this._engineGain.gain.value = 0.02 + t * 0.03;
  }

  _playTone(freq, duration, type = 'square', volume = 0.1) {
    if (!this.enabled || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = volume;
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playShoot(isPlayer = true) {
    this._playTone(isPlayer ? 440 : 330, 0.08, 'square', 0.06);
  }

  playHit() {
    this._playTone(180, 0.12, 'sawtooth', 0.08);
  }

  playExplosion() {
    if (!this.enabled || !this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 0.3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    source.buffer = buffer;
    gain.gain.value = 0.15;
    source.connect(gain);
    gain.connect(this.ctx.destination);
    source.start();
  }

  playWaveStart() {
    this._playTone(523, 0.15, 'sine', 0.1);
    setTimeout(() => this._playTone(659, 0.15, 'sine', 0.1), 150);
  }

  stopEngine() {
    if (this._engineOsc) {
      try { this._engineOsc.stop(); } catch (_) {}
      this._engineOsc = null;
    }
  }
}