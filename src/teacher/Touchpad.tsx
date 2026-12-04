import { useCallback, useEffect, useRef, type PointerEvent } from 'react';
import { Crosshair, Fingerprint, MousePointer2 } from 'lucide-react';
import { socket } from '../lib/room';

export function Touchpad({
  enabled,
  spotlight,
  toggle,
  drawing,
}: {
  enabled: boolean;
  spotlight: boolean;
  toggle: () => void;
  drawing?: 'brush' | 'eraser' | 'fill';
}) {
  const drag = useRef<{ id: number; x: number; y: number; distance: number } | null>(null);
  const delta = useRef({ x: 0, y: 0 });
  const frame = useRef(0);
  const last = useRef(0);
  const flush = useCallback(() => {
    if (enabled && socket.connected && (delta.current.x || delta.current.y))
      socket.volatile.emit('pointer:move', delta.current);
    delta.current = { x: 0, y: 0 };
  }, [enabled]);
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      drag.current = null;
      delta.current = { x: 0, y: 0 };
    },
    [enabled],
  );
  const schedule = () => {
    if (frame.current) return;
    const tick = (t: number) => {
      if (t - last.current < 32) {
        frame.current = requestAnimationFrame(tick);
        return;
      }
      last.current = t;
      frame.current = 0;
      flush();
    };
    frame.current = requestAnimationFrame(tick);
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!enabled || drag.current || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.dataset.held = 'true';
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, distance: 0 };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !enabled) return;
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    const r = e.currentTarget.getBoundingClientRect();
    d.x = e.clientX;
    d.y = e.clientY;
    d.distance += Math.hypot(dx, dy);
    delta.current.x += (dx / r.width) * 1.25;
    delta.current.y += (dy / r.height) * 1.15;
    e.currentTarget.style.setProperty('--finger-x', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--finger-y', `${e.clientY - r.top}px`);
    schedule();
  };
  const up = (e: PointerEvent<HTMLDivElement>, cancel = false) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    e.currentTarget.dataset.held = 'false';
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    flush();
    if (enabled && socket.connected && !cancel && d.distance < 6) socket.emit('pointer:tap');
  };
  return (
    <section className="touchpad-mode">
      <h2>Pavé tactile</h2>
      <p>
        {drawing === 'brush' || drawing === 'eraser'
          ? 'Sur la feuille : touchez pour poser l’outil, glissez pour tracer, puis touchez pour le lever.'
          : drawing === 'fill'
            ? 'Visez une zone fermée, puis touchez le pavé pour la remplir.'
            : 'Glissez pour déplacer le pointeur sur l’écran de classe. Touchez une fois pour sélectionner.'}
      </p>
      <div
        className="touchpad"
        role="group"
        aria-label="Pavé tactile de la classe"
        tabIndex={enabled ? 0 : -1}
        aria-disabled={!enabled}
        data-testid="touchpad"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => up(e)}
        onPointerCancel={(e) => up(e, true)}
        onLostPointerCapture={(e) => up(e, true)}
        onKeyDown={(e) => {
          if (!enabled || !socket.connected) return;
          const d = {
            ArrowLeft: [-0.03, 0],
            ArrowRight: [0.03, 0],
            ArrowUp: [0, -0.03],
            ArrowDown: [0, 0.03],
          }[e.key];
          if (d) {
            e.preventDefault();
            socket.emit('pointer:move', { x: d[0], y: d[1] });
          } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!e.repeat) socket.emit('pointer:tap');
          }
        }}
      >
        <MousePointer2 className="pad-corner" />
        <Fingerprint className="fingerprint" />
        <span>Glissez ici</span>
        <i className="finger-glow" />
      </div>
      <button
        className={`tool-button wide ${spotlight ? 'on' : ''}`}
        disabled={!enabled}
        onClick={toggle}
        aria-pressed={spotlight}
      >
        <Crosshair /> Spot lumineux <span className="toggle" />
      </button>
    </section>
  );
}
