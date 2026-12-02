import type { Voice } from '../../shared/lesson';

/** One classroom mixer. The phone never creates an audio graph. */
class AtelierSound {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private cache = new Map<Voice, Promise<AudioBuffer>>();
  private active: AudioBufferSourceNode | null = null;
  private sequence = 0;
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
        .then((data) => this.context!.decodeAudioData(data));
      cached.catch(() => this.cache.delete(voice));
      this.cache.set(voice, cached);
    }
    return cached;
  }
  async say(voice: Voice): Promise<number> {
    this.stop();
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
      osc.stop(t + 0.61);
      osc.onended = () => {
        osc.disconnect();
        vol.disconnect();
      };
    });
  }
}
export const sound = new AtelierSound();
