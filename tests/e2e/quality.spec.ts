import { test, expect, type Page, type WebSocketRoute } from '@playwright/test';
import { PAINT_MS } from '../../shared/lesson';
import type { Color, Lesson } from '../../shared/lesson';
import type { RoomView } from '../../shared/protocol';
import { aim, pairLesson as pair, truePoint, openColors } from './studioDevices';
import { pixel } from './pixel';
import { observe } from './console';

const names = {
  low: 'Légère',
  balanced: 'Équilibrée',
  high: 'Haute',
  illustrated: 'Illustrée',
} as const;
type Mode = keyof typeof names;
const modes = Object.keys(names) as Mode[];
const pots = { rouge: 0.18938, bleu: 0.39646, jaune: 0.60354, vert: 0.81062 };
const colors = Object.keys(pots) as Color[];
const b = (p: Page, n: string) => p.getByRole('button', { name: n, exact: true });
const lens = (p: Page) => p.locator('.studio-lens');
const ink = (p: Page) => p.locator('#paint-region rect');
const live = (p: Page) => p.locator('canvas[data-studio=live]');
test.use({ hasTouch: true });

// Observe the public snapshots that the production server actually broadcast.
// Do not drive the reducer, replace state, or log room codes or session tickets.
function roomTraffic(p: Page) {
  let lesson: Lesson | undefined,
    connections = 0;
  const commands: string[] = [];
  p.on('websocket', (ws) => {
    if (!ws.url().includes('/socket.io/')) return;
    connections++;
    ws.on('framereceived', ({ payload }) => {
      const text = String(payload);
      if (text.startsWith('42["view",')) lesson = (JSON.parse(text.slice(2))[1] as RoomView).lesson;
    });
    ws.on('framesent', ({ payload }) => {
      const text = String(payload);
      if (text.startsWith('42["command",')) commands.push(JSON.parse(text.slice(2))[1].type);
    });
  });
  return {
    state: () => lesson,
    connections: () => connections,
    count: (name: string) => commands.filter((c) => c === name).length,
  };
}
async function boot(p: Page, q: Mode) {
  await p.addInitScript((q) => {
    if (!localStorage.getItem('lf:graphics:v2')) localStorage.setItem('lf:graphics:v2', q);
  }, q);
  await openColors(p);
  await expect(lens(p)).toHaveAttribute(
    'data-renderer',
    q === 'illustrated' ? 'illustrated' : 'live',
  );
  await expect(b(p, 'Commencer')).toBeEnabled();
}
async function quality(p: Page, q: Mode) {
  await b(p, 'Réglages de l’atelier').click();
  await b(p, names[q]).click();
  await expect(b(p, names[q])).toHaveAttribute('aria-pressed', 'true');
  await b(p, 'Fermer').click();
  await expect(lens(p)).toHaveAttribute(
    'data-renderer',
    q === 'illustrated' ? 'illustrated' : 'live',
  );
  await expect(p.locator('.live-glass canvas')).toHaveCount(q === 'illustrated' ? 0 : 1);
}
async function press(p: Page, u: number, v: number, touch = false) {
  const { x, y } = await truePoint(p, u, v);
  if (touch) await p.touchscreen.tap(x, y);
  else await p.mouse.click(x, y);
}
function hasPigment([r, g, b]: number[], c: Color) {
  switch (c) {
    case 'rouge':
      return r > g * 1.3 && r > b * 1.25;
    case 'bleu':
      return b > r * 1.25 && b > g * 1.12;
    case 'jaune':
      return r > b * 1.4 && g > b * 1.2;
    case 'vert':
      return g > r * 1.12 && g > b * 1.08;
  }
}
async function artFinished(p: Page, q: Mode, c: Color) {
  if (q === 'illustrated') {
    await expect(ink(p)).toHaveAttribute('y', '0');
    await expect(p.locator('.paper-paint')).toHaveAttribute('aria-label', 'Toile : ' + c);
  } else {
    await expect(live(p)).toHaveAttribute('data-ink', c);
    // Reduced motion draws the completed relief on demand, without ticking
    // the server-time debug percentage for another two seconds.
    await expect(p.getByTestId('stage')).toHaveAttribute('data-paint-phase', 'done');
  }
  const { x, y } = await truePoint(p, 0.7587, 0.457);
  await expect.poll(async () => hasPigment(await pixel(p, x, y), c)).toBe(true);
}

