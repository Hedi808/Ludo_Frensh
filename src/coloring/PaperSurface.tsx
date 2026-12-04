import { useId, useLayoutEffect, useRef, type RefObject } from 'react';
import { paintBox } from '../../shared/pigments';
import {
  fillsOf,
  MAX_POINTS,
  visibleMarks,
  type Desk,
  type Edit,
  type Mark,
  type Paper,
} from '../../shared/paper';
import { templates, PAPER_W as W, PAPER_H as H, type TemplateId } from '../../shared/templates';
type Stroke = Extract<Mark, { kind: 'stroke' }>;
export interface PaperPort {
  at(x: number, y: number, tap: boolean): boolean;
  cancel(): void;
}
export function TemplateMini({ id }: { id: TemplateId }) {
  const t = templates[id];
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`}>
      <g
        fill="#fffdf5"
        stroke="#544c46"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {t.regions.map((r) => (
          <path key={r.name} d={r.d} />
        ))}
        {t.lines.map((d) => (
          <path key={d} d={d} fill="none" />
        ))}
      </g>
    </svg>
  );
}
function line(ctx: CanvasRenderingContext2D, s: Stroke, offset = 0) {
  const a = s.xy;
  if (a.length < 2 || offset >= a.length) return;
  ctx.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = s.size;
  ctx.strokeStyle = ctx.fillStyle = paintBox[s.color].hex;
  if (!offset) {
    ctx.beginPath();
    ctx.arc(a[0], a[1], s.size / 2, 0, 2 * Math.PI);
    ctx.fill();
  }
  const i = Math.max(0, offset - 2);
  ctx.beginPath();
  ctx.moveTo(a[i], a[i + 1]);
  for (let j = i + 2; j < a.length; j += 2) ctx.lineTo(a[j], a[j + 1]);
  ctx.stroke();
}
export function PaperSurface({
  desk,
  page,
  edit,
  enabled,
  port,
  low,
}: {
  desk: Desk;
  page: Paper | null;
  edit: (op: Edit) => void;
  enabled: boolean;
  port: RefObject<PaperPort | null>;
  low: boolean;
}) {
  const svg = useRef<SVGSVGElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    prefix = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const latest = useRef({ desk, page, edit, enabled, low });
  const repaint = useRef<() => void>(() => {}),
    discard = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    latest.current = { desk, page, edit, enabled, low };
  }, [desk, page, edit, enabled, low]);
  const template = templates[desk.template],
    fills = page ? fillsOf(page) : {};
  useLayoutEffect(() => {
    const el = svg.current!,
      bmp = canvas.current!,
      ctx = bmp.getContext('2d');
    if (!ctx) return;
    let draft: { pointer: number | 'pad'; mark: Stroke; drawn: number } | null = null,
      frame = 0;
    const flush = () => {
      frame = 0;
      if (draft) {
        line(ctx, draft.mark, draft.drawn);
        draft.drawn = draft.mark.xy.length;
      }
    };
    const redraw = () => {
      const scale =
          (el.getScreenCTM()?.a || 1) * Math.min(latest.current.low ? 1 : 2, devicePixelRatio || 1),
        w = Math.max(1, Math.min(3072, Math.round(W * scale))),
        h = Math.max(1, Math.round((w * H) / W));
      if (bmp.width !== w || bmp.height !== h) {
        bmp.width = w;
        bmp.height = h;
      }
      ctx.setTransform(w / W, 0, 0, h / H, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const p = latest.current.page;
      if (p) for (const m of visibleMarks(p)) if (m.kind === 'stroke') line(ctx, m);
      if (draft) {
        draft.drawn = 0;
        flush();
      }
    };
    repaint.current = redraw;
    const pos = (x: number, y: number, clamp = false) => {
      const matrix = el.getScreenCTM();
      if (!matrix || !matrix.a || !matrix.d) return null;
      const point = new DOMPoint(x, y).matrixTransform(matrix.inverse());
      if (!clamp && (point.x < 0 || point.x > W || point.y < 0 || point.y > H)) return null;
      return [
        Math.round(Math.max(0, Math.min(W, point.x))),
        Math.round(Math.max(0, Math.min(H, point.y))),
      ];
    };
    const add = (pt: number[]) => {
      if (!draft) return;
      const a = draft.mark.xy,
        n = a.length;
      if (a[n - 2] === pt[0] && a[n - 1] === pt[1]) return;
      if (n >= 2 * MAX_POINTS) {
        const shorter: number[] = [];
        for (let i = 0; i < n; i += 4) shorter.push(a[i], a[i + 1]);
        shorter.push(a[n - 2], a[n - 1]);
        draft.mark.xy = shorter;
        draft.drawn = shorter.length;
      }
      draft.mark.xy.push(...pt);
      if (!frame) frame = requestAnimationFrame(flush);
    };
    const stop = (commit: boolean) => {
      if (!draft) return;
      const d = draft;
      draft = null;
      cancelAnimationFrame(frame);
      frame = 0;
      delete el.dataset.drawing;
      if (typeof d.pointer === 'number' && el.hasPointerCapture(d.pointer))
        el.releasePointerCapture(d.pointer);
      if (commit && latest.current.enabled) latest.current.edit(d.mark);
      redraw();
    };
    discard.current = () => stop(false);
    const begin = (x: number, y: number, pointer: number | 'pad') => {
      const { desk, enabled, page, edit } = latest.current,
        pt = pos(x, y);
      if (!enabled || !page || !pt || draft) return false;
      if (desk.tool === 'fill') {
        const hit = document.elementFromPoint(x, y)?.closest('[data-region]');
        if (hit && el.contains(hit))
          edit({
            kind: 'fill',
            region: Number(hit.getAttribute('data-region')),
            color: desk.color,
          });
        return true;
      }
      draft = {
        pointer,
        drawn: 0,
        mark: { kind: 'stroke', tool: desk.tool, color: desk.color, size: desk.size, xy: pt },
      };
      el.dataset.drawing = String(pointer === 'pad' ? 'pad' : 'local');
      flush();
      return true;
    };
    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      if (begin(e.clientX, e.clientY, e.pointerId)) {
        e.preventDefault();
        e.stopPropagation();
        if (draft) el.setPointerCapture(e.pointerId);
      }
    };
    const move = (e: PointerEvent) => {
      if (draft?.pointer !== e.pointerId) return;
      const batch = e.getCoalescedEvents?.();
      for (const s of batch?.length ? batch : [e]) {
        const p = pos(s.clientX, s.clientY, true);
        if (p) add(p);
      }
    };
    const up = (e: PointerEvent) => {
      if (draft?.pointer === e.pointerId) {
        move(e);
        stop(true);
      }
    };
    const cancel = (e: PointerEvent) => {
      if (draft?.pointer === e.pointerId) stop(false);
    };
    const remote: PaperPort = {
      at(x, y, tap) {
        const hit = document.elementFromPoint(x, y);
        const inside = !!hit && el.contains(hit) && !!pos(x, y);
        if (draft?.pointer === 'pad') {
          const p = pos(x, y, true);
          if (p) add(p);
          if (tap || !inside) stop(true);
          return true;
        }
        if (!inside) return false;
        if (tap) begin(x, y, 'pad');
        return true;
      },
      cancel() {
        if (draft?.pointer === 'pad') stop(false);
      },
    };
    const blur = () => stop(false);
    const ro = new ResizeObserver(redraw);
    // Pointer events own the gesture. In mobile Chromium the uncancelled
    // compatibility touch gesture can consume the next toolbar tap after ink.
    const paperTouch = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault();
    };
    el.addEventListener('touchstart', paperTouch, { passive: false });
    ro.observe(el);
    window.addEventListener('resize', redraw);
    window.addEventListener('blur', blur);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('lostpointercapture', cancel);
    port.current = remote;
    redraw();
    return () => {
      stop(false);
      port.current = null;
      ro.disconnect();
      el.removeEventListener('touchstart', paperTouch);
      window.removeEventListener('resize', redraw);
      window.removeEventListener('blur', blur);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', cancel);
      el.removeEventListener('lostpointercapture', cancel);
      repaint.current = () => {};
    };
  }, [desk.template, port]);
  useLayoutEffect(() => {
    if (!enabled) discard.current();
    repaint.current();
  }, [page, enabled, low]);
  return (
    <svg
      ref={svg}
      className="ink-paper"
      data-tool={desk.tool}
      viewBox={`0 0 ${W} ${H}`}
      aria-label={`Feuille : ${template.name}`}
      role="group"
    >
      <rect width={W} height={H} fill="#fffef9" />
      {template.regions.map((r, i) => (
        <path
          key={r.name}
          data-region={i}
          d={r.d}
          fill={fills[i] ? paintBox[fills[i]].hex : '#fffef9'}
          role={desk.tool === 'fill' ? 'button' : undefined}
          tabIndex={enabled && desk.tool === 'fill' ? 0 : undefined}
          aria-label={`Remplir : ${r.name}`}
          onKeyDown={(e) => {
            if (enabled && desk.tool === 'fill' && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              if (!e.repeat) edit({ kind: 'fill', region: i, color: desk.color });
            }
          }}
        />
      ))}
      <foreignObject x="0" y="0" width={W} height={H} pointerEvents="none" aria-hidden="true">
        <canvas
          ref={canvas}
          style={{ display: 'block', width: W, height: H, pointerEvents: 'none' }}
        />
      </foreignObject>
      <g
        pointerEvents="none"
        aria-hidden="true"
        fill="none"
        stroke="#403b39"
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {template.regions.map((r, i) => (
          <g key={r.name}>
            <defs>
              <mask
                id={`${prefix}-${i}`}
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width={W}
                height={H}
              >
                <rect width={W} height={H} fill="white" stroke="none" />
                {template.regions.slice(i + 1).map((t) => (
                  <path key={t.name} d={t.d} fill="black" stroke="none" />
                ))}
              </mask>
            </defs>
            <path d={r.d} mask={`url(#${prefix}-${i})`} />
          </g>
        ))}
        {template.lines.map((d) => (
          <path key={d} d={d} strokeWidth="3.5" />
        ))}
      </g>
    </svg>
  );
}
