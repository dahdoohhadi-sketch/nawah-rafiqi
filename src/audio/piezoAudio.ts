class PiezoAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private beep(freq: number, duration: number, type: OscillatorType = 'square', gainPeak = 0.045, delay = 0, freqEnd?: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    // Soften square wave so it sounds like a refined miniature piezo buzzer inside an enclosure
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playTick() {
    this.beep(1120, 0.035, 'triangle', 0.03);
  }

  public playSwitchWorld() {
    this.beep(523.25, 0.06, 'triangle', 0.038, 0);
    this.beep(659.25, 0.07, 'triangle', 0.038, 0.055);
    this.beep(783.99, 0.11, 'sine', 0.04, 0.11);
  }

  public playPokeLove(combo: number) {
    const base = 580 + Math.min(combo, 5) * 65;
    this.beep(base, 0.065, 'triangle', 0.04, 0, base * 1.28);
    this.beep(base * 1.35, 0.09, 'sine', 0.042, 0.06, base * 1.55);
  }

  public playAngry() {
    this.beep(260, 0.11, 'sawtooth', 0.05, 0, 150);
    this.beep(220, 0.14, 'square', 0.042, 0.11, 115);
    this.beep(175, 0.16, 'sawtooth', 0.045, 0.24, 98);
  }

  public playFeed() {
    this.beep(420, 0.06, 'triangle', 0.04, 0, 620);
    this.beep(520, 0.06, 'triangle', 0.04, 0.08, 760);
    this.beep(660, 0.07, 'sine', 0.045, 0.16, 880);
    this.beep(988, 0.16, 'sine', 0.042, 0.24);
  }

  public playDeckKey() {
    this.beep(880, 0.04, 'square', 0.025, 0, 660);
  }

  public playSuccess() {
    this.beep(523.25, 0.08, 'triangle', 0.04, 0);
    this.beep(659.25, 0.08, 'triangle', 0.04, 0.075);
    this.beep(783.99, 0.09, 'triangle', 0.042, 0.15);
    this.beep(1046.5, 0.22, 'sine', 0.048, 0.225);
  }
}

export const piezo = new PiezoAudioEngine();
