import { useEffect, useRef } from 'react';
import { MousePointer2 } from 'lucide-react';
import { socket } from '../lib/room';
import type { Point } from '../../shared/protocol';
import { focusStudio, hitStudio } from '../studio/input';
import { isColor } from '../../shared/lesson';

export function ClassroomPointer({
  spotlight,
  enabled,
  start,
}: {
  spotlight: boolean;
  enabled: boolean;
  start: Point;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!;
    let idle: ReturnType<typeof setTimeout>;
    function position(p: Point) {
      el.style.setProperty('--px', `${p.x * 100}%`);
      el.style.setProperty('--py', `${p.y * 100}%`);
    }
    const move = (p: Point) => {
      position(p);
      const x = p.x * window.innerWidth,
        y = p.y * window.innerHeight;
      const at = document.elementFromPoint(x, y);
      const label = at?.closest<HTMLButtonElement>('button[data-color]')?.dataset.color;
      if (isColor(label)) focusStudio(label);
      else if (at instanceof HTMLCanvasElement) hitStudio(x, y);
      else focusStudio(null);
      el.dataset.visible = 'true';
      clearTimeout(idle);
      idle = setTimeout(() => {
        el.dataset.visible = 'false';
        focusStudio(null);
      }, 2400);
    };
    const tap = (p: Point) => {
      if (!enabled || document.querySelector('dialog[open]')) return;
      move(p);
      const target = document
        .elementFromPoint(p.x * window.innerWidth, p.y * window.innerHeight)
        ?.closest<HTMLButtonElement>('button[data-remote]');
      if (target && !target.disabled) target.click();
      else if (
        document.elementFromPoint(p.x * innerWidth, p.y * innerHeight) instanceof HTMLCanvasElement
      )
        hitStudio(p.x * innerWidth, p.y * innerHeight, true);
    };
    position(start);
    if (enabled) socket.on('pointer', move).on('tap', tap);
    else el.dataset.visible = 'false';
    return () => {
      clearTimeout(idle);
      el.dataset.visible = 'false';
      focusStudio(null);
      socket.off('pointer', move).off('tap', tap);
    };
  }, [enabled, start.x, start.y]);
  return (
    <div
      className={`pointer-layer ${spotlight && enabled ? 'spot-on' : ''}`}
      ref={root}
      aria-hidden="true"
      data-testid="pointer-layer"
    >
      <div className="spot-shade" />
      <div className="class-cursor">
        <MousePointer2 fill="currentColor" />
      </div>
    </div>
  );
}
