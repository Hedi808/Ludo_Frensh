import type { Page } from '@playwright/test';
/** Keep actual application/Three warnings fatal. Chromium's native screenshot
 * readback diagnostic is a driver performance message, not an application log. */
export function observe(p: Page, errors: string[]) {
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (
      m.type() === 'warning' &&
      /^\[\.WebGL-[^\]]+\]GL Driver Message .*GPU stall due to ReadPixels/.test(m.text())
    )
      return;
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text());
  });
  p.on('response', (r) => {
    if (r.status() >= 400 && !r.url().includes('/socket.io/'))
      errors.push(`HTTP ${r.status()} ${new URL(r.url()).pathname}`);
  });
}
