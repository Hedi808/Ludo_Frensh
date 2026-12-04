import { expect, test, type Page, type Locator, type WebSocketRoute } from '@playwright/test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { subjects, subjectIds, type Subject } from '../../shared/subjects';
import type { Lesson } from '../../shared/lesson';
import { observe } from './console';
import { meter } from './audioProbe';
import { pair, aim } from './studioDevices';

test('the full-body callout opens its enlarged region with real local audio; missing audio and no French system voice leave discovery usable', async ({
  page,
}) => {
  await meter(page);
  await page.addInitScript(() =>
    Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [] } }),
  );
  await page.goto('/');
  await open(page, 'corps');
  await b(page, 'les mains').click();
  await expect(page.locator('.atlas-copy h1')).toHaveText('les mains');
  await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', 'atlas/corps-mot-9');
  await expect.poll(() => page.evaluate(() => window.probe.signals().rms)).toBeGreaterThan(0.005);
  await home(page).click();
  await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', '');
  await page.route('**/audio/atlas/animaux-mot-0.mp3', (r) =>
    r.fulfill({ contentType: 'audio/mpeg', body: 'broken' }),
  );
  await open(page, 'animaux');
  await b(page, 'Découvrir').click();
  await expect(page.getByText(/Le son ne s’est pas chargé/)).toBeVisible();
  await expect(page.locator('.atlas-copy h1')).toHaveText('le chat');
  await b(page, 'Suivant').click();
  await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', 'atlas/animaux-mot-1');
});
const b = (p: Page, n: string) => p.getByRole('button', { name: n, exact: true });
const home = (p: Page) => b(p, 'Retour à l’accueil');
const open = async (p: Page, id: Subject) => {
  await b(p, subjects[id].title).click();
  if (id === 'couleurs') await b(p, 'Chevalet de Ludo').click();
  await expect(p.locator('.classroom')).toHaveAttribute('data-place', id);
};
const folder = join(tmpdir(), 'opencode', 'lf5-review');
async function capture(p: Page, id: string) {
  await mkdir(folder, { recursive: true });
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  });
  await p.screenshot({
    path: join(folder, id + '.webp'),
    type: 'webp',
    quality: 86,
    scale: 'css',
    animations: 'disabled',
    mask: [p.locator('.class-code-small')],
    maskColor: '#fbfaf7',
  });
}
function watch(p: Page) {
  let last: Lesson | undefined;
  p.on('websocket', (w) =>
    w.on('framereceived', ({ payload }) => {
      const s = String(payload);
      if (s.startsWith('42["view",')) last = JSON.parse(s.slice(2))[1].lesson;
    }),
  );
  return () => last;
}

test('Camille: every offered region and numbered callout is hittable throughout all 17 point-and-find questions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await open(page, 'corps');
  await b(page, 'Découvrir').click();
  await b(page, 'Trouver').click();
  const lesson = page.locator('.atlas-lesson'),
    words = subjects.corps.entries,
    visited = new Set<number>();
  for (let round = 0; round < words.length; round++) {
    await expect(page.locator('.book-folio span')).toHaveText(`${round + 1} / ${words.length}`);
    const prompt = await lesson.getByRole('heading', { level: 1 }).innerText();
    const target = words.findIndex((e) => prompt === `Montre-moi ${e.word}.`);
    expect(target).toBeGreaterThanOrEqual(0);
    expect(visited.has(target)).toBe(false);
    visited.add(target);
    const all = page.locator('[data-body-pin],[data-body-number]');
    await expect(all.first()).toBeVisible();
    // A foreignObject can be visible in the accessibility tree even when its
    // HTML child is clipped or a decorative SVG stroke takes the actual hit.
    await expect
      .poll(() =>
        all.evaluateAll((els) =>
          els
            .filter((el) => {
              const r = el.getBoundingClientRect();
              return ![0.28, 0.5, 0.72].every((f) =>
                el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height * f)),
              );
            })
            .map((el) => el.getAttribute('aria-label')),
        ),
      )
      .toEqual([]);
    if (words[target].word === 'le nez') await capture(page, 'camille-question');
    await page.locator(`[data-body-pin]:not([data-body-pin="${target}"])`).first().click();
    await expect(lesson).toHaveAttribute('data-result', 'retry');
    await page.locator(`[${round % 2 ? 'data-body-pin' : 'data-body-number'}="${target}"]`).click();
    await expect(lesson).toHaveAttribute('data-result', 'correct');
    await b(page, 'Suivant').click();
  }
  await expect(lesson).toHaveAttribute('data-phase', 'finish');
});

