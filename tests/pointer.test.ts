import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
import type { AddressInfo } from 'node:net';
import { io, type Socket } from 'socket.io-client';
import { attachRealtime } from '../server/realtime.ts';
import type { ClientEvents, ServerEvents, Join, Point, PointerPress } from '../shared/protocol.ts';

type Peer = Socket<ServerEvents, ClientEvents>;
async function room(t: TestContext) {
  const http = createServer(),
    server = attachRealtime(http,true),
    peers: Peer[] = [];
  await new Promise<void>((done) => http.listen(0, '127.0.0.1', done));
  t.after(async () => {
    for (const p of peers) p.close();
    await server.close();
  });
  const peer = async () => {
    const p: Peer = io(`http://127.0.0.1:${(http.address() as AddressInfo).port}`, {
      forceNew: true,
      transports: ['websocket'],
      reconnection: false,
    });
    peers.push(p);
    await new Promise<void>((ok, fail) => p.once('connect', ok).once('connect_error', fail));
    return p;
  };
  const join = (p: Peer, j: Join) => p.timeout(2000).emitWithAck('room:join', j);
  const screen = await peer(),
    screenJoin = await join(screen, { role: 'screen' });
  assert.ok(screenJoin.ok);
  const phone = await peer(),
    claim = await join(phone, { role: 'teacher', code: screenJoin.ticket.code });
  assert.ok(claim.ok);
  const press = (p: Peer, extras: Partial<PointerPress> = {}) =>
    p
      .timeout(2000)
      .emitWithAck('pointer:select', {
        connection: p.id!,
        seq: 1,
        at: Date.now(),
        x: 0.4,
        y: 0.7,
        ...extras,
      });
  const snapshot = async () => {
    const reply = await join(phone, { role: 'teacher', ...claim.ticket });
    assert.ok(reply.ok);
    return reply.view;
  };
  return {
    screen,
    phone,
    peer,
    join,
    press,
    snapshot,
    teacherTicket: claim.ticket,
    screenTicket: screenJoin.ticket,
  };
}
test(
  'only the bound teacher can aim: reject invalid ranges, nonfinite data, unpaired sockets and the screen itself',
  { timeout: 8000 },
  async (t) => {
    const { screen, phone, peer, join, press, snapshot, teacherTicket } = await room(t);
    const other = await peer();
    assert.equal((await join(other, { role: 'teacher', code: teacherTicket.code })).ok, false);
    for (const p of [other, screen]) {
      p.emit('pointer:aim', { x: 0, y: 1 });
      assert.equal(await press(p), false);
    }
    for (const p of [
      null,
      { x: 0.5, y: 1.01 },
      { x: -0.1, y: 0.4 },
      { x: Infinity, y: 0.3 },
      { x: '0.1', y: 0.1 },
    ])
      phone.emit('pointer:aim', p as Point);
    assert.deepEqual((await snapshot()).pointer, { x: 0.5, y: 0.5 });
    phone.emit('pointer:aim', { x: 1, y: 0 });
    assert.deepEqual((await snapshot()).pointer, { x: 1, y: 0 });
    for (const extras of [
      { x: 1.01 },
      { y: -0.01 },
      { x: NaN },
      { seq: 0.1 },
      { seq: 0 },
      { at: Date.now() - 3000 },
      { at: Date.now() + 4000 },
      { connection: 'retired' },
    ])
      assert.equal(await press(phone, extras), false);
  },
);
test(
  'a burst coalesces to bounded movement, delivers the trailing position and preserves relative pad distance',
  { timeout: 8000 },
  async (t) => {
    const { screen, phone, snapshot } = await room(t);
    const received: Point[] = [];
    let snapshots = 0;
    screen.on('pointer', (p) => received.push(p));
    phone.on('view', () => snapshots++);
    await snapshot();
    const initial = snapshots,
      start = performance.now();
    for (let j = 0; j < 6; j++) {
      for (let i = 0; i < 80; i++) phone.emit('pointer:aim', { x: i / 79, y: j / 5 });
      await delay(12);
    }
    await delay(85);
    assert.deepEqual(received.at(-1), { x: 1, y: 1 });
    assert.ok(
      received.length >= 2 && received.length <= Math.ceil((performance.now() - start) / 32) + 1,
    );
    phone.emit('pointer:aim', { x: 0.5, y: 0.5 });
    for (let i = 0; i < 20; i++) phone.emit('pointer:move', { x: 0.005, y: 0 });
    const end = await snapshot();
    assert.ok(Math.abs(end.pointer.x - 0.6) < 1e-8);
    assert.equal(end.lesson.step, 0);
    assert.equal(snapshots, initial);
  },
);
test(
  'an explicit press carries its own point, is acknowledged only once, and rests before returning to the pad',
  { timeout: 8000 },
  async (t) => {
    const { screen, phone, press, snapshot } = await room(t);
    const taps: Point[] = [];
    screen.on('tap', (p) => taps.push(p));
    phone.emit('pointer:aim', { x: 0.1, y: 0.2 });
    phone.emit('pointer:tap');
    assert.equal(await press(phone), true);
    assert.equal(await press(phone), false);
    assert.equal(await press(phone, { seq: 2 }), false);
    await delay(220);
    assert.equal(await press(phone, { seq: 2 }), false);
    assert.deepEqual(taps, [{ x: 0.4, y: 0.7 }]);
    assert.equal((await snapshot()).lesson.stroke, null);
    const hidden = new Promise<Point | undefined>((done) => screen.once('pointer:idle', done));
    phone.emit('pointer:idle');
    assert.equal(await hidden,undefined); // switching modes keeps the pad's last position
    assert.equal(await press(phone, { seq: 3 }), false);
    const padTap = new Promise<Point>((done) => screen.once('tap', done));
    phone.emit('pointer:move', { x: 0.1, y: 0 });
    phone.emit('pointer:tap');
    assert.deepEqual(await padTap, { x: 0.5, y: 0.7 });
  },
);
test(
  'a recovered teacher and screen cannot replay a press from either previous transport',
  { timeout: 8000 },
  async (t) => {
    const { screen, phone, press, peer, join, snapshot, screenTicket, teacherTicket } =
      await room(t);
    const old = phone.id!;
    phone.emit('pointer:aim', { x: 0.1, y: 0.3 });
    await snapshot();
    const offline = new Promise<void>((done) =>
      phone.once('view', (v) => {
        assert.equal(v.screenOnline, false);
        done();
      }),
    );
    screen.close();
    await offline;
    assert.equal(await press(phone), false);
    const nextScreen = await peer();
    assert.ok((await join(nextScreen, { role: 'screen', ...screenTicket })).ok);
    assert.equal(await press(phone), false);
    const reset = new Promise<Point|undefined>(done=>nextScreen.once('pointer:idle',done));
    phone.close();
    assert.deepEqual(await reset,{x:.5,y:.5}); // both peers start the next drag from the same origin
    const next = await peer();
    const restored = await join(next, { role: 'teacher', ...teacherTicket });
    assert.ok(restored.ok);
    assert.deepEqual(restored.view.pointer, { x: 0.5, y: 0.5 });
    next.emit('pointer:aim', { x: 0.5, y: 0.5 });
    assert.equal(await press(next, { connection: old }), false);
    assert.equal(await press(next), true);
  },
);
