// Headed verification against an already running server. No kiosk flags or simulated fullscreen.
// Windows: node scripts/review-studio.mjs http://localhost:5182
import { chromium } from '@playwright/test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const origin = process.argv[2] || 'http://localhost:5173';
const dir = join(process.cwd(), 'docs', 'review', 'phase2');
await mkdir(dir, { recursive: true });
const profile = await mkdtemp(join(tmpdir(), 'lf-visual-'));
const ctx = await chromium.launchPersistentContext(profile, {
  headless: false,
  channel: 'chrome',
  viewport: null,
  locale: 'fr-FR',
  ignoreDefaultArgs: ['--enable-automation'],
  args: ['--window-size=1280,800', '--window-position=36,36', '--disable-session-crashed-bubble'],
});
const page = ctx.pages()[0];
const errors = [],
  net = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (['warning', 'error'].includes(m.type())) errors.push(m.text());
});
page.on('response', (r) => {
  if (r.status() >= 400) net.push([new URL(r.url()).pathname, r.status()]);
});
const cdp = await ctx.newCDPSession(page);
const windowInfo = async () => ({
  bounds: (await cdp.send('Browser.getWindowForTarget')).bounds,
  doc: await page.evaluate(() => ({
    enabled: document.fullscreenEnabled,
    element: document.fullscreenElement?.tagName || null,
    viewport: [innerWidth, innerHeight],
    outer: [outerWidth, outerHeight],
    monitor: [screen.width, screen.height],
    label: document.querySelector('.fullscreen-btn').getAttribute('aria-label'),
  })),
});
try {
  await page.goto(origin);
  await page.getByRole('button',{name:'Les couleurs',exact:true}).click();
  await page.getByRole('button',{name:'Chevalet de Ludo',exact:true}).click();
  await page.locator('canvas[data-studio="live"]').waitFor({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  const before = await windowInfo();
  await page.screenshot({ path: join(dir, 'window.png') });
  await page.bringToFront();
  await page.getByRole('button', { name: 'Plein écran', exact: true }).click();
  await page
    .waitForFunction(() => !!document.fullscreenElement, null, { timeout: 6000 })
    .catch(async (e) => {
      console.log(
        'Native entry diagnostic',
        await windowInfo(),
        await page.locator('.notice').allTextContents(),
      );
      throw e;
    });
  const chromeHidden = await page
    .waitForFunction(
      () => innerWidth >= screen.width - 2 && innerHeight >= screen.height - 2,
      null,
      { timeout: 4500 },
    )
    .then(
      () => true,
      () => false,
    );
  const native = await windowInfo();
  await page.screenshot({ path: join(dir, 'native.png') });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.fullscreenElement);
  await page.getByRole('button', { name: 'Plein écran', exact: true }).waitFor();
  const escaped = await windowInfo();
  const samples = [];
  // Exact wall-clock deltas between two R3F frame-counter reports, including stalls.
  for (const name of ['Équilibrée', 'Haute', 'Légère']) {
    await page.getByRole('button', { name: 'Réglages de l’atelier' }).click();
    await page.getByRole('button', { name, exact: true }).click();
    await page.getByRole('button', { name: 'Fermer', exact: true }).click();
    await page.waitForFunction(() => {
      const c = document.querySelector('canvas[data-studio]');
      return c && JSON.parse(c.dataset.stats || '{}').frames > 35;
    });
    const snapshot = () =>
      page
        .locator('canvas[data-studio]')
        .evaluate((c) => ({
          ...JSON.parse(c.dataset.stats),
          buffer: [c.width, c.height],
          lens: [
            Math.round(c.getBoundingClientRect().width),
            Math.round(c.getBoundingClientRect().height),
          ],
        }));
    const start = await snapshot();
    await page.waitForFunction((t) => {
      const c = document.querySelector('canvas[data-studio]');
      return JSON.parse(c?.dataset.stats || '{}').at >= t;
    }, start.at + 4000);
    const end = await snapshot();
    samples.push({
      quality: name,
      elapsedMs: Math.round(end.at - start.at),
      frames: end.frames - start.frames,
      fps: +(((end.frames - start.frames) * 1000) / (end.at - start.at)).toFixed(1),
      drawCalls: end.calls,
      triangles: end.triangles,
      dpr: end.dpr,
      buffer: end.buffer,
      lens: end.lens,
      gpu: end.renderer,
    });
  }
  const report = {
    browser: ctx.browser()?.version() || (await page.evaluate(() => navigator.userAgent)),
    platform: process.platform,
    before,
    native,
    chromeHidden,
    escaped,
    samples,
    errors,
    net,
  };
  await writeFile(join(dir, 'headed-measurements.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
} finally {
  await ctx.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 250 });
}
