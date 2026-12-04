// node --import tsx scripts/review-easel.mjs URL OUTPUT_DIRECTORY
// Real production UI, default French fonts, one new classroom per scene.
import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { openColors } from '../tests/e2e/studioDevices.ts';
const [baseURL, out] = process.argv.slice(2);
if (!baseURL || !out) throw Error('Supply a running classroom URL and a review directory');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium' });
const btn = (p, name) => p.getByRole('button', { name, exact: true });
async function shot(p, name) {
  await p.evaluate(() => document.fonts.ready);
  await p.mouse.move(5, 5);
  await p.screenshot({
    type: 'webp',
    quality: 92,
    animations: 'disabled',
    path: join(out, name + '.webp'),
  });
}
async function page(width, height, q) {
  const p = await browser.newPage({
    baseURL,
    locale: 'fr-FR',
    viewport: { width, height },
    reducedMotion: 'reduce',
  });
  await p.addInitScript((q) => localStorage.setItem('lf:graphics:v2', q), q);
  return p;
}
try {
  const book = await page(1366, 768, 'illustrated');
  await book.goto('/');
  await book.locator('[data-portal=couleurs]').click();
  await btn(book, 'Cahier de coloriage').click();
  await expect(book.locator('.tool-rack button').first()).toBeEnabled();
  await book.evaluate(() => document.fonts.ready);
  await book.mouse.move(0, 0);
  await book.screenshot({ path: join(out, 'cahier-after.png'), animations: 'disabled' });
  await book.close();
  for (const [w, h, mode, ink, name] of [
    [1280, 720, 'low', 'rose', 'easel-low-1280'],
    [1366, 768, 'balanced', 'turquoise', 'easel-balanced-1366'],
    [1920, 1080, 'high', 'bleu-fonce', 'easel-high-1920'],
    [1366, 768, 'illustrated', 'turquoise', 'easel-illustrated-1366'],
  ]) {
    const p = await page(w, h, mode);
    await openColors(p);
    await expect(p.locator('.studio-lens')).toHaveAttribute(
      'data-renderer',
      mode === 'illustrated' ? mode : 'live',
    );
    await btn(p, 'Commencer').click();
    await btn(p, 'Peindre').click();
    await expect(p.locator('.easel-desk')).toBeVisible();
    if (mode === 'illustrated') await shot(p, 'full-palette');
    await p.locator(`[data-easel-ink=${ink}]`).click();
    await p.locator('.canvas-key').click();
    await expect(p.locator('.stage')).toHaveAttribute('data-paint-phase', 'done');
    await expect(p.locator('.classroom')).toHaveAttribute('data-speaking', '');
    if (mode === 'high') await btn(p, 'Plein écran').click();
    await shot(p, name);
    if (mode === 'illustrated') {
      for (const [width, height] of [
        [393, 852],
        [360, 640],
        [844, 390],
        [667, 375],
      ]) {
        await p.setViewportSize({ width, height });
        await shot(p, `easel-${width}x${height}`);
      }
      await p.locator('.easel-bank-switch').getByText('Nuances').click();
      await p.locator('[data-easel-ink=vert-clair]').click();
      await shot(p, 'easel-667-shades');
    }
    await p.close();
  }
  const v = await page(1366, 768, 'illustrated');
  await v.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (...args) {
      if (args[0] instanceof AudioDestinationNode) {
        const a = this.context.createAnalyser();
        connect.call(this, a);
        window.reviewRMS = () => {
          const data = new Float32Array(a.fftSize);
          a.getFloatTimeDomainData(data);
          return Math.sqrt(data.reduce((s, v) => s + v * v, 0) / data.length);
        };
      }
      return Reflect.apply(connect, this, args);
    };
  });
  await v.goto('/');
  await btn(v, 'L’alphabet').click();
  await expect(v.locator('.classroom')).toHaveAttribute('data-speaking', 'atlas/alphabet-intro');
  await expect.poll(() => v.evaluate(() => window.reviewRMS?.() ?? 0)).toBeGreaterThan(0.006);
  await shot(v, 'voice-alphabet');
  console.log(
    'At voice capture:',
    await v.evaluate(() => ({
      key: document.querySelector('.classroom').dataset.speaking,
      rms: window.reviewRMS(),
    })),
  );
  await v.close();
} finally {
  await browser.close();
}
