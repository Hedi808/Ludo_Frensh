import { expect, test, type Page, type WebSocketRoute } from '@playwright/test';
import { pigments } from '../../shared/pigments';
import inventory from '../../docs/review/phase7/voice-inventory.json' with { type: 'json' };
import { aim, openColors, pairLesson, truePoint } from './studioDevices';
import { meter } from './audioProbe';
import { observe } from './console';
import { pixel } from './pixel';

test.use({ hasTouch: true, reducedMotion: 'reduce', viewport: { width: 1366, height: 768 } });
const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const tile = (p: Page, id: string) => p.locator(`[data-easel-ink="${id}"]`);
function countRecordings(page: Page) {
  return page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    window.lfVoiceStarts = 0;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (!this.loop && this.buffer?.sampleRate === this.context.sampleRate) window.lfVoiceStarts++;
      return start.apply(this, args);
    };
  });
}
async function easel(p: Page, q: string) {
  await p.addInitScript((q) => localStorage.setItem('lf:graphics:v2', q), q);
  await openColors(p);
  await expect(p.locator('.studio-lens')).toHaveAttribute(
    'data-renderer',
    q === 'illustrated' ? q : 'live',
  );
  await btn(p, 'Commencer').click();
  await btn(p, 'Peindre').click();
}
const rgb = (hex: string) => [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16));
const distance = (a: number[], b: number[]) => Math.hypot(...a.map((n, i) => n - b[i]));
for (const q of ['low', 'balanced', 'high', 'illustrated']) {
  test(`${q}: every easel well produces its own visible paint; selecting the next leaves the sheet alone`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const issues: string[] = [];
    observe(page, issues);
    await easel(page, q);
    await expect(page.locator('.easel-desk [data-easel-ink]:visible')).toHaveCount(17);
    const { x, y } = await truePoint(page, 0.7587, 0.457);
    // Read the sheet away from the pointer: the original illustrated paper
    // intentionally lights up under the mouse and touch leaves sticky hover.
    const parkPointer = () => page.mouse.move(5, 5);
    const shows = async (p: (typeof pigments)[number]) => {
      const painted = await pixel(page, x, y);
      if (q === 'illustrated') {
        // A tap can leave the paper's native label highlighted even after a
        // synthetic mouse move. Include that translucent film in the pixel oracle.
        const fill = await page
          .locator('.plate-sheet path')
          .evaluate((el) => getComputedStyle(el).fill);
        const [r, g, b, alpha = 1] = (fill.match(/[\d.]+/g) ?? []).map(Number);
        const composite = rgb(p.hex).map((n, i) =>
          Math.round(n * (1 - alpha) + [r, g, b][i] * alpha),
        );
        return distance(painted, composite) <= 2;
      }
      const closest = [...pigments].sort(
        (a, b) => distance(painted, rgb(a.hex)) - distance(painted, rgb(b.hex)),
      )[0];
      return closest.id === p.id && distance(painted, rgb(p.hex)) < 46;
    };
    for (const [i, p] of pigments.entries()) {
      const well = tile(page, p.id);
      if (i % 2) await well.tap();
      else await well.click();
      await expect(well).toHaveAttribute('aria-pressed', 'true');
      await parkPointer();
      if (i)
        await expect
          .poll(() => shows(pigments[i - 1]), { message: 'Selection must retain previous paint' })
          .toBe(true);
      if (i % 2) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await parkPointer();
      await expect
        .poll(() => shows(p), { message: `composited ${p.word} on the sheet` })
        .toBe(true);
    }
    expect(issues).toEqual([]);
  });
}