for (const q of modes) {
  test(`${q}: object picks, rendered pigments and teacher controls`, async ({ page, browser }) => {
    test.setTimeout(90_000);
    const traffic = roomTraffic(page),
      issues: string[] = [];
    observe(page, issues);
    await boot(page, q);
    const { phone, ctx } = await pair(page, browser);
    try {
      await b(phone, 'Suivant').click();
      await b(phone, 'Ouvrir la démonstration').click();
      for (const [i, c] of colors.entries()) {
        const swatches = traffic.count('swatch'),
          takes = traffic.count('applyPaint');
        if (c === 'vert') {
          await b(phone, 'Pavé tactile').click();
          const pot = await truePoint(page, pots[c], 0.818);
          await aim(page, phone, pot.x, pot.y);
        } else await press(page, pots[c], 0.818, i % 2 === 1);
        await expect(page.getByTestId('swatch-' + c)).toHaveAttribute('aria-pressed', 'true');
        await expect(page.getByTestId('swatch-' + c)).toHaveClass(/selected/);
        await expect.poll(() => traffic.state()?.pigment).toBe(c);
        if (i) expect(traffic.state()?.stroke?.color).toBe(colors[i - 1]);
        if (c === 'vert') {
          const sheet = await truePoint(page, 0.7587, 0.457);
          await aim(page, phone, sheet.x, sheet.y);
          await b(phone, 'Leçon').click();
        } else await press(page, 0.7587, 0.457, i % 2 === 1);
        await expect.poll(() => traffic.state()?.stroke?.take).toBe(i + 1);
        await artFinished(page, q, c);
        expect(traffic.count('swatch')).toBe(swatches + 1);
        expect(traffic.count('applyPaint')).toBe(takes + 1);
        await expect(b(phone, c)).toHaveAttribute('aria-pressed', 'true');
      }
      await b(phone, 'Pause des animations').click();
      await expect(b(page, 'Repeindre')).toBeDisabled();
      const before = traffic.count('applyPaint');
      await press(page, 0.7587, 0.457);
      await b(phone, 'Reprendre').click();
      await expect(b(page, 'Repeindre')).toBeEnabled();
      expect(traffic.count('applyPaint')).toBe(before);
      await b(phone, 'Couper le son').click();
      await expect(b(page, 'Rétablir le son')).toBeVisible();
      await b(phone, 'Rétablir le son').click();
      await b(phone, 'Prononcer').click();
      await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', 'vert');
      await b(phone, 'Arrêter le son').click();
      await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', '');
      await b(phone, 'Célébrer').click();
      await expect(page.getByTestId('celebration')).toBeVisible();
      await b(phone, 'Passer le geste').click();
      await expect(page.getByTestId('celebration')).toHaveCount(0);
      await b(phone, 'Recommencer la leçon').click();
      await b(phone, 'Recommencer').click();
      await expect(b(page, 'Commencer')).toBeEnabled();
      await expect(b(page, 'Téléphone connecté')).toBeVisible();
      expect(issues).toEqual([]);
    } finally {
      await ctx.close();
    }
  });

  test(`${q}: artwork and phone canvas hits at four sizes, windowed and fullscreen`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(90_000);
    const traffic = roomTraffic(page),
      issues: string[] = [];
    observe(page, issues);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await boot(page, q);
    const { ctx, phone } = await pair(page, browser, (p) => observe(p, issues));
    try {
      await b(page, 'Commencer').click();
      await b(page, 'Peindre').click();
      await b(phone, 'Pavé tactile').click();
      let i = 0;
      for (const [width, height] of [
        [1280, 720],
        [1366, 768],
        [1920, 1080],
        [2560, 1440],
      ]) {
        await page.setViewportSize({ width, height });
        for (const full of [false, true]) {
          if (full) await b(page, 'Plein écran').click();
          await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(full);
          const layout = () =>
            page.evaluate(() => {
              const root = document.documentElement,
                controls = [
                  ...document.querySelectorAll<HTMLButtonElement>(
                    '.swatch,.canvas-key,.slate-actions button,.header-tools button,.hud-icon',
                  ),
                ];
              return {
                fit: root.scrollWidth <= innerWidth && root.scrollHeight <= innerHeight,
                blocked: controls
                  .filter((el) => {
                    const r = el.getBoundingClientRect();
                    return !(
                      r.width > 0 &&
                      r.height > 0 &&
                      r.left >= 0 &&
                      r.top >= 0 &&
                      r.right <= innerWidth + 1 &&
                      r.bottom <= innerHeight + 1 &&
                      document
                        .elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
                        ?.closest('button') === el
                    );
                  })
                  .map((el) => el.getAttribute('aria-label') || el.textContent),
              };
            });
          // Fullscreen state and the compositor's resized hit-test tree need
          // not land in the same frame. Test the settled layout at this size.
          await expect
            .poll(layout, { message: `${q} ${width}×${height}, fullscreen=${full}` })
            .toEqual({ fit: true, blocked: [] });
          const c = colors[i % 4];
          await press(page, pots[c], 0.818);
          await expect(page.getByTestId('swatch-' + c)).toHaveAttribute('aria-pressed', 'true');
          const sheet = await truePoint(page, 0.777, 0.47);
          await aim(page, phone, sheet.x, sheet.y);
          await expect.poll(() => traffic.state()?.stroke?.take).toBe(++i);
          await artFinished(page, q, c);
          if (full) await b(page, 'Quitter le plein écran').click();
        }
      }
      expect(issues).toEqual([]);
    } finally {
      await ctx.close();
    }
  });
}

