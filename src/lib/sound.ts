import type { Voice } from '../../shared/lesson';

/** One classroom mixer. The phone never creates an audio graph. */
class AtelierSound {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private cache = new Map<Voice, Promise<AudioBuffer>>();
  private active: AudioBufferSourceNode | null = null;
  private sequence = 0;
  private effects = new Set<AudioScheduledSourceNode>();
  private level = 0.8;
  get ready() {
    return this.context?.state === 'running';
  }
  async unlock() {
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.level;
      this.master.connect(this.context.destination);
    }
    await this.context.resume();
    return this.ready;
  }
  volume(value: number) {
    this.level = value;
    if (this.context && this.master)
      this.master.gain.setTargetAtTime(value, this.context.currentTime, 0.014);
    if (value === 0) this.stop();
  }
  stop() {
    this.stopVoice();
    for (const fx of this.effects) {
      try {
        fx.stop();
      } catch {
        /* finished */
      }
    }
    this.effects.clear();
  }
  private stopVoice() {
    this.sequence++;
    if (this.active) {
      try {
        this.active.stop();
      } catch {
        /* already ended */
      }
      this.active = null;
    }
  }
  private buffer(voice: Voice) {
    let cached = this.cache.get(voice);
    if (!cached) {
      cached = fetch(`/audio/${voice}.mp3`)
        .then((r) => {
          if (!r.ok) throw new Error('Clip unavailable');
          return r.arrayBuffer();
        })
        .then((data) => this.context!.decodeAudioData(data))
        .then((buffer) => {
          // Trim only trailing silence, never the onset of a consonant. Level
          // the short speech clips once at decode, with gain and peak ceilings.
          const samples = buffer.getChannelData(0);
          let peak = 0,
            last = 0,
            energy = 0,
            count = 0;
          for (let i = 0; i < samples.length; i++) {
            const v = Math.abs(samples[i]);
            peak = Math.max(peak, v);
            if (v > 0.004) {
              last = i;
              energy += v * v;
              count++;
            }
          }
          const gain = Math.min(
            2.25,
            0.8 / Math.max(0.001, peak),
            0.125 / Math.max(0.001, Math.sqrt(energy / Math.max(1, count))),
          );
          const length = Math.max(
            1,
            Math.min(buffer.length, last + Math.round(0.11 * buffer.sampleRate)),
          );
          const clip = this.context!.createBuffer(
            buffer.numberOfChannels,
            length,
            buffer.sampleRate,
          );
          for (let n = 0; n < buffer.numberOfChannels; n++) {
            const to = clip.getChannelData(n),
              from = buffer.getChannelData(n);
            for (let i = 0; i < length; i++) to[i] = from[i] * gain;
          }
          return clip;
        });
      cached.catch(() => this.cache.delete(voice));
      this.cache.set(voice, cached);
    }
    return cached;
  }
  async say(voice: Voice): Promise<number> {
    // A new word interrupts the old word, not the gentle chime paired with it.
    // Explicit stop, mute and navigation still cancel the entire mix.
    this.stopVoice();
    const seq = this.sequence;
    if (!this.context || !this.ready || !this.master) return 0;
    const buffer = await this.buffer(voice);
    if (seq !== this.sequence || !this.level) return 0;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.master);
    this.active = source;
    source.onended = () => {
      source.disconnect();
      if (this.active === source) this.active = null;
    };
    source.start();
    return buffer.duration;
  }
  brush() {
    const ctx = this.context;
    if (!ctx || !this.ready || !this.master || !this.level) return;
    const duration = 0.49,
      b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate),
      v = b.getChannelData(0);
    for (let i = 0; i < v.length; i++) {
      const t = i / v.length;
      v[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t) ** 2 * 0.18;
    }
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    src.buffer = b;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(this.master);
    this.effects.add(src);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      this.effects.delete(src);
    };
    src.start();
  }
  bell(big: boolean) {
    if (!this.ready || !this.context || !this.master || !this.level) return;
    const ctx = this.context;
    const start = ctx.currentTime;
    (big ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 880]).forEach((hz, i) => {
      const t = start + i * 0.105;
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = hz;
      vol.gain.setValueAtTime(0.0001, t);
      vol.gain.exponentialRampToValueAtTime(0.12, t + 0.012);
      vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.59);
      osc.connect(vol);
      vol.connect(this.master!);
      osc.start(t);
      this.effects.add(osc);
      osc.stop(t + 0.61);
      osc.onended = () => {
        this.effects.delete(osc);
        osc.disconnect();
        vol.disconnect();
      };
    });
  }
}
export const sound = new AtelierSound();
