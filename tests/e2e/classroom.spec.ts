import { test, expect, type Browser, type Page, type WebSocketRoute } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import jsQR from 'jsqr';
import { observe } from './console';
import {openColors} from './studioDevices';

const evidence = join(tmpdir(), 'opencode', 'ludofrench-qa');
async function capture(p: Page, name: string) {
  await mkdir(evidence, { recursive: true });
  await p.evaluate(() => document.fonts.ready.then(() => true));
  await p.screenshot({ path: join(evidence, `${name}.png`), animations: 'disabled', scale: 'css' });
}
async function setup(
  screen: Page,
  browser: Browser,
  manual = false,
  transport?: (ws: WebSocketRoute) => void,
) {
  const errors: string[] = [];
  observe(screen, errors);
  await openColors(screen);
  await expect(screen).toHaveTitle('LudoFrench — Les couleurs');
  const pair = screen.getByRole('button', { name: 'Connecter le téléphone', exact: true });
  await expect(pair).toBeEnabled();
  await pair.click();
  const qr = screen.getByRole('img', { name: 'QR code pour connecter la télécommande' });
  await expect(qr).toBeVisible();
  const code = (await screen.getByTestId('session-code').innerText()).replace(/\s/g, '');
  const rgba = await qr.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    return {
      pixels: Array.from(ctx.getImageData(0, 0, c.width, c.height).data),
      width: c.width,
      height: c.height,
    };
  });
  const scanned = jsQR(Uint8ClampedArray.from(rgba.pixels), rgba.width, rgba.height)?.data;
  expect(scanned).toBeTruthy();
  const url = new URL(scanned!);
  expect(url.searchParams.get('code')).toBe(code);
  expect(url.pathname).toBe('/teacher');
  const context = await browser.newContext({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    locale: 'fr-FR',
  });
  if (transport)
    await context.routeWebSocket(/\/socket\.io\//, (ws) => {
      ws.connectToServer();
      transport(ws);
    });
  const phone = await context.newPage();
  observe(phone, errors);
  await phone.goto(manual ? `${url.origin}/teacher` : url.href);
  if (manual) {
    const field = phone.getByLabel('Code de classe', { exact: true });
    await field.fill('000000');
    await phone.getByRole('button', { name: 'Rejoindre la classe' }).click();
    await expect(phone.getByText(/Code introuvable/)).toBeVisible();
    await field.fill(code);
    await phone.getByRole('button', { name: 'Rejoindre la classe' }).click();
  }
  await expect(phone.getByText('Connecté', { exact: true })).toBeVisible();
  await expect(screen.getByRole('button', { name: 'Téléphone connecté' })).toBeVisible();
  await expect(screen.getByRole('dialog')).toHaveCount(0);
  await phone.getByRole('button',{name:'Leçon',exact:true}).click();
  return { context, phone, code, url, errors };
}

