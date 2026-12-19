// Web Audio API synthesizer for UI feedback, quiz confirmation chimes, and AC frequency probe

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private probeOsc: OscillatorNode | null = null;
  private probeGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(value: boolean) {
    this.enabled = value;
    if (!value) {
      this.stopAcProbe();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playCorrect() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 major triad
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  playIncorrect() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [280, 220];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.11;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.07, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  }

  playResonanceLock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playQuizComplete(highScore: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = highScore ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 440.0, 523.25];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.08, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  updateAcProbe(active: boolean, frequencyHz: number, relativeAmplitude: number) {
    if (!active || !this.enabled) {
      this.stopAcProbe();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Map circuit frequency cleanly into comfortable audible range (80Hz - 700Hz)
    const audibleFreq = Math.min(720, Math.max(75, frequencyHz * 1.4));
    const safeGain = Math.min(0.055, Math.max(0.004, relativeAmplitude * 0.045));

    if (!this.probeOsc || !this.probeGain) {
      this.probeOsc = ctx.createOscillator();
      this.probeGain = ctx.createGain();
      this.probeOsc.type = 'sine';
      this.probeOsc.frequency.setValueAtTime(audibleFreq, ctx.currentTime);
      this.probeGain.gain.setValueAtTime(safeGain, ctx.currentTime);
      this.probeOsc.connect(this.probeGain);
      this.probeGain.connect(ctx.destination);
      this.probeOsc.start();
    } else {
      this.probeOsc.frequency.setTargetAtTime(audibleFreq, ctx.currentTime, 0.04);
      this.probeGain.gain.setTargetAtTime(safeGain, ctx.currentTime, 0.04);
    }
  }

  stopAcProbe() {
    if (this.probeOsc) {
      try {
        this.probeOsc.stop();
        this.probeOsc.disconnect();
      } catch {
        // ignore if already stopped
      }
      this.probeOsc = null;
    }
    if (this.probeGain) {
      try {
        this.probeGain.disconnect();
      } catch {
        // ignore
      }
      this.probeGain = null;
    }
  }
}

export const soundEngine = new SoundEngine();
