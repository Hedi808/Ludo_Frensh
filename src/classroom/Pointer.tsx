import { useEffect, useRef } from 'react';
import { MousePointer2 } from 'lucide-react';
import { socket } from '../lib/room';
import type { Point } from '../../shared/protocol';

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
      el.dataset.visible = 'true';
      clearTimeout(idle);
      idle = setTimeout(() => {
        el.dataset.visible = 'false';
      }, 2400);
    };
    const tap = (p: Point) => {
      if (!enabled || document.querySelector('dialog[open]')) return;
      move(p);
      const target = document
        .elementFromPoint(p.x * window.innerWidth, p.y * window.innerHeight)
        ?.closest<HTMLButtonElement>('button[data-remote]');
      if (target && !target.disabled) target.click();
    };
    position(start);
    if (enabled) socket.on('pointer', move).on('tap', tap);
    else el.dataset.visible = 'false';
    return () => {
      clearTimeout(idle);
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
