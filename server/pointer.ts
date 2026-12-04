import type { Server, Socket } from 'socket.io';
import {
  PRESS_LIFETIME_MS,
  type ClientEvents,
  type ServerEvents,
  type Point,
} from '../shared/protocol.ts';
import type { Room } from './sessions.ts';

const bounded = (p: Point, low: number, high: number) =>
  p &&
  Number.isFinite(p.x) &&
  Number.isFinite(p.y) &&
  p.x >= low &&
  p.x <= high &&
  p.y >= low &&
  p.y <= high;
const clampPad = (n: number) => Math.max(0.01, Math.min(0.99, n));
const FORWARD_INTERVAL_MS = 32; // small scheduling margin for a phone producing at 34 ms

/** getRoom authorizes this socket for every input AND trailing delivery. Moves never broadcast a lesson snapshot. */
export function bindPointer(
  io: Server<ClientEvents, ServerEvents>,
  socket: Socket<ClientEvents, ServerEvents>,
  getRoom: () => Room | undefined,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let sent = -Infinity,
    lastPress = -Infinity,
    sequence = 0;
  let aimingAt: string | null = null,
    lastAim = -Infinity;
  const cancel = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  function schedule(r: Room) {
    if (timer) return;
    const screen = r.screen!;
    const deliver = () => {
      timer = undefined;
      if (r !== getRoom() || r.screen !== screen) return;
      sent = performance.now();
      if (aimingAt === screen) io.to(screen).volatile.emit('pointer', r.pointer, 'motion');
      else io.to(screen).volatile.emit('pointer', r.pointer);
    };
    const wait = FORWARD_INTERVAL_MS - (performance.now() - sent);
    if (wait <= 0) deliver();
    else timer = setTimeout(deliver, Math.ceil(wait));
  }
  socket.on('pointer:move', (d) => {
    const r = getRoom();
    if (!r || !bounded(d, -2, 2)) return;
    aimingAt = null;
    r.pointer = { x: clampPad(r.pointer.x + d.x), y: clampPad(r.pointer.y + d.y) };
    schedule(r);
  });
  socket.on('pointer:aim', (p) => {
    const r = getRoom();
    if (!r?.motionReview || !bounded(p, 0, 1)) return;
    aimingAt = r.screen;
    lastAim = performance.now();
    r.pointer = { x: p.x, y: p.y };
    schedule(r);
  });
  socket.on('pointer:tap', () => {
    const r = getRoom();
    if (r?.screen && !aimingAt) io.to(r.screen).emit('tap', r.pointer);
  });
  socket.on('pointer:select', (p, ack) => {
    if (typeof ack !== 'function') return;
    const r = getRoom(),
      now = Date.now(),
      mono = performance.now();
    if (
      !r?.screen ||
      r.screen !== aimingAt ||
      mono - lastAim > 3000 ||
      !bounded(p, 0, 1) ||
      p.connection !== socket.id ||
      !Number.isSafeInteger(p.seq) ||
      p.seq <= sequence ||
      !Number.isFinite(p.at) ||
      p.at < now - PRESS_LIFETIME_MS ||
      p.at > now + 300
    )
      return ack(false);
    sequence = p.seq;
    if (mono - lastPress < 200) return ack(false);
    lastPress = mono;
    cancel();
    r.pointer = { x: p.x, y: p.y }; // A dropped volatile move cannot change the button's intended target.
    io.to(r.screen).emit('tap', r.pointer, p.at + PRESS_LIFETIME_MS);
    ack(true);
  });
  const clear = () => {
    cancel();
    aimingAt = null;
  };
  socket.on('pointer:idle', () => {
    const r = getRoom();
    if (aimingAt && r?.screen === aimingAt) io.to(aimingAt).emit('pointer:idle');
    clear();
  });
  return clear;
}
