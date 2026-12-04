import { initialLesson, type Lesson, type Voice, type StudioVoice } from '../../shared/lesson';
import { BUSES, type Bus } from '../../shared/studioMix';
import catalog from './narration.json';
import atlasCatalog from './atlasNarration.json';
import { makeFoley, type Effect } from './foley';
import { envelopeOf, mouthAt, WINDOW_S } from './voiceEnvelope';

type Take = { buffer: AudioBuffer; levels: Float32Array; step: number };
type Playing = { source: AudioBufferSourceNode; gain: GainNode };
function fade(p: AudioParam, v: number, t: number, s = 0.018) {
  if (typeof p.cancelAndHoldAtTime === 'function') p.cancelAndHoldAtTime(t);
  else {
    const held = p.value;
    p.cancelScheduledValues(t);
    p.setValueAtTime(held, t);
  }
  p.setTargetAtTime(v, t, s);
}

/** One graph on the projector. Only voice edges, never audio samples, reach React. */
class AtelierSound {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private buses = {} as Record<Bus, GainNode>;
  private duck!: GainNode;
  private lesson = initialLesson();
  private quiet = false;
  private parked = false;
  private cache = new Map<Voice, Promise<Take>>();
  private samples = new Map<Effect, AudioBuffer>();
  private beds = new Map<'air' | 'melody', Playing>();
  private effects = new Set<Playing>();
  private active: ({ clip: Voice; take: Take; start: number } & Playing) | null = null;
  private spoken: {
    clip: Voice;
    line: SpeechSynthesisUtterance;
    started: boolean;
    dispose: () => void;
  } | null = null;
  private seq = 0;
  private listeners = new Set<() => void>();
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  private notify() {
    for (const f of this.listeners) f();
  }
  get ready() {
    return this.ctx?.state === 'running';
  }
  voice = () =>
    this.ready ? (this.active?.clip ?? (this.spoken?.started ? this.spoken.clip : null)) : null;
  envelope() {
    const a = this.active;
    return a && this.ready
      ? mouthAt(a.take.levels, this.ctx!.currentTime - a.start, a.take.step)
      : 0;
  }
  async unlock() {
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext());
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -7;
      limiter.knee.value = 4;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.12;
      this.master = ctx.createGain();
      this.master.connect(limiter).connect(ctx.destination);
      this.duck = ctx.createGain();
      this.duck.connect(this.master);
      for (const id of BUSES) {
        const g = (this.buses[id] = ctx.createGain());
        g.connect(id === 'narration' ? this.master : this.duck);
      }
      ctx.onstatechange = () => {
        if (!this.ready) this.stop();
        this.notify();
      };
    }
    await this.ctx.resume();
    this.configure(this.lesson, this.quiet);
    return this.ready;
  }
  configure(next: Lesson, quiet: boolean) {
    const old = this.lesson;
    const changed =
      old.musicOn !== next.musicOn ||
      old.mix.ambience !== next.mix.ambience ||
      old.mix.music !== next.mix.music ||
      old.muted !== next.muted ||
      old.paused !== next.paused ||
      old.calm !== next.calm;
    this.lesson = next;
    if (this.spoken && (old.volume !== next.volume || old.mix.narration !== next.mix.narration))
      this.stopVoice();
    this.quiet = quiet;
    if (changed) this.parked = false;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const level = next.muted ? 0 : next.volume;
    fade(this.master.gain, level * 0.84, t);
    for (const id of BUSES)
      fade(this.buses[id].gain, id !== 'narration' && quiet ? 0 : next.mix[id], t);
    if (!level) {
      this.stop();
      return;
    }
    if (!next.mix.narration) this.stopVoice();
    if (quiet || !next.mix.effects || next.paused) this.clearEffects();
    this.syncBeds();
  }
  private make(buffer: AudioBuffer, bus: Bus, loop = false) {
    const ctx = this.ctx!,
      source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = loop;
    source.connect(gain).connect(this.buses[bus]);
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(1, ctx.currentTime, 0.005);
    return { source, gain };
  }
  private release(n: Playing) {
    const t = this.ctx!.currentTime;
    fade(n.gain.gain, 0, t, 0.004);
    try {
      n.source.stop(t + 0.016);
    } catch {
      /* already ended */
    }
  }
  private dispose(n: Playing) {
    n.source.disconnect();
    n.gain.disconnect();
  }
  private sample(id: Effect) {
    let v = this.samples.get(id);
    if (!v) {
      v = makeFoley(this.ctx!, id);
      this.samples.set(id, v);
    }
    return v;
  }
  private syncBeds() {
    if (!this.ctx) return;
    for (const id of ['air', 'melody'] as const) {
      const bus = id === 'air' ? 'ambience' : 'music';
      const on =
        this.ready &&
        !this.parked &&
        !this.quiet &&
        !this.lesson.paused &&
        !this.lesson.muted &&
        !!this.lesson.volume &&
        !!this.lesson.mix[bus] &&
        (id === 'air' || this.lesson.musicOn);
      const old = this.beds.get(id);
      if (!on && old) {
        this.beds.delete(id);
        this.release(old);
      } else if (on && !old) {
        const n = this.make(this.sample(id), bus, true);
        this.beds.set(id, n);
        n.source.onended = () => this.dispose(n);
        n.source.start();
      }
    }
  }
  effect(id: Effect, offsetSeconds = 0) {
    if (
      !this.ready ||
      this.quiet ||
      this.lesson.muted ||
      !this.lesson.volume ||
      !this.lesson.mix.effects ||
      this.lesson.paused
    )
      return;
    if (this.effects.size >= 5) {
      const first = this.effects.values().next().value!;
      this.effects.delete(first);
      this.release(first);
    }
    const buffer = this.sample(id);
    if (offsetSeconds >= buffer.duration) return;
    const n = this.make(buffer, 'effects');
    this.effects.add(n);
    n.source.onended = () => {
      this.effects.delete(n);
      this.dispose(n);
    };
    n.source.start(0, offsetSeconds);
  }
  private clearEffects() {
    for (const n of this.effects) this.release(n);
    this.effects.clear();
  }
  private stopVoice() {
    this.seq++;
    if (this.spoken) {
      const old = this.spoken;
      this.spoken = null;
      old.dispose();
      window.speechSynthesis.cancel();
      fade(this.duck.gain, 1, this.ctx!.currentTime, 0.1);
      this.notify();
    }
    if (!this.active) return;
    const a = this.active;
    this.active = null;
    this.release(a);
    fade(this.duck.gain, 1, this.ctx!.currentTime, 0.1);
    this.notify();
  }
  stop() {
    this.parked = true;
    this.stopVoice();
    this.clearEffects();
    this.syncBeds();
  }
  resumeBeds() {
    this.parked = false;
    this.syncBeds();
  }
  private async read(voice: Voice): Promise<Take> {
    const spec: { path: string; fallback?: { path: string } | null } = voice.startsWith('atlas/')
      ? atlasCatalog[voice as keyof typeof atlasCatalog]
      : catalog[voice as StudioVoice];
    if (!spec) throw Error('Unknown local voice');
    let buffer: AudioBuffer | undefined;
    for (const path of [
      ...new Set([spec.path, spec.fallback?.path].filter((v): v is string => !!v)),
    ]) {
      try {
        const r = await fetch(path);
        if (!r.ok) continue;
        buffer = await this.ctx!.decodeAudioData(await r.arrayBuffer());
        break;
      } catch {
        /* try original local take */
      }
    }
    if (!buffer) throw Error('Local speech unavailable');
    const pcm = buffer.getChannelData(0);
    let last = 0,
      peak = 0,
      energy = 0,
      count = 0;
    for (let i = 0; i < pcm.length; i++) {
      const v = Math.abs(pcm[i]);
      peak = Math.max(peak, v);
      if (v > 0.004) {
        last = i;
        energy += v * v;
        count++;
      }
    }
    const gain = Math.min(
      2.25,
      0.72 / Math.max(0.001, peak),
      0.125 / Math.max(0.001, Math.sqrt(energy / Math.max(1, count))),
    );
    const length = Math.max(1, Math.min(buffer.length, last + Math.round(0.1 * buffer.sampleRate)));
    const clip = this.ctx!.createBuffer(1, length, buffer.sampleRate),
      out = clip.getChannelData(0);
    for (let i = 0; i < length; i++) out[i] = pcm[i] * gain;
    return {
      buffer: clip,
      levels: envelopeOf(out, clip.sampleRate),
      step: Math.round(clip.sampleRate * WINDOW_S) / clip.sampleRate,
    };
  }
  async say(voice: Voice) {
    this.stopVoice();
    const ticket = this.seq;
    if (!this.ready || this.lesson.muted || !this.lesson.volume || !this.lesson.mix.narration)
      return;
    let promise = this.cache.get(voice);
    if (!promise) {
      if (this.cache.size >= 24) this.cache.delete(this.cache.keys().next().value!);
      promise = this.read(voice);
      this.cache.set(voice, promise);
      promise.catch(() => this.cache.delete(voice));
    }
    let take: Take;
    try {
      take = await promise;
    } catch (e) {
      if (ticket === this.seq) {
        const spec = atlasCatalog[voice as keyof typeof atlasCatalog];
        if (!spec || !this.ready || !('speechSynthesis' in window)) throw e;
        const french = window.speechSynthesis
          .getVoices()
          .find((v) => v.localService && /^fr(?:-|$)/i.test(v.lang));
        if (!french) throw e;
        await new Promise<void>((done, fail) => {
          const line = new SpeechSynthesisUtterance(spec.text);
          line.lang = french.lang;
          line.voice = french;
          line.rate = 0.92;
          line.volume = this.lesson.volume * this.lesson.mix.narration;
          const finish = (bad: boolean) => {
            if (this.spoken?.line !== line) return;
            this.spoken = null;
            clean();
            fade(this.duck.gain, 1, this.ctx!.currentTime, 0.1);
            this.notify();
            bad ? fail(e) : done();
          };
          const timer = window.setTimeout(() => {
            finish(true);
            window.speechSynthesis.cancel();
          }, 15000);
          const clean = () => {
            clearTimeout(timer);
            line.onend = line.onstart = line.onerror = null;
          };
          this.spoken = {
            clip: voice,
            line,
            started: false,
            dispose: () => {
              clean();
              done();
            },
          };
          line.onstart = () => {
            if (this.spoken?.line === line) {
              this.spoken.started = true;
              fade(this.duck.gain, 0.32, this.ctx!.currentTime, 0.025);
              this.notify();
            }
          };
          line.onend = () => finish(false);
          line.onerror = () => finish(true);
          window.speechSynthesis.speak(line);
        });
      }
      return;
    }
    if (ticket !== this.seq || !this.ready) return;
    const n = this.make(take.buffer, 'narration'),
      start = this.ctx!.currentTime + 0.016;
    fade(this.duck.gain, 0.32, this.ctx!.currentTime, 0.025);
    n.source.onended = () => {
      this.dispose(n);
      if (this.active?.source !== n.source) return;
      this.active = null;
      fade(this.duck.gain, 1, this.ctx!.currentTime, 0.13);
      this.notify();
    };
    n.source.start(start);
    this.active = { ...n, clip: voice, take, start };
    this.notify();
  }
}
export const sound = new AtelierSound();