test('both paint banks and their actual text fit beside the paper at projector and phone sizes', async ({
  page,
}) => {
  await easel(page, 'illustrated');
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [1280, 720],
    [1366, 768],
    [1920, 1080],
    [393, 852],
    [360, 640],
    [844, 390],
    [667, 375],
  ]) {
    await page.setViewportSize({ width, height });
    const seen = new Set<string>();
    for (const name of ['Couleurs', 'Nuances']) {
      const tab = page.locator('.easel-bank-switch').getByRole('button', { name, exact: true });
      if (await tab.isVisible()) await tab.tap();
      const layout = () =>
        page.evaluate(() => {
          const bounds = (s: string) => document.querySelector(s)!.getBoundingClientRect();
          const paper = bounds('.plate-sheet'),
            rack = bounds('.easel-desk');
          const visible: string[] = [],
            bad: string[] = [];
          for (const e of document.querySelectorAll<HTMLButtonElement>(
            '.easel-desk button,.canvas-key',
          )) {
            const b = e.getBoundingClientRect();
            if (!b.width) continue;
            if (
              b.left < 0 ||
              b.right > innerWidth + 1 ||
              b.top < 0 ||
              b.bottom > innerHeight + 1 ||
              !e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
            )
              bad.push(e.textContent!);
            if (e.dataset.easelInk) {
              visible.push(e.dataset.easelInk);
              const range = document.createRange();
              range.selectNodeContents(e.querySelector('span')!);
              for (const rect of range.getClientRects())
                if (
                  rect.right > b.right - 1 ||
                  rect.left < b.left + 1 ||
                  rect.top < b.top ||
                  rect.bottom > b.bottom
                )
                  bad.push('text: ' + e.textContent);
              if (b.bottom > rack.bottom || b.top < rack.top)
                bad.push('outside rack: ' + e.textContent);
            }
          }
          return {
            bad,
            visible,
            beside: paper.left >= rack.right && paper.right <= innerWidth + 1 && paper.width > 100,
          };
        });
      await expect
        .poll(layout, { message: `${width}×${height} ${name}` })
        .toMatchObject({ bad: [], beside: true });
      (await layout()).visible.forEach((id) => seen.add(id));
    }
    expect(seen.size).toBe(17);
  }
});

test('a rejoined phone retains a new mixture and the dry artwork; its pad repaints in fullscreen', async ({
  page,
  browser,
}) => {
  await countRecordings(page);
  await easel(page, 'illustrated');
  const links: WebSocketRoute[] = [];
  const { phone, ctx } = await pairLesson(page, browser, (p) =>
    p.routeWebSocket(/\/socket\.io\//, (ws) => {
      ws.connectToServer();
      links.push(ws);
    }),
  );
  try {
    await tile(phone, 'turquoise').tap();
    await btn(phone, 'Peindre la pomme').tap();
    await expect(page.locator('.paper-paint')).toHaveAttribute('aria-label', 'Toile : turquoise');
    await tile(phone, 'bleu-fonce').tap();
    await expect(tile(page, 'bleu-fonce')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.classroom')).toHaveAttribute(
      'data-speaking',
      'atlas/couleurs-mot-14',
    );
    const starts = await page.evaluate(() => window.lfVoiceStarts);
    await links[0].close({ code: 1001, reason: 'Test rejoin' });
    await expect.poll(() => links.length).toBe(2);
    await expect(btn(page, 'Téléphone connecté')).toBeVisible();
    await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', '');
    await expect(tile(page, 'bleu-fonce')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.paper-paint')).toHaveAttribute('aria-label', 'Toile : turquoise');
    expect(await page.evaluate(() => window.lfVoiceStarts)).toBe(starts);
    await btn(page, 'Plein écran').click();
    await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
    await btn(phone, 'Pavé tactile').click();
    const r = (await tile(page, 'vert-clair').boundingBox())!;
    await aim(page, phone, r.x + r.width / 2, r.y + r.height / 2);
    await expect(tile(page, 'vert-clair')).toHaveAttribute('aria-pressed', 'true');
    const { x, y } = await truePoint(page, 0.7587, 0.457);
    await aim(page, phone, x, y);
    await expect
      .poll(() => pixel(page, x, y))
      .toEqual(rgb(pigments.find((p) => p.id === 'vert-clair')!.hex));
  } finally {
    await ctx.close();
  }
});

