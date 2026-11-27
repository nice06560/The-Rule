/**
 * 100% procedural Web Audio API sound engine for THE RULE: SWTC AFTER DARK.
 * Zero external audio files — synthesizes ambient night drone, footsteps,
 * flashlight clicks, school bells (single fake vs double lethal), radio squelch,
 * knocks, scout whistle, heartbeat, and supernatural stings.
 */
export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private muted = false;
  private scareVolume = 0.8;
  private initialized = false;
  private lastHeartbeat = 0;

  public unlock(): void {
    if (this.initialized) {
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
      this.masterGain.gain.value = this.muted ? 0 : 0.7;
      this.masterGain.connect(this.ctx.destination);

      // Subtle eerie night campus drone (low sub-bass + hollow wind)
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.09;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      this.ambientGain.connect(filter);
      filter.connect(this.masterGain);

      this.droneOsc1 = this.ctx.createOscillator();
      this.droneOsc1.type = 'sine';
      this.droneOsc1.frequency.value = 46;
      this.droneOsc1.connect(this.ambientGain);
      this.droneOsc1.start();

      this.droneOsc2 = this.ctx.createOscillator();
      this.droneOsc2.type = 'triangle';
      this.droneOsc2.frequency.value = 69.5;
      const g2 = this.ctx.createGain();
      g2.gain.value = 0.35;
      this.droneOsc2.connect(g2);
      g2.connect(this.ambientGain);
      this.droneOsc2.start();

      this.initialized = true;
    } catch {
      // Ignore if audio context cannot start in restricted environments
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, this.ctx.currentTime, 0.04);
    }
  }

  public setScareVolume(vol: number): void {
    this.scareVolume = Math.max(0.1, Math.min(1, vol));
  }

  public setAmbientPaused(paused: boolean): void {
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(paused ? 0 : 0.09, this.ctx.currentTime, 0.08);
    }
  }

  private ensureReady(): AudioContext | null {
    if (this.muted || !this.ctx || !this.masterGain) return null;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  public playFootstep(sprinting: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const pitch = (sprinting ? 115 : 85) * (0.92 + Math.random() * 0.16);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.065);
    gain.gain.setValueAtTime(sprinting ? 0.16 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playFlashlightClick(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.025);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playPickup(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.12, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.24);
    });
  }

  public playStampEarned(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.14, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.45);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.48);
    });
  }

  public playRadioSquelch(authentic: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    // White noise burst through bandpass
    const bufferSize = Math.floor(ctx.sampleRate * 0.16);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.4;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = authentic ? 1900 : 880;
    filter.Q.value = 3.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);

    // Authentic SWTC-00 beep cue
    if (authentic) {
      const beep = ctx.createOscillator();
      const bGain = ctx.createGain();
      beep.type = 'sine';
      beep.frequency.setValueAtTime(1180, now + 0.06);
      bGain.gain.setValueAtTime(0.1, now + 0.06);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      beep.connect(bGain);
      bGain.connect(this.masterGain);
      beep.start(now + 0.06);
      beep.stop(now + 0.19);
    }
  }

  /**
   * School bell chime: count = 1 (R02 fake bell) or count = 2 (Rule 01 lethal Double Bell!)
   */
  public playSchoolBell(count: 1 | 2): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const strikes = count === 2 ? [0, 0.72] : [0];
    strikes.forEach((offset) => {
      const freqs = [660, 1320, 1985, 2790];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, now + offset);
        const amp = (0.16 / (idx + 1)) * this.scareVolume;
        gain.gain.setValueAtTime(amp, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + offset + 1.15);
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(now + offset);
        osc.stop(now + offset + 1.2);
      });
    });
  }

  public playKnock(count: 3 = 3): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    for (let i = 0; i < count; i++) {
      const t = now + i * 0.24;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(175, t);
      osc.frequency.exponentialRampToValueAtTime(65, t + 0.08);
      gain.gain.setValueAtTime(0.28 * this.scareVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.11);
    }
  }

  public playWhistle(count: 1 | 3): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    for (let i = 0; i < count; i++) {
      const t = now + i * 0.34;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2750, t);
      lfo.frequency.value = 34;
      lfoGain.gain.value = 110;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      gain.gain.setValueAtTime(0.14 * this.scareVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + 0.24);
      lfo.stop(t + 0.24);
    }
  }

  public playScareSting(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const vol = 0.28 * this.scareVolume;
    // Dissonant minor-second brass/string horror hit
    [110, 116.54, 233.08, 440, 466.16].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.88, now + 0.75);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + 0.75);
      gain.gain.setValueAtTime(vol * 0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.82);
    });
  }

  public playAmbientEffect(kind: 'engine' | 'chair' | 'pages' | 'ball' | 'shadow'): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (kind === 'engine') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(52, now);
      osc.frequency.linearRampToValueAtTime(86, now + 0.6);
      osc.frequency.linearRampToValueAtTime(42, now + 1.4);
      gain.gain.setValueAtTime(0.11 * this.scareVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    } else if (kind === 'chair') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.linearRampToValueAtTime(190, now + 0.45);
      gain.gain.setValueAtTime(0.09 * this.scareVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    } else if (kind === 'shadow') {
      // Spectral sighting sting: chilling descending eerie minor sweep
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(415, now);
      osc.frequency.exponentialRampToValueAtTime(146, now + 0.95);
      gain.gain.setValueAtTime(0.16 * this.scareVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.25);
      gain.gain.setValueAtTime(0.09 * this.scareVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    }
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = kind === 'shadow' ? 880 : 500;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.5);
  }

  public tickHeartbeat(nowMs: number, intensity: number): void {
    if (intensity <= 0.05) return;
    const intervalMs = 950 - intensity * 520;
    if (nowMs - this.lastHeartbeat < intervalMs) return;
    this.lastHeartbeat = nowMs;
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    [0, 0.16].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 58 : 48, t + offset);
      osc.frequency.exponentialRampToValueAtTime(28, t + offset + 0.11);
      gain.gain.setValueAtTime((idx === 0 ? 0.22 : 0.14) * intensity * this.scareVolume, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.13);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t + offset);
      osc.stop(t + offset + 0.14);
    });
  }

  public playEndingChord(good: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const notes = good ? [261.63, 329.63, 392.0, 523.25] : [130.81, 138.59, 185.0];
    notes.forEach((f) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = good ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(good ? 0.1 : 0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 2.25);
    });
  }

  public dispose(): void {
    try {
      this.droneOsc1?.stop();
      this.droneOsc2?.stop();
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.initialized = false;
  }
}
