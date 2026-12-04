import type { Point } from '../../../shared/protocol';
import { AimMapper, center, validReading, type Angles, type Reading } from './mapping';

export const TICK_MS = 34,
  SILENCE_MS = 3000,
  KEEPALIVE_MS = 750;
export type SensorState =
  | 'off'
  | 'insecure'
  | 'unsupported'
  | 'requesting'
  | 'denied'
  | 'waiting'
  | 'calibrate'
  | 'level'
  | 'ready'
  | 'silent'
  | 'suspended';
export interface SensorHost {
  secure: boolean;
  supported: boolean;
  permission?: () => Promise<string>;
  now: () => number;
  angle: () => number;
  hidden: () => boolean;
  listen: (sample: (r: Reading) => void, rotated: () => void, hidden: () => void) => () => void;
  every: (tick: () => void, ms: number) => () => void;
}
export function browserSensors(): SensorHost {
  const api = window.DeviceOrientationEvent as
    (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> }) | undefined;
  return {
    secure: window.isSecureContext,
    supported: !!api,
    permission:
      typeof api?.requestPermission === 'function' ? () => api.requestPermission!() : undefined,
    now: () => performance.now(),
    hidden: () => document.hidden,
    angle: () =>
      (((window.screen.orientation?.angle ?? window.orientation ?? 0) % 360) + 360) % 360,
    listen(sample, rotated, hidden) {
      const screenRotation = window.screen.orientation;
      const visibility = () => {
        if (document.hidden) hidden();
      };
      window.addEventListener('deviceorientation', sample);
      if (screenRotation?.addEventListener) screenRotation.addEventListener('change', rotated);
      else window.addEventListener('orientationchange', rotated);
      document.addEventListener('visibilitychange', visibility);
      window.addEventListener('pagehide', hidden);
      return () => {
        window.removeEventListener('deviceorientation', sample);
        if (screenRotation?.removeEventListener)
          screenRotation.removeEventListener('change', rotated);
        else window.removeEventListener('orientationchange', rotated);
        document.removeEventListener('visibilitychange', visibility);
        window.removeEventListener('pagehide', hidden);
      };
    },
    every(tick, ms) {
      const id = window.setInterval(tick, ms);
      return () => window.clearInterval(id);
    },
  };
}

export class MotionSensor {
  readonly mapper = new AimMapper();
  state: SensorState;
  private generation = 0;
  private unlisten?: () => void;
  private untick?: () => void;
  private latest: Angles | null = null;
  private angle = 0;
  private seen = 0;
  private sentAt = 0;
  private sent = center();
  constructor(
    private host: SensorHost,
    private changed: (s: SensorState) => void,
    private aim: (p: Point) => void,
    private idle: () => void,
  ) {
    this.state = !host.secure ? 'insecure' : !host.supported ? 'unsupported' : 'off';
  }
  private set(state: SensorState) {
    if (this.state === state) return;
    if (this.state === 'ready') this.idle();
    this.state = state;
    this.changed(state);
  }
  // Called synchronously from a teacher gesture. Nothing requests access on mount.
  async enable() {
    if (!this.host.secure || !this.host.supported || this.unlisten || this.state === 'requesting')
      return;
    const generation = ++this.generation;
    if (this.host.permission) {
      this.set('requesting');
      try {
        const granted = await this.host.permission(); // no absolute/magnetometer flag
        if (generation !== this.generation) return;
        if (granted !== 'granted') {
          this.stop('denied');
          return;
        }
      } catch {
        if (generation === this.generation) this.stop('denied');
        return;
      }
    }
    if (this.host.hidden()) {
      this.stop('suspended');
      return;
    }
    this.angle = this.host.angle();
    this.seen = this.host.now();
    this.set('waiting');
    this.unlisten = this.host.listen(this.read, this.rotation, () => this.stop('suspended'));
    this.untick = this.host.every(this.tick, TICK_MS);
  }
  private rotation = () => {
    const angle = this.host.angle();
    if (angle === this.angle) return;
    this.angle = angle;
    this.latest = null;
    this.seen = this.host.now();
    this.mapper.clear();
    this.set('waiting');
  };
  private read = (r: Reading) => {
    if (this.host.now() - this.seen >= SILENCE_MS) {
      this.stop('silent');
      return;
    }
    this.rotation();
    if (!validReading(r)) return;
    this.latest = { alpha: r.alpha, beta: r.beta, gamma: r.gamma };
    this.seen = this.host.now();
    if (this.state === 'waiting') this.set('calibrate');
  };
  private fresh() {
    if (this.host.hidden()) {
      this.stop('suspended');
      return false;
    }
    this.rotation();
    if (this.host.now() - this.seen >= SILENCE_MS) {
      this.stop('silent');
      return false;
    }
    return !!this.latest;
  }
  private publish(p: Point, now: number) {
    this.sent = p;
    this.sentAt = now;
    this.aim(p);
  }
  private tick = () => {
    if (!this.fresh() || this.state !== 'ready') return;
    const now = this.host.now(),
      p = this.mapper.sample(this.latest!, this.angle, now);
    if (
      p &&
      (Math.abs(p.x - this.sent.x) + Math.abs(p.y - this.sent.y) > 0.0001 ||
        now - this.sentAt >= KEEPALIVE_MS)
    )
      this.publish(p, now);
  };
  calibrate() {
    if (!this.unlisten || !this.fresh()) return;
    const now = this.host.now();
    if (!this.mapper.calibrate(this.latest!, this.angle, now)) {
      this.set('level');
      return;
    }
    this.set('ready');
    this.publish(center(), now);
  }
  recalibrate() {
    if (this.state === 'ready') {
      this.mapper.clear();
      this.set('calibrate');
    }
  }
  selection(): Point | null {
    return this.state === 'ready' && this.fresh() && this.latest ? this.sent : null;
  }
  stop(state: SensorState = 'off') {
    this.generation++;
    this.unlisten?.();
    this.untick?.();
    this.unlisten = this.untick = undefined;
    this.latest = null;
    this.mapper.clear();
    this.set(state);
  }
}
