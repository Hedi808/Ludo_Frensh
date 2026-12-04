import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import type { PaperPort } from '../coloring/PaperSurface';
import { socket } from '../lib/room';
import type { Point } from '../../shared/protocol';
import { focusStudio, hitStudio, remoteControlAt } from '../studio/input';
import { isColor } from '../../shared/lesson';
import { studioTime } from '../lib/studioClock';

export function ClassroomPointer({
  spotlight,
  enabled,
  start,
  paper,
}: {
  spotlight: boolean;
  enabled: boolean;
  start: Point;
  paper: RefObject<PaperPort | null>;
}) {
  const root = useRef<HTMLDivElement>(null);
  const snapshot = useRef(start);
  useLayoutEffect(() => {
    snapshot.current = start;
  }, [start]);
  useEffect(() => {
    const el = root.current!;
    let idle: ReturnType<typeof setTimeout>;
    let hovered: HTMLButtonElement | null = null;
    const highlight = (button: HTMLButtonElement | null) => {
      if (hovered === button) return;
      hovered?.removeAttribute('data-pad-hover');
      hovered = button;
      hovered?.setAttribute('data-pad-hover', '');
    };
    let current = snapshot.current;
    function position(p: Point) {
      current = p;
      el.style.setProperty('--px', `${p.x * 100}%`);
      el.style.setProperty('--py', `${p.y * 100}%`);
    }
    const resolve = (p: Point, select: boolean) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || document.querySelector('dialog[open]')) {
        paper.current?.cancel();
        highlight(null);
        focusStudio(null);
        return;
      }
      const x = r.left + Math.min(r.width - 0.5, p.x * r.width),
        y = r.top + Math.min(r.height - 0.5, p.y * r.height);
      const at = document.elementFromPoint(x, y);
      if (paper.current?.at(x, y, select)) {
        highlight(null);
        focusStudio(null);
        return;
      }
      const button = remoteControlAt(at);
      highlight(button && !button.disabled ? button : null);
      const label = button?.dataset.color;
      if (button) {
        focusStudio(isColor(label) ? label : null);
        if (select && !button.disabled) button.click();
      } else if (at instanceof HTMLCanvasElement) hitStudio(x, y, select);
      else focusStudio(null);
    };
    const hide = () => {
      clearTimeout(idle);
      el.dataset.visible = 'false';
      highlight(null);
      focusStudio(null);
    };
    const rest = (resetTo?: Point) => {
      paper.current?.cancel();
      if (resetTo) position(resetTo);
      hide();
      el.dataset.resting = 'true';
    };
    const show = (p: Point, select: boolean, motion: boolean) => {
      resolve(p, select);
      position(p);
      delete el.dataset.resting;
      el.dataset.visible = 'true';
      clearTimeout(idle);
      // Motion sends a low-rate heartbeat while held still. Suppress even a
      // spotlight if Wi-Fi dies before the phone can explicitly retire it.
      idle = setTimeout(motion ? rest : hide, 2400);
    };
    const move = (p: Point, source?: 'motion') => show(p, false, source === 'motion');
    const tap = (p: Point, expiresAt?: number) => {
      if (expiresAt !== undefined && expiresAt < studioTime()) return;
      show(p, true, expiresAt !== undefined);
    };
    position(current);
    delete el.dataset.resting;
    const resize = new ResizeObserver(() => {
      if (el.dataset.visible === 'true') resolve(current, false);
    });
    if (enabled) {
      resize.observe(el);
      socket.on('pointer', move).on('tap', tap).on('pointer:idle', rest);
    } else el.dataset.visible = 'false';
    return () => {
      paper.current?.cancel();
      resize.disconnect();
      hide();
      socket.off('pointer', move).off('tap', tap).off('pointer:idle', rest);
    };
  }, [enabled, paper]);
  return (
    <div
      className={`pointer-layer ${spotlight && enabled ? 'spot-on' : ''}`}
      ref={root}
      aria-hidden="true"
      data-testid="pointer-layer"
    >
      <div className="spot-shade" />
      <div className="class-cursor" />
    </div>
  );
}
