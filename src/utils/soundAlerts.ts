class SoundAlertEngine {
  private ctx: AudioContext | null = null;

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

  private playTone(
    freq: number,
    duration: number,
    delay: number,
    volume: number,
    type: OscillatorType = 'sine'
  ) {
    const ctx = this.getContext();
    if (!ctx || volume <= 0) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.02, volume * 0.35), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  playOnlineBooking(enabled: boolean, volume: number) {
    if (!enabled || volume <= 0) return;
    // Welcoming ascending triad chime for new online order / table reservation
    this.playTone(587.33, 0.22, 0, volume, 'triangle');
    this.playTone(739.99, 0.22, 0.14, volume, 'triangle');
    this.playTone(880.0, 0.36, 0.28, volume, 'sine');
    this.playTone(1174.66, 0.45, 0.44, volume, 'sine');
  }

  playKitchenSent(enabled: boolean, volume: number) {
    if (!enabled || volume <= 0) return;
    this.playTone(523.25, 0.15, 0, volume * 0.8, 'sine');
    this.playTone(659.25, 0.2, 0.1, volume * 0.8, 'sine');
  }

  playKitchenReady(enabled: boolean, volume: number) {
    if (!enabled || volume <= 0) return;
    // Crisp double service-bell chime when kitchen marks "ພ້ອມເສີບ"
    this.playTone(1046.5, 0.28, 0, volume, 'sine');
    this.playTone(1318.51, 0.38, 0.16, volume, 'sine');
    this.playTone(1046.5, 0.28, 0.42, volume, 'sine');
    this.playTone(1567.98, 0.5, 0.56, volume, 'triangle');
  }

  playPaymentSuccess(volume: number) {
    if (volume <= 0) return;
    this.playTone(659.25, 0.16, 0, volume * 0.7, 'sine');
    this.playTone(987.77, 0.28, 0.12, volume * 0.7, 'sine');
  }
}

export const soundEngine = new SoundAlertEngine();
