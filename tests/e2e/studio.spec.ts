import { test, expect, type Page, type Browser } from '@playwright/test';
import { observe } from './console';
import {pixel} from './pixel';

async function pair(screen: Page, browser: Browser) {
  await screen.getByRole('button', { name: 'Connecter le téléphone', exact: true }).click();
  const href = await screen.getByRole('link', { name: 'Ouvrir' }).getAttribute('href');
  const ctx = await browser.newContext({
    viewport: { width: 393, height: 852 },
    isMobile: true,
    hasTouch: true,
  });
  const phone = await ctx.newPage();
  await phone.goto(href!);
  await expect(phone.getByText('Connecté', { exact: true })).toBeVisible();
  await expect(screen.getByRole('dialog')).toHaveCount(0);
  return { ctx, phone };
}
const gl = (p: Page) => p.locator('canvas[data-studio="live"]');

test('a local mouse selects the physical pot and paints an actual green region on the rendered canvas',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');await expect(gl(page)).toBeVisible();await page.getByRole('button',{name:'Commencer',exact:true}).click();await page.getByRole('button',{name:'Peindre',exact:true}).click();
  const pot=await truePoint(page,.81062,.8172);await page.mouse.move(pot.x,pot.y);await expect(gl(page)).toHaveAttribute('data-hover','vert');await page.mouse.click(pot.x,pot.y);await expect(page.getByTestId('swatch-vert')).toHaveAttribute('aria-pressed','true');
  const sheet=await truePoint(page,.7587,.457);const before=await pixel(page,sheet.x,sheet.y);await page.mouse.click(sheet.x,sheet.y);await expect(gl(page)).toHaveAttribute('data-ink','vert');
  const after=await pixel(page,sheet.x,sheet.y);expect(after[1]).toBeGreaterThan(after[0]*1.15);expect(after[1]).toBeGreaterThan(after[2]*1.08);expect(after).not.toEqual(before);
});
async function truePoint(p: Page, x: number, y: number) {
  const box = (await p.locator('.stage-world').boundingBox())!;
  return { x: box.x + box.width * x, y: box.y + box.height * y };
}
async function aim(screen: Page, phone: Page, x: number, y: number) {
  const actual = await screen.getByTestId('pointer-layer').evaluate((el) => {
    const s = getComputedStyle(el);
    return [
      parseFloat(s.getPropertyValue('--px')) / 100,
      parseFloat(s.getPropertyValue('--py')) / 100,
      innerWidth,
      innerHeight,
    ];
  });
  const pad = phone.getByTestId('touchpad');
  await pad.scrollIntoViewIfNeeded();
  const r = (await pad.boundingBox())!;
  const dx = ((x / actual[2] - actual[0]) * r.width) / 1.25,
    dy = ((y / actual[3] - actual[1]) * r.height) / 1.15;
  const startX = r.x + r.width * (dx < 0 ? 0.78 : 0.22),
    startY = r.y + r.height * (dy < 0 ? 0.78 : 0.22);
  await phone.mouse.move(startX, startY);
  await phone.mouse.down();
  await phone.mouse.move(startX + dx, startY + dy, { steps: 8 });
  await phone.mouse.up();
  await expect
    .poll(() =>
      screen
        .getByTestId('pointer-layer')
        .evaluate((el) => parseFloat((el as HTMLElement).style.getPropertyValue('--px')) / 100),
    )
    .toBeCloseTo(x / actual[2], 2);
  await phone.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
}
test('live pots and canvas: remote raycast in window, fullscreen and resized viewport', async ({
  page,
  browser,
}) => {
  test.setTimeout(80_000);
  const issues: string[] = [];
  observe(page, issues);
  await page.goto('/');
  await expect(gl(page)).toBeVisible();
  const { ctx, phone } = await pair(page, browser);
  try {
    await page.getByRole('button', { name: '3 Jeu' }).click();
    await phone.getByRole('button', { name: 'Pavé tactile', exact: true }).click();
    const wrong = await truePoint(page, 0.18938, 0.815);
    await aim(page, phone, wrong.x, wrong.y);
    await expect(page.getByText('Regardons encore les pots de peinture.')).toBeVisible();
    await expect(gl(page)).toHaveAttribute('data-mood', 'encourage');
    await page.getByRole('button', { name: 'Plein écran', exact: true }).click();
    await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
    const right = await truePoint(page, 0.39646, 0.815);
    await aim(page, phone, right.x, right.y);
    await expect(page.getByText('C’est le pot bleu !')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
    await expect(page.getByRole('button', { name: 'Plein écran', exact: true })).toBeVisible();
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.getByRole('button', { name: '2 Découverte' }).click();
    await page.getByRole('button', { name: 'Peindre', exact: true }).click();
    const pot = await truePoint(page, 0.60354, 0.815);
    await aim(page, phone, pot.x, pot.y);
    await expect(page.getByTestId('swatch-jaune')).toHaveAttribute('aria-pressed', 'true');
    const sheet = await truePoint(page, 0.7587, 0.4506);
    await aim(page, phone, sheet.x, sheet.y);
    await expect(gl(page)).toHaveAttribute('data-ink', 'jaune');
    await expect(gl(page)).toHaveAttribute('data-paint', '100');
    expect(
      await phone.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .map((r) => r.name)
          .filter((n) => n.includes('LiveStudio') || n.endsWith('.glb')),
      ),
    ).toEqual([]);
    expect(issues).toEqual([]);
  } finally {
    await ctx.close();
  }
});

