import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { io, type Socket } from 'socket.io-client';
import { attachRealtime } from '../server/realtime.ts';
import type { Join, ClientEvents, ServerEvents } from '../shared/protocol.ts';
test(
  'ordinary rooms reject deferred motion and outsider subject commands; rejoin restores the current book turn',
  { timeout: 6000 },
  async (t) => {
    const h = createServer(),
      srv = attachRealtime(h);
    await new Promise<void>((ok) => h.listen(0, '127.0.0.1', ok));
    const url = `http://127.0.0.1:${(h.address() as AddressInfo).port}`,
      peers: Socket<ServerEvents, ClientEvents>[] = [];
    const peer = () => {
      const p: Socket<ServerEvents, ClientEvents> = io(url, {
        transports: ['websocket'],
        forceNew: true,
        reconnection: false,
      });
      peers.push(p);
      return p;
    };
    t.after(async () => {
      for (const p of peers) p.close();
      await srv.close();
    });
    const join = async (p: (typeof peers)[number], req: Join) => {
      const r = await p.timeout(2000).emitWithAck('room:join', req);
      assert.ok(r.ok);
      return r;
    };
    const screen = peer(),
      r = await join(screen, { role: 'screen' });
    assert.equal(r.view.lesson.subject, 'accueil');
    assert.equal(r.view.motionReview, false);
    const phone = peer(),
      teacher = await join(phone, { role: 'teacher', code: r.ticket.code }),
      other = peer();
    const denied = await other
      .timeout(2000)
      .emitWithAck('room:join', { role: 'teacher', code: r.ticket.code });
    assert.equal(denied.ok, false);
    other.emit('command', { type: 'openSubject', subject: 'animaux' });
    await other.timeout(2000).emitWithAck('room:join', { role: 'teacher', code: r.ticket.code });
    phone.emit('pointer:aim', { x: 0, y: 1 });
    const no = await phone
      .timeout(2000)
      .emitWithAck('pointer:select', {
        x: 0.1,
        y: 0.1,
        at: Date.now(),
        connection: phone.id!,
        seq: 1,
      });
    assert.equal(no, false);
    const snapshot = () => join(phone, { role: 'teacher', ...teacher.ticket });
    assert.equal((await snapshot()).view.lesson.subject, 'accueil');
    assert.deepEqual((await snapshot()).view.pointer, { x: 0.5, y: 0.5 });
    phone.emit('command', { type: 'openSubject', subject: 'jours' });
    phone.emit('command', { type: 'bookMode', mode: 'order' });
    const state = (await snapshot()).view.lesson;
    phone.emit('command', { type: 'bookPick', subject: 'jours', item: 0, turn: state.book.turn });
    const accepted = (await snapshot()).view.lesson;
    assert.equal(accepted.book.ordered, 1);
    const detached = new Promise<void>((ok) => {
      screen.on('view', (v) => {
        if (!v.teacherOnline) ok();
      });
    });
    phone.close();
    await detached;
    const resumed = await join(peer(), { role: 'teacher', ...teacher.ticket });
    assert.deepEqual(resumed.view.lesson.book, accepted.book);
    assert.equal(resumed.view.lesson.subject, 'jours');
  },
);