test('a dropped WebSocket automatically reconnects to the same lesson without a reload', async ({
  page,
  browser,
}) => {
  const links: WebSocketRoute[] = [];
  const { phone, context, errors } = await setup(page, browser, false, (ws) => links.push(ws));
  try {
    await phone.getByRole('button', { name: 'Suivant', exact: true }).click();
    await expect(page.locator('.stage h1')).toHaveText('rouge');
    await expect.poll(() => links.length).toBeGreaterThan(0);
    await links[0].close({ code: 1001, reason: 'Classroom transport interruption' });
    await expect.poll(() => links.length).toBeGreaterThan(1);
    await expect(phone.getByText('Connecté', { exact: true })).toBeVisible();
    await expect(phone.getByRole('heading', { name: 'Rouge', exact: true })).toBeVisible();
    await phone.getByRole('button', { name: 'Suivant', exact: true }).click();
    await expect(page.locator('.stage h1')).toHaveText('bleu');
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});

test('decoded QR → real phone remote → four words → retry, success, reveal, celebration and restart', async ({
  page,
  browser,
}) => {
  const { phone, context, errors } = await setup(page, browser);
  try {
    const next = phone.getByRole('button', { name: 'Suivant', exact: true });
    for (const [idx, color] of ['rouge', 'bleu', 'jaune', 'vert'].entries()) {
      await next.click();
      await expect(page.locator('.stage h1')).toHaveText(color);
      await expect(page.locator('.stage-art img')).toHaveJSProperty('complete', true);
      // The same example is now a real relief mesh; the illustrated mode
      // retains a matching plate if the browser cannot create WebGL2.
      await expect
        .poll(async () => {
          const lens = page.locator('.studio-lens');
          return (await lens.getAttribute('data-renderer')) === 'live'
            ? await page.locator('canvas[data-studio]').getAttribute('data-example')
            : (await page.locator('.stage-art img').getAttribute('src'))?.includes(
                  `illustrated-${color}.webp`,
                )
              ? color
              : null;
        })
        .toBe(color);
      const audio = page.waitForResponse((r) => r.url().endsWith(`/audio/${color}.mp3`) && r.ok());
      await phone.getByRole('button', { name: 'Prononcer', exact: true }).click();
      await audio;
      await expect(page.getByTestId(`swatch-${color}`)).toHaveClass(/playing/);
      if (idx === 0) {
        await capture(phone, 'teacher');
        await capture(page, 'discovery');
      }
    }
    await phone.getByRole('button', { name: 'Précédent', exact: true }).click();
    await expect(page.locator('.stage h1')).toHaveText('jaune');
    await next.click();
    await next.click();
    await expect(page.getByTestId('stage')).toHaveAttribute('data-step', '5');
    await phone.getByRole('button', { name: 'rouge', exact: true }).click();
    await expect(page.getByText('Regardons encore les pots de peinture.')).toBeVisible();
    await phone.getByRole('button', { name: 'bleu', exact: true }).click();
    await expect(page.getByText('C’est le pot bleu !')).toBeVisible();
    await next.click();
    await phone.getByRole('button', { name: 'Révéler la réponse' }).click();
    await expect(page.getByText('C’est le pot vert !')).toBeVisible();
    await capture(page, 'reveal');
    await next.click();
    await phone.getByRole('button', { name: 'rouge', exact: true }).click();
    await next.click();
    await phone.getByRole('button', { name: 'jaune', exact: true }).click();
    await Promise.all([
      page.getByTestId('celebration').waitFor({ state: 'visible' }),
      next.click(),
    ]);
    await expect(page.getByTestId('stage')).toHaveAttribute('data-step', '9');
    await expect(page.getByTestId('celebration')).toHaveText('Bravo les artistes !');
    await phone.getByRole('button', { name: 'Recommencer le jeu', exact: true }).click();
    await phone
      .getByRole('dialog')
      .getByRole('button', { name: 'Recommencer', exact: true })
      .click();
    await expect(page.getByTestId('stage')).toHaveAttribute('data-step', '5');
    await expect(phone.getByRole('button', { name: 'Révéler la réponse' })).toBeEnabled();
    await phone.getByRole('button', { name: 'Recommencer la leçon', exact: true }).click();
    await phone.getByRole('button', { name: 'Annuler', exact: true }).click();
    await expect(page.getByTestId('stage')).toHaveAttribute('data-step', '5');
    await phone.getByRole('button', { name: 'Recommencer la leçon', exact: true }).click();
    await phone
      .getByRole('dialog')
      .getByRole('button', { name: 'Recommencer', exact: true })
      .click();
    await expect(page.getByRole('button', { name: 'Commencer', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Téléphone connecté' })).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});

test('manual pairing → touch-drag and tap a real classroom answer → spotlight, mute, volume and celebration', async ({
  page,
  browser,
}) => {
  const { phone, context, errors } = await setup(page, browser, true);
  try {
    await page.getByRole('button', { name: '3 Jeu', exact: true }).click();
    await expect(phone.getByRole('heading', { name: 'Où est le bleu ?' })).toBeVisible();
    await phone.getByRole('button', { name: 'Pavé tactile', exact: true }).click();
    await phone.getByRole('button', { name: 'Spot lumineux' }).click();
    await expect(page.getByTestId('pointer-layer')).toHaveClass(/spot-on/);
    const pad = await phone.getByTestId('touchpad').boundingBox();
    const target = await page.getByTestId('swatch-bleu').boundingBox();
    expect(pad && target).toBeTruthy();
    const { width, height } = page.viewportSize()!;
    const tx = (target!.x + target!.width / 2) / width;
    const ty = (target!.y + target!.height / 2) / height;
    const x = pad!.x + pad!.width * 0.52,
      y = pad!.y + pad!.height * 0.27;
    const dx = ((tx - 0.5) * pad!.width) / 1.25,
      dy = ((ty - 0.5) * pad!.height) / 1.15;
    const cdp = await context.newCDPSession(phone);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 8; i++)
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }],
      });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect
      .poll(() =>
        page
          .getByTestId('pointer-layer')
          .evaluate((el) => parseFloat((el as HTMLElement).style.getPropertyValue('--py')) / 100),
      )
      .toBeCloseTo(ty, 2);
    await capture(phone, 'touchpad');
    await phone.touchscreen.tap(x, y);
    await expect(page.getByText('C’est le pot bleu !')).toBeVisible();
    await cdp.detach();
    await phone.getByRole('button', { name: 'Spot lumineux' }).click();
    await expect(page.getByTestId('pointer-layer')).not.toHaveClass(/spot-on/);
    await phone.getByRole('button', { name: 'Leçon', exact: true }).click();
    await phone.getByRole('button', { name: 'Couper le son', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Rétablir le son' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(phone.getByRole('button', { name: 'Prononcer', exact: true })).toBeDisabled();
    const slider = phone.getByRole('slider', { name: 'Volume de la classe' });
    await slider.focus();
    await slider.press('ArrowLeft');
    await expect(slider).toHaveValue('75');
    await expect(page.getByRole('button', { name: 'Couper le son' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await phone.getByRole('button', { name: 'Célébrer', exact: true }).click();
    await expect(page.getByTestId('celebration')).toBeVisible();
    await phone.getByRole('button', { name: 'Couper le son' }).click();
    await expect(page.getByTestId('celebration')).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});

test('independent reloads restore the room, audio unlock is honest, and a disconnected teacher cannot advance', async ({
  page,
  browser,
}) => {
  const { phone, context, code, errors } = await setup(page, browser);
  try {
    await phone.getByRole('button', { name: 'Suivant', exact: true }).click();
    await expect(page.locator('.stage h1')).toHaveText('rouge');
    await phone.reload();
    await expect(phone.getByRole('heading', { name: 'Rouge', exact: true })).toBeVisible();
    const url = page.url();
    await page.goto('about:blank');
    await expect(phone.getByText(/Écran de classe déconnecté/)).toBeVisible();
    await expect(phone.getByRole('button', { name: 'Suivant', exact: true })).toBeDisabled();
    await page.goto(url);
    await expect(page.locator('.stage h1')).toHaveText('rouge');
    await expect(phone.getByText('Connecté', { exact: true })).toBeVisible();
    await phone.getByRole('button', { name: 'Prononcer', exact: true }).click();
    await page.getByRole('button', { name: 'Activer le son en classe' }).click();
    await expect(page.getByTestId('swatch-rouge')).toHaveClass(/playing/);
    const phoneUrl = phone.url();
    await phone.goto('about:blank');
    await expect(page.getByRole('button', { name: 'Connecter le téléphone' })).toBeVisible();
    await page.getByRole('button', { name: 'Étape suivante', exact: true }).click();
    await phone.goto(phoneUrl);
    await expect(phone.getByRole('heading', { name: 'Bleu', exact: true })).toBeVisible();
    await expect(phone.locator('.class-code-small')).toContainText(
      `${code.slice(0, 3)} ${code.slice(3)}`,
    );
    await phone.getByRole('button', { name: 'Déconnecter le téléphone' }).click();
    await phone
      .getByRole('dialog')
      .getByRole('button', { name: 'Déconnecter', exact: true })
      .click();
    await expect(phone.getByRole('heading', { name: 'Rejoindre la classe' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Connecter le téléphone' })).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});

test('projector frame, local controls, fullscreen, mobile layout and reduced motion', async ({
  page,
}) => {
  const errors: string[] = [];
  observe(page, errors);
  await openColors(page);
  await expect(page.getByRole('button', { name: 'Commencer', exact: true })).toBeEnabled();
  const sizes = [
    [1440, 900],
    [1280, 720],
    [1024, 768],
    [1920, 1080],
    [844, 390],
    [393, 852],
  ];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const layout = await page.evaluate(() => ({
      x: document.documentElement.scrollWidth,
      y: document.documentElement.scrollHeight,
      images: [...document.images].every((i) => i.complete && i.naturalWidth > 0),
      overlay: !!document.querySelector('vite-error-overlay'),
    }));
    expect(layout.x).toBeLessThanOrEqual(width);
    if (width > height) expect(layout.y).toBeLessThanOrEqual(height + 1);
    expect(layout.images).toBe(true);
    expect(layout.overlay).toBe(false);
    const hero = await page.getByTestId('stage').boundingBox();
    const cta = await page.getByRole('button', { name: 'Commencer', exact: true }).boundingBox();
    expect(cta!.y + cta!.height).toBeLessThanOrEqual(hero!.y + hero!.height);
    if (width === 1440 || width === 393 || height === 390)
      await capture(page, `classroom-${width}x${height}`);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole('button', { name: 'Plein écran', exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === document.getElementById('root')))
    .toBe(true);
  await expect(page.getByRole('button', { name: 'Quitter le plein écran' })).toBeVisible();
  await page.getByRole('button', { name: 'Quitter le plein écran' }).click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
  await page.getByRole('button', { name: 'Commencer', exact: true }).click();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.stage h1')).toHaveText('bleu');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: '4 Bravo !', exact: true }).click();
  await expect(page.getByTestId('celebration')).toBeVisible();
  await expect(page.locator('.celebration i')).toHaveCount(0);
  await expect(page.locator('.bravo-ribbon')).toHaveCSS('animation-name', 'none');
  await page.getByRole('button', { name: 'Recommencer', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Recommencer', exact: true }).click();
  await expect(page.getByTestId('stage')).toHaveAttribute('data-step', '0');
  expect(errors).toEqual([]);
});
