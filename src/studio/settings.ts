import { useEffect, useState } from 'react';
export const QUALITIES = ['high', 'balanced', 'low', 'illustrated'] as const;
export type Quality = (typeof QUALITIES)[number];
export const QUALITY_NAMES: Record<Quality, string> = {
  high: 'Haute',
  balanced: 'Équilibrée',
  low: 'Légère',
  illustrated: 'Illustrée',
};
export function useGraphics() {
  const [quality, setQ] = useState<Quality>(() => {
    try {
      const q = localStorage.getItem('lf:graphics:v2');
      if (QUALITIES.includes(q as Quality)) return q as Quality;
    } catch {
      /* private browser */
    }
    return 'balanced';
  });
  const [failure, setFailure] = useState('');
  const [epoch, setEpoch] = useState(0);
  const select = (q: Quality) => {
    setFailure('');
    setQ(q);
    setEpoch((e) => e + 1);
    try {
      localStorage.setItem('lf:graphics:v2', q);
    } catch {
      /* optional persistence */
    }
  };
  return {
    quality,
    select,
    failure,
    setFailure,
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
