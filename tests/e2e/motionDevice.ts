import { expect, type Page } from '@playwright/test';
import type { Point } from '../../shared/protocol';

export type Access = 'granted' | 'implicit' | 'denied' | 'unsupported' | 'insecure' | 'pending';
declare global {
  interface Window {
    motionProbe: {
      pose: (a: number, b: number, g?: number) => void;
      rotate: (n: number) => void;
      stop: () => void;
      sweep: () => void;
      grant: () => void;
      listeners: () => number;
      readings: number;
      requests: { gesture: boolean; args: number }[];
    };
  }
}
// Mock only the hardware/permission boundary. These are real DOM events; room,
// transport, permissions button, clocks, selection, hits and renderers run unmodified.
export async function installOrientation(p: Page, access: Access = 'granted') {
  await p.addInitScript((access) => {
    const Ctor = window.DeviceOrientationEvent;
    const requests: { gesture: boolean; args: number }[] = [];
    let resolve: ((result: string) => void) | undefined,
      sample: { alpha: number; beta: number; gamma: number } | null = null,
      sweeping = false;
    const target: EventTarget = window,
      attached = new Set<EventListenerOrEventListenerObject>();
    const add = target.addEventListener.bind(target),
      remove = target.removeEventListener.bind(target);
    target.addEventListener = (name, fn, opt) => {
      if (name === 'deviceorientation' && fn) attached.add(fn);
      add(name, fn, opt);
    };
    target.removeEventListener = (name, fn, opt) => {
      if (name === 'deviceorientation' && fn) attached.delete(fn);
      remove(name, fn, opt);
    };
    if (access === 'insecure') Object.defineProperty(window, 'isSecureContext', { value: false });
    if (access === 'unsupported')
      Object.defineProperty(window, 'DeviceOrientationEvent', { value: undefined });
    else if (access !== 'implicit' && Ctor)
      Object.defineProperty(Ctor, 'requestPermission', {
        value: (...args: unknown[]) => {
          requests.push({ gesture: navigator.userActivation.isActive, args: args.length });
          return access === 'pending'
            ? new Promise((r) => {
                resolve = r;
              })
            : Promise.resolve(access === 'denied' ? 'denied' : 'granted');
        },
      });
    const dispatch = () => {
      if (!sample) return;
      window.motionProbe.readings++;
      window.dispatchEvent(new Ctor('deviceorientation', { ...sample, absolute: false }));
    };
    window.motionProbe = {
      requests,
      readings: 0,
      listeners: () => attached.size,
      grant: () => resolve?.('granted'),
      pose: (alpha, beta, gamma = 0) => {
        sweeping = false;
        sample = { alpha, beta, gamma };
        dispatch();
      },
      stop: () => {
        sample = null;
        sweeping = false;
      },
      sweep: () => {
        sweeping = true;
      },
      rotate: (n) => {
        Object.defineProperty(screen.orientation, 'angle', { value: n, configurable: true });
        screen.orientation.dispatchEvent(new Event('change'));
      },
    };
    window.setInterval(() => {
      if (sweeping) {
        const a = performance.now() / 320;
        sample = { alpha: 137 + 19 * Math.sin(a), beta: 11 * Math.cos(a), gamma: 0 };
      }
      dispatch();
    }, 8);
  }, access);
}
export const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
export const trigger = (p: Page) => button(p, 'Sélectionner / Peindre');
export const sensorState = (p: Page, state: string) =>
  expect(p.locator('.motion-panel')).toHaveAttribute('data-sensor', state);
export async function calibrate(p: Page) {
  await button(p, 'Activer le mouvement').click();
  await p.evaluate(() => window.motionProbe.pose(137, 0));
  await button(p, 'Calibrer').click();
  await sensorState(p, 'ready');
}
export async function waitPoint(screen: Page, p: Point) {
  await screen.waitForFunction(
    ({ x, y }) => {
      const el = document.querySelector<HTMLElement>('.pointer-layer')!;
      return (
        el.dataset.visible === 'true' &&
        Math.abs(parseFloat(el.style.getPropertyValue('--px')) / 100 - x) < 0.001 &&
        Math.abs(parseFloat(el.style.getPropertyValue('--py')) / 100 - y) < 0.001
      );
    },
    p,
    { timeout: 5000 },
  );
}
export async function wrist(screen: Page, phone: Page, clientPoint: Point) {
  const box = (await screen.getByTestId('pointer-layer').boundingBox())!;
  const x = (clientPoint.x - box.x) / box.width,
    y = (clientPoint.y - box.y) / box.height;
  // In a flat, portrait pose, turn the top edge right and tilt it up/down.
  // Note the nonzero arbitrary heading. Do not import the production mapper.
  const angle = (n: number, span: number) => (n - 0.5) * span + Math.sign(n - 0.5) * 0.8;
  await phone.evaluate(
    ([a, b]) => window.motionProbe.pose(a, b),
    [137 - angle(x, 52), -angle(y, 36)],
  );
  await waitPoint(screen, { x, y });
}
