// WebAudio rink sounds, all synthesised: rumble, clack, brush, crowd, UI.
export class RinkAudio {
  constructor() { this.ctx = null; this.muted = false; this.rumbleGain = null; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const len = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noise = buf;
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = this.ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 220;
    this.rumbleGain = this.ctx.createGain(); this.rumbleGain.gain.value = 0;
    src.connect(filter).connect(this.rumbleGain).connect(this.ctx.destination); src.start();
  }
  setRumble(speed, sweeping) {
    if (!this.ctx || !this.rumbleGain) return;
    const v = this.muted ? 0 : Math.min(0.16, speed / 2600) + (sweeping ? 0.035 : 0);
    this.rumbleGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.08);
  }
  burst(freq, dur, gain, type = "bandpass") {
    if (!this.ctx || this.muted) return;
    const src = this.ctx.createBufferSource(); src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 7;
    const g = this.ctx.createGain(), t = this.ctx.currentTime;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.ctx.destination); src.start(); src.stop(t + dur);
  }
  clack(strength) { this.burst(1900 + strength * 4, 0.14, Math.min(0.5, strength / 420)); }
  brush() { this.burst(3400, 0.09, 0.05, "highpass"); }
  release() { this.burst(700, 0.2, 0.08, "lowpass"); }
  ui() { this.tone(660, 0.07, 0.05); }
  score() { [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 0.07), i * 110)); }
  crowd() { this.burst(900, 1.1, 0.12); this.score(); }
  tone(freq, dur, gain) {
    if (!this.ctx || this.muted) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime;
    o.frequency.value = freq; o.type = "sine";
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(); o.stop(t + dur);
  }
  toggleMute() { this.muted = !this.muted; if (this.muted) this.setRumble(0, false); return this.muted; }
  sweepCall() { this.tone(880, 0.09, 0.04); setTimeout(() => this.tone(880, 0.09, 0.04), 120); }
}
