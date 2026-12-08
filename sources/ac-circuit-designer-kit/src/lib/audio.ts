// Synthesized Web Audio API feedback for Praxis Science Lab — AC Circuits

class SoundEngine {
  private ctx: AudioContext | null = null
  public enabled = false

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (AudioCtx) {
        this.ctx = new AudioCtx()
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + duration + 0.02)
  }

  /** Soft wooden/tactile snap when placing a component or wire */
  playPlace() {
    this.playTone(520, 0.065, 'triangle', 0.09, 0)
    this.playTone(780, 0.075, 'sine', 0.06, 0.03)
  }

  /** Subtle click when selecting a tool or element */
  playSelect() {
    this.playTone(620, 0.04, 'sine', 0.05, 0)
  }

  /** Mechanical toggle sound for switch K */
  playSwitch(closed: boolean) {
    if (closed) {
      this.playTone(440, 0.05, 'triangle', 0.09, 0)
      this.playTone(660, 0.07, 'sine', 0.07, 0.035)
    } else {
      this.playTone(540, 0.05, 'triangle', 0.08, 0)
      this.playTone(340, 0.07, 'sine', 0.06, 0.035)
    }
  }

  /** Soft delete / clear sound */
  playRemove() {
    this.playTone(380, 0.06, 'sine', 0.07, 0)
    this.playTone(260, 0.08, 'sine', 0.05, 0.04)
  }

  /** Harmonic chime when hitting AC resonance (f ≈ f0) */
  playResonance() {
    this.playTone(523.25, 0.22, 'sine', 0.07, 0)     // C5
    this.playTone(659.25, 0.24, 'sine', 0.07, 0.07)  // E5
    this.playTone(783.99, 0.30, 'sine', 0.08, 0.14)  // G5
    this.playTone(1046.5, 0.38, 'sine', 0.06, 0.21)  // C6
  }

  /** Pleasant success chime for exercises & quiz */
  playSuccess() {
    this.playTone(587.33, 0.14, 'sine', 0.08, 0)     // D5
    this.playTone(880.0, 0.24, 'sine', 0.08, 0.09)   // A5
  }

  /** Gentle nudge sound for incorrect answer */
  playError() {
    this.playTone(290, 0.12, 'triangle', 0.06, 0)
    this.playTone(240, 0.16, 'triangle', 0.05, 0.09)
  }
}

export const sound = new SoundEngine()
