class SoundController {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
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

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playDiceRoll(): void {
    [220, 290, 340, 260, 380].forEach((f, idx) => {
      this.tone(f, 0.055, 'triangle', 0.06, idx * 0.055);
    });
  }

  playStep(): void {
    this.tone(420, 0.045, 'sine', 0.045);
  }

  playBuy(): void {
    this.tone(523.25, 0.09, 'triangle', 0.08, 0);
    this.tone(659.25, 0.12, 'triangle', 0.09, 0.07);
    this.tone(783.99, 0.18, 'triangle', 0.08, 0.14);
  }

  playCash(): void {
    this.tone(680, 0.08, 'sine', 0.06, 0);
    this.tone(920, 0.14, 'sine', 0.07, 0.06);
  }

  playPay(): void {
    this.tone(330, 0.1, 'triangle', 0.07, 0);
    this.tone(240, 0.16, 'triangle', 0.07, 0.08);
  }

  playPrison(): void {
    this.tone(180, 0.18, 'sawtooth', 0.06, 0);
    this.tone(135, 0.28, 'sawtooth', 0.06, 0.14);
  }

  playTrade(): void {
    this.tone(587.33, 0.1, 'sine', 0.07, 0);
    this.tone(739.99, 0.14, 'sine', 0.07, 0.09);
  }

  playWin(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.24, 'triangle', 0.09, i * 0.1);
    });
  }
}

export const soundFX = new SoundController();