test('every shipped MP3 decodes locally in Web Audio with a finite, non-silent mono waveform', async ({
  page,
}) => {
  await page.goto('/');
  const bad = await page.evaluate(
    async (paths) => {
      const ctx = new OfflineAudioContext(1, 1, 24000),
        bad: string[] = [];
      for (const path of paths) {
        const r = await fetch(path);
        if (!r.ok) throw Error(path + ': ' + r.status);
        const clip = await ctx.decodeAudioData(await r.arrayBuffer());
        const x = clip.getChannelData(0);
        let peak = 0;
        for (const n of x) peak = Math.max(peak, Math.abs(n));
        if (
          clip.numberOfChannels !== 1 ||
          !(peak > 0.025 && peak < 0.94) ||
          clip.duration < 0.2 ||
          clip.duration > 10
        )
          bad.push(path);
      }
      return bad;
    },
    inventory.files.map((r) => r.path),
  );
  expect(bad).toEqual([]);
});

test('two quick phone volume edits use the native thumb position while room replies are in flight', async ({
  page,
  browser,
}) => {
  await easel(page, 'illustrated');
  let hold = false;
  const replies: Array<() => void> = [];
  const { ctx, phone } = await pairLesson(page, browser, (p) =>
    p.routeWebSocket(/\/socket\.io\//, (ws) => {
      ws.connectToServer().onMessage((message) => {
        if (hold) replies.push(() => ws.send(message));
        else ws.send(message);
      });
    }),
  );
  try {
    const slider = phone.getByRole('slider', { name: 'Volume de la classe', exact: true });
    await expect(slider).toHaveValue('80');
    hold = true;
    await slider.press('Home');
    await slider.press('ArrowRight');
    expect(await slider.inputValue()).toBe('5');
    hold = false;
    for (const release of replies.splice(0)) release();
    await expect(phone.locator('.volume-row span')).toHaveText('5 %');
    await phone.reload();
    await expect(slider).toHaveValue('5');
  } finally {
    hold = false;
    await ctx.close();
  }
});

test('without WAN the first listening click and each replay start one recording; rerender, navigation and mute cancel cleanly', async ({
  page,
  context,
  baseURL,
}) => {
  const issues: string[] = [],
    foreign: string[] = [];
  observe(page, issues);
  const origin = new URL(baseURL!).origin;
  await context.route(/^https?:/, (route) => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    foreign.push(route.request().url());
    return route.abort();
  });
  await meter(page);
  await countRecordings(page);
  await page.addInitScript(() => {
    window.lfFallback = 0;
    if ('speechSynthesis' in window)
      speechSynthesis.speak = () => {
        window.lfFallback++;
      };
  });
  await page.goto('/');
  const starts = () => page.evaluate(() => window.lfVoiceStarts);
  await btn(page, 'Écouter Ludo').click();
  await expect.poll(starts).toBe(1);
  await expect.poll(() => page.evaluate(() => window.probe.signals().rms)).toBeGreaterThan(0.005);
  await btn(page, 'Réglages de l’atelier').click();
  await btn(page, 'Fermer').click();
  expect(await starts()).toBe(1);
  await btn(page, 'Écouter Ludo').click();
  await expect.poll(starts).toBe(2);
  await btn(page, 'Les animaux').click();
  await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', 'atlas/animaux-intro');
  await expect.poll(() => page.evaluate(() => window.probe.signals().voices)).toBe(1);
  await btn(page, 'Couper le son').click();
  await expect.poll(() => page.evaluate(() => window.probe.signals().voices)).toBe(0);
  expect(await page.evaluate(() => window.lfFallback)).toBe(0);
  expect(foreign).toEqual([]);
  expect(issues).toEqual([]);
});
declare global {
  interface Window {
    lfVoiceStarts: number;
    lfFallback: number;
  }
}
