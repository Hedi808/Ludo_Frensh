import { test, expect, type Page, type WebSocketRoute } from '@playwright/test';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdir } from 'node:fs/promises';
import { aim, pair, truePoint, openColors } from './studioDevices';
import { observe } from './console';
import { pixel } from './pixel';
import {
  button as b,
  calibrate,
  installOrientation,
  sensorState,
  trigger,
  waitPoint,
  wrist,
} from './motionDevice';

// Retained Phase 4 regression suite, on an explicitly enabled review server.
test.use({baseURL:'http://127.0.0.1:4180'});
async function open(p: Page) {
  await p.addInitScript(() => localStorage.setItem('lf:graphics:v2', 'illustrated'));
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await openColors(p);
  await expect(p).toHaveTitle('LudoFrench — Les couleurs');
  await expect(b(p, 'Commencer')).toBeEnabled();
}
async function demo(p: Page) {
  await b(p, 'Commencer').click();
  await b(p, 'Peindre').click();
}
const evidence = join(tmpdir(), 'opencode', 'lf4-review');
async function capture(p: Page, name: string) {
  await mkdir(evidence, { recursive: true });
  await p.screenshot({
    path: join(evidence, name + '.png'),
    mask: [p.locator('.class-code-small')],
    maskColor: '#fbfaf7',
    scale: 'css',
  });
}

test('motion: one explicit press picks and paints in each renderer, including a resized, offset stage and fullscreen', async ({
  page,
  browser,
}) => {
  test.setTimeout(85000);
  const issues: string[] = [];
  observe(page, issues);
  await open(page);
  const { phone, ctx } = await pair(page, browser, async (p) => {
    observe(p, issues);
    await installOrientation(p);
  });
  try {
    await expect(phone).toHaveTitle('Télécommande — LudoFrench');
    await b(phone, 'Mouvement').click();
    await sensorState(phone, 'off');
    expect(await phone.evaluate(() => window.motionProbe.requests.length)).toBe(0);
    await calibrate(phone);
    await waitPoint(page, { x: 0.5, y: 0.5 });
    expect(await phone.evaluate(() => window.motionProbe.requests)).toEqual([
      { gesture: true, args: 0 },
    ]);
    // A regular allowlisted lesson button also uses the same projector-side click.
    const start = (await b(page, 'Commencer').boundingBox())!;
    await wrist(page, phone, { x: start.x + start.width / 2, y: start.y + start.height / 2 });
    await trigger(phone).click();
    await b(page, 'Peindre').click();
    // A zoomed, inset projection proves the normalization does not use window dimensions.
    const style = await page.addStyleTag({
      content:
        '.classroom { inset:32px auto auto 60px; width:calc(100% - 130px);height:calc(100dvh - 84px); }',
    });
    for (const [mode, c, u] of [
      ['Illustrée', 'bleu', 0.39646],
      ['Légère', 'vert', 0.81062],
      ['Équilibrée', 'jaune', 0.60354],
      ['Haute', 'rouge', 0.18938],
    ] as const) {
      if (mode !== 'Illustrée') {
        await b(page, 'Réglages de l’atelier').click();
        await b(page, mode).click();
        await expect(b(page, mode)).toHaveAttribute('aria-pressed', 'true');
        await b(page, 'Fermer').click();
      }
      if (mode === 'Légère') {
        await style.evaluate((el) => el.parentNode!.removeChild(el));
        await page.setViewportSize({ width: 1366, height: 768 });
      }
      if (mode === 'Équilibrée') {
        await b(page, 'Plein écran').click();
        await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
      }
      const pot = await truePoint(page, u, 0.818);
      await wrist(page, phone, pot);
      await expect(page.getByTestId('swatch-' + c)).toHaveAttribute('aria-pressed', 'false');
      await trigger(phone).click();
      await expect(page.getByTestId('swatch-' + c)).toHaveAttribute('aria-pressed', 'true');
      const sheet = await truePoint(page, 0.7587, 0.457);
      await wrist(page, phone, sheet);
      if (mode === 'Illustrée')
        await expect(page.locator('.paper-paint')).toHaveAttribute(
          'aria-label',
          'Toile : à peindre',
        );
      else
        await expect(page.locator('canvas[data-studio=live]')).not.toHaveAttribute('data-ink', c);
      await trigger(phone).click();
      await expect(phone.getByText('Sélection envoyée à la classe.')).toBeVisible();
      if (mode === 'Illustrée') {
        await expect(page.locator('.paper-paint')).toHaveAttribute('aria-label', 'Toile : bleu');
        // Sample beside the pointer, on the relief rather than on the reticle.
        const spot = await truePoint(page, 0.747, 0.463);
        const [red, green, blue] = await pixel(page, spot.x, spot.y);
        expect(blue).toBeGreaterThan(Math.max(red, green));
        await capture(phone, 'phone-ready');
        await capture(page, 'illustrated-aim');
      } else await expect(page.locator('canvas[data-studio=live]')).toHaveAttribute('data-ink', c);
    }
    await b(phone, 'Couper le son').click();
    await expect(b(page, 'Rétablir le son')).toBeVisible();
    const volume = phone.getByRole('slider', { name: 'Volume de la classe' });
    await volume.press('Home');
    await volume.press('ArrowRight');
    await expect(volume).toHaveValue('5');
    await b(phone, 'Spot lumineux').click();
    await expect(page.getByTestId('pointer-layer')).toHaveClass(/spot-on/);
    expect(
      await phone.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .some((r) => /LiveStudio|\.glb$|three\.js/.test(r.name)),
      ),
    ).toBe(false);
    expect(issues).toEqual([]);
  } finally {
    await ctx.close();
  }
});

