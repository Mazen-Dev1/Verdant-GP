export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private enabled = true;
  private volume = 0.6;
  private unlocked = false;

  public configure(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.enabled ? this.volume * 0.55 : 0, this.ctx.currentTime, 0.04);
    }
  }

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? this.volume * 0.55 : 0;
      this.masterGain.connect(this.ctx.destination);

      // Gentle warm botanical hum motor
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'triangle';
      this.engineOsc.frequency.value = 72;

      this.engineSubOsc = this.ctx.createOscillator();
      this.engineSubOsc.type = 'sine';
      this.engineSubOsc.frequency.value = 36;

      this.engineOsc.connect(filter);
      this.engineSubOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.engineOsc.start();
      this.engineSubOsc.start();
      this.unlocked = true;
    } catch {
      // Audio unavailable
    }
  }

  public updateEngine(speedRatio: number, isBoosting: boolean, active: boolean): void {
    if (!this.ctx || !this.engineGain || !this.engineOsc || !this.engineSubOsc) return;
    const now = this.ctx.currentTime;
    if (!active || !this.enabled) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const baseFreq = 64 + speedRatio * 145 + (isBoosting ? 42 : 0);
    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
    this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.06);
    this.engineGain.gain.setTargetAtTime(0.08 + speedRatio * 0.1 + (isBoosting ? 0.06 : 0), now, 0.08);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  public playCountdown(isGo: boolean): void {
    if (isGo) {
      this.playTone(587.33, 587.33, 0.36, 'triangle', 0.32, 0);
      this.playTone(880, 880, 0.42, 'sine', 0.24, 0.03);
    } else {
      this.playTone(392, 392, 0.22, 'triangle', 0.24, 0);
    }
  }

  public playDewdrop(): void {
    this.playTone(659.25, 987.77, 0.16, 'sine', 0.22, 0);
    this.playTone(987.77, 1318.5, 0.18, 'sine', 0.16, 0.06);
  }

  public playBoost(): void {
    this.playTone(180, 560, 0.38, 'sawtooth', 0.14, 0);
    this.playTone(320, 740, 0.34, 'triangle', 0.18, 0.02);
  }

  public playBump(): void {
    this.playTone(120, 52, 0.14, 'triangle', 0.26, 0);
  }

  public playCannonShot(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    // Punchy low-mid rotary thump + metallic snap
    this.playTone(290 + Math.random() * 45, 78, 0.068, 'sawtooth', 0.13, 0);
    this.playTone(1180 + Math.random() * 140, 260, 0.042, 'square', 0.055, 0);
  }

  public playImpact(isTarget: boolean): void {
    if (isTarget) {
      this.playTone(220, 48, 0.28, 'sawtooth', 0.26, 0);
      this.playTone(620, 980, 0.14, 'triangle', 0.18, 0.02);
    } else {
      this.playTone(180, 95, 0.12, 'sine', 0.09, 0);
    }
  }

  public playCrash(isWater: boolean): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    if (isWater) {
      this.playTone(160, 38, 0.55, 'sawtooth', 0.28, 0);
      this.playTone(420, 120, 0.42, 'triangle', 0.22, 0.02);
    } else {
      this.playTone(190, 32, 0.65, 'sawtooth', 0.34, 0);
      this.playTone(110, 28, 0.72, 'square', 0.18, 0.03);
    }
  }

  public playLap(isFinal: boolean): void {
    if (isFinal) {
      this.playTone(523.25, 523.25, 0.18, 'triangle', 0.24, 0);
      this.playTone(659.25, 659.25, 0.18, 'triangle', 0.24, 0.09);
      this.playTone(783.99, 783.99, 0.22, 'triangle', 0.26, 0.18);
      this.playTone(1046.5, 1046.5, 0.38, 'sine', 0.24, 0.27);
    } else {
      this.playTone(523.25, 523.25, 0.16, 'triangle', 0.22, 0);
      this.playTone(783.99, 783.99, 0.28, 'sine', 0.22, 0.09);
    }
  }

  public playFinish(won: boolean): void {
    const notes = won ? [523.25, 659.25, 783.99, 1046.5] : [440, 523.25, 659.25];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.42, 'triangle', 0.22, i * 0.1);
    });
  }

  public dispose(): void {
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
  }
}
