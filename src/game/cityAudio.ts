export class CityAudio {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopEngine();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public updateEngine(speedRatio: number, inCar: boolean): void {
    if (!this.enabled || !inCar || Math.abs(speedRatio) < 0.02) {
      this.stopEngine();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    if (!this.engineOsc || !this.engineGain) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      gain.gain.value = 0.008;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.engineOsc = osc;
      this.engineGain = gain;
    }

    const freq = 42 + Math.min(1.5, Math.abs(speedRatio)) * 72;
    this.engineOsc.frequency.setTargetAtTime(freq, ctx.currentTime, 0.06);
    this.engineGain.gain.setTargetAtTime(0.007 + Math.min(1, Math.abs(speedRatio)) * 0.014, ctx.currentTime, 0.08);
  }

  public stopEngine(): void {
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.engineOsc = null;
    }
    if (this.engineGain) {
      try {
        this.engineGain.disconnect();
      } catch {
        // Ignore
      }
      this.engineGain = null;
    }
  }

  public playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.06): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playCash(): void {
    this.playTone(660, 0.08, 'triangle', 0.055);
    window.setTimeout(() => this.playTone(990, 0.14, 'triangle', 0.05), 65);
  }

  public playMissionAlert(): void {
    this.playTone(520, 0.09, 'square', 0.03);
    window.setTimeout(() => this.playTone(680, 0.12, 'square', 0.03), 110);
  }

  public playSuccess(): void {
    this.playTone(523.25, 0.1, 'triangle', 0.06);
    window.setTimeout(() => this.playTone(659.25, 0.1, 'triangle', 0.06), 90);
    window.setTimeout(() => this.playTone(783.99, 0.22, 'triangle', 0.07), 180);
  }

  public playWrong(): void {
    this.playTone(210, 0.16, 'sawtooth', 0.035);
  }

  public playDoor(): void {
    this.playTone(140, 0.08, 'triangle', 0.05);
  }

  public dispose(): void {
    this.stopEngine();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