test('motion: rotation, recenter, recalibration and touchpad handoff release the old aim', async ({
  page,
  browser,
}) => {
  await open(page);
  const { phone, ctx } = await pair(page, browser, (p) => installOrientation(p, 'implicit'));
  try {
    await demo(page);
    await b(phone, 'Mouvement').click();
    await calibrate(phone);
    await phone.evaluate(() => window.motionProbe.pose(78, -48));
    await waitPoint(page, { x: 1, y: 1 });
    await b(phone, 'Recentrer').click();
    await waitPoint(page, { x: 0.5, y: 0.5 });
    await phone.getByText('Réglages de la visée', { exact: true }).click();
    await b(phone, 'Recalibrer').click();
    await sensorState(phone, 'calibrate');
    await expect(trigger(phone)).toHaveCount(0);
    await phone.evaluate(() => window.motionProbe.pose(137, 0));
    await b(phone, 'Calibrer').click();
    await waitPoint(page, { x: 0.5, y: 0.5 });
    await phone.evaluate(() => {
      window.motionProbe.stop();
      window.motionProbe.rotate(90);
    });
    await sensorState(phone, 'waiting');
    await expect(trigger(phone)).toHaveCount(0);
    await phone.evaluate(() => window.motionProbe.pose(90, 0, 0));
    await b(phone, 'Calibrer').click();
    await phone.evaluate(() => window.motionProbe.pose(30, 0, -49));
    await waitPoint(page, { x: 1, y: 0 });
    await b(phone, 'Pavé tactile').click();
    await expect(page.getByTestId('pointer-layer')).toHaveAttribute('data-visible', 'false');
    expect(await phone.evaluate(() => window.motionProbe.listeners())).toBe(0);
    // Start the pad at centre to stay inside its physical finger travel.
    await b(phone, 'Mouvement').click();
    await sensorState(phone, 'off');
    await calibrate(phone);
    await waitPoint(page, { x: 0.5, y: 0.5 });
    await b(phone, 'Pavé tactile').click();
    const green = await truePoint(page, 0.81062, 0.818);
    await aim(page, phone, green.x, green.y);
    await expect(page.getByTestId('swatch-vert')).toHaveAttribute('aria-pressed', 'true');
    await b(phone, 'Mouvement').click();
    await expect(trigger(phone)).toHaveCount(0);
    await expect(b(page, 'Téléphone connecté')).toBeVisible();
  } finally {
    await ctx.close();
  }
});

