// Web Audio API synthesizer for acoustic experiments and quiz audio feedback

class AcousticAudioEngine {
  private ctx: AudioContext | null = null;
  private activeNodes: AudioNode[] = [];
  private activeOscs: OscillatorNode[] = [];
  private masterMuted = true;
  private output: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (this.masterMuted || document.hidden) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.output) {
      this.output = this.ctx.createGain();
      this.output.gain.value = 0.4;
      this.output.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.masterMuted = muted;
    if (muted) {
      this.stopContinuous();
    }
  }

  public isMuted(): boolean {
    return this.masterMuted;
  }

  public stopContinuous(): void {
    this.output?.disconnect();
    this.output = null;
    for (const osc of this.activeOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // already stopped
      }
    }
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeOscs = [];
    this.activeNodes = [];
  }

  public playPureTone(freqHz: number, volumeNormalized = 0.25, durationSec = 0): void {
    this.stopContinuous();
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Clamp audible frequency safely
    const safeFreq = Math.max(20, Math.min(18000, freqHz));
    const safeVol = Math.max(0.01, Math.min(0.35, volumeNormalized));

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(safeFreq, ctx.currentTime);

    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(safeVol, ctx.currentTime + 0.04);

    osc.connect(gain);
    gain.connect(this.output!);
    osc.start();

    this.activeOscs.push(osc);
    this.activeNodes.push(gain);

    if (durationSec > 0) {
      const stopTime = ctx.currentTime + durationSec;
      gain.gain.setValueAtTime(safeVol, Math.max(ctx.currentTime + 0.05, stopTime - 0.05));
      gain.gain.exponentialRampToValueAtTime(0.0001, stopTime);
      osc.stop(stopTime + 0.02);
    }
  }

  public playHarmonicTone(fundamentalHz: number, harmonics: number[], volumeNormalized = 0.22): void {
    this.stopContinuous();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const masterGain = ctx.createGain();
    const totalWeight = harmonics.reduce((acc, v) => acc + Math.abs(v), 0) || 1;
    const safeVol = Math.max(0.01, Math.min(0.32, volumeNormalized));

    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(safeVol, ctx.currentTime + 0.04);
    masterGain.connect(this.output!);
    this.activeNodes.push(masterGain);

    harmonics.forEach((amp, idx) => {
      if (amp <= 0.005) return;
      const freq = fundamentalHz * (idx + 1);
      if (freq > 18000) return;

      const osc = ctx.createOscillator();
      const hGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      hGain.gain.setValueAtTime(amp / totalWeight, ctx.currentTime);

      osc.connect(hGain);
      hGain.connect(masterGain);
      osc.start();

      this.activeOscs.push(osc);
      this.activeNodes.push(hGain);
    });
  }

  public playBeatTones(freq1: number, freq2: number, volumeNormalized = 0.2): void {
    this.stopContinuous();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const safeVol = Math.max(0.01, Math.min(0.28, volumeNormalized));
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(safeVol, ctx.currentTime + 0.04);
    masterGain.connect(this.output!);
    this.activeNodes.push(masterGain);

    [freq1, freq2].forEach((f) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(Math.max(40, Math.min(16000, f)), ctx.currentTime);
      g.gain.setValueAtTime(0.5, ctx.currentTime);
      osc.connect(g);
      g.connect(masterGain);
      osc.start();
      this.activeOscs.push(osc);
      this.activeNodes.push(g);
    });
  }

  public playEchoPing(delaySeconds: number, reflectionRatio = 0.48): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const safeDelay = Math.max(0.08, Math.min(2.5, delaySeconds));
    const now = ctx.currentTime;

    const triggerPulse = (startAt: number, peakGain: number, freq: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(peakGain, startAt + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.14);
      osc.connect(gain);
      gain.connect(this.output!);
      osc.start(startAt);
      osc.stop(startAt + 0.16);
    };

    // Direct sound
    triggerPulse(now, 0.28, 880);
    // Reflected echo sound
    triggerPulse(now + safeDelay, Math.max(0.04, 0.28 * reflectionRatio), 840);
  }

  public playTransducerPreview(powerWatts: number): void {
    this.stopContinuous();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const normalizedVol = Math.min(0.28, Math.max(0.02, 0.04 + Math.log10(1 + powerWatts) * 0.08));
    const freq = Math.min(1200, Math.max(220, 320 + powerWatts * 8));

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(normalizedVol, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.55);

    osc.connect(gain);
    gain.connect(this.output!);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  }

  // Pleasant harmonic chime for correct answers in quiz
  public playSuccessChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 major triad

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);

      osc.connect(gain);
      gain.connect(this.output!);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  // Gentle low tone for incorrect answers
  public playErrorTone(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(165, now + 0.22);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    osc.connect(gain);
    gain.connect(this.output!);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  // Celebratory arpeggio upon completing the final quiz with high score
  public playCompletionFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.2, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);

      osc.connect(gain);
      gain.connect(this.output!);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  }
}

export const audioEngine = new AcousticAudioEngine();
