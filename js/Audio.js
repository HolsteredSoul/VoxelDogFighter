export class Audio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.muted = false;
    this.master = null;
    this._engineOsc = null;
    this._engineGain = null;
  }

  init() {
    // Create the context + master bus once; (re)start the engine every game.
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.enabled = true;
    this._startEngine();
  }

  _startEngine() {
    if (!this.ctx || this._engineOsc) return;
    this._engineOsc = this.ctx.createOscillator();
    this._engineGain = this.ctx.createGain();
    this._engineOsc.type = 'sawtooth';
    this._engineOsc.frequency.value = 60;
    this._engineGain.gain.value = 0.03;
    this._engineOsc.connect(this._engineGain);
    this._engineGain.connect(this.master);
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
    gain.connect(this.master);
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
    gain.connect(this.master);
    source.start();
  }

  playWaveStart() {
    this._playTone(523, 0.15, 'sine', 0.1);
    setTimeout(() => this._playTone(659, 0.15, 'sine', 0.1), 150);
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master) this.master.gain.value = this.muted ? 0 : 1;
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  stopEngine() {
    if (this._engineOsc) {
      try { this._engineOsc.stop(); } catch (_) {}
      this._engineOsc = null;
    }
  }
}
