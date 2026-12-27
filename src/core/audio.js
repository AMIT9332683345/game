export const SoundEngine = {
  ctx: null, muted: false,
  unlock() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {}
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  },
  tone(freq, dur = 0.08, type = 'triangle', vol = 0.08, slide = null) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, now);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), now + dur);
    g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(this.ctx.destination); o.start(now); o.stop(now + dur + 0.02);
  },
  crash() { this.tone(90, 0.25, 'sawtooth', 0.14, 28); },
  click() { this.tone(620, 0.04, 'sine', 0.05, 480); },
  nitro() { this.tone(180, 0.18, 'sawtooth', 0.06, 420); }
};