for (const id of subjectIds) {
  if (id === 'couleurs') continue;
  test(`atlas book ${id}: every discovery page, picture/word practice, retry, finale and restart`, async ({
    page,
  }) => {
    test.setTimeout(70000);
    const issues: string[] = [];
    observe(page, issues);
    const current = watch(page);
    await page.goto('/');
    await open(page, id);
    await b(page, 'Découvrir').click();
    const entries = subjects[id].entries;
    for (const [i, e] of entries.entries()) {
      await expect(page.locator('.atlas-copy h1')).toHaveText(
        id === 'alphabet'
          ? `${e.word} ${e.word.toLowerCase()}`
          : id === 'nombres'
            ? `${i + 1} · ${e.word}`
            : e.word,
      );
      if (id === 'nombres') await expect(page.locator('.count-orchard svg')).toHaveCount(i + 1);
      if (id === 'jours')
        await expect(
          b(page, e.word).or(page.locator('.week-calendar button[aria-pressed=true]')).first(),
        ).toContainText(e.word);
      if (id === 'corps' && i === 12)
        await expect(page.getByRole('group', { name: /Camille de dos/ })).toBeVisible();
      if (id === 'alphabet' && i === 1) {
        await b(page, 'Précédent').click();
        await expect(page.locator('.atlas-copy h1')).toHaveText('A a');
        await b(page, 'Suivant').click();
      }
      if (id === 'saisons') await capture(page, e.art);
      await b(page, 'Suivant').click();
    }
    for (const drill of ['Trouver', 'Associer']) {
      await b(page, drill).click();
      await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-phase', 'practice');
      const opts = page.locator('.atlas-answer,.body-pin');
      await expect(opts.first()).toBeVisible();
      await expect.poll(() => current()?.book.drill).toBe(drill === 'Trouver' ? 'find' : 'match');
      const t = current()!.book.seed % entries.length;
      const right = page.locator(`[data-answer="${t}"],[data-body-pin="${t}"]`),
        wrong = opts.locator('xpath=self::*').filter({ visible: true });
      const other = await wrong.evaluateAll(
        (els, t) =>
          els
            .map((e) =>
              Number((e as HTMLElement).dataset.answer ?? (e as HTMLElement).dataset.bodyPin),
            )
            .find((i) => i !== t),
        t,
      );
      expect(other).toBeDefined();
      await page.locator(`[data-answer="${other}"],[data-body-pin="${other}"]`).click();
      await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-result', 'retry');
      await right.click();
      await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-result', 'correct');
      await expect(right).toBeDisabled();
      await expect(b(page, 'Suivant')).toBeEnabled();
    }
    await b(page, 'Terminer').click();
    await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-phase', 'finish');
    await expect(page.getByTestId('celebration')).toHaveText('Bravo à toute la classe !');
    await b(page, 'Recommencer').click();
    await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-phase', 'intro');
    await home(page).click();
    await expect(page.locator('[data-portal]')).toHaveCount(9);
    expect(issues).toEqual([]);
  });
}
for (const id of ['nombres', 'jours'] as const) {
  test(`atlas ordering ${id}: build the complete sequence, retain it after reload, finish only on request`, async ({
    page,
  }) => {
    await page.goto('/');
    await open(page, id);
    await b(page, 'Découvrir').click();
    await b(page, 'Ordonner').click();
    for (const [i, e] of subjects[id].entries.entries()) {
      await b(page, e.word).click();
      await expect(page.locator('.order-strip li[data-filled=true]')).toHaveCount(i + 1);
      if (i === 2) {
        await page.reload();
        await expect(page.locator('.order-strip li[data-filled=true]')).toHaveCount(3);
        await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', '');
      }
    }
    await expect(page.getByText('La suite est complète !')).toBeVisible();
    await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-phase', 'practice');
    await b(page, 'Suivant').click();
    await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-phase', 'finish');
  });
}

