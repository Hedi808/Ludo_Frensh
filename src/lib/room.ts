import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type {
  ClientEvents,
  Join,
  Role,
  RoomView,
  ServerEvents,
  Ticket,
} from '../../shared/protocol';
import type { Command } from '../../shared/lesson';
import { anchorClock } from './studioClock';

export const socket: Socket<ServerEvents, ClientEvents> = io({
  autoConnect: false,
  reconnectionDelay: 400,
  reconnectionDelayMax: 3000,
});
if (import.meta.hot)
  import.meta.hot.dispose(() => {
    socket.disconnect();
  });
type Status = 'connecting' | 'ready' | 'idle' | 'offline' | 'error';
function stored(role: Role): Ticket | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(`lf:${role}:v1`) || 'null');
    return v && /^\d{6}$/.test(v.code) && typeof v.token === 'string' ? v : null;
  } catch {
    return null;
  }
}
function remember(role: Role, value: Ticket | null) {
  try {
    if (value) sessionStorage.setItem(`lf:${role}:v1`, JSON.stringify(value));
    else sessionStorage.removeItem(`lf:${role}:v1`);
  } catch {
    /* Live pairing still works with storage disabled. */
  }
}

export function useRoom(role: Role) {
  const [view, setView] = useState<RoomView | null>(null);
  const [status, setStatus] = useState<Status>('connecting');
  const [error, setError] = useState('');
  const [seed] = useState(() => {
    const saved = stored(role);
    return { saved, code: new URLSearchParams(location.search).get('code') || saved?.code || '' };
  });
  const ticket = useRef(seed.saved);
  const desired = useRef(seed.code);
  const joined = useRef(false);
  const attempt = useRef(0);
  const open = useCallback(() => {
    if (role === 'teacher' && !desired.current) {
      setStatus('idle');
      return;
    }
    const n = ++attempt.current;
    const request: Join = {
      role,
      code: desired.current,
      token: ticket.current?.code === desired.current ? ticket.current.token : undefined,
    };
    setStatus('connecting');
    setError('');
    socket.timeout(6000).emit('room:join', request, (err, reply) => {
      if (n !== attempt.current || !socket.connected) return;
      if (err || !reply) {
        setStatus('error');
        setError('La classe ne répond pas. Réessayez.');
        return;
      }
      if (!reply.ok) {
        setView(null);
        setStatus('error');
        setError(reply.message);
        return;
      }
      joined.current = true;
      ticket.current = reply.ticket;
      desired.current = reply.ticket.code;
      remember(role, reply.ticket);
      anchorClock(reply.view.serverTime);
      setView(reply.view);
      setStatus('ready');
    });
  }, [role]);
  useEffect(() => {
    const offline = () => {
      joined.current = false;
      attempt.current++;
      setStatus('offline');
    };
    const state = (v: RoomView) => {
      if (joined.current) {
        anchorClock(v.serverTime);
        setView(v);
      }
    };
    const replaced = () => {
      joined.current = false;
      setView(null);
      setError('Cette connexion a été reprise dans un autre onglet.');
    };
    const hide = () => {
      socket.disconnect();
    };
    const show = (e: PageTransitionEvent) => {
      if (e.persisted) socket.connect();
    };
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', show);
    socket
      .on('connect', open)
      .on('disconnect', offline)
      .on('connect_error', offline)
      .on('view', state)
      .on('replaced', replaced);
    socket.connect();
    return () => {
      attempt.current++;
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', show);
      socket
        .off('connect', open)
        .off('disconnect', offline)
        .off('connect_error', offline)
        .off('view', state)
        .off('replaced', replaced);
      socket.disconnect();
    };
  }, [open]);
  const join = useCallback(
    (code: string) => {
      desired.current = code;
      setError('');
      setStatus('connecting');
      if (socket.connected) open();
      else socket.connect();
    },
    [open],
  );
  const leave = useCallback(() => {
    attempt.current++;
    if (socket.connected) socket.emit('room:leave');
    joined.current = false;
    desired.current = '';
    ticket.current = null;
    remember(role, null);
    setView(null);
    setError('');
    setStatus('idle');
    history.replaceState(null, '', '/teacher');
  }, [role]);
  const send = useCallback((command: Command, ack?: (accepted: boolean) => void) => {
    if (!socket.connected || !joined.current) {
      ack?.(false);
      return;
    }
    if (ack) socket.emit('command', command, ack);
    else socket.emit('command', command);
  }, []);
  return { view, status, error, join, leave, send, ready: status === 'ready' };
}
export type Connection = ReturnType<typeof useRoom>;
