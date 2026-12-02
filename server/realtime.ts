import { Server } from 'socket.io';
import type { Server as HttpServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { applyCommand, isCommand } from '../shared/lesson.ts';
import { beatFor } from '../shared/cueSheet.ts';
import type { ClientEvents, Role, ServerEvents } from '../shared/protocol.ts';
import { createRoom, detach, newTeacherToken, sweepRooms, viewOf } from './sessions.ts';
import type { Room } from './sessions.ts';

export function phoneOrigin(origin: string) {
  if (process.env.PUBLIC_ORIGIN) return new URL(process.env.PUBLIC_ORIGIN).origin;
  const url = new URL(origin);
  if (['127.0.0.1', 'localhost', '[::1]', '0.0.0.0'].includes(url.hostname)) {
    const candidates = Object.entries(networkInterfaces()).flatMap(([name, v]) =>
      (v || [])
        .filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'))
        .map((a) => ({ name, ip: a.address })),
    );
    const lan =
      candidates.find((a) => /wi-?fi|wlan|en0/i.test(a.name)) ??
      candidates.find((a) => !/docker|virtual|vethernet|vpn/i.test(a.name));
    if (lan) url.hostname = lan.ip;
  }
  return url.origin;
}

export function attachRealtime(http: HttpServer) {
  const rooms = new Map<string, Room>();
  const attempts = new Map<string, { count: number; until: number }>();
  const io = new Server<ClientEvents, ServerEvents>(http, {
    maxHttpBufferSize: 12_000,
    serveClient: false,
  });
  const send = (r: Room) => io.to(r.code).emit('view', viewOf(r));
  const sweep = setInterval(() => {
    sweepRooms(rooms);
    for (const [key, v] of attempts) if (v.until < Date.now()) attempts.delete(key);
  }, 60_000);
  sweep.unref();
  http.on('close', () => clearInterval(sweep));

  io.on('connection', (socket) => {
    let room: Room | undefined;
    let role: Role | undefined;
    const bound = () => !!room && !!role && room[role] === socket.id;
    socket.on('room:join', (request, ack) => {
      if (typeof ack !== 'function') return;
      const fail = (message: string) => ack({ ok: false, message });
      if (!request || typeof request !== 'object') return fail('Demande de connexion invalide.');
      if (bound() && room && role) {
        if (request.role !== role || (request.code && request.code !== room.code))
          return fail('Cette connexion est déjà utilisée.');
        // A delayed acknowledgement may make a phone repeat its own join.
        return ack({
          ok: true,
          ticket: {
            code: room.code,
            token: role === 'screen' ? room.screenToken : room.teacherToken!,
          },
          view: viewOf(room),
        });
      }
      const { code, token } = request;
      if (request.role === 'screen') {
        const previous = typeof code === 'string' ? rooms.get(code) : undefined;
        if (previous && previous.screenToken === token) room = previous;
        else {
          let origin: string;
          try {
            origin = phoneOrigin(
              socket.handshake.headers.origin || `http://${socket.handshake.headers.host}`,
            );
          } catch {
            return fail('Adresse de classe invalide. Vérifiez PUBLIC_ORIGIN.');
          }
          room = createRoom(rooms, origin);
        }
        role = 'screen';
      } else if (request.role === 'teacher') {
        const ip = socket.handshake.address;
        let meter = attempts.get(ip);
        if (!meter || meter.until < Date.now()) {
          meter = { count: 0, until: Date.now() + 30_000 };
          attempts.set(ip, meter);
        }
        if (meter.count >= 12) return fail('Trop d’essais. Réessayez dans 30 secondes.');
        const target = typeof code === 'string' ? rooms.get(code) : undefined;
        if (!target) {
          meter.count++;
          return fail('Code introuvable. Vérifiez les 6 chiffres sur l’écran de classe.');
        }
        if (target.teacher && target.teacherToken !== token) {
          meter.count++;
          return fail(
            'Un téléphone est déjà connecté. Déconnectez-le avant de changer de téléphone.',
          );
        }
        if (!target.screen && target.teacherToken !== token)
          return fail('L’écran de classe est déconnecté. Rouvrez-le, puis réessayez.');
        room = target;
        role = 'teacher';
        if (!room.teacherToken || room.teacherToken !== token)
          room.teacherToken = newTeacherToken();
      } else return fail('Type de connexion inconnu.');
      const previousId = room[role];
      if (previousId && previousId !== socket.id) {
        io.to(previousId).emit('replaced');
        io.sockets.sockets.get(previousId)?.disconnect(true);
      }
      room[role] = socket.id;
      socket.join(room.code);
      ack({
        ok: true,
        ticket: {
          code: room.code,
          token: role === 'screen' ? room.screenToken : room.teacherToken!,
        },
        view: viewOf(room),
      });
      send(room);
    });
    socket.on('command', (command) => {
      if (!bound() || !room || !isCommand(command)) return;
      if (role === 'teacher' && !room.screen) return;
      const now = Date.now(),
        before = room.lesson;
      const result = applyCommand(before, command, now);
      if (result.state !== room.lesson) {
        room.lesson = result.state;
        send(room);
      }
      const name = beatFor(before, command, result.state);
      if (name) io.to(room.code).emit('cue', { kind: 'beat', beat: { name, at: now } });
      for (const cue of result.cues) io.to(room.code).emit('cue', cue);
    });
    socket.on('pointer:move', (delta) => {
      if (
        !bound() ||
        !room ||
        role !== 'teacher' ||
        !room.screen ||
        !delta ||
        !Number.isFinite(delta.x) ||
        !Number.isFinite(delta.y)
      )
        return;
      const clamp = (a: number) => Math.min(0.99, Math.max(0.01, a));
      room.pointer = { x: clamp(room.pointer.x + delta.x), y: clamp(room.pointer.y + delta.y) };
      io.to(room.screen).volatile.emit('pointer', room.pointer);
    });
    socket.on('pointer:tap', () => {
      if (bound() && room?.screen && role === 'teacher')
        io.to(room.screen).emit('tap', room.pointer);
    });
    socket.on('audio:ready', (ready) => {
      if (
        !bound() ||
        !room ||
        role !== 'screen' ||
        typeof ready !== 'boolean' ||
        ready === room.audioReady
      )
        return;
      room.audioReady = ready;
      send(room);
    });
    socket.on('audio:speaking', (playing) => {
      if (
        !bound() ||
        !room ||
        role !== 'screen' ||
        typeof playing !== 'boolean' ||
        playing === room.speaking
      )
        return;
      room.speaking = playing;
      send(room);
    });
    socket.on('room:leave', () => {
      if (!bound() || !room || !role) return;
      if (role === 'teacher') room.teacherToken = null;
      socket.leave(room.code);
      detach(room, role, socket.id);
      send(room);
      room = undefined;
      role = undefined;
    });
    socket.on('disconnect', () => {
      if (room && role) {
        detach(room, role, socket.id);
        send(room);
      }
    });
  });
  return io;
}
