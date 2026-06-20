import { clamp } from './utils.js';

const DEADZONE = 0.08;

/**
 * Keyboard + mouse input. Produces flight input in the canonical convention
 * (pitch+ = climb, yaw+ = right). Mouse is a forgiving "virtual stick": the
 * cursor's offset from screen centre maps to analog pitch/yaw with a deadzone
 * and a quadratic sensitivity curve. Keyboard overrides the mouse per-axis, so
 * it always works as a backup.
 */
export class Input {
  constructor(canvas) {
    this.canvas = canvas || null;
    this.keys = {};
    this.justPressed = {};
    this._prevKeys = {};
    this._pending = {}; // sub-frame key presses latched at event time

    // mouse state
    this.mouseX = window.innerWidth / 2;
    this.mouseY = window.innerHeight / 2;
    this.mouseFire = false;
    this.hasMouse = false;

    // settings (mutable at runtime / via settings panel)
    this.mouseEnabled = true;
    this.invertY = false;
    this.sensitivity = 1.0;
    this.wheelThrottle = false;
    this.throttle = 0.6;

    this._bind();
  }

  _bind() {
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.keys[e.code]) this._pending[e.code] = true;
      this.keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    window.addEventListener('blur', () => this._clear());

    window.addEventListener('mousemove', (e) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
      this.hasMouse = true;
    });
    window.addEventListener('mousedown', (e) => {
      // Only fire when the click lands on the game canvas, so menu / settings
      // clicks never trigger a shot.
      if (e.button === 0 && (!this.canvas || e.target === this.canvas)) this.mouseFire = true;
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.mouseFire = false; });
    window.addEventListener('contextmenu', (e) => {
      if (!this.canvas || e.target === this.canvas) e.preventDefault();
    });
    window.addEventListener('wheel', (e) => {
      if (this.wheelThrottle) {
        this.throttle = clamp(this.throttle - Math.sign(e.deltaY) * 0.08, 0, 1);
        e.preventDefault();
      }
    }, { passive: false });
  }

  _clear() {
    this.keys = {};
    this._pending = {};
    this.mouseFire = false;
    this.recenterCursor();
  }

  recenterCursor() {
    this.mouseX = window.innerWidth / 2;
    this.mouseY = window.innerHeight / 2;
  }

  isDown(code) { return !!this.keys[code]; }
  wasPressed(code) { return !!this.justPressed[code]; }

  update() {
    this.justPressed = {};
    for (const code in this.keys) {
      if (this.keys[code] && !this._prevKeys[code]) this.justPressed[code] = true;
    }
    // Latched sub-frame taps (pressed and released within one fixed step).
    for (const code in this._pending) this.justPressed[code] = true;
    this._pending = {};
    this._prevKeys = { ...this.keys };
  }

  // Deadzone + quadratic curve, sign-preserving, scaled by sensitivity.
  _shape(v) {
    const a = Math.abs(v);
    if (a < DEADZONE) return 0;
    const n = (a - DEADZONE) / (1 - DEADZONE);
    return clamp(Math.sign(v) * n * n * this.sensitivity, -1, 1);
  }

  getFlightInput() {
    const up = this.isDown('KeyW') || this.isDown('ArrowUp');
    const down = this.isDown('KeyS') || this.isDown('ArrowDown');
    const left = this.isDown('KeyA') || this.isDown('ArrowLeft');
    const right = this.isDown('KeyD') || this.isDown('ArrowRight');

    let pitch = (up ? 1 : 0) - (down ? 1 : 0);    // W / ↑ = climb
    let yaw = (right ? 1 : 0) - (left ? 1 : 0);    // D / → = turn right
    const roll = (this.isDown('KeyE') ? 1 : 0) - (this.isDown('KeyQ') ? 1 : 0);

    if (this.mouseEnabled) {
      const halfW = window.innerWidth / 2;
      const halfH = window.innerHeight / 2;
      const nx = clamp((this.mouseX - halfW) / halfW, -1, 1);
      const ny = clamp((this.mouseY - halfH) / halfH, -1, 1);
      const mYaw = this._shape(nx);                       // cursor right => yaw right
      const mPitch = (this.invertY ? 1 : -1) * this._shape(ny); // cursor down => nose down
      if (pitch === 0) pitch = mPitch;                   // keyboard overrides its axis
      if (yaw === 0) yaw = mYaw;
    }

    const boost = this.isDown('ShiftLeft') || this.isDown('ShiftRight');
    const brake = this.isDown('ControlLeft') || this.isDown('ControlRight');
    const fire = this.isDown('Space') || this.mouseFire;
    const pause = this.wasPressed('KeyP') || this.wasPressed('Escape');

    return {
      pitch, yaw, roll, boost, brake, fire, pause,
      throttle: this.wheelThrottle ? this.throttle : null,
    };
  }

  applySettings(s = {}) {
    if (s.sensitivity != null) this.sensitivity = s.sensitivity;
    if (s.invertY != null) this.invertY = !!s.invertY;
    if (s.mouseEnabled != null) this.mouseEnabled = !!s.mouseEnabled;
    if (s.wheelThrottle != null) this.wheelThrottle = !!s.wheelThrottle;
  }
}
