export class InputController {
  constructor({ onCameraCycle, onARChange }) {
    this.keys = { left: false, right: false, gas: false, brake: false, nitro: false };
    this.tiltSteer = 0;
    this.arActive = false;
    this.stream = null;
    this.onCameraCycle = onCameraCycle;
    this.onARChange = onARChange;

    this._bindKeyboard();
    this._bindTouch();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const k = e.code;
      if (k === 'ArrowLeft' || k === 'KeyA') this.keys.left = true;
      if (k === 'ArrowRight' || k === 'KeyD') this.keys.right = true;
      if (k === 'ArrowUp' || k === 'KeyW') this.keys.gas = true;
      if (k === 'ArrowDown' || k === 'KeyS') this.keys.brake = true;
      if (k === 'Space') {
        this.keys.nitro = true;
        e.preventDefault();
      }
      if (k === 'KeyC' && this.onCameraCycle) this.onCameraCycle();
    });

    window.addEventListener('keyup', (e) => {
      const k = e.code;
      if (k === 'ArrowLeft' || k === 'KeyA') this.keys.left = false;
      if (k === 'ArrowRight' || k === 'KeyD') this.keys.right = false;
      if (k === 'ArrowUp' || k === 'KeyW') this.keys.gas = false;
      if (k === 'ArrowDown' || k === 'KeyS') this.keys.brake = false;
      if (k === 'Space') this.keys.nitro = false;
    });
  }

  _bindTouch() {
    document.querySelectorAll('#mobileCtrl .t-btn').forEach((btn) => {
      const key = btn.dataset.k;
      const set = (state) => (ev) => {
        ev.preventDefault();
        this.keys[key] = state;
      };
      btn.addEventListener('pointerdown', set(true));
      btn.addEventListener('pointerup', set(false));
      btn.addEventListener('pointercancel', set(false));
      btn.addEventListener('pointerleave', set(false));
    });
  }

  bindGyro() {
    if (typeof DeviceOrientationEvent === 'undefined') return;
    const listen = () => {
      window.addEventListener('deviceorientation', (e) => {
        if (typeof e.gamma === 'number') {
          this.tiltSteer = Math.max(-1, Math.min(1, e.gamma / 24));
        }
      });
    };
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission()
        .then((res) => { if (res === 'granted') listen(); })
        .catch(() => {});
    } else {
      listen();
    }
  }

  async toggleAR(videoEl) {
    if (this.arActive) {
      this.arActive = false;
      if (this.stream) {
        this.stream.getTracks().forEach((t) => t.stop());
        this.stream = null;
      }
      videoEl.classList.add('hidden');
      if (this.onARChange) this.onARChange(false);
      return false;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return false;
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      videoEl.srcObject = this.stream;
      await videoEl.play();
      videoEl.classList.remove('hidden');
      this.arActive = true;
      this.bindGyro();
      if (this.onARChange) this.onARChange(true);
      return true;
    } catch (_) {
      return false;
    }
  }

  getSteerAxis() {
    const keySteer = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    if (keySteer !== 0) return keySteer;
    return Math.abs(this.tiltSteer) > 0.08 ? this.tiltSteer : 0;
  }

  reset() {
    this.keys.left = this.keys.right = this.keys.gas = this.keys.brake = this.keys.nitro = false;
  }
}
