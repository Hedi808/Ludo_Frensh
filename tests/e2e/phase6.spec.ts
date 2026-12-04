import { expect, test, type Page } from '@playwright/test';
import { join } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { subjectIds, subjects } from '../../shared/subjects';
import { pigments, paintBox } from '../../shared/pigments';
import { templateIds, templates } from '../../shared/templates';
import { pair, aim } from './studioDevices';
import { observe } from './console';
import { pixel } from './pixel';
const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true }),
  art = (p: Page) => p.locator('svg.ink-paper');
const dir = join(tmpdir(), 'opencode', 'lf6-review');
async function shot(p: Page, name: string) {
  await mkdir(dir, { recursive: true });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({
    path: join(dir, name + '.webp'),
    type: 'webp',
    quality: 87,
    scale: 'css',
    animations: 'disabled',
  });
}
const home = (p: Page) => btn(p, 'Retour à l’accueil').click();
const book = async (p: Page) => {
  await btn(p, 'Les couleurs').click();
  await expect(p.locator('[data-pigment="rouge"]')).toBeVisible();
};
async function desk(p: Page) {
  await book(p);
  await btn(p, 'Cahier de coloriage').click();
  await expect(btn(p, 'Pinceau')).toBeEnabled();
}
const position = (p: Page, x: number, y: number) =>
  art(p).evaluate(
    (el, [x, y]) => {
      const v = new DOMPoint(x, y).matrixTransform(
        (el as unknown as SVGSVGElement).getScreenCTM()!,
      );
      return { x: v.x, y: v.y };
    },
    [x, y],
  );
async function point(p: Page, x: number, y: number) {
  const q = await position(p, x, y);
  await p.mouse.click(q.x, q.y);
}
const ink = (p: Page, x: number, y: number) =>
  art(p)
    .locator('canvas')
    .evaluate(
      (el, [x, y]) => {
        const c = el as HTMLCanvasElement;
        return Array.from(
          c
            .getContext('2d')!
            .getImageData(Math.round((x * c.width) / 640), Math.round((y * c.height) / 420), 1, 1)
            .data,
        );
      },
      [x, y],
    );
const rootState = async (p: Page, on: boolean) => {
  await expect
    .poll(() =>
      p.evaluate(
        () =>
          !!document.fullscreenElement &&
          document.fullscreenElement === document.getElementById('root'),
      ),
    )
    .toBe(on);
  await expect(p.locator('.classroom')).toHaveAttribute(
    'data-presentation',
    on ? 'native' : 'window',
  );
};
async function layout(p: Page) {
  await expect
    .poll(() =>
      p.evaluate(() => {
        const root = document.documentElement;
        const bad = [
          ...document.querySelectorAll<HTMLElement>(
            'main button:not(:disabled),.fullscreen-btn,.ink-paper',
          ),
        ].filter((el) => {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) return false;
          return (
            r.x < -0.6 ||
            r.y < -0.6 ||
            r.right > innerWidth + 1 ||
            r.bottom > innerHeight + 1 ||
            !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          );
        });
        const clippedWords = [...document.querySelectorAll('.ink-swatches button > span')].filter(
          (word) => {
            const text = word.getBoundingClientRect(),
              tile = word.parentElement!.getBoundingClientRect();
            return text.left < tile.left + 1 || text.right > tile.right - 1;
          },
        );
        return [
          root.scrollWidth > innerWidth,
          root.scrollHeight > innerHeight,
          ...bad.map((e) => e.textContent || e.getAttribute('aria-label')),
          ...clippedWords.map((word) => `Swatch label: ${word.textContent}`),
        ];
      }),
    )
    .toEqual([false, false]);
}
const games = ['Trouver la couleur', 'Quelle couleur ?', 'Associer les couleurs'] as const;
async function answerLabel(page: Page, game: string) {
  await expect(btn(page, game)).toHaveAttribute('aria-pressed', 'true');
  const h = await page.locator('.atlas-copy h1').innerText();
  const chip =
    game === games[2] ? await page.locator('.match-chip').getAttribute('aria-label') : null;
  const p = pigments.find((p) =>
    chip
      ? chip === `Échantillon ${p.word}`
      : h === `Trouve la couleur : ${p.word}.` || h === `De quelle couleur est ${p.object} ?`,
  );
  if (!p) throw Error(`No matching specimen for ${chip || h}`);
  return chip ? p.object : p.word;
}

