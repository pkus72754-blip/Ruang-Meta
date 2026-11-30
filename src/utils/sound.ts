class SoundEffects {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playTone(freq: number, duration = 0.08, type: OscillatorType = 'sine', volume = 0.06) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore Web Audio errors on restricted devices
    }
  }

  public playInteract() {
    this.playTone(523.25, 0.07, 'triangle', 0.07);
    setTimeout(() => this.playTone(659.25, 0.1, 'triangle', 0.07), 55);
  }

  public playClose() {
    this.playTone(440, 0.07, 'sine', 0.05);
    setTimeout(() => this.playTone(349.23, 0.09, 'sine', 0.04), 50);
  }

  public playTeleport() {
    this.playTone(392, 0.06, 'sine', 0.06);
    setTimeout(() => this.playTone(587.33, 0.08, 'sine', 0.06), 45);
    setTimeout(() => this.playTone(783.99, 0.12, 'triangle', 0.06), 95);
  }

  public playCorrect() {
    this.playTone(523.25, 0.08, 'triangle', 0.08);
    setTimeout(() => this.playTone(659.25, 0.08, 'triangle', 0.08), 75);
    setTimeout(() => this.playTone(783.99, 0.15, 'triangle', 0.08), 150);
  }

  public playWrong() {
    this.playTone(240, 0.12, 'sawtooth', 0.04);
    setTimeout(() => this.playTone(190, 0.16, 'sawtooth', 0.04), 100);
  }

  public playLevelUp() {
    this.playTone(523.25, 0.09, 'triangle', 0.08);
    setTimeout(() => this.playTone(659.25, 0.09, 'triangle', 0.08), 80);
    setTimeout(() => this.playTone(783.99, 0.09, 'triangle', 0.08), 160);
    setTimeout(() => this.playTone(1046.5, 0.22, 'triangle', 0.09), 240);
  }
}

export const soundFX = new SoundEffects();