for (const [access, text] of [
  ['denied', 'Accès au capteur refusé'],
  ['unsupported', 'Capteur indisponible'],
  ['insecure', 'Connexion HTTPS requise'],
] as const) {
  test(`motion: ${access} explains the failure and the same paired touchpad still selects`, async ({
    page,
    browser,
  }) => {
    await open(page);
    const { phone, ctx } = await pair(page, browser, (p) => installOrientation(p, access));
    try {
      await demo(page);
      await b(phone, 'Mouvement').click();
      if (access === 'denied') await b(phone, 'Activer le mouvement').click();
      else await expect(b(phone, 'Activer le mouvement')).toHaveCount(0);
      await expect(phone.getByText(text, { exact: true })).toBeVisible();
      await expect(trigger(phone)).toHaveCount(0);
      expect(await phone.evaluate(() => window.motionProbe.listeners())).toBe(0);
      if (access === 'insecure') await capture(phone, 'need-https');
      await b(phone, 'Utiliser le pavé tactile').click();
      const blue = await truePoint(page, 0.39646, 0.818);
      await aim(page, phone, blue.x, blue.y);
      await expect(page.getByTestId('swatch-bleu')).toHaveAttribute('aria-pressed', 'true');
      await expect(b(page, 'Téléphone connecté')).toBeVisible();
    } finally {
      await ctx.close();
    }
  });
}

test('motion: no first reading, stopped readings and a late permission result leave no selectable stale point', async ({
  page,
  browser,
}) => {
  await open(page);
  const { phone, ctx } = await pair(page, browser, (p) => installOrientation(p, 'pending'));
  try {
    await b(phone, 'Mouvement').click();
    await b(phone, 'Activer le mouvement').click();
    await sensorState(phone, 'requesting');
    await b(phone, 'Pavé tactile').click();
    await phone.evaluate(() => window.motionProbe.grant());
    expect(await phone.evaluate(() => window.motionProbe.listeners())).toBe(0);
    await b(phone, 'Mouvement').click();
    await b(phone, 'Activer le mouvement').click();
    await phone.evaluate(() => window.motionProbe.grant());
    await sensorState(phone, 'waiting');
    await sensorState(phone, 'silent');
    await b(phone, 'Activer le mouvement').click();
    await phone.evaluate(() => {
      window.motionProbe.grant();
      window.motionProbe.pose(137, 0);
    });
    await b(phone, 'Calibrer').click();
    await waitPoint(page, { x: 0.5, y: 0.5 });
    await phone.evaluate(() => window.motionProbe.stop());
    await sensorState(phone, 'silent');
    await expect(trigger(phone)).toHaveCount(0);
    await expect(page.getByTestId('pointer-layer')).toHaveAttribute('data-visible', 'false');
    expect(await phone.evaluate(() => window.motionProbe.listeners())).toBe(0);
    await b(phone, 'Utiliser le pavé tactile').click();
    await expect(phone.getByTestId('touchpad')).toBeVisible();
  } finally {
    await ctx.close();
  }
});