test('atlas: default HTTP touchpad launches, selects on Camille, retries a question and rejoins the same book', async ({
  page,
  browser,
}) => {
  const links: WebSocketRoute[] = [],
    issues: string[] = [];
  observe(page, issues);
  const current = watch(page);
  await page.goto('/');
  const { ctx, phone } = await pair(page, browser, async (p) => {
    observe(p, issues);
    await p.routeWebSocket(/\/socket\.io\//, (ws) => {
      ws.connectToServer();
      links.push(ws);
    });
  });
  const tap = async (el: Locator) => {
    const r = (await el.boundingBox())!;
    await aim(page, phone, r.x + r.width / 2, r.y + r.height / 2);
  };
  try {
    await expect(b(phone, 'Pavé tactile')).toHaveAttribute('aria-pressed', 'true');
    await expect(b(phone, 'Mouvement')).toHaveCount(0);
    await capture(phone, 'pad');
    expect(
      await phone.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .some((r) => /MotionPanel|LiveStudio|atelier\.glb|atlasNarration/.test(r.name)),
      ),
    ).toBe(false);
    await tap(b(page, 'Le corps humain'));
    await expect(
      phone.getByRole('heading', { name: 'Le corps humain', exact: true }),
    ).toBeVisible();
    await b(phone, 'Suivant').click();
    await tap(page.locator('[data-body-pin="3"]'));
    await expect(page.locator('.atlas-copy h1')).toHaveText('le nez');
    await capture(page, 'corps');
    const birth = await phone.evaluate(() => performance.timeOrigin);
    await links[0].close({ code: 1001, reason: 'test transport' });
    await expect.poll(() => links.length).toBeGreaterThan(1);
    await expect(b(page, 'Téléphone connecté')).toBeVisible();
    await expect(page.locator('.atlas-copy h1')).toHaveText('le nez');
    await tap(b(page, 'Associer'));
    await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-phase', 'practice');
    const target = current()!.book.seed % 17;
    await tap(page.locator(`.atlas-answer:not([data-answer="${target}"])`).first());
    await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-result', 'retry');
    await tap(page.locator(`[data-answer="${target}"]`));
    await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-result', 'correct');
    await b(phone, 'Spot lumineux').click();
    await expect(page.getByTestId('pointer-layer')).toHaveClass(/spot-on/);
    await b(phone, 'Couper le son').click();
    await expect(b(page, 'Rétablir le son')).toBeVisible();
    await tap(home(page));
    await expect(page.locator('.atlas-home')).toBeVisible();
    await tap(b(page, 'Les couleurs'));
    await tap(b(page, 'Chevalet de Ludo'));
    await expect(b(page, 'Commencer')).toBeEnabled();
    expect(await phone.evaluate(() => performance.timeOrigin)).toBe(birth);
    expect(issues).toEqual([]);
  } finally {
    await ctx.close();
  }
});
for (const mode of ['low', 'balanced', 'high', 'illustrated'])
  test(`atlas ${mode}: portals at three projector sizes in window and fullscreen, all nine destinations reachable`, async ({
    page,
  }) => {
    test.setTimeout(65000);
    await page.addInitScript((m) => localStorage.setItem('lf:graphics:v2', m), mode);
    await page.goto('/');
    await expect(b(page, 'Les fruits')).toBeEnabled();
    for (const [width, height] of [
      [1280, 720],
      [1366, 768],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height });
      for (const full of [false, true]) {
        if (full) await b(page, 'Plein écran').click();
        await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(full);
        await expect
          .poll(() =>
            page.locator('[data-portal]').evaluateAll((els) =>
              els
                .filter((el) => {
                  const r = el.getBoundingClientRect();
                  return (
                    r.top < 0 ||
                    r.left < 0 ||
                    r.bottom > innerHeight + 1 ||
                    r.right > innerWidth + 1 ||
                    !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
                  );
                })
                .map((el) => el.textContent),
            ),
          )
          .toEqual([]);
        expect(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth <= innerWidth &&
              document.documentElement.scrollHeight <= innerHeight,
          ),
        ).toBe(true);
        if (mode === 'balanced' && width === 1280 && !full) await capture(page, 'accueil');
        if (full) await b(page, 'Quitter le plein écran').click();
      }
    }
    for (const id of subjectIds.filter((x) => x !== 'couleurs')) {
      await open(page, id);
      await b(page, 'Découvrir').click();
      await expect(page.locator('.atlas-page')).toBeVisible();
      await home(page).click();
    }
    expect(
      await page.evaluate(() =>
        performance.getEntriesByType('resource').some((r) => r.name.includes('atelier.glb')),
      ),
    ).toBe(false);
    await open(page, 'couleurs');
    await expect(page.locator('.studio-lens')).toHaveAttribute(
      'data-renderer',
      mode === 'illustrated' ? 'illustrated' : 'live',
    );
    await home(page).click();
    await open(page, 'couleurs');
    await expect(page.locator('.studio-lens')).toHaveAttribute(
      'data-renderer',
      mode === 'illustrated' ? 'illustrated' : 'live',
    );
    await expect(b(page, 'Commencer')).toBeEnabled();
  });

