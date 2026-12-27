class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public unlock(): void {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (!this.muted) this.unlock();
    return this.muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.025, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJump(): void {
    this.tone(180, 360, 0.14, 'triangle', 0.08);
    this.tone(90, 140, 0.09, 'sine', 0.06);
  }

  public playLand(intensity: number): void {
    const vol = Math.min(0.08, Math.max(0.02, intensity * 0.06));
    this.tone(110, 52, 0.09, 'sine', vol);
  }

  public playSeparate(): void {
    this.tone(330, 660, 0.26, 'sine', 0.09);
    this.tone(495, 990, 0.34, 'triangle', 0.05, 0.04);
    this.tone(220, 440, 0.28, 'sine', 0.05, 0.02);
  }

  public playReunite(): void {
    this.tone(660, 330, 0.24, 'sine', 0.08);
    this.tone(495, 293.66, 0.28, 'triangle', 0.05, 0.03);
    this.tone(587.33, 440, 0.32, 'sine', 0.05, 0.06);
  }

  public playDenied(): void {
    this.tone(160, 120, 0.11, 'sine', 0.05);
  }

  public playSwitch(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.01, 0.28, 'sine', 0.07, i * 0.055);
    });
  }

  public playGateOpen(): void {
    this.tone(110, 68, 0.55, 'sawtooth', 0.045);
    this.tone(220, 196, 0.45, 'triangle', 0.04, 0.08);
  }

  public playDeath(): void {
    this.tone(220, 65, 0.32, 'sawtooth', 0.06);
    this.tone(140, 48, 0.28, 'triangle', 0.06, 0.04);
  }

  public playLevelComplete(): void {
    const chord = [392.0, 493.88, 587.33, 783.99, 987.77];
    chord.forEach((n, i) => {
      this.tone(n, n, 0.65, 'sine', 0.065, i * 0.075);
    });
  }
}

export const sound = new SoundEngine();
