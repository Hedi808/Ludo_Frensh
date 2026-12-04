import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
export const QUALITIES = ['high', 'balanced', 'low', 'illustrated'] as const;
export type Quality = (typeof QUALITIES)[number];
export const QUALITY_NAMES: Record<Quality, string> = {
  high: 'Haute',
  balanced: 'Équilibrée',
  low: 'Légère',
  illustrated: 'Illustrée',
};
export function useGraphics(studio = true) {
  const [state, set] = useState(() => {
    let quality: Quality = 'balanced';
    try {
      const q = localStorage.getItem('lf:graphics:v2');
      if (QUALITIES.includes(q as Quality)) quality = q as Quality;
    } catch {
      /* private browser */
    }
    return { quality, epoch: 0, running: false, failure: '' };
  });
  const { quality, epoch, running, failure } = state;
  useLayoutEffect(() => {
    if (!studio) set((s) => ({ ...s, epoch: s.epoch + 1, running: false, failure: '' }));
  }, [studio]);
  const select = (q: Quality) => {
    set((s) =>
      s.quality === q && !s.failure
        ? s
        : { quality: q, epoch: s.epoch + 1, running: false, failure: '' },
    );
    try {
      localStorage.setItem('lf:graphics:v2', q);
    } catch {
      /* optional persistence */
    }
  };
  // A retiring canvas must not mark a newer selection ready (or failed).
  const liveReady = useCallback(
    () => set((s) => (s.epoch === epoch && !s.failure && !s.running ? { ...s, running: true } : s)),
    [epoch],
  );
  const setFailure = useCallback(
    (message: string) =>
      set((s) =>
        s.epoch === epoch && !s.failure ? { ...s, running: false, failure: message } : s,
      ),
    [epoch],
  );
  return {
    quality,
    select,
    failure,
    setFailure,
    liveReady,
    active: running ? quality : ('illustrated' as const),
    loading: quality !== 'illustrated' && !running && !failure,
    epoch,
    effective: failure ? ('illustrated' as const) : quality,
  };
}
export function useReducedMotion() {
  const [less, set] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => set(m.matches);
    m.addEventListener('change', change);
    return () => m.removeEventListener('change', change);
  }, []);
  return less;
}
export type Graphics = ReturnType<typeof useGraphics>;