test('motion: Wi-Fi interruption re-pairs the room without replaying movement or a press', async ({
  page,
  browser,
}) => {
  const links: WebSocketRoute[] = [];
  await open(page);
  const { phone, ctx } = await pair(page, browser, async (p) => {
    await installOrientation(p);
    await p.routeWebSocket(/\/socket\.io\//, (ws) => {
      ws.connectToServer();
      links.push(ws);
    });
  });
  try {
    await demo(page);
    await b(phone, 'Mouvement').click();
    await calibrate(phone);
    const yellow = await truePoint(page, 0.60354, 0.818);
    await wrist(page, phone, yellow);
    const birth = await phone.evaluate(() => performance.timeOrigin);
    await links[0].close({ code: 1001, reason: 'Test link interruption' });
    await expect.poll(() => links.length).toBeGreaterThan(1);
    await expect(phone.getByText('Connecté', { exact: true })).toBeVisible();
    await sensorState(phone, 'off');
    expect(
      await phone.evaluate(() => [performance.timeOrigin, window.motionProbe.listeners()]),
    ).toEqual([birth, 0]);
    await expect(page.getByTestId('swatch-jaune')).toHaveAttribute('aria-pressed', 'false');
    await calibrate(phone);
    await wrist(page, phone, yellow);
    await trigger(phone).click();
    await expect(page.getByTestId('swatch-jaune')).toHaveAttribute('aria-pressed', 'true');
  } finally {
    await ctx.close();
  }
});

test('motion: loading and automatic illustrated fallback accept explicit object picks, with modal guards', async ({
  page,
  browser,
}) => {
  await open(page);
  const { phone, ctx } = await pair(page, browser, (p) => installOrientation(p));
  let release!: () => void;
  const gate = new Promise<void>((yes) => (release = yes));
  try {
    await demo(page);
    await b(phone, 'Mouvement').click();
    await calibrate(phone);
    await page.route('**/studio/atelier.glb', async (route) => {
      await gate;
      await route.continue();
    });
    await b(page, 'Réglages de l’atelier').click();
    await b(page, 'Haute').click();
    await expect(page.locator('.studio-lens')).toHaveAttribute('data-renderer', 'loading');
    const red = await truePoint(page, 0.18938, 0.818);
    await wrist(page, phone, red);
    await trigger(phone).click();
    await expect(page.getByTestId('swatch-rouge')).toHaveAttribute('aria-pressed', 'false');
    await b(page, 'Fermer').click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await wrist(page, phone, await truePoint(page, 0.39646, 0.818));
    await trigger(phone).click();
    await expect(page.getByTestId('swatch-bleu')).toHaveAttribute('aria-pressed', 'true');
    await wrist(page, phone, await truePoint(page, 0.7587, 0.457));
    await trigger(phone).click();
    await expect(page.locator('.paper-paint')).toHaveAttribute('aria-label', 'Toile : bleu');
    release();
    await expect(page.locator('.studio-lens')).toHaveAttribute('data-renderer', 'live');
    await page
      .locator('canvas[data-studio=live]')
      .evaluate((c: HTMLCanvasElement) =>
        c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext(),
      );
    await expect(page.locator('.studio-lens')).toHaveAttribute('data-renderer', 'illustrated');
    await wrist(page, phone, red);
    await trigger(phone).click();
    await expect(page.getByTestId('swatch-rouge')).toHaveAttribute('aria-pressed', 'true');
    await wrist(page, phone, await truePoint(page, 0.7587, 0.457));
    await trigger(phone).click();
    await expect(page.locator('.paper-paint')).toHaveAttribute('aria-label', 'Toile : rouge');
  } finally {
    release();
    await ctx.close();
  }
});