test('17 colour specimens speak once on selection, replay once, and all three picture games keep their answer until the teacher advances', async ({
  page,
}) => {
  const spoken: string[] = [];
  await page.exposeFunction('heard', (text: string) => {
    spoken.push(text);
  });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class {
        constructor(public text: string) {}
      },
    });
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [{ lang: 'fr-FR', localService: true }],
        cancel() {},
        speak(u: SpeechSynthesisUtterance) {
          void (window as unknown as { heard: (s: string) => void }).heard(u.text);
          u.onstart?.call(u, new Event('start') as SpeechSynthesisEvent);
          u.onend?.call(u, new Event('end') as SpeechSynthesisEvent);
        },
      },
    });
  });
  await page.route('**/audio/atlas/couleurs-mot-*.mp3', (r) =>
    r.fulfill({ contentType: 'audio/mpeg', body: 'bad' }),
  );
  await page.goto('/');
  await book(page);
  const expected = ['rouge'];
  await expect.poll(() => spoken).toEqual(expected);
  for (const [i, p] of pigments.entries()) {
    if (i === 12) await btn(page, 'Les nuances').click();
    await btn(page, 'Choisir ' + p.word).click();
    expected.push(p.word);
    await expect.poll(() => spoken).toEqual(expected);
    await expect(page.locator('.atlas-copy h1')).toHaveText(p.word);
    await expect(page.locator('.pigment-specimen use')).toHaveAttribute(
      'href',
      '/atlas/pigments.svg#' + p.id,
    );
    await expect(page.locator('.book-sentence')).toHaveText(p.detail);
  }
  await btn(page, 'Réglages de l’atelier').click();
  await btn(page, 'Fermer').click();
  await btn(page, 'Cahier de coloriage').click();
  await expect(btn(page, 'Remplir')).toBeEnabled();
  await btn(page, 'Nuancier').click();
  await expect(page.locator('.atlas-copy h1')).toHaveText('vert foncé');
  expect(spoken).toEqual(expected);
  await btn(page, 'Écouter Ludo').click();
  expected.push('vert foncé');
  await expect.poll(() => spoken).toEqual(expected);
  await page.reload();
  await expect(page.locator('.atlas-copy h1')).toHaveText('vert foncé');
  expect(spoken).toEqual(expected);
  for (const game of games) {
    await btn(page, game).click();
    const label = await answerLabel(page, game);
    await page.locator(`.atlas-answer:not([aria-label="${label}"])`).first().click();
    await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-result', 'retry');
    await btn(page, label).click();
    await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-result', 'correct');
    await expect(page.getByTestId('celebration')).toHaveText('Bien trouvé !');
    await expect(page.locator('.book-folio span')).toHaveText('1 / 17');
  }
});

test('mouse, capture, tool changes in flight, real ink pixels, partial eraser, undo/redo and confirmed/cancelled clear survive resize and rejoin', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await desk(page);
  await point(page, 215, 325);
  await expect(art(page).locator('[data-region="0"]')).toHaveAttribute('fill', paintBox.rouge.hex);
  await expect(art(page).locator('[data-region="1"]')).toHaveAttribute('fill', '#fffef9');
  await btn(page, 'Pinceau').click();
  await btn(page, 'Trait fin').click();
  await btn(page, 'Trait large').click();
  let a = await position(page, 80, 100),
    z = await position(page, 249, 100);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(z.x, z.y, { steps: 12 });
  await expect(art(page)).toHaveAttribute('data-drawing', 'local');
  await btn(page, 'Choisir bleu').press('Enter');
  await expect(btn(page, 'Choisir bleu')).toHaveAttribute('aria-pressed', 'true');
  await page.mouse.up();
  await expect.poll(() => ink(page, 160, 100)).toEqual([220, 72, 66, 255]);
  const xy = await position(page, 160, 100);
  expect((await pixel(page, xy.x, xy.y)).slice(0, 3)).toEqual([220, 72, 66]);
  await btn(page, 'Gomme').click();
  await btn(page, 'Trait moyen').click();
  await point(page, 160, 100);
  await expect.poll(() => ink(page, 160, 100)).toEqual([0, 0, 0, 0]);
  expect((await ink(page, 120, 100))[3]).toBe(255);
  await btn(page, 'Annuler le geste').click();
  await expect.poll(() => ink(page, 160, 100)).toEqual([220, 72, 66, 255]);
  await btn(page, 'Rétablir').click();
  await expect.poll(() => ink(page, 160, 100)).toEqual([0, 0, 0, 0]);
  await btn(page, 'Effacer').click();
  await btn(page, 'Annuler').click();
  expect((await ink(page, 120, 100))[3]).toBe(255);
  await btn(page, 'Effacer').click();
  await btn(page, 'Oui, effacer').click();
  await expect.poll(() => ink(page, 120, 100)).toEqual([0, 0, 0, 0]);
  await btn(page, 'Annuler le geste').click();
  await page.setViewportSize({ width: 1920, height: 1080 });
  await btn(page, 'Plein écran').click();
  await rootState(page, true);
  await expect.poll(() => ink(page, 120, 100)).toEqual([220, 72, 66, 255]);
  await btn(page, 'Pinceau').click();
  a = await position(page, 60, 40);
  z = await position(page, 650, 40);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(z.x, z.y, { steps: 20 });
  await page.mouse.up();
  await expect.poll(() => ink(page, 630, 40)).toEqual([56, 125, 206, 255]);
  await page.reload();
  await expect(btn(page, 'Pinceau')).toBeEnabled();
  await expect.poll(() => ink(page, 630, 40)).toEqual([56, 125, 206, 255]);
  await expect(art(page).locator('[data-region="0"]')).toHaveAttribute('fill', paintBox.rouge.hex);
});

