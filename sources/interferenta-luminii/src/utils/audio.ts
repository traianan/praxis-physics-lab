// Web Audio API synthesizer for interactive physics feedback & optical sonification

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private volume = 0.35;
  private sonifyOsc: OscillatorNode | null = null;
  private sonifyGain: GainNode | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(value: boolean): void {
    this.enabled = value;
    if (!value) {
      this.stopSonification();
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.sonifyGain && this.ctx) {
      this.sonifyGain.gain.setTargetAtTime(this.volume * 0.08, this.ctx.currentTime, 0.05);
    }
  }

  public playClick(): void {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
    gain.gain.setValueAtTime(this.volume * 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playSuccess(): void {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(this.volume * 0.28, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  public playError(): void {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [240, 185];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.11;
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.linearRampToValueAtTime(freq * 0.88, start + 0.12);
      gain.gain.setValueAtTime(this.volume * 0.22, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.15);
    });
  }

  public playCalculate(): void {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(this.volume * 0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.18);
    });
  }

  public playExport(): void {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.06;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(this.volume * 0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.22);
    });
  }

  public updateSonification(active: boolean, normalizedIntensity: number, wavelengthNm = 550): void {
    if (!active || !this.enabled) {
      this.stopSonification();
      return;
    }
    const ctx = this.getContext();
    if (!ctx) return;

    const clampedI = Math.max(0, Math.min(1, normalizedIntensity));
    // Map wavelength 380..750nm to audible pitch 620Hz..260Hz (higher energy violet = higher pitch)
    const baseFreq = 620 - ((wavelengthNm - 380) / 370) * 360;

    if (!this.sonifyOsc || !this.sonifyGain) {
      this.sonifyOsc = ctx.createOscillator();
      this.sonifyGain = ctx.createGain();
      this.sonifyOsc.type = 'sine';
      this.sonifyOsc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
      this.sonifyGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      this.sonifyOsc.connect(this.sonifyGain);
      this.sonifyGain.connect(ctx.destination);
      this.sonifyOsc.start();
    }

    this.sonifyOsc.frequency.setTargetAtTime(baseFreq + clampedI * 40, ctx.currentTime, 0.04);
    this.sonifyGain.gain.setTargetAtTime(clampedI * this.volume * 0.12, ctx.currentTime, 0.04);
  }

  public stopSonification(): void {
    if (this.sonifyGain && this.ctx) {
      try {
        this.sonifyGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.02);
      } catch {
        // ignore
      }
    }
    if (this.sonifyOsc) {
      const osc = this.sonifyOsc;
      this.sonifyOsc = null;
      this.sonifyGain = null;
      setTimeout(() => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      }, 60);
    }
  }
}

export const soundEngine = new SoundEngine();
