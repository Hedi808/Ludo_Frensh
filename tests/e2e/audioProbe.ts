import type { Page } from '@playwright/test';
/** Instrument the actual destination signal, not a mocked AudioContext. No microphone. */
export function meter(page: Page) {
  return page.addInitScript(() => {
    let ctx: AudioContext | undefined,
      a: AnalyserNode | undefined,
      master: GainNode | undefined,
      duck: GainNode | undefined;
    const active = new Set<AudioBufferSourceNode>();
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      const dest = args[0];
      if (this instanceof GainNode && dest instanceof DynamicsCompressorNode) master = this;
      if (this instanceof GainNode && dest === master && !duck) duck = this;
      if (dest instanceof AudioDestinationNode && !a) {
        ctx = this.context as AudioContext;
        a = ctx.createAnalyser();
        a.fftSize = 2048;
        Reflect.apply(connect, this, [a]);
      }
      return Reflect.apply(connect, this, args);
    } as typeof connect;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      active.add(this);
      this.addEventListener('ended', () => active.delete(this), { once: true });
      return start.apply(this, args);
    };
    Object.assign(window, {
      probe: {
        signals() {
          const data = new Float32Array(2048);
          a?.getFloatTimeDomainData(data);
          let peak = 0,
            power = 0;
          for (const s of data) {
            peak = Math.max(peak, Math.abs(s));
            power += s * s;
          }
          return {
            duck: duck?.gain.value ?? 1,
            peak,
            rms: Math.sqrt(power / data.length),
            nodes: active.size,
            beds: [...active].filter((n) => n.loop).length,
            voices: [...active].filter((n) => n.buffer?.sampleRate === ctx?.sampleRate && !n.loop)
              .length,
          };
        },
        suspend: () => ctx?.suspend(),
      },
    });
  });
}
declare global {
  interface Window {
    probe: {
      signals: () => {
        duck: number;
        peak: number;
        rms: number;
        nodes: number;
        beds: number;
        voices: number;
      };
      suspend: () => Promise<void>;
    };
  }
}
