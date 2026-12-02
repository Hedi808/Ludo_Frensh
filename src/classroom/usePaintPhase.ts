import { useEffect, useState } from 'react';
import { PAINT_MS, PAINT_MARK_IN, paintFraction, type Stroke } from '../../shared/lesson';
import { studioTime } from '../lib/studioClock';
/** Only announce the pickup, application and completion edges; no React frame loop. */
export function usePaintPhase(stroke: Stroke | null, quiet: boolean) {
  const [, tick] = useState(0);
  const p = paintFraction(stroke, studioTime());
  const phase = !stroke
    ? 'blank'
    : quiet || p >= 1
      ? 'done'
      : p < PAINT_MARK_IN
        ? 'pickup'
        : 'mark';
  useEffect(() => {
    if (!stroke || stroke.since === null || phase === 'blank' || phase === 'done') return;
    const next = phase === 'pickup' ? PAINT_MARK_IN : 1;
    const t = setTimeout(
      () => tick((n) => n + 1),
      Math.max(4, (next - paintFraction(stroke, studioTime())) * PAINT_MS + 8),
    );
    return () => clearTimeout(t);
  }, [stroke, phase]);
  return phase;
}
