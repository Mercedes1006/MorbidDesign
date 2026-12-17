// Pure Web Audio API subterranean darkroom dread drone (zero external files, off by default)

class DreadAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private nodes: AudioNode[] = [];
  private active = false;

  public isPlaying(): boolean {
    return this.active;
  }

  public start(): boolean {
    if (this.active) return true;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;

      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 1.8);
      master.connect(ctx.destination);

      // 1. Subterranean sub-bass drone (46Hz + dissonant 49Hz minor-second beating)
      const oscA = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(46.25, ctx.currentTime);

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(48.99, ctx.currentTime);

      // Eerie faint high harmonic shimmer
      const oscC = ctx.createOscillator();
      oscC.type = 'sine';
      oscC.frequency.setValueAtTime(138.59, ctx.currentTime);

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(135, ctx.currentTime);
      lowpass.Q.setValueAtTime(4.2, ctx.currentTime);

      // Slow breathing LFO modulating filter cutoff
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.11, ctx.currentTime);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(45, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(lowpass.frequency);

      const droneGain = ctx.createGain();
      droneGain.gain.setValueAtTime(0.55, ctx.currentTime);

      const shimmerGain = ctx.createGain();
      shimmerGain.gain.setValueAtTime(0.06, ctx.currentTime);

      oscA.connect(lowpass);
      oscB.connect(lowpass);
      lowpass.connect(droneGain);
      droneGain.connect(master);

      oscC.connect(shimmerGain);
      shimmerGain.connect(master);

      // 2. Subtle analog VHS / darkroom ventilation hiss
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const out = noiseBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Brownish noise
        out[i] = (last + 0.035 * white) / 1.035;
        last = out[i];
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(420, ctx.currentTime);
      noiseFilter.Q.setValueAtTime(0.9, ctx.currentTime);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.24, ctx.currentTime);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(master);

      oscA.start();
      oscB.start();
      oscC.start();
      lfo.start();
      noise.start();

      this.ctx = ctx;
      this.masterGain = master;
      this.nodes = [oscA, oscB, oscC, lfo, noise, lowpass, droneGain, shimmerGain, noiseFilter, noiseGain];
      this.active = true;
      return true;
    } catch {
      return false;
    }
  }

  public stop(): void {
    if (!this.active || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const master = this.masterGain;
    try {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
      window.setTimeout(() => {
        try {
          this.nodes.forEach((n) => n.disconnect());
          void ctx.close();
        } catch {
          // ignore
        }
      }, 450);
    } catch {
      // ignore
    }
    this.ctx = null;
    this.masterGain = null;
    this.nodes = [];
    this.active = false;
  }

  public toggle(): boolean {
    if (this.active) {
      this.stop();
      return false;
    }
    return this.start();
  }
}

export const dreadAudio = new DreadAudioEngine();
