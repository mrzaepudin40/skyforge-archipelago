// Procedural WebAudio: engine, wind, ring chimes, warnings, fanfare.
// No audio files — everything is synthesized, so the game stays offline.

export class SkyAudio {
  constructor() { this.ctx = null; this.muted = false; this.engineOsc = null; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      // Engine: two detuned saws through a lowpass, pitch follows throttle.
      this.engineOsc = this.ctx.createOscillator(); this.engineOsc.type = 'sawtooth';
      this.engineOsc2 = this.ctx.createOscillator(); this.engineOsc2.type = 'square';
      this.engineFilter = this.ctx.createBiquadFilter(); this.engineFilter.type = 'lowpass';
      this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0;
      this.engineOsc.connect(this.engineFilter); this.engineOsc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain); this.engineGain.connect(this.master);
      this.engineOsc.start(); this.engineOsc2.start();
      // Wind: filtered noise buffer, gain follows airspeed.
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.windSrc = this.ctx.createBufferSource(); this.windSrc.buffer = buf; this.windSrc.loop = true;
      this.windFilter = this.ctx.createBiquadFilter(); this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 700;
      this.windGain = this.ctx.createGain(); this.windGain.gain.value = 0;
      this.windSrc.connect(this.windFilter); this.windFilter.connect(this.windGain);
      this.windGain.connect(this.master); this.windSrc.start();
    } catch { this.ctx = null; }
  }
  setFlight(throttle, speedRatio, boosting) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const base = 55 + throttle * 130 + (boosting ? 45 : 0);
    this.engineOsc.frequency.setTargetAtTime(base, t, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(base * 1.5 + 3, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(320 + throttle * 900, t, 0.1);
    this.engineGain.gain.setTargetAtTime(this.muted ? 0 : 0.05 + throttle * 0.075, t, 0.1);
    this.windGain.gain.setTargetAtTime(this.muted ? 0 : speedRatio * 0.11, t, 0.15);
    this.windFilter.frequency.setTargetAtTime(450 + speedRatio * 900, t, 0.15);
  }
  tone(freq, dur = 0.18, type = 'sine', vol = 0.22, when = 0, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  ring(combo = 1) { const b = 660 + Math.min(combo, 10) * 45; this.tone(b, 0.16, 'sine', 0.25); this.tone(b * 1.5, 0.24, 'sine', 0.2, 0.07); }
  miss() { this.tone(220, 0.3, 'triangle', 0.18, 0, -90); }
  warning() { this.tone(880, 0.11, 'square', 0.07); this.tone(880, 0.11, 'square', 0.07, 0.16); }
  thump() { this.tone(70, 0.35, 'sine', 0.4, 0, -35); }
  splash() { this.tone(300, 0.5, 'triangle', 0.2, 0, -220); }
  click() { this.tone(1200, 0.05, 'sine', 0.1); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.24, i * 0.13)); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