test('motion: sustained synthetic readings stay phone-local and bounded on both wireless hops', async ({
  page,
  browser,
}) => {
  const outgoing: number[] = [],
    incoming: number[] = [];
  let oversized = false;
  page.on('websocket', (ws) =>
    ws.on('framereceived', (f) => {
      if (String(f.payload).startsWith('42["pointer",')) incoming.push(performance.now());
    }),
  );
  await open(page);
  const { phone, ctx } = await pair(page, browser, async (p) => {
    await installOrientation(p);
    p.on('websocket', (ws) =>
      ws.on('framesent', (f) => {
        const t = String(f.payload);
        if (!t.startsWith('42["pointer:aim",')) return;
        outgoing.push(performance.now());
        const v = JSON.parse(t.slice(2))[1];
        if (Object.keys(v).sort().join() !== 'x,y' || v.x < 0 || v.x > 1 || v.y < 0 || v.y > 1)
          oversized = true;
      }),
    );
  });
  try {
    await b(phone, 'Mouvement').click();
    await calibrate(phone);
    await waitPoint(page, { x: 0.5, y: 0.5 });
    incoming.length = outgoing.length = 0;
    const start = performance.now(),
      readings = await phone.evaluate(async () => {
        const a = window.motionProbe.readings;
        window.motionProbe.sweep();
        await new Promise((r) => setTimeout(r, 3100));
        window.motionProbe.stop();
        return window.motionProbe.readings - a;
      });
    const duration = performance.now() - start;
    console.log(
      `  Synthetic sensor ${readings} readings / ${duration.toFixed(0)} ms: ${outgoing.length} outgoing aims, ${incoming.length} projected updates.`,
    );
    expect(oversized).toBe(false);
    expect(readings).toBeGreaterThan(outgoing.length);
    expect(outgoing.length).toBeGreaterThan(30);
    expect(incoming.length).toBeGreaterThan(30);
    for (const n of [outgoing.length, incoming.length])
      expect(n).toBeLessThanOrEqual(Math.ceil(duration / 34) + 2);
    await expect(page.getByTestId('stage')).toHaveAttribute('data-step', '0');
    await phone.evaluate(() => window.motionProbe.pose(137, 0));
    for (const viewport of [
      { width: 320, height: 568 },
      { width: 844, height: 390 },
    ]) {
      const angle = await phone.evaluate(() => screen.orientation.angle);
      await phone.setViewportSize(viewport);
      if (angle !== (await phone.evaluate(() => screen.orientation.angle))) {
        await sensorState(phone, 'calibrate');
        await b(phone, 'Calibrer').click();
      }
      await expect(trigger(phone)).toBeInViewport();
      expect(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
  } finally {
    await ctx.close();
  }
});

test('motion: Chromium-delivered orientation events and finger-down targeting pick the intended pot once', async ({
  page,
  browser,
}) => {
  const issues: string[] = [];
  observe(page, issues);
  await open(page);
  const { phone, ctx } = await pair(page, browser, (p) => observe(p, issues));
  const cdp = await ctx.newCDPSession(phone);
  try {
    await demo(page);
    await b(phone, 'Mouvement').click();
    await b(phone, 'Activer le mouvement').click();
    const pose = (alpha: number, beta: number) =>
      cdp.send('DeviceOrientation.setDeviceOrientationOverride', { alpha, beta, gamma: 0 });
    await pose(137, 0);
    await b(phone, 'Calibrer').click();
    await waitPoint(page, { x: 0.5, y: 0.5 });
    const tip = async (u: number, color: string) => {
      const box = (await page.getByTestId('pointer-layer').boundingBox())!,
        pot = await truePoint(page, u, 0.818);
      const x = (pot.x - box.x) / box.width,
        y = (pot.y - box.y) / box.height;
      await pose(
        137 - (x - 0.5) * 52 - Math.sign(x - 0.5) * 0.8,
        -(y - 0.5) * 36 - Math.sign(y - 0.5) * 0.8,
      );
      // Native orientation events quantize angles. The meaningful precision is
      // the hit on the pictured pot, not a fraction of a degree on a fake sensor.
      await expect(page.getByTestId(`swatch-${color}`)).toHaveAttribute('data-pad-hover', '');
    };
    await tip(0.39646, 'bleu');
    const r = (await trigger(phone).boundingBox())!;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: r.x + r.width / 2, y: r.y + r.height / 2 }],
    });
    await tip(0.81062, 'vert');
    await expect(page.getByTestId('swatch-bleu')).toHaveAttribute('aria-pressed', 'false');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.getByTestId('swatch-bleu')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('swatch-vert')).toHaveAttribute('aria-pressed', 'false');
    expect(issues).toEqual([]);
  } finally {
    await cdp.detach();
    await ctx.close();
  }
});
