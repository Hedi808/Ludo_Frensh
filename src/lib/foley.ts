import { PAINT_MS, PAINT_MARK_IN, PAINT_MARK_OUT } from '../../shared/lesson';
// Small original mono Foley cues. Deterministic partials + filtered noise:
// a ceramic pot, a felt-tipped brush, wood blocks and a miniature celesta.
export type Effect =
  | 'tap'
  | 'page'
  | 'pot'
  | 'dip'
  | 'brush'
  | 'yes'
  | 'again'
  | 'reveal'
  | 'effort'
  | 'finish'
  | 'dry'
  | 'air'
  | 'melody';
const score: Partial<Record<Effect, number[]>> = {
  tap: [390],
  page: [310, 465],
  pot: [690, 1040],
  dip: [440, 330],
  yes: [587, 784, 988],
  again: [392, 440],
  reveal: [523, 698],
  effort: [523, 659, 784],
  finish: [523, 659, 784, 1046],
  dry: [784, 988],
};
export function makeFoley(ctx: AudioContext, id: Effect) {
  const sr = 24000,
    notes = score[id] || [],
    gap = id === 'finish' || id === 'effort' ? 0.145 : 0.094;
  const length =
    id === 'air'
      ? 4
      : id === 'melody'
        ? 8
        : id === 'brush'
          ? PAINT_MS / 1000
          : notes.length * gap + 0.38;
  const b = ctx.createBuffer(1, Math.ceil(sr * length), sr),
    a = b.getChannelData(0);
  let seed = 8121,
    lo = 0,
    slower = 0;
  for (let i = 0; i < a.length; i++) {
    const t = i / sr;
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    lo += 0.16 * (noise - lo);
    slower += 0.018 * (lo - slower);
    let v = 0;
    const note = (u: number, f: number, attack: number, decay: number) => {
      if (u < 0 || u > 0.85) return 0;
      const phase = 2 * Math.PI * f * u;
      return (
        (1 - Math.exp(-u / attack)) *
        Math.exp(-u / decay) *
        (Math.sin(phase) + 0.22 * Math.sin(phase * 2.014) + 0.06 * Math.sin(phase * 3.07))
      );
    };
    if (id === 'air') v = slower * 0.16 * (0.62 + 0.38 * Math.sin((t * Math.PI) / 2) ** 2);
    else if (id === 'melody') {
      for (const [j, f] of [392, 523, 494, 0, 392, 440, 349, 0].entries())
        if (f) v += 0.095 * note(t - j, f, 0.02, 0.3);
    } else if (id === 'brush') {
      const u = (t / length - PAINT_MARK_IN) / (PAINT_MARK_OUT - PAINT_MARK_IN);
      if (u > 0 && u < 1)
        v =
          (lo - slower) *
          0.57 *
          Math.sin(u * Math.PI) ** 1.6 *
          (0.68 + 0.32 * Math.cos(4 * Math.PI * u));
    } else {
      for (let j = 0; j < notes.length; j++)
        v +=
          0.17 *
          note(
            t - j * gap,
            notes[j],
            id === 'again' ? 0.026 : 0.008,
            id === 'tap' ? 0.045 : id === 'pot' ? 0.085 : 0.143,
          );
      if (id === 'dip') v += 0.17 * (lo - slower) * Math.sin(Math.PI * Math.min(1, t / 0.18)) ** 2;
    }
    a[i] = v * Math.min(1, i / 120, (a.length - i - 1) / 200);
  }
  return b;
}
