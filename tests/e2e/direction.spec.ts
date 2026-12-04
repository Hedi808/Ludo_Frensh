import { test, expect, type Browser, type Page } from '@playwright/test';
import { meter } from './audioProbe';
import {openColors} from './studioDevices';
const b = (p: Page, n: string) => p.getByRole('button', { name: n, exact: true });
const cast = (p: Page) => p.locator('canvas[data-studio=live]');
async function remote(page: Page, browser: Browser) {
  await b(page, 'Connecter le téléphone').click();
  const href = await page.getByRole('link', { name: 'Ouvrir' }).getAttribute('href');
  const ctx = await browser.newContext({
    viewport: { width: 393, height: 852 },
    isMobile: true,
    hasTouch: true,
  });
  const phone = await ctx.newPage();
  await phone.goto(href!);
  await expect(phone.getByText('Connecté', { exact: true })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await b(phone,'Leçon').click();
  return { ctx, phone };
}
async function slider(p: Page, label: string, value: number) {
  const r = p.getByRole('slider', { name: label, exact: true });
  await r.press('Home');
  await expect(r).toHaveValue('0');
  for (let v = 5; v <= value; v += 5) {
    await r.press('ArrowRight');
    await expect(r).toHaveValue(String(v));
  }
}
test('audio output, jaw, true end, replay, music ducking controls, pause, stop and local reactivation', async ({
  page,
  browser,
}) => {
  await meter(page);
  await openColors(page);
  await expect(cast(page)).toBeVisible();
  const { ctx, phone } = await remote(page, browser);
  try {
    await b(phone, 'Prononcer').click();
    await expect(phone.getByText('Ludo parle')).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.probe.signals().rms)).toBeGreaterThan(0.008);
    await expect.poll(() => cast(page).getAttribute('data-jaw').then(Number)).toBeGreaterThan(15);
    await expect.poll(() => page.evaluate(() => window.probe.signals().duck)).toBeLessThan(0.5);
    await b(phone, 'Célébrer').click();
    await expect(cast(page)).toHaveAttribute('data-mood', 'cheer');
    await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', 'intro');
    await b(phone, 'Prononcer').click();
    await b(phone, 'Prononcer').click();
    await expect.poll(() => page.evaluate(() => window.probe.signals().voices)).toBe(1);
    await b(phone, 'Couper le son').click();
    await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', '');
    await expect.poll(() => page.evaluate(() => window.probe.signals().nodes)).toBe(0);
    await expect.poll(() => page.evaluate(() => window.probe.signals().duck)).toBeGreaterThan(0.95);
    await expect.poll(() => cast(page).getAttribute('data-jaw').then(Number)).toBeLessThan(2);
    await b(phone, 'Rétablir le son').click();
    await phone.getByText('Réglages du son', { exact: true }).click();
    await slider(phone, 'Souffle de l’atelier', 70);
    await b(phone, 'Activer la musique').click();
    await expect.poll(() => page.evaluate(() => window.probe.signals().beds)).toBe(2);
    await slider(phone, 'Boîte à musique', 0);
    await expect.poll(() => page.evaluate(() => window.probe.signals().beds)).toBe(1);
    await slider(phone, 'Boîte à musique', 20);
    await expect.poll(() => page.evaluate(() => window.probe.signals().beds)).toBe(2);
    await slider(phone, 'Voix de Ludo', 0);
    await expect(b(phone, 'Prononcer')).toBeDisabled();
    await slider(phone, 'Voix de Ludo', 90);
    await slider(phone, 'Gestes et pinceau', 0);
    await b(phone, 'Mode calme').click();
    await expect.poll(() => page.evaluate(() => window.probe.signals().beds)).toBe(0);
    await b(phone, 'Prononcer').click();
    await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', 'intro');
    await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', '', {
      timeout: 8000,
    });
    await expect.poll(() => page.evaluate(() => window.probe.signals().nodes)).toBe(0);
    await page.evaluate(() => window.probe.suspend());
    await b(phone, 'Prononcer').click();
    await b(page, 'Activer le son en classe').click();
    await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', 'intro');
    await b(phone, 'Arrêter le son').click();
    await expect.poll(() => page.evaluate(() => window.probe.signals().nodes)).toBe(0);
  } finally {
    await ctx.close();
  }
});
test('a paused reward stays dismissed; changing pigment during a stroke affects only the next take', async ({
  page,
  browser,
}) => {
  await openColors(page);
  await expect(cast(page)).toBeVisible();
  const { ctx, phone } = await remote(page, browser);
  try {
    await b(phone, 'Célébrer').click();
    await expect(page.getByTestId('celebration')).toBeVisible();
    await b(phone, 'Pause des animations').click();
    await expect(page.getByTestId('celebration')).toHaveCount(0);
    await b(phone, 'Reprendre').click();
    await expect(cast(page)).toHaveAttribute('data-mood', 'idle');
    await b(page, '2 Découverte').click();
    await b(phone, 'Ouvrir la démonstration').click();
    await b(phone, 'rouge').click();
    await b(page, 'Peindre').click();
    await expect(cast(page)).toHaveAttribute('data-mood', 'paint');
    await b(phone, 'bleu').click();
    await expect(page.getByTestId('swatch-bleu')).toHaveAttribute('aria-pressed', 'true');
    await expect(cast(page)).toHaveAttribute('data-ink', 'rouge');
    await expect(cast(page)).toHaveAttribute('data-paint', '100');
    await b(page, 'Repeindre').click();
    await expect(cast(page)).toHaveAttribute('data-ink', 'bleu');
    await expect(page.getByTestId('stage')).toHaveAttribute('data-step', '1');
    const fetched = await phone.evaluate(() =>
      performance.getEntriesByType('resource').map((r) => new URL(r.name).pathname),
    );
    expect(
      fetched.filter((url) => /\/audio\/|\.glb$|LiveStudio|\/assets\/Classroom/.test(url)),
    ).toEqual([]);
  } finally {
    await ctx.close();
  }
});
test('each brush reaches its own relief; restart and pause interrupt the take without old paint or sounds', async ({
  page,
  browser,
}) => {
  await openColors(page);
  await expect(cast(page)).toBeVisible();
  const { ctx, phone } = await remote(page, browser);
  try {
    await b(page, '2 Découverte').click();
    for (const c of ['rouge', 'bleu', 'jaune', 'vert']) {
      await b(phone, 'Ouvrir la démonstration').click();
      await b(phone, c).click();
      await b(page, 'Peindre').click();
      const errors = await page.evaluate(
        () =>
          new Promise<number[]>((resolve) => {
            const samples: number[] = [];
            const el = document.querySelector<HTMLCanvasElement>('canvas[data-studio]')!;
            const tick = () => {
              if (
                el.dataset.contact &&
                Number(el.dataset.paint) > 38 &&
                Number(el.dataset.paint) < 87
              )
                samples.push(Number(el.dataset.contact));
              if (Number(el.dataset.paint) >= 100) resolve(samples);
              else requestAnimationFrame(tick);
            };
            tick();
          }),
      );
      expect(errors.length).toBeGreaterThan(5);
      expect(Math.max(...errors)).toBeLessThan(0.11);
      if (c !== 'vert') await b(phone, 'Suivant').click();
    }
    await b(page, 'Repeindre').click();
    await b(phone, 'Pause des animations').click();
    // The phone click returns before the server round trip and the next GPU
    // frame. Capture the held percentage only once the projected take is paused.
    await expect(b(page, 'Repeindre')).toBeDisabled();
    await expect(cast(page)).toHaveAttribute('data-mood', 'idle');
    const frozen = await cast(page).getAttribute('data-paint');
    await phone.reload();
    await expect(b(phone, 'Reprendre')).toBeVisible();
    expect(await cast(page).getAttribute('data-paint')).toBe(frozen);
    await b(phone, 'Reprendre').click();
    await b(phone, 'Recommencer la leçon').click();
    await phone.getByRole('dialog').getByRole('button', { name: 'Recommencer' }).click();
    await expect(cast(page)).toHaveAttribute('data-ink', '');
    await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', '');
    await expect(page.getByTestId('stage')).toHaveAttribute('data-step', '0');
  } finally {
    await ctx.close();
  }
});
test('skip, rapid navigation, connection recovery and successive classrooms do not resurrect cues', async ({
  page,
  browser,
}) => {
  await openColors(page);
  const { ctx, phone } = await remote(page, browser);
  try {
    await b(phone, 'Prononcer').click();
    await b(phone, 'Célébrer').click();
    await expect(page.getByTestId('celebration')).toBeVisible();
    await b(phone, 'Passer le geste').click();
    await expect(page.getByTestId('celebration')).toHaveCount(0);
    await expect(cast(page)).toHaveAttribute('data-mood', 'idle');
    await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', '');
    await b(page, '3 Jeu').click();
    await b(phone, 'Prononcer').click();
    await b(phone, 'Suivant').click();
    await b(phone, 'Suivant').click();
    await expect(page.getByTestId('stage')).toHaveAttribute('data-step', '7');
    await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', '');
    await expect(cast(page)).toHaveAttribute('data-focus', 'audience');
    await b(phone, 'rouge').click();
    await expect(cast(page)).toHaveAttribute('data-mood', 'cheer');
    await page.reload();
    await expect(cast(page)).toBeVisible();
    await expect(page.getByTestId('celebration')).toHaveCount(0);
    await expect(cast(page)).not.toHaveAttribute('data-mood', 'cheer');
    await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', '');
    const second = await browser.newPage();
    try {
      await openColors(second);
      await expect(second.getByTestId('stage')).toHaveAttribute('data-step', '0');
      await expect(second.locator('.classroom')).toHaveAttribute('data-speaking', '');
    } finally {
      await second.close();
    }
  } finally {
    await ctx.close();
  }
});
test('illustrated speech follows output, a failed decode stays silent, calm and keyboard preserve the lesson', async ({
  page,
  browser,
}) => {
  await page.addInitScript(() => localStorage.setItem('lf:graphics:v2', 'illustrated'));
  await openColors(page);
  const { ctx, phone } = await remote(page, browser);
  try {
    await page.route('**/audio/directed/intro.mp3', (r) => r.abort());
    await b(phone, 'Prononcer').click();
    await expect(page.locator('.studio-speech')).toHaveAttribute('data-voice', 'true');
    await b(phone, 'Arrêter le son').click();
    await b(phone, 'Mode calme').click();
    await expect(page.locator('.classroom')).toHaveAttribute('data-calm', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('stage')).toHaveAttribute('data-step', '1');
    await page.route('**/audio/rouge.mp3', (r) =>
      r.fulfill({ contentType: 'audio/mpeg', body: 'not audio' }),
    );
    await b(phone, 'Prononcer').click();
    await expect(page.getByText(/ne s’est pas chargé/)).toBeVisible();
    await expect(page.locator('.studio-speech')).toHaveAttribute('data-voice', 'false');
    await expect(page.locator('canvas')).toHaveCount(0);
  } finally {
    await ctx.close();
  }
});
