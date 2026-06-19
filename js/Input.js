export class Input {
  constructor() {
    this.keys = {};
    this.justPressed = {};
    this._prevKeys = {};

    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
    window.addEventListener('blur', () => {
      this.keys = {};
    });
  }

  isDown(code) {
    return !!this.keys[code];
  }

  wasPressed(code) {
    return !!this.justPressed[code];
  }

  update() {
    this.justPressed = {};
    for (const code in this.keys) {
      if (this.keys[code] && !this._prevKeys[code]) {
        this.justPressed[code] = true;
      }
    }
    this._prevKeys = { ...this.keys };
  }

  getFlightInput() {
    const pitch = (this.isDown('KeyS') || this.isDown('ArrowDown') ? 1 : 0)
                - (this.isDown('KeyW') || this.isDown('ArrowUp') ? 1 : 0);
    const yaw   = (this.isDown('KeyD') || this.isDown('ArrowRight') ? 1 : 0)
                - (this.isDown('KeyA') || this.isDown('ArrowLeft') ? 1 : 0);
    const roll  = (this.isDown('KeyE') ? 1 : 0) - (this.isDown('KeyQ') ? 1 : 0);
    const boost = this.isDown('ShiftLeft') || this.isDown('ShiftRight');
    const brake = this.isDown('ControlLeft') || this.isDown('ControlRight');
    const fire  = this.isDown('Space');
    const pause = this.wasPressed('KeyP');

    return { pitch, yaw, roll, boost, brake, fire, pause };
  }
}