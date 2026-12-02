/** 15 ms RMS windows measured on the trimmed, gain-adjusted PCM that is played. */
export const WINDOW_S = 0.015;
export function envelopeOf(pcm: Float32Array, hz: number) {
  const n = Math.max(1, Math.round(hz * WINDOW_S)),
    a = new Float32Array(Math.ceil(pcm.length / n) + 1);
  let last = 0;
  for (let k = 0; k < a.length - 1; k++) {
    let sum = 0;
    const end = Math.min(pcm.length, (k + 1) * n);
    for (let j = k * n; j < end; j++) sum += pcm[j] * pcm[j];
    const amplitude = Math.min(
      1,
      Math.max(0, (Math.sqrt(sum / Math.max(1, end - k * n)) - 0.006) * 7.8),
    );
    last += (amplitude - last) * (amplitude > last ? 0.82 : 0.47);
    a[k] = last;
  }
  return a;
}
export function mouthAt(levels: Float32Array, t: number, step: number) {
  if (t < 0) return 0;
  const f = t / step,
    i = Math.floor(f);
  return i >= levels.length - 1 ? 0 : levels[i] + (levels[i + 1] - levels[i]) * (f - i);
}
