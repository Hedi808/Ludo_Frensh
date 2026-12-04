import { Server } from 'socket.io';
import type { Server as HttpServer } from 'node:http';
import type { Server as HttpsServer } from 'node:https';
import { networkInterfaces } from 'node:os';
import { applyCommand, isCommand } from '../shared/lesson.ts';
import { beatFor } from '../shared/cueSheet.ts';
import type { ClientEvents, Role, ServerEvents } from '../shared/protocol.ts';
import { createRoom, detach, newTeacherToken, sweepRooms, viewOf } from './sessions.ts';
import type { Room } from './sessions.ts';
import { bindPointer } from './pointer.ts';
import { blankPaper, editPaper, fillsOf, validEdit } from '../shared/paper.ts';
import { isTemplate, templates, type TemplateId } from '../shared/templates.ts';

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

export function attachRealtime(http: HttpServer | HttpsServer, motionReview = false) {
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
              socket.handshake.headers.origin ||
                `${socket.handshake.secure ? 'https' : 'http'}://${socket.handshake.headers.host}`,
            );
          } catch {
            return fail('Adresse de classe invalide. Vérifiez PUBLIC_ORIGIN.');
          }
          room = createRoom(rooms, origin, motionReview);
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
    socket.on('command', (command, ack) => {
      if (!bound() || !room || !isCommand(command) || (role === 'teacher' && !room.screen)) {
        if (typeof ack === 'function') ack(false);
        return;
      }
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
      if (typeof ack === 'function') ack(before !== result.state || result.cues.length > 0);
    });
    const restPointer = bindPointer(io, socket, () =>
      bound() && role === 'teacher' && room?.screen ? room : undefined,
    );
    // The paired pad already drives the projector's paper input. Only that
    // bound screen owns ink; neither pointer motion nor mixer updates ship pages.
    const paperRoom = (id: TemplateId) =>
      bound() &&
      role === 'screen' &&
      room?.lesson.subject === 'couleurs' &&
      room.lesson.colorPage === 'cahier' &&
      isTemplate(id) &&
      room.lesson.desk.template === id
        ? room
        : null;
    socket.on('paper:read', (id, ack) => {
      if (typeof ack !== 'function') return;
      const r = paperRoom(id);
      ack(r ? (r.papers[id] ?? blankPaper()) : null);
    });
    socket.on('paper:edit', (msg, ack) => {
      if (typeof ack !== 'function') return;
      const r = msg && paperRoom(msg.id);
      if (!r || !validEdit(msg.edit, msg.id)) return ack(null);
      const before = r.papers[msg.id] ?? blankPaper();
      if (before.rev !== msg.rev) return ack(null);
      const next = editPaper(before, msg.id, msg.edit);
      r.papers[msg.id] = next;
      ack(next.rev);
      if (
        next !== before &&
        msg.edit.kind === 'fill' &&
        Object.keys(fillsOf(next)).length === templates[msg.id].regions.length &&
        Object.keys(fillsOf(before)).length < templates[msg.id].regions.length &&
        !r.lesson.paused
      ) {
        io.to(r.code).emit('cue', { kind: 'beat', beat: { name: 'effort', at: Date.now() } });
        io.to(r.code).emit('cue', { kind: 'celebrate' });
      }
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
    const retire = () => {
      restPointer();
      if (!bound() || !room || !role) return;
      detach(room, role, socket.id);
      // Presence snapshots can be batched by React on a very fast rejoin.
      // Synchronize the relative pad's origin explicitly, even in that case.
      if (role === 'teacher' && room.screen) io.to(room.screen).emit('pointer:idle', room.pointer);
      send(room);
    };
    socket.on('room:leave', () => {
      if (!bound() || !room || !role) return;
      if (role === 'teacher') room.teacherToken = null;
      socket.leave(room.code);
      retire();
      room = undefined;
      role = undefined;
    });
    socket.on('disconnect', retire);
  });
  return io;
}
