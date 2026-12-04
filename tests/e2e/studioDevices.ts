import { expect, type Browser, type Page } from '@playwright/test';

export async function openColors(p: Page) {
  await p.goto('/');
  await p.getByRole('button', { name: 'Les couleurs', exact: true }).click();
  await p.getByRole('button', { name: 'Chevalet de Ludo', exact: true }).click();
  await expect(p.locator('.classroom')).toHaveAttribute('data-place', 'couleurs');
}
export async function pairLesson(
  screen: Page,
  browser: Browser,
  beforeJoin?: (p: Page) => void | Promise<void>,
) {
  const peers = await pair(screen, browser, beforeJoin);
  await peers.phone.getByRole('button', { name: 'Leçon', exact: true }).click();
  return peers;
}

export async function pair(
  screen: Page,
  browser: Browser,
  beforeJoin?: (p: Page) => void | Promise<void>,
) {
  await screen.getByRole('button', { name: 'Connecter le téléphone', exact: true }).click();
  const href = await screen.getByRole('link', { name: 'Ouvrir' }).getAttribute('href');
  const ctx = await browser.newContext({
    viewport: { width: 393, height: 852 },
    isMobile: true,
    hasTouch: true,
  });
  const phone = await ctx.newPage();
  await beforeJoin?.(phone);
  await phone.goto(href!);
  await expect(phone.getByText('Connecté', { exact: true })).toBeVisible();
  await expect(screen.getByRole('dialog')).toHaveCount(0);
  return { ctx, phone };
}

// Sample the artwork in its current lens, independent of any interactive element.
export async function truePoint(p: Page, x: number, y: number) {
  const r = (await p.locator('.stage-world').boundingBox())!;
  return { x: r.x + r.width * x, y: r.y + r.height * y };
}

export async function aim(screen: Page, phone: Page, x: number, y: number) {
  const cursor = screen.getByTestId('pointer-layer');
  const read = () =>
    cursor.evaluate((el) => {
      const s = getComputedStyle(el);
      return [
        parseFloat(s.getPropertyValue('--px')) / 100,
        parseFloat(s.getPropertyValue('--py')) / 100,
        innerWidth,
        innerHeight,
      ];
    });
  const [px, py, w, h] = await read();
  const pad = phone.getByTestId('touchpad');
  await pad.scrollIntoViewIfNeeded();
  const r = (await pad.boundingBox())!,
    dx = ((x / w - px) * r.width) / 1.25,
    dy = ((y / h - py) * r.height) / 1.15;
  const sx = r.x + r.width * (dx < 0 ? 0.78 : 0.22),
    sy = r.y + r.height * (dy < 0 ? 0.78 : 0.22);
  // A tap alone would activate the last target if asked to stay at the same point.
  if (Math.hypot(dx, dy) >= 6) {
    const cdp = await phone.context().newCDPSession(phone);
    try {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: sx, y: sy }],
      });
      for (let i = 1; i <= 8; i++)
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: sx + (dx * i) / 8, y: sy + (dy * i) / 8 }],
        });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } finally {
      await cdp.detach();
    }
  }
  await expect.poll(async () => (await read())[0]).toBeCloseTo(x / w, 2);
  await expect.poll(async () => (await read())[1]).toBeCloseTo(y / h, 2);
  await phone.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
}
