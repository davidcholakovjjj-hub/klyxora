// Procedural Web Audio / Tone.js synthesizer: zero broken external MP3 links.
type AmbienceType = 'rain' | 'fire' | 'ocean' | 'vinyl' | 'wind';

class KlyxoraAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseNodes = new Map<AmbienceType, { source: AudioBufferSourceNode; gain: GainNode }>();
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      for (const node of this.noiseNodes.values()) {
        node.gain.gain.setTargetAtTime(0, this.ctx?.currentTime ?? 0, 0.08);
      }
    }
  }

  public playSfx(kind: 'send' | 'receive' | 'click' | 'theme' | 'ring' | 'coin' | 'callEnd' | 'egg'): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const tone = (
      freq: number,
      dur: number,
      type: OscillatorType = 'sine',
      vol = 0.06,
      delay = 0,
      endFreq?: number
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + delay + dur);
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(vol, now + delay + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    switch (kind) {
      case 'send':
        tone(520, 0.09, 'triangle', 0.05, 0, 780);
        break;
      case 'receive':
        tone(660, 0.1, 'sine', 0.045, 0);
        tone(880, 0.14, 'sine', 0.04, 0.07);
        break;
      case 'click':
        tone(420, 0.04, 'sine', 0.025, 0, 300);
        break;
      case 'theme':
        tone(392, 0.16, 'triangle', 0.04, 0);
        tone(523.25, 0.2, 'triangle', 0.04, 0.06);
        tone(659.25, 0.28, 'sine', 0.035, 0.12);
        break;
      case 'coin':
        tone(987.77, 0.12, 'sine', 0.05, 0);
        tone(1318.51, 0.24, 'sine', 0.05, 0.08);
        break;
      case 'ring':
        tone(440, 0.18, 'sine', 0.05, 0);
        tone(554.37, 0.22, 'sine', 0.05, 0.18);
        break;
      case 'callEnd':
        tone(480, 0.14, 'triangle', 0.04, 0, 220);
        break;
      case 'egg':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'sine', 0.05, i * 0.07));
        break;
    }
  }

  public playSoundboard(pad: 'airhorn' | 'applause' | 'bell' | 'boing' | 'laser' | 'chime'): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const make = (f1: number, f2: number, dur: number, type: OscillatorType, vol = 0.06) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f1, now);
      o.frequency.exponentialRampToValueAtTime(f2, now + dur);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    };
    if (pad === 'airhorn') {
      make(440, 430, 0.45, 'sawtooth', 0.05);
      make(554, 540, 0.45, 'sawtooth', 0.04);
    } else if (pad === 'bell') {
      make(880, 880, 0.6, 'sine', 0.07);
    } else if (pad === 'boing') {
      make(180, 620, 0.28, 'triangle', 0.08);
    } else if (pad === 'laser') {
      make(1100, 140, 0.22, 'sawtooth', 0.05);
    } else if (pad === 'chime') {
      this.playSfx('egg');
    } else {
      // Filtered noise burst for applause
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 1400;
      const g = ctx.createGain();
      g.gain.value = 0.08;
      src.connect(filt);
      filt.connect(g);
      g.connect(ctx.destination);
      src.start(now);
    }
  }

  public setAmbience(type: AmbienceType, level: number): void {
    const clamped = Math.max(0, Math.min(1, level));
    const existing = this.noiseNodes.get(type);
    if (clamped <= 0.01) {
      if (existing && this.ctx) {
        existing.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (existing) {
      existing.gain.gain.setTargetAtTime(this.muted ? 0 : clamped * 0.14, ctx.currentTime, 0.1);
      return;
    }
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = type === 'rain' || type === 'vinyl' ? white * 0.45 : last * 2.8;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = type === 'rain' ? 'highpass' : type === 'ocean' ? 'lowpass' : 'bandpass';
    filter.frequency.value =
      type === 'rain' ? 1100 : type === 'fire' ? 420 : type === 'ocean' ? 320 : type === 'vinyl' ? 2400 : 600;

    const gain = ctx.createGain();
    gain.gain.value = this.muted ? 0 : clamped * 0.14;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    this.noiseNodes.set(type, { source, gain });
  }
}

export const audioEngine = new KlyxoraAudioEngine();