for (const start of ['high', 'illustrated'] as const) {
  test(`from ${start}: switch renderer during application, preserve a held take and continue`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(80_000);
    const traffic = roomTraffic(page),
      issues: string[] = [];
    observe(page, issues);
    await boot(page, start);
    let phoneSockets = 0;
    const { ctx, phone } = await pair(page, browser, (p) => {
      observe(p, issues);
      p.on('websocket', () => phoneSockets++);
    });
    try {
      await b(phone, 'Suivant').click();
      await b(phone, 'Ouvrir la démonstration').click();
      await press(page, pots.vert, 0.818);
      await expect(b(phone, 'vert')).toHaveAttribute('aria-pressed', 'true');
      const birth = await page.evaluate(() => performance.timeOrigin),
        connections = traffic.connections();
      // Start the switch during a running stroke. The phone holds it at partial
      // application independently of the speed of GPU initialization.
      await press(page, 0.7587, 0.457);
      await expect.poll(() => traffic.state()?.stroke?.take).toBe(1);
      const first = traffic.state()!.stroke!;
      if (start === 'high')
        await expect
          .poll(() => live(page).getAttribute('data-paint').then(Number), { intervals: [20] })
          .toBeGreaterThan(38);
      else
        await expect
          .poll(() => ink(page).getAttribute('y').then(Number), { intervals: [20] })
          .toBeLessThan(97);
      const next = start === 'high' ? 'illustrated' : 'low';
      await Promise.all([
        quality(page, next),
        (async () => {
          await expect
            .poll(() => Date.now() - first.since!, { intervals: [25] })
            .toBeGreaterThan(1120);
          await b(phone, 'Pause des animations').click();
        })(),
      ]);
      await expect.poll(() => traffic.state()?.paused).toBe(true);
      const held = traffic.state()!.stroke!;
      expect(held.elapsed).toBeGreaterThan(640);
      expect(held.elapsed).toBeLessThan(1755);
      for (const q of (start === 'high'
        ? ['illustrated', 'low', 'balanced', 'high', 'illustrated', 'low']
        : ['low', 'balanced', 'high', 'illustrated', 'low']) as Mode[]) {
        await quality(page, q);
        expect(traffic.state()?.stroke).toEqual(held);
        expect(traffic.state()?.step).toBe(1);
        await expect(b(phone, 'vert')).toHaveAttribute('aria-pressed', 'true');
        if (q === 'illustrated') {
          const y = Number(await ink(page).getAttribute('y'));
          expect(y).toBeGreaterThan(0);
          expect(y).toBeLessThan(100);
        } else
          await expect(live(page)).toHaveAttribute(
            'data-paint',
            String(Math.round((held.elapsed / PAINT_MS) * 100)),
          );
      }
      await b(phone, 'Reprendre').click();
      await artFinished(page, 'low', 'vert');
      await quality(page, 'balanced');
      await artFinished(page, 'balanced', 'vert');
      await press(page, pots.bleu, 0.818);
      await expect(b(phone, 'bleu')).toHaveAttribute('aria-pressed', 'true');
      await press(page, 0.7587, 0.457);
      await artFinished(page, 'balanced', 'bleu');
      expect(traffic.state()?.stroke?.take).toBe(2);
      expect(traffic.count('applyPaint')).toBe(2);
      expect(traffic.connections()).toBe(connections);
      expect(phoneSockets).toBe(1);
      expect(await page.evaluate(() => performance.timeOrigin)).toBe(birth);
      await expect(b(page, 'Téléphone connecté')).toBeVisible();
      // Re-selecting the present quality doesn't allocate another WebGL context.
      const canvas = await live(page).elementHandle();
      await quality(page, 'balanced');
      expect(await canvas!.evaluate((el) => el === document.querySelector('canvas'))).toBe(true);
      expect(issues).toEqual([]);
    } finally {
      await ctx.close();
    }
  });
}