test('eight template pages retain their work; every palette colour fills only the chosen closed region; completion celebrates once', async ({
  page,
}) => {
  await page.goto('/');
  await desk(page);
  for (const [i, c] of pigments.entries()) {
    if (i === 12) await btn(page, 'Les nuances').click();
    await btn(page, 'Choisir ' + c.word).click();
    await point(page, 304, 141);
    await expect(art(page).getByRole('button', { name: 'Remplir : Le toit' })).toHaveAttribute(
      'fill',
      c.hex,
    );
    await expect(art(page).locator('[data-region="0"]')).toHaveAttribute('fill', '#fffef9');
  }
  for (let i = 1; i < templateIds.length; i++) {
    await btn(page, 'Modèle suivant').click();
    await expect(art(page)).toHaveAttribute(
      'aria-label',
      'Feuille : ' + templates[templateIds[i]].name,
    );
    await expect(btn(page, 'Pinceau')).toBeEnabled();
    await expect(art(page).locator('[data-region]')).toHaveCount(
      templates[templateIds[i]].regions.length,
    );
  }
  await btn(page, 'Modèle suivant').click();
  await expect(art(page).getByRole('button', { name: 'Remplir : Le toit' })).toHaveAttribute(
    'fill',
    paintBox['vert-fonce'].hex,
  );
  await page.locator('.paper-caption button').nth(1).click();
  await btn(page, 'Le soleil et les nuages').click();
  await expect(btn(page, 'Pinceau')).toBeEnabled();
  await point(page, 316, 172);
  await point(page, 205, 294);
  await point(page, 445, 250);
  await expect(page.getByTestId('celebration')).toHaveText('Bravo à toute la classe !');
  await page.reload();
  await expect(btn(page, 'Pinceau')).toBeEnabled();
  await expect(page.getByTestId('celebration')).toHaveCount(0);
});

test('paired HTTP pad selects the book, fills, traces and lifts a brush, undoes and confirms a clear without clicking through the paper', async ({
  page,
  browser,
}) => {
  await page.goto('/');
  const { phone, ctx } = await pair(page, browser);
  const tap = async (n: string) => {
    const r = (await btn(page, n).boundingBox())!;
    await aim(page, phone, r.x + r.width / 2, r.y + r.height / 2);
  };
  const paint = async (x: number, y: number) => {
    const q = await position(page, x, y);
    await aim(page, phone, q.x, q.y);
  };
  try {
    await tap('Les couleurs');
    await tap('Cahier de coloriage');
    await expect(btn(page, 'Pinceau')).toBeEnabled();
    await tap('Choisir turquoise');
    await paint(215, 325);
    await expect(art(page).locator('[data-region="0"]')).toHaveAttribute(
      'fill',
      paintBox.turquoise.hex,
    );
    await tap('Pinceau');
    await paint(70, 40);
    await expect(art(page)).toHaveAttribute('data-drawing', 'pad');
    await paint(260, 40);
    await expect(art(page)).not.toHaveAttribute('data-drawing', 'pad');
    await expect.poll(() => ink(page, 170, 40)).toEqual([50, 189, 186, 255]);
    await tap('Annuler le geste');
    await expect.poll(() => ink(page, 170, 40)).toEqual([0, 0, 0, 0]);
    await tap('Rétablir');
    await tap('Effacer');
    await tap('Annuler');
    expect((await ink(page, 170, 40))[3]).toBe(255);
    await tap('Effacer');
    await tap('Oui, effacer');
    await expect.poll(() => ink(page, 170, 40)).toEqual([0, 0, 0, 0]);
    await expect(btn(page, 'Téléphone connecté')).toBeVisible();
    await tap('Nuancier');
    for (const game of games) {
      await tap(game);
      await tap(await answerLabel(page, game));
      await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-result', 'correct');
    }
  } finally {
    await ctx.close();
  }
});