test('teacher can paint, interrupt, resume, repeat, clear, hide a reveal and revise', async ({
  page,
  browser,
}) => {
  test.setTimeout(75_000);
  await page.goto('/');
  await expect(gl(page)).toBeVisible();
  const { ctx, phone } = await pair(page, browser);
  try {
    await phone.getByRole('button', { name: 'Suivant', exact: true }).click();
    await phone.getByRole('button', { name: 'Ouvrir la démonstration' }).click();
    await phone.getByRole('button', { name: 'vert', exact: true }).click();
    await phone.getByRole('button', { name: 'Peindre la pomme' }).click();
    await expect(gl(page)).toHaveAttribute('data-mood', 'paint');
    await phone.getByRole('button', { name: 'Pause des animations' }).click();
    await expect(gl(page)).toHaveAttribute('data-mood', 'idle');
    const a = await gl(page).getAttribute('data-paint');
    expect(Number(a)).toBeLessThan(100);
    await phone.reload();
    await expect(phone.getByRole('button', { name: 'Reprendre', exact: true })).toBeVisible();
    expect(await gl(page).getAttribute('data-paint')).toBe(a);
    await phone.getByRole('button', { name: 'Reprendre', exact: true }).click();
    await expect(gl(page)).toHaveAttribute('data-paint', '100');
    await phone.getByRole('button', { name: 'Repeindre', exact: true }).click();
    await expect(gl(page)).toHaveAttribute('data-mood', 'paint');
    await phone.getByRole('button', { name: 'Effacer la toile' }).click();
    await expect(gl(page)).toHaveAttribute('data-ink', '');
    await phone.getByRole('button', { name: 'Retour à la leçon' }).click();
    await expect(page.getByTestId('stage')).toHaveAttribute('data-activity', 'guide');
    await page.getByRole('button', { name: '3 Jeu' }).click();
    await phone.getByRole('button', { name: 'Révéler la réponse' }).click();
    await phone.getByRole('button', { name: 'Masquer la réponse' }).click();
    await expect(page.getByTestId('swatch-bleu')).toBeEnabled();
    await page.getByRole('button', { name: '4 Bravo !' }).click();
    await phone.getByRole('button', { name: 'Réviser les couleurs' }).click();
    await phone.getByRole('button', { name: 'jaune', exact: true }).click();
    await expect(page.getByTestId('swatch-jaune')).toHaveClass(/playing/);
    await phone.getByRole('button', { name: 'Arrêter le son' }).click();
    await expect(page.getByTestId('swatch-jaune')).not.toHaveClass(/playing/);
  } finally {
    await ctx.close();
  }
});

