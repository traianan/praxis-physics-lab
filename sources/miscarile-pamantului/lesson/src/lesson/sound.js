// Sunete sintetizate în timp real cu Web Audio API (fără fișiere audio).

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.volume = 0.7;
    this.drones = new Set();
  }

  ensure() {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = on;
    if (!on) this.stopAllDrones();
  }

  setVolume(v) {
    this.volume = v;
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  tone(freq, dur = 0.15, { type = 'sine', gain = 0.18, delay = 0, glide, attack = 0.005 } = {}) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  noise(dur = 0.4, { from = 400, to = 2400, gain = 0.12, delay = 0, q = 1.2 } = {}) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = q;
    bp.frequency.setValueAtTime(from, t0);
    bp.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t0);
  }

  click() { this.tone(1500, 0.035, { type: 'triangle', gain: 0.08 }); }
  tick() { this.tone(2200, 0.02, { type: 'square', gain: 0.025 }); }
  tab() {
    this.tone(660, 0.08, { type: 'triangle', gain: 0.07 });
    this.tone(990, 0.1, { type: 'triangle', gain: 0.06, delay: 0.05 });
  }
  whoosh() { this.noise(0.55, { from: 300, to: 3200, gain: 0.1 }); }
  success() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this.tone(f, 0.35, { type: 'sine', gain: 0.12, delay: i * 0.07 }));
  }
  error() {
    this.tone(220, 0.22, { type: 'sawtooth', gain: 0.05, glide: 140 });
    this.tone(110, 0.25, { type: 'sine', gain: 0.1, delay: 0.02 });
  }
  chime(freq = 880) {
    [1, 2.76, 5.4].forEach((m, i) => this.tone(freq * m, 1.4 / (i + 1), { gain: 0.08 / (i + 1) }));
  }
  reveal() {
    this.tone(392, 0.18, { type: 'triangle', gain: 0.06 });
    this.tone(587.33, 0.3, { type: 'triangle', gain: 0.06, delay: 0.08 });
  }
  contact() { this.chime(660); }
  diamond() {
    this.chime(1318.5);
    this.tone(2637, 0.9, { gain: 0.03, delay: 0.05 });
  }
  totality() {
    // acord lent, „cosmic" (La minor adăugat)
    const ctx = this.ensure();
    if (!ctx) return;
    [110, 164.81, 220, 261.63, 329.63].forEach((f, i) =>
      this.tone(f, 4.5, { type: i % 2 ? 'triangle' : 'sine', gain: 0.05, attack: 1.2, delay: i * 0.12 }));
  }
  fanfare() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      this.tone(f, 0.5, { type: 'triangle', gain: 0.09, delay: i * 0.1 }));
  }

  // Ambianță continuă cu volum controlabil; întoarce un obiect { set(level), stop() }
  drone(baseFreq = 55) {
    const ctx = this.ensure();
    if (!ctx) return { set() {}, stop() {} };
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 600;
    const oscs = [1, 1.5, 2.003, 3.01].map((m, i) => {
      const o = ctx.createOscillator();
      o.type = i === 0 ? 'sine' : 'triangle';
      o.frequency.value = baseFreq * m;
      const og = ctx.createGain();
      og.gain.value = 0.25 / (i + 1);
      o.connect(og).connect(lp);
      o.start();
      return o;
    });
    lp.connect(g).connect(this.master);
    const handle = {
      set: (level) => {
        g.gain.setTargetAtTime(Math.max(0.0001, level * 0.16), ctx.currentTime, 0.25);
        lp.frequency.setTargetAtTime(300 + level * 1600, ctx.currentTime, 0.3);
      },
      stop: () => {
        g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
        setTimeout(() => oscs.forEach((o) => { try { o.stop(); } catch { /* deja oprit */ } }), 900);
        this.drones.delete(handle);
      },
    };
    this.drones.add(handle);
    return handle;
  }

  stopAllDrones() {
    [...this.drones].forEach((d) => d.stop());
  }
}

export const sfx = new SoundEngine();
