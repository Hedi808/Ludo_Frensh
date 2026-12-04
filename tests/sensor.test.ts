import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MotionSensor,
  SILENCE_MS,
  TICK_MS,
  type SensorHost,
  type SensorState,
} from '../src/teacher/motion/sensor.ts';
import type { Reading } from '../src/teacher/motion/mapping.ts';
import type { Point } from '../shared/protocol.ts';

function rig(extra: Partial<SensorHost> = {}) {
  let t = 0,
    angle = 0,
    tick: (() => void) | undefined,
    feed: ((s: Reading) => void) | undefined,
    turn: (() => void) | undefined,
    hide: (() => void) | undefined,
    idles = 0,
    subscriptions = 0;
  const points: Point[] = [],
    states: SensorState[] = [];
  const host: SensorHost = {
    secure: true,
    supported: true,
    angle: () => angle,
    now: () => t,
    hidden: () => false,
    listen(f, r, h) {
      assert.equal(feed, undefined);
      subscriptions++;
      feed = f;
      turn = r;
      hide = h;
      return () => {
        feed = turn = hide = undefined;
      };
    },
    every(f, ms) {
      assert.equal(tick, undefined);
      assert.equal(ms, TICK_MS);
      tick = f;
      return () => {
        tick = undefined;
      };
    },
    ...extra,
  };
  const s = new MotionSensor(
    host,
    (st) => states.push(st),
    (p) => points.push(p),
    () => idles++,
  );
  return {
    s,
    states,
    points,
    feed: (alpha: number | null = 100, beta = 4, gamma = 1) => feed?.({ alpha, beta, gamma }),
    advance: (ms: number) => {
      t += ms;
      tick?.();
    },
    turn: (a: number) => {
      angle = a;
      turn?.();
    },
    hide: () => hide?.(),
    idles: () => idles,
    listening: () => !!feed || !!tick,
    subscriptions: () => subscriptions,
  };
}
test('secure-context and feature gates do not request permission, install listeners or publish aim', async () => {
  for (const e of [{ secure: false }, { supported: false }]) {
    const r = rig({
      ...e,
      permission: () => {
        throw Error('should never prompt');
      },
    });
    await r.s.enable();
    assert.equal(r.s.state, 'secure' in e ? 'insecure' : 'unsupported');
    assert.equal(r.listening(), false);
    assert.deepEqual(r.points, []);
  }
});
test('a grant is requested synchronously, only on enable, and repeated enables cannot duplicate a subscription', async () => {
  let requests = 0,
    grant!: (v: string) => void;
  const r = rig({
    permission: () => {
      requests++;
      return new Promise((done) => (grant = done));
    },
  });
  assert.equal(requests, 0);
  const started = r.s.enable();
  assert.equal(requests, 1);
  assert.equal(r.s.state, 'requesting');
  assert.equal(r.listening(), false);
  await r.s.enable();
  grant('granted');
  await started;
  await r.s.enable();
  assert.equal(requests, 1);
  assert.equal(r.subscriptions(), 1);
  r.feed(null);
  r.s.calibrate();
  assert.equal(r.s.selection(), null);
  r.feed();
  assert.equal(r.s.state, 'calibrate');
  assert.deepEqual(r.points, []);
  r.s.calibrate();
  assert.deepEqual(r.s.selection(), { x: 0.5, y: 0.5 });
  r.s.stop();
  assert.equal(r.listening(), false);
  assert.equal(r.idles(), 1);
});
test('denial, a rejected prompt and a grant resolving after mode exit never activate sensors', async () => {
  for (const permission of [
    async () => 'denied',
    async () => {
      throw Error('NotAllowedError');
    },
  ]) {
    const r = rig({ permission });
    await r.s.enable();
    assert.equal(r.s.state, 'denied');
    assert.equal(r.listening(), false);
  }
  let resolve!: (v: string) => void;
  const r = rig({ permission: () => new Promise((done) => (resolve = done)) });
  const pending = r.s.enable();
  r.s.stop();
  resolve('granted');
  await pending;
  assert.equal(r.s.state, 'off');
  assert.equal(r.listening(), false);
});
test('implicit permission works; high-frequency readings coalesce and steady aim needs only a keepalive', async () => {
  const r = rig();
  await r.s.enable();
  r.feed();
  r.s.calibrate();
  for (let i = 0; i < 30; i++) {
    for (let j = 0; j < 20; j++) r.feed(100 - i);
    r.advance(TICK_MS);
  }
  assert.ok(r.points.length > 20 && r.points.length <= 31);
  assert.ok(r.s.selection()!.x > 0.95);
  r.s.calibrate();
  assert.deepEqual(r.s.selection(), { x: 0.5, y: 0.5 });
  const start = r.points.length;
  for (let i = 0; i < 40; i++) {
    r.feed(71);
    r.advance(TICK_MS);
  }
  assert.equal(r.points.length - start, 1);
  r.s.recalibrate();
  assert.equal(r.s.selection(), null);
  assert.equal(r.idles(), 1);
  r.s.calibrate();
  assert.deepEqual(r.s.selection(), { x: 0.5, y: 0.5 });
});
test('no first reading, null-only events and sensor silence after calibration release timers and disable selection', async () => {
  for (const valid of [false, true]) {
    const r = rig();
    await r.s.enable();
    if (valid) {
      r.feed();
      r.s.calibrate();
    }
    r.advance(2000);
    r.feed(null);
    r.advance(SILENCE_MS - 2000);
    assert.equal(r.s.state, 'silent');
    assert.equal(r.s.selection(), null);
    assert.equal(r.listening(), false);
    await r.s.enable();
    r.feed();
    assert.equal(r.s.state, 'calibrate');
  }
});
test('rotation, face-up aiming correction, page suspension and stop all invalidate the last press point', async () => {
  const r = rig();
  await r.s.enable();
  r.feed(0, 90);
  r.s.calibrate();
  assert.equal(r.s.state, 'level');
  r.feed();
  r.s.calibrate();
  r.turn(90);
  assert.equal(r.s.state, 'waiting');
  assert.equal(r.s.selection(), null);
  r.feed(90, 0, 0);
  r.s.calibrate();
  assert.deepEqual(r.s.selection(), { x: 0.5, y: 0.5 });
  r.hide();
  assert.equal(r.s.state, 'suspended');
  assert.equal(r.listening(), false);
  r.s.stop();
  r.s.stop();
  assert.equal(r.idles(), 2);
  assert.equal(r.s.selection(), null);
});