test('all four projector sizes expose every answer, objective and feedback, windowed and native', async ({
  page,
}) => {
  test.setTimeout(70_000);
  await page.goto('/');
  await expect(gl(page)).toBeVisible();
  await page.getByRole('button', { name: '3 Jeu' }).click();
  for (const [w, h] of [
    [1280, 720],
    [1366, 768],
    [1920, 1080],
    [2560, 1440],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    for (const full of [false, true]) {
      if (full) await page.getByRole('button', { name: 'Plein écran', exact: true }).click();
      await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(full);
      const audit = await page.evaluate(() => {
        const root = document.documentElement;
        const nodes = document.querySelectorAll<HTMLElement>(
          '.slate-copy h1,.stage-description,.swatch,.slate-actions button,.studio-speech',
        );
        return {
          scroll: root.scrollWidth > innerWidth || root.scrollHeight > innerHeight,
          inside: [...nodes].every((e) => {
            const r = e.getBoundingClientRect();
            return (
              r.width > 0 &&
              r.height > 0 &&
              r.left >= 0 &&
              r.right <= innerWidth + 1 &&
              r.top >= 0 &&
              r.bottom <= innerHeight + 1
            );
          }),
          hits: [...document.querySelectorAll('.swatch')].every((e) => {
            const r = e.getBoundingClientRect();
            return (
              document
                .elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
                ?.closest('.swatch') === e
            );
          }),
        };
      });
      expect(audit).toEqual({ scroll: false, inside: true, hits: true });
      if (full) await page.getByRole('button', { name: 'Quitter le plein écran' }).click();
    }
  }
});

test('fullscreen policy and rejected promise both offer an honest, escapable fallback', async ({
  page,
}) => {
  await page.context().addInitScript(() => localStorage.setItem('lf:graphics:v2', 'illustrated'));
  await page.route('**/restricted', (route) =>
    route.fulfill({
      contentType: 'text/html',
      headers: { 'Permissions-Policy': 'fullscreen=()' },
      body: '<iframe src="/" style="width:95vw;height:90vh"></iframe>',
    }),
  );
  await page.goto('/restricted');
  const f = page.frameLocator('iframe');
  await f.getByRole('button', { name: 'Plein écran', exact: true }).click();
  await expect(f.locator('.classroom')).toHaveAttribute('data-presentation', 'viewport');
  await expect(f.getByText(/Le plein écran natif est indisponible/)).toBeVisible();
  expect(await page.frames()[1].evaluate(() => !!document.fullscreenElement)).toBe(false);
  await page.keyboard.press('Escape');
  await expect(f.locator('.classroom')).toHaveAttribute('data-presentation', 'window');
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () =>
      Promise.reject(new DOMException('Denied', 'NotAllowedError'));
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Plein écran', exact: true }).click();
  await expect(page.getByText(/Le navigateur a refusé le plein écran/)).toBeVisible();
  await page.getByRole('button', { name: 'Quitter le mode immersif' }).click();
  await expect(page.locator('.classroom')).toHaveAttribute('data-presentation', 'window');
});

test('quality settings switch real renderers; reduced motion, context loss and illustrated painting remain usable', async ({
  page,
}) => {
  test.setTimeout(75_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(gl(page)).toBeVisible();
  const quality = async (name: string) => {
    await page.getByRole('button', { name: 'Réglages de l’atelier' }).click();
    await page.getByRole('button', { name, exact: true }).click();
    await page.getByRole('button', { name: 'Fermer', exact: true }).click();
  };
  for (const name of ['Haute', 'Légère', 'Équilibrée']) {
    await quality(name);
    await expect(gl(page)).toBeVisible();
  }
  await gl(page).evaluate((c: HTMLCanvasElement) =>
    c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext(),
  );
  await expect(page.locator('.studio-lens')).toHaveAttribute('data-renderer', 'illustrated');
  await quality('Illustrée');
  await page.reload();
  await expect(page.locator('.studio-lens')).toHaveAttribute('data-renderer', 'illustrated');
  expect(await page.locator('canvas').count()).toBe(0);
  await page.getByRole('button', { name: 'Commencer' }).click();
  await page.getByRole('button', { name: 'Peindre', exact: true }).click();
  await page.getByTestId('swatch-rouge').focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Appliquer la peinture sur la toile' }).click();
  await expect(page.locator('.paper-paint')).toHaveAttribute('aria-label', 'Toile : rouge');
  await expect(page.locator('#paint-region rect')).toHaveAttribute('y', '0');
});

test('a browser with no WebGL2 can join and teach from the first frame', async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      name: string,
      ...args: unknown[]
    ) {
      return name === 'webgl2' ? null : Reflect.apply(real, this, [name, ...args]);
    } as typeof real;
  });
  await page.goto('/');
  await expect(page.locator('.studio-lens')).toHaveAttribute('data-renderer', 'illustrated');
  await page.getByRole('button', { name: 'Commencer', exact: true }).click();
  await expect(page.locator('.stage h1')).toHaveText('rouge');
});