test('touch drawing with no WebGL in portrait and narrow landscape; resizing and quality switches retain coordinates', async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    baseURL: 'http://127.0.0.1:4179',
    viewport: { width: 393, height: 852 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  try {
    const p = await ctx.newPage();
    await p.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        t: string,
        ...args: unknown[]
      ) {
        return t.startsWith('webgl') ? null : Reflect.apply(original, this, [t, ...args]);
      } as typeof original;
    });
    await p.goto('/');
    await btn(p, 'Les couleurs').tap();
    await btn(p, 'Choisir turquoise').tap();
    await layout(p);
    await shot(p, '393-narrow-study');
    for (const game of games) {
      await btn(p, game).tap();
      const name = await answerLabel(p, game);
      await layout(p);
      if (game === games[1]) await shot(p, '393-narrow-quiz');
      await btn(p, name).tap();
      await expect(p.locator('.atlas-lesson')).toHaveAttribute('data-result', 'correct');
    }
    await btn(p, 'Cahier de coloriage').tap();
    await expect(btn(p, 'Pinceau')).toBeEnabled();
    await layout(p);
    await shot(p, '393-narrow-studio');
    await btn(p, 'Pinceau').tap();
    const start = await position(p, 100, 80),
      end = await position(p, 250, 80),
      cdp = await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [end] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
    await expect.poll(() => ink(p, 150, 80)).toEqual([220, 72, 66, 255]);
    await p.setViewportSize({ width: 844, height: 390 });
    for (const q of ['Légère', 'Haute', 'Équilibrée', 'Illustrée']) {
      await btn(p, 'Réglages de l’atelier').tap();
      await btn(p, q).tap();
      await btn(p, 'Fermer').tap();
      await layout(p);
      await expect.poll(() => ink(p, 150, 80)).toEqual([220, 72, 66, 255]);
    }
    expect(
      await p.evaluate(() =>
        performance.getEntriesByType('resource').some((r) => r.name.includes('atelier.glb')),
      ),
    ).toBe(false);
    await shot(p, '844-narrow-studio');
  } finally {
    await ctx.close();
  }
});

