import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  AimMapper,
  defaults,
  tuning,
  validReading,
  type Angles,
} from '../src/teacher/motion/mapping.ts';

const pose = (alpha = 123, beta = 0, gamma = 0): Angles => ({ alpha, beta, gamma });
const near = (got: number, expected: number) =>
  assert.ok(Math.abs(got - expected) < 1e-8, `${got} ≠ ${expected}`);
const raw = () => new AimMapper({ ...defaults, smoothingMs: 0, deadZone: 0 });

test('a calibrated arbitrary heading and inclined wrist give the centre, without any north reference', () => {
  const m = raw();
  assert.equal(m.sample(pose(), 0, 0), null);
  for (const alpha of [1, 72, 230, 358]) {
    const rest = pose(alpha, 32, 18);
    assert.ok(m.calibrate(rest, 0, 5));
    const p = m.sample(rest, 0, 30)!;
    near(p.x, 0.5);
    near(p.y, 0.5);
    near(m.sample(pose(alpha, 41, 18), 0, 65)!.y, 0.25);
    assert.ok(m.sample(pose(alpha - 1, 32, 18), 0, 90)!.x > 0.5);
  }
});
test('both sides of 0/360 give continuous horizontal aim; up, down and wrist roll have separate effects', () => {
  const m = raw();
  m.calibrate(pose(359), 0, 0);
  near(m.sample(pose(1), 0, 30)!.x, 0.5 - 2 / 52);
  m.calibrate(pose(1), 0, 32);
  near(m.sample(pose(359), 0, 60)!.x, 0.5 + 2 / 52);
  near(m.sample(pose(1, 9), 0, 90)!.y, 0.25);
  near(m.sample(pose(1, -9), 0, 120)!.y, 0.75);
  const roll = m.sample(pose(1, 0, 60), 0, 150)!;
  near(roll.x, 0.5);
  near(roll.y, 0.5);
});
test('sensitivity, continuous dead zone, axis inversion and edge clamping are resolution-independent', () => {
  const m = raw();
  m.calibrate(pose(), 0, 0);
  m.settings = tuning({ ...m.settings, sensitivity: 2, deadZone: 2 });
  near(m.sample(pose(124, 1), 0, 30)!.x, 0.5);
  near(m.sample(pose(124, 1), 0, 30)!.y, 0.5);
  const p = m.sample(pose(116, 6), 0, 60)!;
  near(p.x, 0.5 + 10 / 52);
  near(p.y, 0.5 - 8 / 36);
  m.settings = { ...m.settings, invertX: true, invertY: true };
  const flipped = m.sample(pose(116, 6), 0, 90)!;
  near(flipped.x, 1 - p.x);
  near(flipped.y, 1 - p.y);
  assert.deepEqual(m.sample(pose(75, 50), 0, 120), { x: 0, y: 1 });
  assert.deepEqual(m.sample(pose(173, -59), 0, 160), { x: 1, y: 0 });
});
test('exponential smoothing uses elapsed time and recenter clears its old tail immediately', () => {
  const a = new AimMapper(),
    b = new AimMapper();
  a.calibrate(pose(), 0, 0);
  b.calibrate(pose(), 0, 0);
  const target = pose(103, -14);
  const first = a.sample(target, 0, 10)!;
  assert.ok(first.x > 0.5 && first.x < 0.6 && first.y > 0.5);
  const stepped = a.sample(target, 0, 40)!;
  const single = b.sample(target, 0, 40)!;
  near(stepped.x, single.x);
  near(stepped.y, single.y);
  assert.ok(a.calibrate(target, 0, 50));
  assert.deepEqual(a.sample(target, 0, 80), { x: 0.5, y: 0.5 });
  a.clear();
  assert.equal(a.sample(target, 0, 90), null);
});
test('the display top edge tracks landscape in either direction; rotation needs a new neutral pose', () => {
  const m = raw();
  m.calibrate(pose(0), 0, 0);
  assert.equal(m.sample(pose(90), 90, 40), null);
  for (const [screen, base] of [
    [90, 90],
    [270, 270],
  ]) {
    m.calibrate(pose(base), screen, 0);
    const p = m.sample(pose(base - 13, 0, screen === 90 ? -9 : 9), screen, 30)!;
    near(p.x, 0.75);
    near(p.y, 0.25);
  }
  assert.equal(m.calibrate(pose(100, 90), 0, 80), false);
});
test('missing/nonfinite readings and invalid stored tuning cannot become a cursor location', () => {
  for (const r of [
    { ...pose(), alpha: null },
    { ...pose(), beta: NaN },
    { ...pose(), gamma: Infinity },
    pose(700),
    pose(12, 181),
    pose(12, 23, -91),
  ])
    assert.equal(validReading(r), false);
  assert.deepEqual(tuning({ sensitivity: NaN, smoothingMs: -5, deadZone: Infinity }), defaults);
});
