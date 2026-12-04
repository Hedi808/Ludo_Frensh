import type { Point } from '../../../shared/protocol';

export type Angles = { alpha: number; beta: number; gamma: number };
export type Reading = { [K in keyof Angles]: number | null };
export type Tuning = {
  sensitivity: number;
  deadZone: number;
  smoothingMs: number;
  invertX: boolean;
  invertY: boolean;
};
export const defaults: Readonly<Tuning> = {
  sensitivity: 1,
  deadZone: 0.8,
  smoothingMs: 48,
  invertX: false,
  invertY: false,
};
const rad = Math.PI / 180;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const inRange = (n: unknown, lo: number, hi: number): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi;
export function validReading(r: Reading): r is Angles {
  return !!r && inRange(r.alpha, 0, 360) && inRange(r.beta, -180, 180) && inRange(r.gamma, -90, 90);
}
export function tuning(value: Partial<Tuning> | null): Tuning {
  return {
    sensitivity: inRange(value?.sensitivity, 0.5, 2) ? value.sensitivity : defaults.sensitivity,
    deadZone: inRange(value?.deadZone, 0, 4) ? value.deadZone : defaults.deadZone,
    smoothingMs: inRange(value?.smoothingMs, 0, 150) ? value.smoothingMs : defaults.smoothingMs,
    invertX: value?.invertX === true,
    invertY: value?.invertY === true,
  };
}

// W3C intrinsic Z-X'-Y'' rotation applied to the *top edge of the display*.
// In portrait that edge points along device +Y; at screen angle 90 it is +X.
// Use a direction, not subtracted Euler components: 359° and 0° are neighbours.
export function direction(r: Angles, screenAngle: number) {
  const a = r.alpha * rad,
    b = r.beta * rad,
    g = r.gamma * rad,
    s = screenAngle * rad;
  const x = Math.cos(g) * Math.sin(s),
    z = -Math.sin(g) * Math.sin(s);
  const y = Math.cos(b) * Math.cos(s) - Math.sin(b) * z;
  return {
    x: Math.cos(a) * x - Math.sin(a) * y,
    y: Math.sin(a) * x + Math.cos(a) * y,
    z: Math.sin(b) * Math.cos(s) + Math.cos(b) * z,
  };
}
type Ray = ReturnType<typeof direction>;
const dot = (a: Ray, b: Ray) => a.x * b.x + a.y * b.y + a.z * b.z;
export const center = (): Point => ({ x: 0.5, y: 0.5 });

export class AimMapper {
  private basis: { forward: Ray; right: Ray; up: Ray; screen: number } | null = null;
  private p = center();
  private last = 0;
  constructor(public settings: Tuning = { ...defaults }) {}
  clear() {
    this.basis = null;
    this.p = center();
  }
  calibrate(r: Angles, screen: number, now: number): boolean {
    this.clear();
    if (!validReading(r) || !Number.isFinite(screen)) return false;
    const f = direction(r, screen),
      h = Math.hypot(f.x, f.y);
    if (h < 0.2) return false; // Point at the wall, not the floor or ceiling.
    this.basis = {
      forward: f,
      screen,
      right: { x: f.y / h, y: -f.x / h, z: 0 },
      up: { x: (-f.x * f.z) / h, y: (-f.y * f.z) / h, z: h },
    };
    this.last = now;
    return true;
  }
  sample(r: Angles, screen: number, now: number): Point | null {
    const b = this.basis;
    if (!b || !validReading(r) || screen !== b.screen) return null;
    const ray = direction(r, screen),
      x = dot(ray, b.right),
      y = dot(ray, b.up),
      z = dot(ray, b.forward);
    const { deadZone, sensitivity, smoothingMs, invertX, invertY } = this.settings;
    const axis = (degrees: number, halfRange: number, sign: number) =>
      clamp(
        0.5 +
          (sign * Math.sign(degrees) * Math.max(0, Math.abs(degrees) - deadZone) * sensitivity) /
            (2 * halfRange),
        0,
        1,
      );
    const tx = axis(Math.atan2(x, z) / rad, 26, invertX ? -1 : 1);
    const ty = axis(Math.atan2(y, Math.hypot(x, z)) / rad, 18, invertY ? 1 : -1);
    const weight = smoothingMs ? -Math.expm1(-Math.max(0, now - this.last) / smoothingMs) : 1;
    const blend = (from: number, to: number) =>
      Math.abs(to - from) < 0.0001 ? to : from + (to - from) * weight;
    this.p = { x: blend(this.p.x, tx), y: blend(this.p.y, ty) };
    this.last = now;
    return this.p;
  }
}