for (const quality of ['low', 'balanced', 'high', 'illustrated'])
  test(`shell fullscreen: ${quality}, nine lessons, exercises, activities, modal layers and return home at three resolutions`, async ({
    page,
  }) => {
    test.setTimeout(140000);
    const issues: string[] = [];
    observe(page, issues);
    await page.addInitScript((q) => localStorage.setItem('lf:graphics:v2', q), quality);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    for (const [w, h] of [
      [1280, 720],
      [1366, 768],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await layout(page);
      await btn(page, 'Plein écran').click();
      await rootState(page, true);
      if (quality === 'balanced') await shot(page, `${w}-accueil`);
      for (const id of subjectIds) {
        await btn(page, subjects[id].title).click();
        if (id === 'couleurs') {
          if (quality === 'balanced') await shot(page, `${w}-nuancier`);
          await btn(page, 'Choisir rose').click();
          if (quality === 'balanced') await shot(page, `${w}-selection`);
          for (const [i, n] of [
            'Trouver la couleur',
            'Quelle couleur ?',
            'Associer les couleurs',
          ].entries()) {
            await btn(page, n).click();
            await layout(page);
            await rootState(page, true);
            if (quality === 'balanced') await shot(page, `${w}-jeu-${i}`);
          }
          await btn(page, 'Cahier de coloriage').click();
          await expect(btn(page, 'Remplir')).toBeEnabled();
          await layout(page);
          await rootState(page, true);
          if (quality === 'balanced' || quality === 'illustrated') {
            await btn(page, 'Remplir').click();
            const examples = [
              ['jaune', 'gris', 'rouge', 'marron', 'bleu'],
              ['marron', 'vert', 'rouge', 'rouge'],
              ['jaune', 'blanc'],
              ['violet', 'rose', 'turquoise', 'bleu', 'marron', 'jaune'],
            ];
            for (let i = 0; i < 4; i++) {
              const id = templateIds[i];
              await page.locator('.paper-caption button').nth(1).click();
              await btn(page, templates[id].name).click();
              await expect(btn(page, 'Pinceau')).toBeEnabled();
              for (const [region, colour] of examples[i].entries()) {
                await btn(page, 'Choisir ' + colour).click();
                await art(page).locator(`[data-region="${region}"]`).press('Enter');
                await expect(art(page).locator(`[data-region="${region}"]`)).toHaveAttribute(
                  'fill',
                  pigments.find((p) => p.word === colour)!.hex,
                );
              }
              await layout(page);
              await shot(page, `${w}-${quality}-${i}-modele`);
            }
            for (const [i, n] of ['Remplir', 'Pinceau', 'Gomme'].entries()) {
              await btn(page, n).click();
              await shot(page, `${w}-${quality}-outil-${i}`);
            }
          }
          await btn(page, 'Nuancier').click();
          await btn(page, 'Chevalet de Ludo').click();
          await expect(page.locator('.studio-lens')).toHaveAttribute(
            'data-renderer',
            quality === 'illustrated' ? 'illustrated' : 'live',
          );
          await rootState(page, true);
        } else {
          await btn(page, 'Découvrir').click();
          await rootState(page, true);
          if (quality === 'balanced' && (id === 'alphabet' || id === 'animaux'))
            await shot(page, `${w}-${id}`);
          await btn(page, 'Trouver').click();
          await rootState(page, true);
          await layout(page);
          if (w === 1280) {
            await btn(page, 'Quitter le plein écran').click();
            await rootState(page, false);
            await btn(page, 'Plein écran').click();
            await rootState(page, true);
          }
        }
        await home(page);
        await rootState(page, true);
      }
      await btn(page, 'Réglages de l’atelier').click();
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Quitter le plein écran' })
        .click();
      await rootState(page, false);
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Plein écran', exact: true })
        .click();
      await rootState(page, true);
      await btn(page, 'Fermer').click();
      await btn(page, 'Connecter le téléphone').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await btn(page, 'Fermer').click();
      await page.keyboard.press('Escape');
      await rootState(page, false);
    }
    expect(issues).toEqual([]);
  });

test('a working native method does not require the optional enabled flag; nested fullscreen does not claim the whole class', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(document, 'fullscreenEnabled', { value: undefined });
    Object.defineProperty(document, 'webkitFullscreenEnabled', { value: undefined });
  });
  await page.goto('/');
  await btn(page, 'Plein écran').click();
  await rootState(page, true);
  await page.keyboard.press('Escape');
  await rootState(page, false);
  await page.evaluate(() => {
    document.addEventListener(
      'click',
      () => void document.querySelector('h1')!.requestFullscreen(),
      { once: true },
    );
  });
  await page.locator('h1').click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement?.tagName)).toBe('H1');
  await expect(page.locator('.classroom')).toHaveAttribute('data-presentation', 'window');
  await page.evaluate(() => document.exitFullscreen());
});

test('fullscreen entered while the classroom bundle is loading persists when the nine portals arrive', async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/assets/Classroom-*.js', async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const loading = page.locator('.shell-loading');
    await expect(loading.getByRole('status')).toBeVisible();
    await loading.getByRole('button', { name: 'Plein écran' }).click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.id)).toBe('root');
  } finally {
    release();
  }
  await expect(page.locator('[data-portal]')).toHaveCount(9);
  await rootState(page, true);
  await page.keyboard.press('Escape');
  await rootState(page, false);
});

test('prefixed-only API: state follows change/error events even after a void return; immersive fallback never claims native fullscreen', async ({
  page,
}) => {
  await page.addInitScript(() => {
    let active: Element | null = null;
    Object.defineProperty(Element.prototype, 'requestFullscreen', { value: undefined });
    Object.defineProperty(document, 'webkitFullscreenElement', { get: () => active });
    Object.defineProperty(Element.prototype, 'webkitRequestFullscreen', {
      value: function (this: Element) {
        if (document.body.dataset.permit === 'yes') {
          active = this;
          document.dispatchEvent(new Event('webkitfullscreenchange'));
        }
      },
    });
    Object.defineProperty(document, 'webkitExitFullscreen', {
      value: () => {
        active = null;
        document.dispatchEvent(new Event('webkitfullscreenchange'));
      },
    });
  });
  await page.goto('/');
  await btn(page, 'Plein écran').click();
  await expect(page.locator('.classroom')).toHaveAttribute('data-presentation', 'window');
  await page.evaluate(() => document.dispatchEvent(new Event('webkitfullscreenerror')));
  await expect(btn(page, 'Quitter le mode immersif')).toHaveAttribute('aria-pressed', 'false');
  await btn(page, 'Quitter le mode immersif').click();
  await page.evaluate(() => (document.body.dataset.permit = 'yes'));
  await btn(page, 'Plein écran').click();
  await expect(page.locator('.classroom')).toHaveAttribute('data-presentation', 'native');
  await btn(page, 'Quitter le plein écran').click();
  await expect(page.locator('.classroom')).toHaveAttribute('data-presentation', 'window');
});