test('atlas: failed recording uses an available local French voice; mute cancels it and the book remains playable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const fake = {
      getVoices: () => [{ lang: 'fr-FR', localService: true }],
      speak: (u: { onstart?: () => void }) => u.onstart?.(),
      cancel: () => {
        document.body.dataset.speechCancelled = 'true';
      },
    };
    Object.defineProperty(window, 'speechSynthesis', { value: fake });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class {
        constructor(public text: string) {}
      },
    });
  });
  await page.route('**/audio/atlas/animaux-mot-0.mp3', (r) =>
    r.fulfill({ contentType: 'audio/mpeg', body: 'undecodable' }),
  );
  await page.goto('/');
  // A native button cannot take focus until the room handshake enables it.
  // Unlike click(), Playwright's focus() does not wait for that condition.
  const portal = b(page, 'Les animaux');
  await expect(portal).toBeEnabled();
  await portal.focus();
  await expect(portal).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.classroom')).toHaveAttribute('data-place', 'animaux');
  await b(page, 'Découvrir').click();
  await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', 'atlas/animaux-mot-0');
  await b(page, 'Couper le son').click();
  await expect(page.locator('body')).toHaveAttribute('data-speech-cancelled', 'true');
  await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', '');
  await b(page, 'Suivant').click();
  await expect(page.locator('.atlas-copy h1')).toHaveText('le chien');
});

test('atlas: touchscreen on a narrow display and a browser without WebGL can explore, shuffle and return', async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    baseURL: 'http://127.0.0.1:4179',
    viewport: { width: 393, height: 852 },
    isMobile: true,
    hasTouch: true,
  });
  const p = await ctx.newPage();
  try {
    await p.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        n: string,
        ...opts: unknown[]
      ) {
        return n === 'webgl2' ? null : Reflect.apply(get, this, [n, ...opts]);
      } as typeof get;
    });
    await p.goto('/');
    await b(p, 'L’alphabet').tap();
    await b(p, 'Découvrir').tap();
    await b(p, 'Au hasard').tap();
    await expect(p.locator('.atlas-copy h1')).not.toHaveText('A a');
    await home(p).tap();
    await open(p, 'couleurs');
    await expect(p.locator('.studio-lens')).toHaveAttribute('data-renderer', 'illustrated');
    await home(p).tap();
    await expect(p.locator('[data-portal]')).toHaveCount(9);
  } finally {
    await ctx.close();
  }
});