test('illustrated and loading targets match the plate; a late load cannot take back input', async ({
  page,
}) => {
  const issues: string[] = [];
  observe(page, issues);
  await boot(page, 'illustrated');
  expect(
    await page.evaluate(() =>
      performance.getEntriesByType('resource').some((r) => /LiveStudio|\.glb$/.test(r.name)),
    ),
  ).toBe(false);
  await b(page, 'Commencer').click();
  await b(page, 'Peindre').click();
  await press(page, pots.bleu, 0.739, true);
  await expect(page.getByTestId('swatch-bleu')).toHaveAttribute('aria-pressed', 'true');
  // Empty space beside the blue lid used to activate the label's rectangular extension.
  await press(page, pots.vert, 0.818);
  await press(page, 0.443, 0.752);
  await expect(page.getByTestId('swatch-vert')).toHaveAttribute('aria-pressed', 'true');
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route('**/studio/atelier.glb', async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await b(page, 'Réglages de l’atelier').click();
    await b(page, 'Haute').click();
    await expect(b(page, 'Illustrée')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText(/Chargement de la 3D/)).toBeVisible();
    await b(page, 'Fermer').click();
    await expect(lens(page)).toHaveAttribute('data-renderer', 'loading');
    await expect(page.locator('.stage-art img')).toHaveJSProperty('naturalWidth', 1920);
    await press(page, 0.836, 0.555, true);
    await artFinished(page, 'illustrated', 'vert');
    await quality(page, 'illustrated');
    release();
    await quality(page, 'low');
    await artFinished(page, 'low', 'vert');
    expect(issues).toEqual([]);
    await live(page).evaluate((el: HTMLCanvasElement) =>
      el.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext(),
    );
    await expect(lens(page)).toHaveAttribute('data-renderer', 'illustrated');
    await b(page, 'Réglages de l’atelier').click();
    await expect(b(page, 'Illustrée')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('dialog').getByRole('status')).toContainText('indisponible');
    await b(page, 'Fermer').click();
    await press(page, pots.jaune, 0.818);
    await press(page, 0.7587, 0.457);
    await artFinished(page, 'illustrated', 'jaune');
    // Three's teardown can request WEBGL_lose_context again on the context
    // this test just deliberately lost. Do not allow this on healthy switches.
    for (const issue of issues)
      expect(issue).toBe('THREE.WebGLRenderer: WEBGL_lose_context extension not supported.');
  } finally {
    release();
  }
});

test('reconnected phone can pick illustrated answers, but cannot click through a modal', async ({
  page,
  browser,
}) => {
  const links: WebSocketRoute[] = [];
  await boot(page, 'illustrated');
  const { ctx, phone } = await pair(page, browser, (p) =>
    p.routeWebSocket(/\/socket\.io\//, (ws) => {
      ws.connectToServer();
      links.push(ws);
    }),
  );
  try {
    await b(page, '3 Jeu').click();
    await expect(b(phone, 'rouge')).toBeVisible();
    await b(phone, 'Pavé tactile').click();
    await b(page, 'Réglages de l’atelier').click();
    const red = await truePoint(page, pots.rouge, 0.818);
    await aim(page, phone, red.x, red.y);
    await expect(page.getByRole('dialog')).toBeVisible();
    await b(page, 'Fermer').click();
    await expect(page.getByTestId('swatch-rouge')).toHaveAttribute('aria-pressed', 'false');
    await aim(page, phone, red.x, red.y);
    await expect(page.getByText('Regardons encore les pots de peinture.')).toBeVisible();
    await links[0].close({ code: 1001, reason: 'Test transport interruption' });
    await expect.poll(() => links.length).toBeGreaterThan(1);
    await expect(b(page, 'Téléphone connecté')).toBeVisible();
    await b(phone, 'Pavé tactile').click();
    const blue = await truePoint(page, pots.bleu, 0.818);
    await aim(page, phone, blue.x, blue.y);
    await expect(page.getByText('C’est le pot bleu !')).toBeVisible();
    await expect(page.getByTestId('swatch-bleu')).toBeDisabled();
    await press(page, pots.vert, 0.818);
    await expect(page.getByTestId('swatch-bleu')).toHaveAttribute('aria-pressed', 'true');
  } finally {
    await ctx.close();
  }
});
