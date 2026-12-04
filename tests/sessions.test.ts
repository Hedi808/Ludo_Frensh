import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { io as client, type Socket } from 'socket.io-client';
import { attachRealtime } from '../server/realtime.ts';
import { createRoom, IDLE_TTL, sweepRooms, viewOf, type Room } from '../server/sessions.ts';
import type { ClientEvents, ServerEvents, Join, Reply, RoomView } from '../shared/protocol.ts';

test('only unoccupied idle sessions expire; public snapshots omit resume secrets', () => {
  const rooms = new Map<string, Room>();
  const r = createRoom(rooms, 'http://localhost:5173');
  assert.match(r.code, /^\d{6}$/);
  assert.ok(!JSON.stringify(viewOf(r)).includes(r.screenToken));
  r.screen = 'classroom';
  sweepRooms(rooms, r.idleSince + IDLE_TTL + 1);
  assert.ok(rooms.has(r.code));
  r.screen = null;
  sweepRooms(rooms, r.idleSince + IDLE_TTL + 1);
  assert.equal(rooms.size, 0);
});

test(
  'live server pairs independent sockets, rejects a second active remote, and rehydrates after transport loss',
  { timeout: 15000 },
  async (t) => {
    const http = createServer();
    const server = attachRealtime(http);
    await new Promise<void>((done) => http.listen(0, '127.0.0.1', done));
    const origin = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
    type Peer = Socket<ServerEvents, ClientEvents>;
    const peers: Peer[] = [];
    t.after(async () => {
      for (const peer of peers) peer.close();
      await server.close();
    });
    const peer = async () => {
      const s: Peer = client(origin, {
        forceNew: true,
        transports: ['websocket'],
        reconnection: false,
      });
      peers.push(s);
      await new Promise<void>((ok, fail) => s.once('connect', ok).once('connect_error', fail));
      return s;
    };
    const join = (s: Peer, input: Join) =>
      new Promise<Reply>((done) => s.emit('room:join', input, done));
    const wait = (s: Peer, predicate: (v: RoomView) => boolean) =>
      new Promise<RoomView>((done) => {
        const fn = (v: RoomView) => {
          if (predicate(v)) {
            s.off('view', fn);
            done(v);
          }
        };
        s.on('view', fn);
      });
    const display = await peer();
    const screen = await join(display, { role: 'screen' });
    assert.ok(screen.ok);
    const remote = await peer();
    const attached = await join(remote, { role: 'teacher', code: screen.ticket.code });
    assert.ok(attached.ok);
    const opened=wait(display,v=>v.lesson.subject==='couleurs');
    remote.emit('command',{type:'openSubject',subject:'couleurs'});await opened;
    remote.emit('command',{type:'colorPage',page:'chevalet'});
    // A controller command can request speech; only the screen can report that
    // a source actually started. A same-socket join ack is an ordered barrier.
    remote.emit('audio:speaking', true);
    const stillQuiet = await join(remote, { role: 'teacher', ...attached.ticket });
    assert.ok(stillQuiet.ok);
    assert.equal(stillQuiet.view.speaking, false);
    const other = await peer();
    assert.equal((await join(other, { role: 'teacher', code: screen.ticket.code })).ok, false);
    // An unbound socket (including a failed join) cannot change the room.
    other.emit('command', { type: 'jump', step: 8 });
    const probe = await join(display, { role: 'screen', ...screen.ticket });
    assert.ok(probe.ok);
    assert.equal(probe.view.lesson.step, 0);
    const second = await peer();
    const own = await join(second, { role: 'screen' });
    assert.ok(own.ok);
    const isolated = wait(second, (v) => v.lesson.step === 3);
    second.emit('command',{type:'openSubject',subject:'couleurs'});
    second.emit('command',{type:'colorPage',page:'chevalet'});
    second.emit('command', { type: 'jump', step: 3 });
    await isolated;
    const firstState = await join(display, { role: 'screen', ...screen.ticket });
    assert.ok(firstState.ok);
    assert.equal(firstState.view.lesson.step, 0);
    const advanced = wait(display, (v) => v.lesson.step === 1);
    remote.emit('command', { type: 'next' });
    await advanced;
    const detached = wait(display, (v) => !v.teacherOnline);
    remote.close();
    await detached;
    const resumed = await peer();
    const rejoin = await join(resumed, { role: 'teacher', ...attached.ticket });
    assert.ok(rejoin.ok);
    assert.equal(rejoin.view.lesson.step, 1);
    assert.equal(rejoin.ticket.token, attached.ticket.token);
    const playing = wait(resumed, (v) => v.speaking);
    display.emit('audio:speaking', true);
    await playing;
    const hidden = wait(resumed, (v) => !v.screenOnline);
    display.close();
    assert.equal((await hidden).speaking, false);
    const screen2 = await peer();
    const restored = await join(screen2, { role: 'screen', ...screen.ticket });
    assert.ok(restored.ok);
    assert.equal(restored.view.lesson.step, 1);
    assert.equal(restored.view.teacherOnline, true);
  },
);
